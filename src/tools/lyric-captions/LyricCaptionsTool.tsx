import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  Download,
  Feather,
  Film,
  Image as ImageIcon,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { Dropzone } from '../../components/ui/Dropzone';
import { Button } from '../../components/ui/Button';
import { decodeMediaAudio } from '../../lib/media/audioEngine';
import { encodeCanvasAnimationToMp4 } from '../../lib/media/mp4Encoder';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { formatBytes, formatDuration } from '../../lib/utils';
import { LyricCaptionsInspector } from './LyricCaptionsInspector';
import { transcribeVideoToLyrics } from './aiTranscriber';
import {
  LYRIC_ASPECTS,
  LYRIC_FONTS,
  LYRIC_QUALITIES,
  LYRIC_THEMES,
  parseLyricsInput,
  renderLyricFrame,
  type LyricAnimationId,
  type LyricAspectId,
  type LyricFontId,
  type LyricLine,
  type LyricPhotoMotionId,
  type LyricQualityId,
  type LyricSourceMode,
  type LyricThemeId,
} from './lyricTypes';

const URL_SCOPE_VIDEO = 'tool-lyric-video';
const URL_SCOPE_IMAGE = 'tool-lyric-image';
const DEFAULT_PHOTO_DURATION = 12;

function computeBaseDimensions(videoW: number, videoH: number): { width: number; height: number } {
  const safeW = videoW || 1080;
  const safeH = videoH || 1920;
  const aspect = safeW / safeH;

  let w: number;
  let h: number;
  if (aspect >= 1) {
    h = 1080;
    w = Math.min(1920, Math.round(h * aspect));
  } else {
    w = 1080;
    h = Math.min(1920, Math.round(w / aspect));
  }

  return {
    width: Math.max(2, Math.floor(w / 2) * 2),
    height: Math.max(2, Math.floor(h / 2) * 2),
  };
}

function seekVideoElement(video: HTMLVideoElement, targetSec: number): Promise<void> {
  return new Promise((resolve) => {
    const clamped = Math.max(0, Math.min(video.duration || targetSec, targetSec));
    if (Math.abs(video.currentTime - clamped) < 0.005 && video.readyState >= 2) {
      resolve();
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', finish);
      resolve();
    };

    video.addEventListener('seeked', finish, { once: true });
    video.currentTime = clamped;
    window.setTimeout(finish, 300);
  });
}

const SAMPLE_LINES: LyricLine[] = [
  { id: 'sample-1', text: 'Golden hour fading slow', startSec: 0.2, endSec: 3.2 },
  { id: 'sample-2', text: 'Every moment feels like cinema', startSec: 3.3, endSec: 6.5 },
];

