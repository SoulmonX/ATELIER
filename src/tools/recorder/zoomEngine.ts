export interface ZoomKeyframe {
  id: string;
  startSec: number;
  durationSec: number;
  normX: number; // 0..1 focal point
  normY: number; // 0..1 focal point
  scale: number; // e.g., 1.9
}

export interface EvaluatedZoomState {
  scale: number;
  focusX: number;
  focusY: number;
  activeKeyframeId: string | null;
  rippleX: number;
  rippleY: number;
  rippleProgress: number; // -1 when inactive, 0..1 during ripple
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Deterministically evaluates the zoom camera at any timestamp `timeSec`.
 * Used identically by both the live preview and the MP4 exporter so they match 1:1.
 */
export function evaluateZoomAtTime(
  keyframes: ZoomKeyframe[],
  timeSec: number,
  transitionSec: number,
): EvaluatedZoomState {
  if (keyframes.length === 0) {
    return {
      scale: 1,
      focusX: 0.5,
      focusY: 0.5,
      activeKeyframeId: null,
      rippleX: 0.5,
      rippleY: 0.5,
      rippleProgress: -1,
    };
  }

  // Sort by start time; if two overlap, the one that started most recently wins
  const sorted = [...keyframes].sort((a, b) => a.startSec - b.startSec);
  let active: ZoomKeyframe | null = null;

  for (const kf of sorted) {
    if (timeSec >= kf.startSec && timeSec <= kf.startSec + kf.durationSec) {
      active = kf;
    }
  }

  if (!active) {
    return {
      scale: 1,
      focusX: 0.5,
      focusY: 0.5,
      activeKeyframeId: null,
      rippleX: 0.5,
      rippleY: 0.5,
      rippleProgress: -1,
    };
  }

  const elapsed = timeSec - active.startSec;
  const remaining = active.startSec + active.durationSec - timeSec;
  const easeDur = Math.min(transitionSec, active.durationSec * 0.35);

  let weight = 1;
  if (easeDur > 0.01) {
    if (elapsed < easeDur) {
      weight = easeInOutCubic(elapsed / easeDur);
    } else if (remaining < easeDur) {
      weight = easeInOutCubic(remaining / easeDur);
    }
  }

  const scale = 1 + (active.scale - 1) * weight;
  const focusX = 0.5 + (active.normX - 0.5) * weight;
  const focusY = 0.5 + (active.normY - 0.5) * weight;

  const rippleDuration = 0.65;
  const rippleProgress =
    elapsed >= 0 && elapsed <= rippleDuration ? elapsed / rippleDuration : -1;

  return {
    scale,
    focusX,
    focusY,
    activeKeyframeId: active.id,
    rippleX: active.normX,
    rippleY: active.normY,
    rippleProgress,
  };
}