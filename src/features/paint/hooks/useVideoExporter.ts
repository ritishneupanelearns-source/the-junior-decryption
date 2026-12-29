import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SceneSnapshot } from '../logic/paintTypes';
import {
  getSupportedVideoFormats,
  recordSceneVideo,
  type VideoFormatOption,
} from '../render/videoEncoder';

export interface VideoExportState {
  status: 'idle' | 'recording' | 'done' | 'error';
  progress: number;
  downloadUrl: string | null;
  filename: string | null;
  error: string | null;
}

const INITIAL_EXPORT: VideoExportState = {
  status: 'idle',
  progress: 0,
  downloadUrl: null,
  filename: null,
  error: null,
};

export function useVideoExporter(scene: SceneSnapshot) {
  const formats = useMemo<VideoFormatOption[]>(() => getSupportedVideoFormats(), []);
  const [exportState, setExportState] = useState<VideoExportState>(INITIAL_EXPORT);
  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);

  const revokePreviousUrl = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      revokePreviousUrl();
    };
  }, [revokePreviousUrl]);

  const startExport = useCallback(
    async (format: VideoFormatOption, onClickPauseMs: number) => {
      abortRef.current?.abort();
      revokePreviousUrl();

      const controller = new AbortController();
      abortRef.current = controller;

      setExportState({
        status: 'recording',
        progress: 0,
        downloadUrl: null,
        filename: null,
        error: null,
      });

      try {
        const blob = await recordSceneVideo({
          scene,
          mimeType: format.mimeType,
          onClickPauseMs,
          signal: controller.signal,
          onProgress: (progress) =>
            setExportState((prev) =>
              prev.status === 'recording' ? { ...prev, progress } : prev,
            ),
        });

        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        const filename = `simple-paint-animation.${format.extension}`;

        // Trigger download immediately
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();

        setExportState({
          status: 'done',
          progress: 100,
          downloadUrl: url,
          filename,
          error: null,
        });
      } catch (err) {
        if (controller.signal.aborted) {
          setExportState(INITIAL_EXPORT);
          return;
        }
        setExportState({
          status: 'error',
          progress: 0,
          downloadUrl: null,
          filename: null,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to export video in this browser.',
        });
      }
    },
    [revokePreviousUrl, scene],
  );

  const cancelOrReset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setExportState((prev) => ({
      ...INITIAL_EXPORT,
      downloadUrl: prev.downloadUrl,
      filename: prev.filename,
    }));
  }, []);

  return {
    formats,
    exportState,
    startExport,
    cancelOrReset,
  };
}