export function LyricCaptionsTool() {
  const {
    setTelemetry,
    registerExportAction,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  } = useStudioStore();

  // Source mode: Video OR Photo + Music
  const [sourceMode, setSourceMode] = useState<LyricSourceMode>('video');

  // Video mode state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoBaseDims, setVideoBaseDims] = useState({ width: 1080, height: 1920 });

  // Photo + Music mode state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [isDecodingAudio, setIsDecodingAudio] = useState(false);
  const [aspectId, setAspectId] = useState<LyricAspectId>('9:16');
  const [photoMotion, setPhotoMotion] = useState<LyricPhotoMotionId>('ken-burns-in');

  // Shared lyric & styling state
  const [lines, setLines] = useState<LyricLine[]>(SAMPLE_LINES);
  const [fontId, setFontId] = useState<LyricFontId>('great-vibes');
  const [animationId, setAnimationId] = useState<LyricAnimationId>('ink-fade');
  const [themeId, setThemeId] = useState<LyricThemeId>('pure-glow');
  const [fontSizePx, setFontSizePx] = useState(66);
  const [verticalPosPct, setVerticalPosPct] = useState(68);
  const [scrimOpacity, setScrimOpacity] = useState(0.24);
  const [qualityId, setQualityId] = useState<LyricQualityId>('1080p30');

  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeStatus, setTranscribeStatus] = useState('');

  // Tap-to-Sync state
  const [isSyncMode, setIsSyncMode] = useState(false);
  const [syncCursor, setSyncCursor] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  // Web Audio playback refs for Photo + Music mode
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioStartCtxTimeRef = useRef(0);
  const playheadRef = useRef(0);
  const isPlayingRef = useRef(false);
  const silentStartMsRef = useRef(0);
  const silentOffsetSecRef = useRef(0);

  const fontPreset = LYRIC_FONTS.find((f) => f.id === fontId) ?? LYRIC_FONTS[0];
  const themePreset = LYRIC_THEMES.find((t) => t.id === themeId) ?? LYRIC_THEMES[0];
  const qualitySpec = LYRIC_QUALITIES.find((q) => q.id === qualityId) ?? LYRIC_QUALITIES[0];
  const aspectSpec = LYRIC_ASPECTS.find((a) => a.id === aspectId) ?? LYRIC_ASPECTS[0];

  const baseWidth = sourceMode === 'video' ? videoBaseDims.width : aspectSpec.width;
  const baseHeight = sourceMode === 'video' ? videoBaseDims.height : aspectSpec.height;

  const effectiveDuration =
    sourceMode === 'video'
      ? videoDuration
      : audioBuffer
        ? audioBuffer.duration
        : DEFAULT_PHOTO_DURATION;

  const hasCanvasContent =
    sourceMode === 'video' ? Boolean(videoUrl) : Boolean(imageEl || audioBuffer);

  const exportWidth = baseWidth * qualitySpec.scale;
  const exportHeight = baseHeight * qualitySpec.scale;

  const previewScale = 0.55;
  const previewWidth = Math.round(baseWidth * previewScale);
  const previewHeight = Math.round(baseHeight * previewScale);

  const activeLine = lines.find((l) => playheadSec >= l.startSec && playheadSec <= l.endSec) ?? null;

  const renderStateRef = useRef({
    sourceMode,
    baseWidth,
    baseHeight,
    imageEl,
    photoMotion,
    effectiveDuration,
    lines,
    fontPreset,
    animationId,
    themePreset,
    fontSizePx,
    verticalPosPct,
    scrimOpacity,
    audioBuffer,
  });
  renderStateRef.current = {
    sourceMode,
    baseWidth,
    baseHeight,
    imageEl,
    photoMotion,
    effectiveDuration,
    lines,
    fontPreset,
    animationId,
    themePreset,
    fontSizePx,
    verticalPosPct,
    scrimOpacity,
    audioBuffer,
  };

  useEffect(() => {
    setTelemetry({
      resolution: `${exportWidth}×${exportHeight}`,
      aspect: sourceMode === 'video' ? `${lines.length} LINES` : `${aspectId} · ${lines.length} LINES`,
      detail: fontPreset.name.toUpperCase(),
    });
  }, [exportWidth, exportHeight, sourceMode, aspectId, lines.length, fontPreset.name, setTelemetry]);

  const stopPhotoMusicPlayback = useCallback(() => {
    if (audioSourceRef.current) {
      audioSourceRef.current.onended = null;
      try {
        audioSourceRef.current.stop();
      } catch {
        // already stopped
      }
      audioSourceRef.current.disconnect();
      audioSourceRef.current = null;
    }
    isPlayingRef.current = false;
    setIsPlaying(false);
  }, []);

  const stopAllPlayback = useCallback(() => {
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    stopPhotoMusicPlayback();
  }, [stopPhotoMusicPlayback]);

  useEffect(() => {
    return () => {
      exportAbortRef.current?.abort();
      stopAllPlayback();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      objectUrlRegistry.revokeScope(URL_SCOPE_VIDEO);
      objectUrlRegistry.revokeScope(URL_SCOPE_IMAGE);
    };
  }, [stopAllPlayback]);

  const startPhotoMusicFrom = useCallback(
    (offsetSec: number) => {
      stopPhotoMusicPlayback();
      const s = renderStateRef.current;
      const clampedOffset = Math.max(0, Math.min(s.effectiveDuration, offsetSec));
      playheadRef.current = clampedOffset;
      setPlayheadSec(clampedOffset);

      if (s.audioBuffer) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }

        const source = ctx.createBufferSource();
        source.buffer = s.audioBuffer;
        source.connect(ctx.destination);
        audioStartCtxTimeRef.current = ctx.currentTime - clampedOffset;
        source.onended = () => {
          if (audioSourceRef.current === source) {
            audioSourceRef.current = null;
            isPlayingRef.current = false;
            setIsPlaying(false);
            setIsSyncMode(false);
          }
        };
        source.start(0, clampedOffset);
        audioSourceRef.current = source;
      } else {
        silentStartMsRef.current = performance.now();
        silentOffsetSecRef.current = clampedOffset;
      }

      isPlayingRef.current = true;
      setIsPlaying(true);
    },
    [stopPhotoMusicPlayback],
  );

  const handleSourceModeChange = useCallback(
    (nextMode: LyricSourceMode) => {
      if (nextMode === sourceMode) return;
      stopAllPlayback();
      setIsSyncMode(false);
      playheadRef.current = 0;
      setPlayheadSec(0);
      setSourceMode(nextMode);
    },
    [sourceMode, stopAllPlayback],
  );

  const handleVideoFile = useCallback(
    (file: File) => {
      stopAllPlayback();
      objectUrlRegistry.revokeScope(URL_SCOPE_VIDEO);
      const url = objectUrlRegistry.create(file, URL_SCOPE_VIDEO);
      setSourceMode('video');
      setVideoFile(file);
      setVideoUrl(url);
      playheadRef.current = 0;
      setPlayheadSec(0);
      setIsSyncMode(false);
      setSyncCursor(0);
      pushToast(`Loaded ${file.name}`, 'success');
    },
    [stopAllPlayback, pushToast],
  );

  const handleClearVideo = useCallback(() => {
    stopAllPlayback();
    objectUrlRegistry.revokeScope(URL_SCOPE_VIDEO);
    setVideoFile(null);
    setVideoUrl(null);
    setVideoDuration(0);
    playheadRef.current = 0;
    setPlayheadSec(0);
    setIsSyncMode(false);
  }, [stopAllPlayback]);

  const handleImageFile = useCallback(
    (file: File) => {
      objectUrlRegistry.revokeScope(URL_SCOPE_IMAGE);
      const url = objectUrlRegistry.create(file, URL_SCOPE_IMAGE);
      const img = new Image();
      img.onload = () => {
        setImageFile(file);
        setImageEl(img);
        setSourceMode('photo-music');
        pushToast(`Loaded photo "${file.name}"`, 'success');
      };
      img.onerror = () => {
        objectUrlRegistry.revoke(url);
        pushToast(`Could not load photo ${file.name}`, 'error');
      };
      img.src = url;
    },
    [pushToast],
  );

  const handleClearImage = useCallback(() => {
    objectUrlRegistry.revokeScope(URL_SCOPE_IMAGE);
    setImageFile(null);
    setImageEl(null);
  }, []);

  const handleAudioFile = useCallback(
    async (file: File) => {
      stopAllPlayback();
      setIsDecodingAudio(true);
      try {
        const decoded = await decodeMediaAudio(file);
        setAudioFile(file);
        setAudioBuffer(decoded);
        setSourceMode('photo-music');
        playheadRef.current = 0;
        setPlayheadSec(0);
        setIsSyncMode(false);
        setSyncCursor(0);
        pushToast(`Loaded music "${file.name}" (${formatDuration(decoded.duration)})`, 'success');
      } catch (err) {
        pushToast(
          err instanceof Error ? err.message : `Could not decode audio "${file.name}"`,
          'error',
        );
      } finally {
        setIsDecodingAudio(false);
      }
    },
    [stopAllPlayback, pushToast],
  );

  const handleClearAudio = useCallback(() => {
    stopPhotoMusicPlayback();
    setAudioFile(null);
    setAudioBuffer(null);
    playheadRef.current = 0;
    setPlayheadSec(0);
    setIsSyncMode(false);
  }, [stopPhotoMusicPlayback]);

  // Global Ctrl+V / Cmd+V image paste support
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            const ext = item.type.split('/')[1] || 'png';
            const file = new File([blob], `pasted-photo.${ext}`, { type: item.type });
            handleImageFile(file);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleImageFile]);

  const handlePasteImageButton = useCallback(async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.read) {
        pushToast('Press Ctrl+V (or Cmd+V) anywhere to paste an image', 'info');
        return;
      }
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find((t) => t.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const ext = imageType.split('/')[1] || 'png';
          const file = new File([blob], `pasted-photo.${ext}`, { type: imageType });
          handleImageFile(file);
          return;
        }
      }
      pushToast('No image found in clipboard — copy a photo first or press Ctrl+V', 'warning');
    } catch {
      pushToast('Press Ctrl+V (or Cmd+V) anywhere to paste your copied image', 'info');
    }
  }, [handleImageFile, pushToast]);

  // Continuous 60fps preview loop (supports both Video & Photo+Music)
  useEffect(() => {
    if (!hasCanvasContent) return;
    let rafId = 0;
    let lastUiSyncMs = 0;

    const tick = (nowMs: number) => {
      rafId = window.requestAnimationFrame(tick);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const s = renderStateRef.current;
      let t = playheadRef.current;

      if (s.sourceMode === 'video') {
        const video = videoRef.current;
        if (!video) return;
        t = video.currentTime || 0;
        playheadRef.current = t;

        renderLyricFrame(ctx, {
          width: s.baseWidth,
          height: s.baseHeight,
          scale: previewScale,
          videoEl: video,
          lines: s.lines,
          timeSec: t,
          font: s.fontPreset,
          animation: s.animationId,
          theme: s.themePreset,
          fontSizePx: s.fontSizePx,
          verticalPosPct: s.verticalPosPct,
          scrimOpacity: s.scrimOpacity,
        });

        if (!video.paused && nowMs - lastUiSyncMs > 55) {
          lastUiSyncMs = nowMs;
          setPlayheadSec(t);
        }
      } else {
        if (isPlayingRef.current) {
          if (s.audioBuffer && audioCtxRef.current && audioSourceRef.current) {
            t = Math.max(0, audioCtxRef.current.currentTime - audioStartCtxTimeRef.current);
          } else {
            t = silentOffsetSecRef.current + (nowMs - silentStartMsRef.current) / 1000;
          }

          if (t >= s.effectiveDuration) {
            t = s.effectiveDuration;
            stopPhotoMusicPlayback();
            setIsSyncMode(false);
          }
          playheadRef.current = t;

          if (nowMs - lastUiSyncMs > 55) {
            lastUiSyncMs = nowMs;
            setPlayheadSec(t);
          }
        }

        renderLyricFrame(ctx, {
          width: s.baseWidth,
          height: s.baseHeight,
          scale: previewScale,
          videoEl: null,
          imageEl: s.imageEl,
          photoMotion: s.photoMotion,
          totalDurationSec: s.effectiveDuration,
          lines: s.lines,
          timeSec: t,
          font: s.fontPreset,
          animation: s.animationId,
          theme: s.themePreset,
          fontSizePx: s.fontSizePx,
          verticalPosPct: s.verticalPosPct,
          scrimOpacity: s.scrimOpacity,
        });
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasCanvasContent, previewWidth, previewHeight, stopPhotoMusicPlayback]);

  const handleTogglePlay = useCallback(() => {
    if (sourceMode === 'video') {
      const video = videoRef.current;
      if (!video) return;
      if (video.paused) {
        if (video.duration && video.currentTime >= video.duration - 0.08) {
          video.currentTime = 0;
        }
        void video.play().catch(() => {});
        setIsPlaying(true);
      } else {
        video.pause();
        setIsPlaying(false);
      }
    } else {
      if (isPlayingRef.current) {
        stopPhotoMusicPlayback();
      } else {
        const startAt = playheadRef.current >= effectiveDuration - 0.08 ? 0 : playheadRef.current;
        startPhotoMusicFrom(startAt);
      }
    }
  }, [sourceMode, effectiveDuration, stopPhotoMusicPlayback, startPhotoMusicFrom]);

  const handleSeek = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, Math.min(effectiveDuration || sec, sec));
      playheadRef.current = clamped;
      setPlayheadSec(clamped);

      if (sourceMode === 'video') {
        const video = videoRef.current;
        if (video) {
          video.currentTime = clamped;
        }
      } else if (isPlayingRef.current) {
        startPhotoMusicFrom(clamped);
      }
    },
    [sourceMode, effectiveDuration, startPhotoMusicFrom],
  );

  const handleApplyPastedLyrics = useCallback(
    (raw: string) => {
      const parsed = parseLyricsInput(raw, effectiveDuration || 15);
      if (parsed.length === 0) return;
      setLines(parsed);
      setIsSyncMode(false);
      setSyncCursor(0);
      pushToast(`Loaded ${parsed.length} lyric lines — use Tap-to-Sync to match the beat!`, 'success');
    },
    [effectiveDuration, pushToast],
  );

  const handleAiTranscribe = useCallback(async () => {
    const mediaFile = sourceMode === 'video' ? videoFile : audioFile;
    if (!mediaFile || isTranscribing) return;
    setIsTranscribing(true);
    setTranscribeStatus('Starting local AI transcription…');
    try {
      const result = await transcribeVideoToLyrics(mediaFile, (msg) => setTranscribeStatus(msg));
      if (result.length === 0) {
        pushToast('No clear speech detected — try pasting lyrics + Tap-to-Sync!', 'warning');
      } else {
        setLines(result);
        pushToast(`AI generated ${result.length} timed lyric lines!`, 'success');
      }
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : 'AI transcription failed — paste lyrics instead',
        'error',
      );
    } finally {
      setIsTranscribing(false);
      setTranscribeStatus('');
    }
  }, [sourceMode, videoFile, audioFile, isTranscribing, pushToast]);

  // Tap-to-Sync to the beat
  const handleStartTapSync = useCallback(() => {
    if (lines.length === 0) return;
    setIsSyncMode(true);
    setSyncCursor(0);
    playheadRef.current = 0;
    setPlayheadSec(0);

    if (sourceMode === 'video') {
      if (!videoRef.current) return;
      videoRef.current.currentTime = 0;
      void videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else {
      startPhotoMusicFrom(0);
    }
    pushToast('Tap "Stamp Line" (or press Space) right when each lyric starts!', 'info');
  }, [lines.length, sourceMode, startPhotoMusicFrom, pushToast]);

  const handleStampNextLine = useCallback(() => {
    if (!isSyncMode) return;
    const currentT =
      sourceMode === 'video'
        ? videoRef.current?.currentTime ?? playheadRef.current
        : playheadRef.current;
    const nowSec = Number(currentT.toFixed(2));
    const idx = syncCursor;

    setLines((prev) => {
      const next = [...prev];
      if (idx > 0 && next[idx - 1]) {
        next[idx - 1] = {
          ...next[idx - 1],
          endSec: Math.max(next[idx - 1].startSec + 0.3, Number((nowSec - 0.04).toFixed(2))),
        };
      }
      if (next[idx]) {
        const defaultEnd = Math.min(
          effectiveDuration || nowSec + 4,
          Number((nowSec + 3.5).toFixed(2)),
        );
        next[idx] = {
          ...next[idx],
          startSec: nowSec,
          endSec: Math.max(nowSec + 0.4, defaultEnd),
        };
      }
      return next;
    });

    if (idx + 1 >= lines.length) {
      setIsSyncMode(false);
      setSyncCursor(0);
      pushToast('All lines synced to the beat!', 'success');
    } else {
      setSyncCursor(idx + 1);
    }
  }, [isSyncMode, sourceMode, syncCursor, lines.length, effectiveDuration, pushToast]);

  // Spacebar shortcut while in Tap-to-Sync mode
  useEffect(() => {
    if (!isSyncMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        handleStampNextLine();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSyncMode, handleStampNextLine]);

  // Export MP4 (handles both Video Mode & Photo + Music Mode)
  const handleExportMp4 = useCallback(async () => {
    if (!hasCanvasContent || effectiveDuration <= 0) return;

    const controller = new AbortController();
    exportAbortRef.current = controller;
    stopAllPlayback();
    setIsSyncMode(false);

    startExport(
      `Exporting ${qualitySpec.label} Lyric Reel`,
      'Preparing calligraphy fonts & audio…',
      () => controller.abort(),
    );

    try {
      await document.fonts.ready;

      const offscreen = document.createElement('canvas');
      offscreen.width = exportWidth;
      offscreen.height = exportHeight;

      let mp4Blob: Blob;
      let baseName = 'atelier-lyric-reel';

      if (sourceMode === 'video' && videoUrl && videoFile) {
        baseName = videoFile.name.replace(/\.[^.]+$/, '');
        let decodedAudio: AudioBuffer | null = null;
        try {
          updateExport(4, 'Decoding original audio track…');
          decodedAudio = await decodeMediaAudio(videoFile);
        } catch {
          decodedAudio = null;
        }

        const exportVideo = document.createElement('video');
        exportVideo.muted = true;
        exportVideo.playsInline = true;
        exportVideo.preload = 'auto';
        exportVideo.src = videoUrl;

        await new Promise<void>((resolve, reject) => {
          exportVideo.onloadeddata = () => resolve();
          exportVideo.onerror = () => reject(new Error('Could not load video for export'));
        });

        mp4Blob = await encodeCanvasAnimationToMp4({
          canvas: offscreen,
          fps: qualitySpec.fps,
          durationSec: videoDuration,
          bitrate: qualitySpec.bitrate,
          audioBuffer: decodedAudio,
          signal: controller.signal,
          onProgress: (pct, stage) => updateExport(pct, stage),
          renderFrame: async (ctx, timeSec) => {
            await seekVideoElement(exportVideo, timeSec);
            renderLyricFrame(ctx, {
              width: baseWidth,
              height: baseHeight,
              scale: qualitySpec.scale,
              videoEl: exportVideo,
              lines,
              timeSec,
              font: fontPreset,
              animation: animationId,
              theme: themePreset,
              fontSizePx,
              verticalPosPct,
              scrimOpacity,
            });
          },
        });
      } else {
        baseName = (audioFile?.name || imageFile?.name || 'photo-lyric-reel').replace(/\.[^.]+$/, '');
        mp4Blob = await encodeCanvasAnimationToMp4({
          canvas: offscreen,
          fps: qualitySpec.fps,
          durationSec: effectiveDuration,
          bitrate: qualitySpec.bitrate,
          audioBuffer,
          signal: controller.signal,
          onProgress: (pct, stage) => updateExport(pct, stage),
          renderFrame: (ctx, timeSec) => {
            renderLyricFrame(ctx, {
              width: baseWidth,
              height: baseHeight,
              scale: qualitySpec.scale,
              videoEl: null,
              imageEl,
              photoMotion,
              totalDurationSec: effectiveDuration,
              lines,
              timeSec,
              font: fontPreset,
              animation: animationId,
              theme: themePreset,
              fontSizePx,
              verticalPosPct,
              scrimOpacity,
            });
          },
        });
      }

      const filename = `${baseName}-lyrics-${qualitySpec.scale === 2 ? '4k' : '1080p'}.mp4`;
      triggerBlobDownload(mp4Blob, filename);
      completeExport(`Saved ${filename} (${formatBytes(mp4Blob.size)})`);
      pushToast(`Exported Lyric Reel MP4 (${formatBytes(mp4Blob.size)})`, 'success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        pushToast('Export cancelled', 'warning');
      } else {
        failExport(err instanceof Error ? err.message : 'Lyric video export failed');
      }
    } finally {
      exportAbortRef.current = null;
    }
  }, [
    hasCanvasContent,
    effectiveDuration,
    sourceMode,
    videoUrl,
    videoFile,
    videoDuration,
    imageFile,
    imageEl,
    photoMotion,
    audioFile,
    audioBuffer,
    exportWidth,
    exportHeight,
    baseWidth,
    baseHeight,
    qualitySpec,
    lines,
    fontPreset,
    animationId,
    themePreset,
    fontSizePx,
    verticalPosPct,
    scrimOpacity,
    stopAllPlayback,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  ]);

  useEffect(() => {
    registerExportAction({
      label: 'Export Lyric MP4',
      disabled: !hasCanvasContent || effectiveDuration <= 0,
      action: hasCanvasContent ? () => void handleExportMp4() : null,
    });
  }, [hasCanvasContent, effectiveDuration, handleExportMp4, registerExportAction]);

  return (
    <>
      {videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          playsInline
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (Number.isFinite(v.duration) && v.duration > 0) {
              setVideoDuration(v.duration);
            }
            setVideoBaseDims(computeBaseDimensions(v.videoWidth, v.videoHeight));
          }}
          onEnded={() => {
            setIsPlaying(false);
            setIsSyncMode(false);
          }}
          className="hidden"
        />
      )}

      <div className="relative flex min-w-0 flex-1 flex-col items-center justify-center overflow-hidden p-3 pb-20 sm:p-5 sm:pb-24">
        {!hasCanvasContent ? (
          <div className="w-full max-w-xl space-y-5">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-elevated text-accent">
                <Feather className="h-5 w-5" />
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
                Instagram Calligraphy &amp; Song Lyrics
              </span>
              <h1 className="mt-1 font-serif text-4xl text-ink">Trendy Lyric Subtitles</h1>
              <p className="mt-1.5 text-xs text-ink-secondary">
                Use a video clip or pair any photo with a music track, sync lyrics on the beat,
                and export in glowing calligraphy fonts — up to 4K MP4.
              </p>

              {/* Quick Mode Toggle */}
              <div className="mx-auto mt-4 inline-flex items-center gap-1 rounded-xl border border-hairline bg-surface p-1">
                <button
                  type="button"
                  onClick={() => handleSourceModeChange('video')}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    sourceMode === 'video'
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  Video Clip
                </button>
                <button
                  type="button"
                  onClick={() => handleSourceModeChange('photo-music')}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    sourceMode === 'photo-music'
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Photo + Music
                </button>
              </div>
            </div>

            {sourceMode === 'video' ? (
              <Dropzone
                accept="video/*,.mov,.mp4,.webm"
                title="Drop your Reel or video clip"
                subtitle="MP4, MOV, WEBM · Original audio preserved · Or press Ctrl+V to paste a photo"
                onFiles={(files) => files[0] && handleVideoFile(files[0])}
              />
            ) : (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Dropzone
                    accept="image/*"
                    title="Drop photo or Ctrl+V"
                    subtitle="JPG, PNG, WEBP · Paste from clipboard"
                    onFiles={(files) => files[0] && handleImageFile(files[0])}
                  />
                  <Dropzone
                    accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg,.opus,.oga,video/*,.mov,.mp4,.webm"
                    title="Drop music clip"
                    subtitle="MP3, M4A, WAV, OPUS, or MOV/MP4"
                    onFiles={(files) => files[0] && void handleAudioFile(files[0])}
                  />
                </div>
                <div className="flex justify-center">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handlePasteImageButton()}
                    icon={<ClipboardPaste className="h-3.5 w-3.5" />}
                  >
                    Paste Photo from Clipboard
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex h-full w-full max-w-5xl flex-col items-center justify-center gap-3">
            {/* Live Calligraphy Preview Canvas */}
            <div className="relative flex min-h-0 flex-1 w-full items-center justify-center">
              <canvas
                ref={canvasRef}
                width={previewWidth}
                height={previewHeight}
                onClick={handleTogglePlay}
                className="max-h-[60dvh] max-w-full cursor-pointer rounded-2xl border border-hairline-strong shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
              />
            </div>

            {/* Active Tap-to-Sync Banner */}
            {isSyncMode && lines[syncCursor] && (
              <div className="flex w-full max-w-2xl items-center justify-between gap-3 rounded-2xl border border-accent bg-accent/15 px-3.5 py-2.5 shadow-lg">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                    Next Line ({syncCursor + 1}/{lines.length}) · Press Space or Tap
                  </p>
                  <p className="truncate text-sm font-medium text-ink">
                    “{lines[syncCursor].text}”
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleStampNextLine}
                    icon={<Check className="h-3.5 w-3.5" />}
                  >
                    Stamp Line
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsSyncMode(false)}
                  >
                    Done
                  </Button>
                </div>
              </div>
            )}

            {/* Playback & Timeline Bar */}
            <div className="w-full max-w-2xl shrink-0 rounded-2xl border border-hairline bg-surface/95 p-2.5 shadow-lg">
              <div className="flex items-center gap-2.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleTogglePlay}
                  icon={isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                />

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSeek(0)}
                  icon={<RotateCcw className="h-3.5 w-3.5" />}
                />

                <span className="shrink-0 font-mono text-[11px] text-ink-secondary">
                  {formatDuration(playheadSec)} / {formatDuration(effectiveDuration)}
                </span>

                {/* Scrubber with lyric blocks */}
                <div
                  onClick={(e) => {
                    if (!effectiveDuration) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    handleSeek(ratio * effectiveDuration);
                  }}
                  className="relative h-7 flex-1 cursor-pointer overflow-hidden rounded-lg border border-hairline bg-canvas"
                >
                  {effectiveDuration > 0 &&
                    lines.map((line) => {
                      const leftPct = (line.startSec / effectiveDuration) * 100;
                      const widthPct = Math.max(
                        1.5,
                        ((line.endSec - line.startSec) / effectiveDuration) * 100,
                      );
                      const isCurrent = activeLine?.id === line.id;
                      return (
                        <div
                          key={line.id}
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          className={`absolute inset-y-1 rounded-sm ${
                            isCurrent ? 'bg-accent' : 'bg-accent/35'
                          }`}
                        />
                      );
                    })}

                  {effectiveDuration > 0 && (
                    <div
                      style={{ left: `${Math.min(100, (playheadSec / effectiveDuration) * 100)}%` }}
                      className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                    />
                  )}
                </div>

                <Button
                  variant={isSyncMode ? 'primary' : 'secondary'}
                  size="sm"
                  disabled={lines.length === 0}
                  onClick={isSyncMode ? () => setIsSyncMode(false) : handleStartTapSync}
                  icon={<Timer className="h-3.5 w-3.5" />}
                >
                  <span className="hidden sm:inline">{isSyncMode ? 'Syncing' : 'Tap-to-Sync'}</span>
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleExportMp4()}
                  className="hidden shrink-0 sm:inline-flex"
                  icon={<Download className="h-3.5 w-3.5" />}
                >
                  Export
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <InspectorPanel title="Lyric Subtitles">
        <LyricCaptionsInspector
          sourceMode={sourceMode}
          videoName={videoFile?.name ?? null}
          videoDuration={videoDuration}
          imageName={imageFile?.name ?? null}
          audioName={audioFile?.name ?? null}
          audioDuration={audioBuffer?.duration ?? 0}
          isDecodingAudio={isDecodingAudio}
          aspectId={aspectId}
          photoMotion={photoMotion}
          lines={lines}
          activeLineId={activeLine?.id ?? null}
          isTranscribing={isTranscribing}
          transcribeStatus={transcribeStatus}
          fontId={fontId}
          animationId={animationId}
          themeId={themeId}
          fontSizePx={fontSizePx}
          verticalPosPct={verticalPosPct}
          scrimOpacity={scrimOpacity}
          qualityId={qualityId}
          onSourceModeChange={handleSourceModeChange}
          onVideoFile={handleVideoFile}
          onClearVideo={handleClearVideo}
          onImageFile={handleImageFile}
          onPasteImageButton={() => void handlePasteImageButton()}
          onClearImage={handleClearImage}
          onAudioFile={(file) => void handleAudioFile(file)}
          onClearAudio={handleClearAudio}
          onAspectChange={setAspectId}
          onPhotoMotionChange={setPhotoMotion}
          onApplyPastedLyrics={handleApplyPastedLyrics}
          onAiTranscribe={() => void handleAiTranscribe()}
          onSelectLine={(line) => handleSeek(line.startSec + 0.05)}
          onUpdateLine={(id, patch) =>
            setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)))
          }
          onDeleteLine={(id) => setLines((prev) => prev.filter((l) => l.id !== id))}
          onAddLineAtPlayhead={() => {
            const start = Number(playheadSec.toFixed(2));
            const end = Number(Math.min(effectiveDuration || start + 3, start + 3).toFixed(2));
            const added: LyricLine = {
              id: `ly-${Date.now()}`,
              text: 'New lyric line',
              startSec: start,
              endSec: Math.max(start + 0.5, end),
            };
            setLines((prev) => [...prev, added].sort((a, b) => a.startSec - b.startSec));
          }}
          onClearLines={() => {
            setLines([]);
            setIsSyncMode(false);
          }}
          onFontChange={setFontId}
          onAnimationChange={setAnimationId}
          onThemeChange={setThemeId}
          onFontSizeChange={setFontSizePx}
          onVerticalPosChange={setVerticalPosPct}
          onScrimOpacityChange={setScrimOpacity}
          onQualityChange={setQualityId}
        />
      </InspectorPanel>
    </>
  );
}