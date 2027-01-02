import { decodeMediaAudio } from '../../lib/media/audioEngine';
import type { LyricLine } from './lyricTypes';

type WhisperChunk = {
  text: string;
  timestamp: [number, number | null];
};

type WhisperOutput = {
  text?: string;
  chunks?: WhisperChunk[];
};

type AsrPipeline = (
  audio: Float32Array,
  options?: Record<string, unknown>,
) => Promise<WhisperOutput>;

let cachedPipeline: AsrPipeline | null = null;

async function resampleTo16kMono(buffer: AudioBuffer): Promise<Float32Array> {
  const targetRate = 16000;
  const targetLength = Math.max(1, Math.ceil(buffer.duration * targetRate));
  const offline = new OfflineAudioContext(1, targetLength, targetRate);
  const source = offline.createBufferSource();
  source.buffer = buffer;
  source.connect(offline.destination);
  source.start(0);
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}

export async function transcribeVideoToLyrics(
  file: Blob,
  onStatus?: (message: string) => void,
): Promise<LyricLine[]> {
  onStatus?.('Extracting audio track locally…');
  const decoded = await decodeMediaAudio(file);
  const mono16k = await resampleTo16kMono(decoded);

  if (!cachedPipeline) {
    onStatus?.('Loading local Whisper AI model (first run downloads ~40 MB)…');
    const transformers = await import('@huggingface/transformers');
    transformers.env.allowLocalModels = false;

    const pipe = await transformers.pipeline(
      'automatic-speech-recognition',
      'Xenova/whisper-tiny',
      {
        dtype: 'q8',
        progress_callback: (info: { status?: string; progress?: number }) => {
          if (info.status === 'progress' && typeof info.progress === 'number') {
            onStatus?.(`Downloading Whisper AI… ${Math.round(info.progress)}%`);
          }
        },
      },
    );
    cachedPipeline = pipe as unknown as AsrPipeline;
  }

  onStatus?.('Transcribing speech to timed captions…');
  const result = await cachedPipeline(mono16k, {
    return_timestamps: true,
    chunk_length_s: 30,
    stride_length_s: 5,
  });

  const chunks = result.chunks ?? [];
  if (chunks.length > 0) {
    return chunks
      .map((chunk, idx) => {
        const startSec = Math.max(0, chunk.timestamp[0] ?? 0);
        const endSec = Math.max(
          startSec + 0.4,
          chunk.timestamp[1] ?? Math.min(decoded.duration, startSec + 3),
        );
        return {
          id: `ai-${Date.now()}-${idx}`,
          text: chunk.text.trim(),
          startSec: Number(startSec.toFixed(2)),
          endSec: Number(endSec.toFixed(2)),
        };
      })
      .filter((line) => line.text.length > 0);
  }

  const fallbackText = (result.text ?? '').trim();
  if (!fallbackText) return [];

  return [
    {
      id: `ai-${Date.now()}-0`,
      text: fallbackText,
      startSec: 0,
      endSec: Number(decoded.duration.toFixed(2)),
    },
  ];
}