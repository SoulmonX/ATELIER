import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  MkvOutputFormat,
  MovOutputFormat,
  Mp4OutputFormat,
  Output,
  Quality,
  WebMOutputFormat,
} from 'mediabunny';
import { concatAudioSegments, type TimeSegment } from '../../lib/media/audioEngine';
import { encodeCanvasAnimationToMp4 } from '../../lib/media/mp4Encoder';
import { generatePremiereXml } from '../../lib/media/xmlTimeline';

export type SilenceExportFormatId = 'mp4' | 'mov' | 'webm' | 'mkv' | 'wav' | 'm4a';

export interface SilenceExportFormatSpec {
  id: SilenceExportFormatId;
  label: string;
  ext: string;
  kind: 'video' | 'audio';
  hint: string;
}

export const SILENCE_EXPORT_FORMATS: SilenceExportFormatSpec[] = [
  { id: 'mp4', label: 'MP4', ext: 'mp4', kind: 'video', hint: 'H.264 + AAC · Universal' },
  { id: 'mov', label: 'MOV', ext: 'mov', kind: 'video', hint: 'QuickTime · FCP / Resolve' },
  { id: 'webm', label: 'WebM', ext: 'webm', kind: 'video', hint: 'VP9 + Opus · Web / YT' },
  { id: 'mkv', label: 'MKV', ext: 'mkv', kind: 'video', hint: 'Matroska · Broadcast' },
  { id: 'wav', label: 'WAV', ext: 'wav', kind: 'audio', hint: 'Lossless 16-bit PCM' },
  { id: 'm4a', label: 'M4A', ext: 'm4a', kind: 'audio', hint: 'AAC 192k · Apple / Podcast' },
];

function mapOutputTimeToSourceTime(outputSec: number, keepSegments: TimeSegment[]): number {
  let acc = 0;
  for (const seg of keepSegments) {
    const segDur = Math.max(0, seg.end - seg.start);
    if (outputSec <= acc + segDur) {
      return seg.start + (outputSec - acc);
    }
    acc += segDur;
  }
  const last = keepSegments[keepSegments.length - 1];
  return last ? last.end : 0;
}

function seekVideoExact(video: HTMLVideoElement, targetSec: number): Promise<void> {
  const safeTime = Math.max(0, Math.min(video.duration || targetSec, targetSec));
  if (Math.abs(video.currentTime - safeTime) < 0.008) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', done);
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, 280);
    video.addEventListener('seeked', done, { once: true });
    video.currentTime = safeTime;
  });
}

export function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const channels = Array.from({ length: numChannels }, (_, ch) => buffer.getChannelData(ch));
  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function exportTrimmedAudioM4a(options: {
  audioBuffer: AudioBuffer;
  keepSegments: TimeSegment[];
  onProgress?: (pct: number, stage: string) => void;
}): Promise<Blob> {
  const { audioBuffer, keepSegments, onProgress } = options;
  if (keepSegments.length === 0) {
    throw new Error('No speech segments remain. Lower the silence threshold first.');
  }

  onProgress?.(15, 'Stitching trimmed audio track…');
  const trimmedAudio = concatAudioSegments(audioBuffer, keepSegments);

  onProgress?.(45, 'Encoding AAC M4A audio…');
  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });

  const audioSource = new AudioBufferSource({
    codec: 'aac',
    quality: new Quality({ bitrate: 192_000 }),
  });
  output.addAudioTrack(audioSource);

  await output.start();
  await audioSource.add(trimmedAudio);
  audioSource.close();

  onProgress?.(90, 'Finalizing M4A container…');
  await output.finalize();

  if (!target.buffer) {
    throw new Error('M4A audio encoder returned an empty buffer.');
  }
  return new Blob([target.buffer], { type: 'audio/mp4' });
}

