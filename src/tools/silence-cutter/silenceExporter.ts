import { concatAudioSegments, type TimeSegment } from '../../lib/media/audioEngine';
import { encodeCanvasAnimationToMp4 } from '../../lib/media/mp4Encoder';
import { generatePremiereXml } from '../../lib/media/xmlTimeline';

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

export async function exportTrimmedMp4(options: {
  videoUrl: string;
  audioBuffer: AudioBuffer;
  keepSegments: TimeSegment[];
  fps?: number;
  onProgress?: (pct: number, stage: string) => void;
  signal?: AbortSignal;
}): Promise<Blob> {
  const { videoUrl, audioBuffer, keepSegments, fps = 30, onProgress, signal } = options;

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

  // Cap largest dimension at 1920px and guarantee even width/height for H.264 AVC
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
    return await encodeCanvasAnimationToMp4({
      canvas,
      fps,
      durationSec: trimmedDuration,
      bitrate: 8_000_000,
      audioBuffer: trimmedAudio,
      signal,
      onProgress,
      renderFrame: async (ctx, outTimeSec) => {
        const srcTime = mapOutputTimeToSourceTime(outTimeSec, keepSegments);
        await seekVideoExact(video, srcTime);
        ctx.drawImage(video, 0, 0, outW, outH);
      },
    });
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