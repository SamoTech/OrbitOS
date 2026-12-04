import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/context/I18nContext';
import { useTheme } from '@/context/ThemeContext';

export default function VideoPlayer({ isMinimized = false }) {
  const { t } = useI18n();
  const { theme } = useTheme();
  const inputRef = useRef(null);
  const videoRef = useRef(null);
  const [source, setSource] = useState(null);
  const [playbackFailed, setPlaybackFailed] = useState(false);

  useEffect(() => {
    if (!source) return;
    return () => URL.revokeObjectURL(source.url);
  }, [source]);

  useEffect(() => {
    if (isMinimized) videoRef.current?.pause();
  }, [isMinimized]);

  const openFile = (event) => {
    const file = event.currentTarget.files?.[0];
    // Let the user pick the same file again after an error.
    event.currentTarget.value = '';
    if (!file) return;
    setSource({ name: file.name, url: URL.createObjectURL(file) });
    setPlaybackFailed(false);
  };

  const handlePlaybackError = () => {
    setSource(null);
    setPlaybackFailed(true);
  };

  return (
    <div
      className={`flex h-full flex-col gap-3 p-3 ${theme.app.bg} ${theme.app.text}`}
    >
      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium ${theme.app.button}`}
        >
          {t('videoPlayer.openFile')}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="video/*,.mp4,.webm,.mov,.m4v,.ogv,.mkv"
          aria-label={t('videoPlayer.openFile')}
          onChange={openFile}
          hidden
        />
        {source && (
          <span className="min-w-0 truncate text-sm" title={source.name}>
            {source.name}
          </span>
        )}
      </div>
      <div
        className={`grid min-h-0 flex-1 place-items-center overflow-hidden rounded-lg border ${theme.app.table}`}
      >
        {source ? (
          <video
            key={source.url}
            ref={videoRef}
            src={source.url}
            aria-label={t('apps.video-player')}
            className="h-full min-h-0 w-full object-contain"
            controls
            playsInline
            preload="metadata"
            onLoadedMetadata={(event) => {
              if (!event.currentTarget.videoWidth) handlePlaybackError();
            }}
            onError={handlePlaybackError}
          />
        ) : (
          <p
            className={`p-4 text-center text-sm ${theme.app.text_subtle}`}
            role={playbackFailed ? 'alert' : undefined}
          >
            {t(
              playbackFailed
                ? 'videoPlayer.playbackError'
                : 'videoPlayer.empty',
            )}
          </p>
        )}
      </div>
    </div>
  );
}
