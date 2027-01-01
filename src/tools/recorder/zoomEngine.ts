export interface ZoomCameraState {
  currentScale: number;
  targetScale: number;
  currentX: number; // normalized 0..1 focal point
  currentY: number;
  targetX: number;
  targetY: number;
  rippleX: number;
  rippleY: number;
  rippleAgeSec: number; // < 0 means inactive
}

export function createInitialZoomState(): ZoomCameraState {
  return {
    currentScale: 1,
    targetScale: 1,
    currentX: 0.5,
    currentY: 0.5,
    targetX: 0.5,
    targetY: 0.5,
    rippleX: 0.5,
    rippleY: 0.5,
    rippleAgeSec: -1,
  };
}

export function toggleZoomAtPoint(
  state: ZoomCameraState,
  normX: number,
  normY: number,
  zoomDepth: number,
): void {
  const clampedX = Math.max(0.05, Math.min(0.95, normX));
  const clampedY = Math.max(0.05, Math.min(0.95, normY));

  state.rippleX = clampedX;
  state.rippleY = clampedY;
  state.rippleAgeSec = 0;

  // If already zoomed in near this point, ease back out to 1x; otherwise zoom into clicked spot
  const dist = Math.hypot(state.targetX - clampedX, state.targetY - clampedY);
  if (state.targetScale > 1.05 && dist < 0.14) {
    state.targetScale = 1;
    state.targetX = 0.5;
    state.targetY = 0.5;
  } else {
    state.targetScale = zoomDepth;
    state.targetX = clampedX;
    state.targetY = clampedY;
  }
}

export function resetZoomCamera(state: ZoomCameraState): void {
  state.targetScale = 1;
  state.targetX = 0.5;
  state.targetY = 0.5;
}

export function stepZoomCamera(
  state: ZoomCameraState,
  dtSec: number,
  speed: number,
): void {
  const dt = Math.min(0.1, Math.max(0.001, dtSec));
  const alpha = 1 - Math.exp(-speed * dt);

  state.currentScale += (state.targetScale - state.currentScale) * alpha;
  state.currentX += (state.targetX - state.currentX) * alpha;
  state.currentY += (state.targetY - state.currentY) * alpha;

  if (Math.abs(state.currentScale - state.targetScale) < 0.0005) {
    state.currentScale = state.targetScale;
  }

  if (state.rippleAgeSec >= 0) {
    state.rippleAgeSec += dt;
    if (state.rippleAgeSec > 0.65) {
      state.rippleAgeSec = -1;
    }
  }
}