import { ALL_FORMATS, AudioBufferSink, BlobSource, Input } from 'mediabunny';

export interface TimeSegment {
  start: number;
  end: number;
}

export interface SilenceAnalysisResult {
  keepSegments: TimeSegment[];
  silenceSegments: TimeSegment[];
  originalDuration: number;
  trimmedDuration: number;
  savedSeconds: number;
}

function mergeAudioBuffers(chunks: AudioBuffer[]): AudioBuffer {
  const first = chunks[0];
  const sampleRate = first.sampleRate;
  const numberOfChannels = first.numberOfChannels;
  const totalLength = chunks.reduce((sum, b) => sum + b.length, 0);

  const merged = new AudioBuffer({
    numberOfChannels,
    length: Math.max(1, totalLength),
    sampleRate,
  });

  for (let ch = 0; ch < numberOfChannels; ch++) {
    const dst = merged.getChannelData(ch);
    let offset = 0;
    for (const chunk of chunks) {
      const src = chunk.getChannelData(Math.min(ch, chunk.numberOfChannels - 1));
      dst.set(src, offset);
      offset += chunk.length;
    }
  }

  return merged;
}

async function decodeWithMediabunny(file: Blob): Promise<AudioBuffer> {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(file),
  });

  try {
    const audioTrack = await input.getPrimaryAudioTrack();
    if (!audioTrack) {
      throw new Error('No audio track found in this file.');
    }

    const canDecode = await audioTrack.canDecode();
    if (!canDecode) {
      throw new Error(
        'This browser cannot decode this audio codec directly. Try re-saving as M4A or MP3.',
      );
    }

    const sink = new AudioBufferSink(audioTrack);
    const chunks: AudioBuffer[] = [];

    for await (const wrapped of sink.buffers()) {
      if (wrapped.buffer && wrapped.buffer.length > 0) {
        chunks.push(wrapped.buffer);
      }
    }

    if (chunks.length === 0) {
      throw new Error('Could not extract any audio samples from this file.');
    }

    return mergeAudioBuffers(chunks);
  } finally {
    input.dispose();
  }
}

export async function decodeMediaAudio(file: Blob): Promise<AudioBuffer> {
  // Tier 1: Fast native Web Audio decode (MP3, WAV, M4A, desktop MP4)
  try {
    const arrayBuffer = await file.arrayBuffer();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    try {
      return await ctx.decodeAudioData(arrayBuffer.slice(0));
    } finally {
      await ctx.close();
    }
  } catch {
    // Tier 2: Mediabunny demuxer fallback (iPhone .MOV videos, WhatsApp .OPUS / .OGG voice notes)
    return decodeWithMediabunny(file);
  }
}

export function sliceAudioBuffer(
  buffer: AudioBuffer,
  startSec: number,
  endSec: number,
): AudioBuffer {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = Math.min(buffer.length, Math.floor(endSec * sampleRate));
  const length = Math.max(1, endSample - startSample);

  const output = new AudioBuffer({
    numberOfChannels: buffer.numberOfChannels,
    length,
    sampleRate,
  });

  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch);
    const dst = output.getChannelData(ch);
    dst.set(src.subarray(startSample, startSample + length));
  }

  return output;
}

export function concatAudioSegments(
  buffer: AudioBuffer,
  segments: TimeSegment[],
): AudioBuffer {
  const sampleRate = buffer.sampleRate;
  const ranges = segments
    .map((seg) => ({
      start: Math.max(0, Math.floor(seg.start * sampleRate)),
      end: Math.min(buffer.length, Math.floor(seg.end * sampleRate)),
    }))
    .filter((r) => r.end > r.start);

  const totalLength = Math.max(
    1,
    ranges.reduce((sum, r) => sum + (r.end - r.start), 0),
  );

  const output = new AudioBuffer({
    numberOfChannels: buffer.numberOfChannels,
    length: totalLength,
    sampleRate,
  });

  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch);
    const dst = output.getChannelData(ch);
    let offset = 0;
    for (const range of ranges) {
      dst.set(src.subarray(range.start, range.end), offset);
      offset += range.end - range.start;
    }
  }

  return output;
}

export function extractWaveformPeaks(buffer: AudioBuffer, barCount: number): number[] {
  const channel = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(channel.length / barCount));
  const peaks: number[] = new Array(barCount).fill(0);
  let maxPeak = 0.0001;

  for (let i = 0; i < barCount; i++) {
    const start = i * blockSize;
    const end = Math.min(channel.length, start + blockSize);
    let sumSq = 0;
    for (let j = start; j < end; j++) {
      sumSq += channel[j] * channel[j];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));
    peaks[i] = rms;
    if (rms > maxPeak) maxPeak = rms;
  }

  return peaks.map((v) => Math.min(1, v / maxPeak));
}

