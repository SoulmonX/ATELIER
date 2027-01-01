import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  Quality,
} from 'mediabunny';

export interface EncodeCanvasAnimationOptions {
  canvas: HTMLCanvasElement;
  fps: number;
  durationSec: number;
  bitrate?: number;
  audioBuffer?: AudioBuffer | null;
  renderFrame: (
    ctx: CanvasRenderingContext2D,
    timeSec: number,
    frameIndex: number,
    totalFrames: number,
  ) => Promise<void> | void;
  onProgress?: (percent: number, stage: string) => void;
  signal?: AbortSignal;
}

async function pickSupportedAudioCodec(): Promise<'aac' | 'opus'> {
  if (typeof AudioEncoder === 'undefined') return 'aac';
  try {
    const aacCheck = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 128_000,
    });
    if (aacCheck.supported) return 'aac';
  } catch {
    // Fall through to opus check
  }
  return 'opus';
}

export async function encodeCanvasAnimationToMp4(
  options: EncodeCanvasAnimationOptions,
): Promise<Blob> {
  const {
    canvas,
    fps,
    durationSec,
    bitrate = 8_000_000,
    audioBuffer = null,
    renderFrame,
    onProgress,
    signal,
  } = options;

  if (typeof VideoEncoder === 'undefined') {
    throw new Error(
      'WebCodecs VideoEncoder is not available in this browser. Please use Chrome, Edge, or Arc.',
    );
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for encoding.');
  }

  const totalFrames = Math.max(1, Math.ceil(durationSec * fps));
  const frameDuration = 1 / fps;

  onProgress?.(2, 'Initializing local MP4 encoder…');

  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });

  const videoSource = new CanvasSource(canvas, {
    codec: 'avc',
    quality: new Quality({ bitrate }),
  });

  output.addVideoTrack(videoSource, { frameRate: fps });

  let audioSource: AudioBufferSource | null = null;
  if (audioBuffer) {
    const audioCodec = await pickSupportedAudioCodec();
    audioSource = new AudioBufferSource({
      codec: audioCodec,
      quality: new Quality({ bitrate: 128_000 }),
    });
    output.addAudioTrack(audioSource);
  }

  await output.start();

  try {
    if (audioSource && audioBuffer) {
      onProgress?.(6, 'Encoding audio track…');
      await audioSource.add(audioBuffer);
      audioSource.close();
    }

    for (let i = 0; i < totalFrames; i++) {
      if (signal?.aborted) {
        await output.cancel();
        throw new DOMException('Export cancelled by user', 'AbortError');
      }

      const timestampSec = i * frameDuration;
      await renderFrame(ctx, timestampSec, i, totalFrames);
      await videoSource.add(timestampSec, frameDuration);

      const pct = 8 + Math.round(((i + 1) / totalFrames) * 86);
      onProgress?.(pct, `Encoding frame ${i + 1} / ${totalFrames}…`);
    }

    videoSource.close();
    onProgress?.(96, 'Finalizing MP4 container…');
    await output.finalize();

    const buffer = target.buffer;
    if (!buffer) {
      throw new Error('MP4 encoder produced an empty buffer.');
    }

    onProgress?.(100, 'MP4 ready');
    return new Blob([buffer], { type: 'video/mp4' });
  } catch (err) {
    if (!(err instanceof DOMException && err.name === 'AbortError')) {
      try {
        await output.cancel();
      } catch {
        // Ignore secondary cancel error
      }
    }
    throw err;
  }
}

export interface RealtimeCanvasRecorder {
  start: () => Promise<void>;
  captureFrame: (timestampSec: number, durationSec: number) => Promise<void>;
  stop: () => Promise<Blob>;
  cancel: () => Promise<void>;
}

export function createRealtimeCanvasRecorder(
  canvas: HTMLCanvasElement,
  options: { fps?: number; bitrate?: number } = {},
): RealtimeCanvasRecorder {
  const fps = options.fps ?? 30;
  const bitrate = options.bitrate ?? 8_000_000;

  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });

  const videoSource = new CanvasSource(canvas, {
    codec: 'avc',
    quality: new Quality({ bitrate }),
  });

  output.addVideoTrack(videoSource, { frameRate: fps });

  let started = false;
  let closed = false;

  return {
    async start() {
      if (started) return;
      started = true;
      await output.start();
    },
    async captureFrame(timestampSec: number, durationSec: number) {
      if (!started || closed) return;
      await videoSource.add(timestampSec, durationSec);
    },
    async stop() {
      if (closed) {
        throw new Error('Recorder already stopped.');
      }
      closed = true;
      videoSource.close();
      await output.finalize();
      const buffer = target.buffer;
      if (!buffer) {
        throw new Error('Recorded MP4 buffer is empty.');
      }
      return new Blob([buffer], { type: 'video/mp4' });
    },
    async cancel() {
      if (closed) return;
      closed = true;
      await output.cancel();
    },
  };
}