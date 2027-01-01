import type { BrowserCapabilities } from '../types/studio';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.0';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function detectBrowserCapabilities(): BrowserCapabilities {
  if (typeof window === 'undefined') {
    return {
      webCodecsVideo: false,
      webCodecsAudio: false,
      screenCapture: false,
      webAudio: false,
      crossOriginIsolated: false,
    };
  }

  return {
    webCodecsVideo: 'VideoEncoder' in window,
    webCodecsAudio: 'AudioEncoder' in window,
    screenCapture: Boolean(navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices),
    webAudio: 'AudioContext' in window || 'webkitAudioContext' in window,
    crossOriginIsolated: Boolean(window.crossOriginIsolated),
  };
}