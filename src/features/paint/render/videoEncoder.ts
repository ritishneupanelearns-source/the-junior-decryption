import type { SceneSnapshot } from '../logic/paintTypes';
import { computeTimelineSchedule, evaluateSceneAt } from '../logic/timelineEvaluator';
import { DEFAULT_ARTBOARD } from '../logic/viewport';
import { getCachedImage } from './assetStore';
import { renderPaintScene } from './canvasRenderer';

export interface VideoFormatOption {
  id: 'webm' | 'mp4';
  label: string;
  mimeType: string;
  extension: string;
}

const WEBM_CANDIDATES = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

const MP4_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4;codecs=h264',
  'video/mp4',
];

export function getSupportedVideoFormats(): VideoFormatOption[] {
  if (typeof MediaRecorder === 'undefined') return [];

  const options: VideoFormatOption[] = [];
  const webmMime = WEBM_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m));
  if (webmMime) {
    options.push({
      id: 'webm',
      label: 'WebM Video (.webm)',
      mimeType: webmMime,
      extension: 'webm',
    });
  } else {
    options.push({
      id: 'webm',
      label: 'WebM Video (.webm)',
      mimeType: 'video/webm',
      extension: 'webm',
    });
  }

  const mp4Mime = MP4_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m));
  if (mp4Mime) {
    options.push({
      id: 'mp4',
      label: 'MP4 Video (.mp4)',
      mimeType: mp4Mime,
      extension: 'mp4',
    });
  }
  return options;
}

async function preloadSceneImages(scene: SceneSnapshot): Promise<void> {
  const urls: string[] = [];
  for (const obj of Object.values(scene.objectsById)) {
    if (!obj) continue;
    if (obj.type === 'image' || obj.type === 'fill-region') {
      urls.push(obj.dataUrl);
    } else if (obj.type === 'icon') {
      const fillAttr = obj.style.fill ?? 'none';
      const tinted = obj.svgMarkup
        .replace(/stroke="currentColor"/g, `stroke="${obj.style.stroke}"`)
        .replace(/fill="none"/g, `fill="${fillAttr}"`);
      urls.push(`data:image/svg+xml;utf8,${encodeURIComponent(tinted)}`);
    }
  }
  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const el = getCachedImage(url, () => resolve());
          if (!el || el.complete) resolve();
        }),
    ),
  );
}

export interface ExportVideoParams {
  scene: SceneSnapshot;
  mimeType: string;
  onClickPauseMs: number;
  signal: AbortSignal;
  onProgress: (percent: number) => void;
}

/**
 * Simple browser-native video export using offscreen Canvas + captureStream + MediaRecorder.
 * Advances "On click" cues automatically after `onClickPauseMs`.
 */
export async function recordSceneVideo({
  scene,
  mimeType,
  onClickPauseMs,
  signal,
  onProgress,
}: ExportVideoParams): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('This browser does not support video recording.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = DEFAULT_ARTBOARD.width;
  canvas.height = DEFAULT_ARTBOARD.height;

  if (typeof canvas.captureStream !== 'function') {
    throw new Error('This browser does not support Canvas video streaming.');
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize export drawing surface.');
  }

  await preloadSceneImages(scene);
  if (signal.aborted) {
    throw new Error('Video export was cancelled.');
  }

  const schedule = computeTimelineSchedule(scene.animations, onClickPauseMs);
  const durationMs = Math.max(1200, schedule.totalDurationMs + 500);
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const renderAt = (elapsedMs: number) => {
    const evalRes = evaluateSceneAt(scene, elapsedMs, onClickPauseMs);
    ctx.fillStyle = '#f5f0ff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    renderPaintScene(ctx, canvas.width, canvas.height, scene, {
      viewport: { zoom: 1, panX: 0, panY: 0 },
      transformOverrides: evalRes.overrides,
      glowById: evalRes.glowById,
      imageLookup: (url) => getCachedImage(url),
    });
  };

  // Paint frame 0 before starting recorder so the opening frame is crisp
  renderAt(0);

  return new Promise<Blob>((resolve, reject) => {
    let rafId: number | null = null;

    const cleanup = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      for (const track of stream.getTracks()) {
        track.stop();
      }
    };

    const onAbort = () => {
      cleanup();
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      reject(new Error('Video export was cancelled.'));
    };

    signal.addEventListener('abort', onAbort, { once: true });

    recorder.onerror = () => {
      cleanup();
      signal.removeEventListener('abort', onAbort);
      reject(new Error('Recording failed while encoding video.'));
    };

    recorder.onstop = () => {
      cleanup();
      signal.removeEventListener('abort', onAbort);
      if (signal.aborted) return;
      const outType = recorder.mimeType || mimeType || 'video/webm';
      resolve(new Blob(chunks, { type: outType }));
    };

    recorder.start(150);
    const startTs = performance.now();

    const step = (now: number) => {
      if (signal.aborted) return;
      const elapsed = now - startTs;
      const clamped = Math.min(durationMs, elapsed);
      renderAt(clamped);
      onProgress(Math.min(99, Math.round((clamped / durationMs) * 100)));

      if (elapsed < durationMs) {
        rafId = window.requestAnimationFrame(step);
      } else {
        onProgress(100);
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }
    };

    rafId = window.requestAnimationFrame(step);
  });
}