export async function exportTrimmedVideo(options: {
  videoUrl: string;
  audioBuffer: AudioBuffer;
  keepSegments: TimeSegment[];
  format: 'mp4' | 'mov' | 'webm' | 'mkv';
  fps?: number;
  onProgress?: (pct: number, stage: string) => void;
  signal?: AbortSignal;
}): Promise<Blob> {
  const {
    videoUrl,
    audioBuffer,
    keepSegments,
    format,
    fps = 30,
    onProgress,
    signal,
  } = options;

  if (keepSegments.length === 0) {
    throw new Error('No speech segments remain. Lower the silence threshold first.');
  }

  onProgress?.(2, 'Loading source video frames…');

  const video = document.createElement('video');
  video.src = videoUrl;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve();
    video.onerror = () => reject(new Error('Could not decode source video for export.'));
  });

  // Cap largest dimension at 1920px and guarantee even width/height for video codecs
  const rawW = video.videoWidth || 1280;
  const rawH = video.videoHeight || 720;
  const scale = Math.min(1, 1920 / Math.max(rawW, rawH));
  const outW = Math.max(2, Math.floor((rawW * scale) / 2) * 2);
  const outH = Math.max(2, Math.floor((rawH * scale) / 2) * 2);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;

  onProgress?.(5, 'Stitching trimmed audio track…');
  const trimmedAudio = concatAudioSegments(audioBuffer, keepSegments);
  const trimmedDuration = trimmedAudio.duration;

  try {
    // Fast path for MP4 using shared encoder
    if (format === 'mp4') {
      return await encodeCanvasAnimationToMp4({
        canvas,
        fps,
        durationSec: trimmedDuration,
        bitrate: 10_000_000,
        audioBuffer: trimmedAudio,
        signal,
        onProgress,
        renderFrame: async (ctx, outTimeSec) => {
          const srcTime = mapOutputTimeToSourceTime(outTimeSec, keepSegments);
          await seekVideoExact(video, srcTime);
          ctx.drawImage(video, 0, 0, outW, outH);
        },
      });
    }

    // MOV / WebM / MKV via mediabunny OutputFormat
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create 2D canvas context.');

    const target = new BufferTarget();
    const outputFormat =
      format === 'mov'
        ? new MovOutputFormat({ fastStart: 'in-memory' })
        : format === 'webm'
          ? new WebMOutputFormat()
          : new MkvOutputFormat();

    const videoCodec = format === 'webm' ? 'vp9' : 'avc';
    const audioCodec = format === 'webm' ? 'opus' : 'aac';
    const mimeType =
      format === 'mov'
        ? 'video/quicktime'
        : format === 'webm'
          ? 'video/webm'
          : 'video/x-matroska';

    const output = new Output({ format: outputFormat, target });
    const videoSource = new CanvasSource(canvas, {
      codec: videoCodec,
      quality: new Quality({ bitrate: 10_000_000 }),
    });
    output.addVideoTrack(videoSource, { frameRate: fps });

    const audioSource = new AudioBufferSource({
      codec: audioCodec,
      quality: new Quality({ bitrate: 192_000 }),
    });
    output.addAudioTrack(audioSource);

    await output.start();

    const totalFrames = Math.max(1, Math.ceil(trimmedDuration * fps));
    const frameDuration = 1 / fps;

    for (let i = 0; i < totalFrames; i++) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const outTimeSec = i * frameDuration;
      const srcTime = mapOutputTimeToSourceTime(outTimeSec, keepSegments);
      await seekVideoExact(video, srcTime);
      ctx.drawImage(video, 0, 0, outW, outH);
      await videoSource.add(outTimeSec, frameDuration);

      if (i % 5 === 0 || i === totalFrames - 1) {
        const pct = Math.min(88, Math.round(8 + ((i + 1) / totalFrames) * 80));
        onProgress?.(pct, `Encoding ${format.toUpperCase()} frame ${i + 1}/${totalFrames}…`);
      }
    }

    videoSource.close();
    onProgress?.(91, `Muxing ${format.toUpperCase()} audio…`);
    await audioSource.add(trimmedAudio);
    audioSource.close();

    onProgress?.(96, `Finalizing ${format.toUpperCase()} container…`);
    await output.finalize();

    if (!target.buffer) {
      throw new Error(`${format.toUpperCase()} encoder returned an empty buffer.`);
    }
    return new Blob([target.buffer], { type: mimeType });
  } finally {
    video.pause();
    video.src = '';
  }
}

export function buildPremiereXmlBlob(options: {
  sourceFilename: string;
  width: number;
  height: number;
  sourceDurationSec: number;
  keepSegments: TimeSegment[];
  fps?: number;
}): Blob {
  const cleanName = options.sourceFilename.replace(/\.[^.]+$/, '') || 'atelier-cut';
  const xml = generatePremiereXml({
    sequenceName: `${cleanName} — No Dead Air`,
    sourceFilename: options.sourceFilename,
    fps: options.fps ?? 30,
    width: options.width,
    height: options.height,
    sourceDurationSec: options.sourceDurationSec,
    keepSegments: options.keepSegments,
  });

  return new Blob([xml], { type: 'application/xml;charset=utf-8' });
}

function formatEdlTimecode(sec: number, fps: number): string {
  const totalFrames = Math.max(0, Math.round(sec * fps));
  const ff = totalFrames % fps;
  const totalSeconds = Math.floor(totalFrames / fps);
  const ss = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const mm = totalMinutes % 60;
  const hh = Math.floor(totalMinutes / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hh)}:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
}

export function buildCmx3600EdlBlob(options: {
  sourceFilename: string;
  keepSegments: TimeSegment[];
  isAudioOnly: boolean;
  fps?: number;
}): Blob {
  const fps = options.fps ?? 30;
  const cleanTitle = (options.sourceFilename.replace(/\.[^.]+$/, '') || 'ATELIER_CUT')
    .toUpperCase()
    .slice(0, 48);
  const trackCode = options.isAudioOnly ? 'AA  ' : 'AA/V';

  const lines: string[] = [
    `TITLE: ${cleanTitle}`,
    'FCM: NON-DROP FRAME',
    '',
  ];

  let recCursor = 0;
  options.keepSegments.forEach((seg, idx) => {
    const segDur = Math.max(1 / fps, seg.end - seg.start);
    const editNum = String(idx + 1).padStart(3, '0');
    const srcIn = formatEdlTimecode(seg.start, fps);
    const srcOut = formatEdlTimecode(seg.end, fps);
    const recIn = formatEdlTimecode(recCursor, fps);
    const recOut = formatEdlTimecode(recCursor + segDur, fps);

    lines.push(`${editNum}  AX       ${trackCode}  C        ${srcIn} ${srcOut} ${recIn} ${recOut}`);
    lines.push(`* FROM CLIP NAME: ${options.sourceFilename}`);
    lines.push('');
    recCursor += segDur;
  });

  return new Blob([lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
}