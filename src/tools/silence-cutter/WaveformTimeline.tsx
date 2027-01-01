import { useEffect, useRef, type MouseEvent } from 'react';
import type { TimeSegment } from '../../lib/media/audioEngine';

interface WaveformTimelineProps {
  peaks: number[];
  durationSec: number;
  currentTimeSec: number;
  silenceSegments: TimeSegment[];
  onSeek: (timeSec: number) => void;
}

export function WaveformTimeline({
  peaks,
  durationSec,
  currentTimeSec,
  silenceSegments,
  onSeek,
}: WaveformTimelineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 720;
    const cssH = canvas.clientHeight || 112;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Background track
    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, cssW, cssH);

    // Highlight detected silence regions in translucent red
    if (durationSec > 0) {
      for (const seg of silenceSegments) {
        const x1 = (seg.start / durationSec) * cssW;
        const x2 = (seg.end / durationSec) * cssW;
        const w = Math.max(1, x2 - x1);

        ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
        ctx.fillRect(x1, 0, w, cssH);

        ctx.fillStyle = '#EF4444';
        ctx.fillRect(x1, 0, w, 3);
      }
    }

    // Center hairline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cssH / 2);
    ctx.lineTo(cssW, cssH / 2);
    ctx.stroke();

    // Waveform bars
    const count = peaks.length;
    if (count > 0 && durationSec > 0) {
      const gap = 1.5;
      const barW = Math.max(1.5, (cssW - gap * (count - 1)) / count);
      const midY = cssH / 2;
      const maxH = cssH * 0.78;

      for (let i = 0; i < count; i++) {
        const t = ((i + 0.5) / count) * durationSec;
        const inSilence = silenceSegments.some((s) => t >= s.start && t <= s.end);
        const amp = Math.max(0.05, peaks[i]);
        const h = amp * maxH;
        const x = i * (barW + gap);

        ctx.fillStyle = inSilence ? 'rgba(239, 68, 68, 0.55)' : '#F4F4F6';
        ctx.fillRect(x, midY - h / 2, barW, h);
      }
    }

    // Playhead cursor
    if (durationSec > 0) {
      const px = Math.max(0, Math.min(cssW, (currentTimeSec / durationSec) * cssW));
      ctx.strokeStyle = '#FF4D00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, cssH);
      ctx.stroke();

      ctx.fillStyle = '#FF4D00';
      ctx.beginPath();
      ctx.arc(px, 7, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [peaks, durationSec, currentTimeSec, silenceSegments]);

  const handleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || durationSec <= 0) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * durationSec);
  };

  return (
    <div className="space-y-1.5">
      <div className="overflow-hidden rounded-xl border border-hairline bg-[#111114]">
        <canvas
          ref={canvasRef}
          onClick={handleClick}
          className="block h-28 w-full cursor-pointer"
        />
      </div>
      <div className="flex items-center justify-between font-mono text-[10px] text-ink-muted">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-[#F4F4F6]" /> Speech (Kept)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-danger" /> Dead Air (Cut)
          </span>
        </div>
        <span>CLICK WAVEFORM TO SEEK</span>
      </div>
    </div>
  );
}