export function computeAudioBandLevels(
  buffer: AudioBuffer,
  timeSec: number,
  barCount: number,
): number[] {
  const channel = buffer.getChannelData(0);
  const sampleRate = buffer.sampleRate;
  const windowSize = Math.floor(sampleRate * 0.045); // 45ms window
  const center = Math.floor(timeSec * sampleRate);
  const start = Math.max(0, center - Math.floor(windowSize / 2));
  const end = Math.min(channel.length, start + windowSize);

  const levels: number[] = new Array(barCount).fill(0);
  const sliceLen = Math.max(1, end - start);
  const stride = Math.max(1, Math.floor(sliceLen / barCount));

  for (let b = 0; b < barCount; b++) {
    const bStart = start + b * stride;
    const bEnd = Math.min(end, bStart + stride);
    let energy = 0;
    for (let i = bStart; i < bEnd; i++) {
      energy += Math.abs(channel[i]);
    }
    const avg = energy / Math.max(1, bEnd - bStart);
    const shaped = Math.pow(Math.min(1, avg * 3.8), 0.72);
    const normPos = (b / Math.max(1, barCount - 1)) * 2 - 1;
    const envelope = 1 - 0.22 * normPos * normPos;
    levels[b] = Math.max(0.06, Math.min(1, shaped * envelope));
  }

  return levels;
}

export function detectSpeechSegments(
  buffer: AudioBuffer,
  options: {
    thresholdDb: number; // e.g. -35 dB
    minSilenceMs: number; // e.g. 450 ms
    paddingMs: number; // e.g. 120 ms
  },
): SilenceAnalysisResult {
  const { thresholdDb, minSilenceMs, paddingMs } = options;
  const channel = buffer.getChannelData(0);
  const sampleRate = buffer.sampleRate;
  const duration = buffer.duration;

  const frameMs = 20;
  const frameSamples = Math.max(1, Math.floor((sampleRate * frameMs) / 1000));
  const frameCount = Math.ceil(channel.length / frameSamples);
  const thresholdAmp = Math.pow(10, thresholdDb / 20);

  const isSilentFrame: boolean[] = new Array(frameCount).fill(false);

  for (let f = 0; f < frameCount; f++) {
    const start = f * frameSamples;
    const end = Math.min(channel.length, start + frameSamples);
    let sumSq = 0;
    for (let i = start; i < end; i++) {
      sumSq += channel[i] * channel[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));
    isSilentFrame[f] = rms < thresholdAmp;
  }

  const minSilenceFrames = Math.max(1, Math.ceil(minSilenceMs / frameMs));
  const rawSilences: TimeSegment[] = [];

  let runStart = -1;
  for (let f = 0; f <= frameCount; f++) {
    const silent = f < frameCount ? isSilentFrame[f] : false;
    if (silent && runStart === -1) {
      runStart = f;
    } else if (!silent && runStart !== -1) {
      const runLen = f - runStart;
      if (runLen >= minSilenceFrames) {
        const sStart = (runStart * frameMs) / 1000;
        const sEnd = Math.min(duration, (f * frameMs) / 1000);
        rawSilences.push({ start: sStart, end: sEnd });
      }
      runStart = -1;
    }
  }

  const padSec = paddingMs / 1000;
  const silenceSegments: TimeSegment[] = [];
  for (const seg of rawSilences) {
    const paddedStart = seg.start + padSec;
    const paddedEnd = seg.end - padSec;
    if (paddedEnd - paddedStart > 0.05) {
      silenceSegments.push({ start: paddedStart, end: paddedEnd });
    }
  }

  const keepSegments: TimeSegment[] = [];
  let cursor = 0;
  for (const silence of silenceSegments) {
    if (silence.start > cursor) {
      keepSegments.push({ start: cursor, end: silence.start });
    }
    cursor = silence.end;
  }
  if (cursor < duration) {
    keepSegments.push({ start: cursor, end: duration });
  }

  if (keepSegments.length === 0 && duration > 0) {
    keepSegments.push({ start: 0, end: duration });
  }

  const trimmedDuration = keepSegments.reduce((acc, s) => acc + (s.end - s.start), 0);

  return {
    keepSegments,
    silenceSegments,
    originalDuration: duration,
    trimmedDuration,
    savedSeconds: Math.max(0, duration - trimmedDuration),
  };
}