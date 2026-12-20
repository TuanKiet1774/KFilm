import { useState, useEffect, useRef, useCallback } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  Volume1,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  PictureInPicture2,
  SkipForward,
  Loader2,
  AlertTriangle,
  RefreshCw,
  MonitorPlay,
  Check,
  Clock,
  Film,
  ListVideo,
} from 'lucide-react';
import { formatVideoTime } from '../utils/format';
import FullscreenEpisodeModal from './FullscreenEpisodeModal';
import './css/VideoPlayer.css';

const VOLUME_STORAGE_KEY = 'kfilm_player_volume';
const AUTONEXT_STORAGE_KEY = 'kfilm_player_autonext';
const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function getSavedVolume() {
  try {
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw !== null) {
      const val = parseFloat(raw);
      if (Number.isFinite(val) && val >= 0 && val <= 1) return val;
    }
  } catch {
    // Bỏ qua lỗi storage
  }
  return 1;
}

function getSavedAutoNext() {
  try {
    const raw = localStorage.getItem(AUTONEXT_STORAGE_KEY);
    if (raw !== null) return raw === 'true';
  } catch {
    // Bỏ qua lỗi storage
  }
  return true;
}

/**
 * Trình phát video tự thiết lập K'Film (Hỗ trợ HLS.js, đa chất lượng, tốc độ, phím tắt, PiP, Theater & Fallback Embed)
 */
function VideoPlayerInner({
  src = '',
  embedSrc = '',
  poster = '',
  title = '',
  episodeName = '',
  initialTime = 0,
  hasNextEpisode = false,
  onNextEpisode,
  episodes = [],
  activeEpisodeIndex = 0,
  onSelectEpisode,
  onProgress,
  containerRef,
  isFullscreen,
  isRotatedLandscape,
  toggleFullscreen: requestToggleFullscreen,
}) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const progressBarRef = useRef(null);
  const settingsRef = useRef(null);

  const hideControlsTimerRef = useRef(null);
  const lastSavedTimeRef = useRef(0);
  const latestProgressRef = useRef({ currentTime: 0, duration: 0 });
  const onProgressRef = useRef(onProgress);
  const onNextEpisodeRef = useRef(onNextEpisode);
  const isSeekingRef = useRef(false);
  const initialTimeRef = useRef(initialTime);
  const pendingSeekTimeRef = useRef(null);
  const lastTapRef = useRef({ time: 0, side: null });
  const singleTapTimerRef = useRef(null);
  const lastTouchTimeRef = useRef(0);
  const lastManualToggleRef = useRef(0);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    onNextEpisodeRef.current = onNextEpisode;
  }, [onNextEpisode]);

  useEffect(() => {
    initialTimeRef.current = initialTime;
  }, [initialTime]);

  // Chế độ phát: ưu tiên trình phát HLS tự thiết lập nếu có src (.m3u8), ngược lại dùng embed dự phòng
  const [playerMode, setPlayerMode] = useState(() => (src ? 'hls' : 'embed'));
  const [reloadNonce, setReloadNonce] = useState(0);

  // Trạng thái phát video
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(() => Boolean(src));
  const [streamError, setStreamError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);

  // Âm lượng & Tốc độ
  const [volume, setVolume] = useState(getSavedVolume);
  const [isMuted, setIsMuted] = useState(() => getSavedVolume() === 0);
  const [playbackRate, setPlaybackRate] = useState(1);

  // Chất lượng video (HLS levels)
  const [qualityLevels, setQualityLevels] = useState([]);
  const [selectedQuality, setSelectedQuality] = useState(-1); // -1 = Tự động
  const [activeAutoHeight, setActiveAutoHeight] = useState(null);

  // Giao diện điều khiển & Menu cài đặt
  const [showControls, setShowControls] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('main'); // 'main' | 'speed' | 'quality'
  const [episodeModalOpen, setEpisodeModalOpen] = useState(false);
  const [autoNext, setAutoNext] = useState(getSavedAutoNext);
  const [autoNextCountdown, setAutoNextCountdown] = useState(null);

  // Hover trên thanh tiến trình
  const [hoverPercent, setHoverPercent] = useState(null);
  const [hoverTime, setHoverTime] = useState(0);

  // Thông báo tua nhanh (-10s / +10s) & Modal xác nhận tiếp tục xem
  const [seekBadge, setSeekBadge] = useState(null);
  const [showResumePrompt, setShowResumePrompt] = useState(() => initialTime >= 5);
  const showResumePromptRef = useRef(initialTime >= 5);

  useEffect(() => {
    showResumePromptRef.current = showResumePrompt;
  }, [showResumePrompt]);

  const isPipSupported =
    typeof document !== 'undefined' &&
    (Boolean(document.pictureInPictureEnabled) ||
      (typeof HTMLVideoElement !== 'undefined' &&
        typeof HTMLVideoElement.prototype.webkitSetPresentationMode === 'function'));

  // Gửi tiến trình xem về parent (FilmPlay)
  const emitProgress = useCallback((time, dur, forceCompleted = false) => {
    if (!onProgressRef.current) return;
    if (!Number.isFinite(time) || !Number.isFinite(dur) || dur <= 0) return;
    const isCompleted = forceCompleted || time / dur >= 0.95;
    onProgressRef.current(Math.floor(time), Math.floor(dur), isCompleted);
  }, []);

  // Tự động ẩn thanh điều khiển sau 3 giây không tương tác khi đang phát
  const resetControlsTimer = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current);
    }
    hideControlsTimerRef.current = setTimeout(() => {
      const video = videoRef.current;
      if (video && !video.paused && !settingsOpen && !isSeekingRef.current) {
        setShowControls(false);
      }
    }, 3000);
  }, [settingsOpen]);

  // Đóng menu cài đặt khi click ra ngoài
  useEffect(() => {
    if (!settingsOpen) return undefined;
    const handleOutside = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setSettingsOpen(false);
        setSettingsTab('main');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [settingsOpen]);

  // Đếm ngược chuyển tập tiếp theo
  useEffect(() => {
    if (autoNextCountdown === null) return undefined;
    if (autoNextCountdown <= 0) {
      const triggerTimer = setTimeout(() => {
        setAutoNextCountdown(null);
        onNextEpisodeRef.current?.();
      }, 50);
      return () => clearTimeout(triggerTimer);
    }
    const timer = setTimeout(() => {
      setAutoNextCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoNextCountdown]);

  // Khởi tạo HLS.js & Gắn sự kiện HTML5 <video>
  useEffect(() => {
    if (playerMode !== 'hls' || !src) return undefined;
    const video = videoRef.current;
    if (!video) return undefined;

    let isDestroyed = false;
    let networkRetries = 0;
    let mediaRecovered = false;

    video.volume = isMuted ? 0 : volume;
    video.playbackRate = playbackRate;

    const handleLoadedMetadata = () => {
      if (isDestroyed) return;
      const d = video.duration || 0;
      setDuration(d);
      setIsBuffering(false);
      if (pendingSeekTimeRef.current !== null && Number.isFinite(d) && d > 0) {
        video.currentTime = Math.min(pendingSeekTimeRef.current, d);
        pendingSeekTimeRef.current = null;
      }
    };

    const handleTimeUpdate = () => {
      if (isDestroyed || isSeekingRef.current) return;
      const t = video.currentTime || 0;
      const d = video.duration || 0;
      setCurrentTime(t);
      latestProgressRef.current = { currentTime: t, duration: d };

      if (video.buffered && video.buffered.length > 0 && d > 0) {
        const buffEnd = video.buffered.end(video.buffered.length - 1);
        setBufferedPercent(Math.min(100, (buffEnd / d) * 100));
      }

      // Lưu tiến độ mỗi 10 giây một lần
      if (d > 0 && Math.abs(t - lastSavedTimeRef.current) >= 10) {
        lastSavedTimeRef.current = t;
        emitProgress(t, d, false);
      }
    };

    const handlePlay = () => {
      if (isDestroyed) return;
      setIsPlaying(true);
      setIsBuffering(false);
      setAutoNextCountdown(null);
      resetControlsTimer();
    };

    const handlePause = () => {
      if (isDestroyed) return;
      setIsPlaying(false);
      setShowControls(true);
      const { currentTime: t, duration: d } = latestProgressRef.current;
      if (d > 0) emitProgress(t, d, false);
    };

    const handleWaiting = () => {
      if (!isDestroyed) setIsBuffering(true);
    };

    const handlePlaying = () => {
      if (!isDestroyed) {
        setIsBuffering(false);
        setStreamError('');
      }
    };

    const handleEnded = () => {
      if (isDestroyed) return;
      setIsPlaying(false);
      setShowControls(true);
      const d = video.duration || latestProgressRef.current.duration || 0;
      if (d > 0) emitProgress(d, d, true);

      if (hasNextEpisode && autoNext) {
        setAutoNextCountdown(5);
      }
    };

    const handleNativeError = () => {
      if (isDestroyed) return;
      setIsBuffering(false);
      setStreamError('Không thể tải luồng phát video trực tiếp từ máy chủ này.');
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('waiting', handleWaiting);
    video.addEventListener('playing', handlePlaying);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleNativeError);

    const isHlsStream = src.toLowerCase().includes('.m3u8');

    if (isHlsStream && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 90,
      });
      hlsRef.current = hls;

      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (isDestroyed) return;
        const levels = Array.isArray(data.levels)
          ? data.levels.map((lvl, idx) => ({
              index: idx,
              height: lvl.height || 0,
              bitrate: lvl.bitrate || 0,
              label: lvl.height ? `${lvl.height}p` : `Mức ${idx + 1}`,
            }))
          : [];
        // Sắp xếp từ độ phân giải cao xuống thấp
        const sortedLevels = [...levels].sort((a, b) => b.height - a.height || b.bitrate - a.bitrate);
        setQualityLevels(sortedLevels);
        setIsBuffering(false);

        if (!showResumePromptRef.current) {
          video.play().catch(() => {
            // Trình duyệt chặn autoplay có âm thanh: giữ trạng thái tạm dừng để người dùng bấm Play
          });
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        if (isDestroyed) return;
        const lvl = hls.levels?.[data.level];
        if (lvl?.height) {
          setActiveAutoHeight(lvl.height);
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (isDestroyed || !data.fatal) return;

        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRetries < 2) {
          networkRetries += 1;
          hls.startLoad();
          return;
        }

        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !mediaRecovered) {
          mediaRecovered = true;
          hls.recoverMediaError();
          return;
        }

        setIsBuffering(false);
        setStreamError('Nguồn phát HLS bị gián đoạn hoặc trình duyệt không được cấp phép truy cập.');
        hls.destroy();
        hlsRef.current = null;
      });
    } else if (!isHlsStream || video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      if (!showResumePromptRef.current) {
        video.play().catch(() => {
          // Bỏ qua nếu bị chặn autoplay
        });
      }
    } else {
      // Trình duyệt không hỗ trợ HLS qua MSE hoặc native
      Promise.resolve().then(() => {
        if (!isDestroyed) {
          setIsBuffering(false);
          setStreamError('Trình duyệt hiện tại không hỗ trợ phát định dạng HLS này.');
        }
      });
    }

    return () => {
      isDestroyed = true;
      const { currentTime: t, duration: d } = latestProgressRef.current;
      if (d > 0 && t > 3) {
        emitProgress(t, d, false);
      }

      if (hideControlsTimerRef.current) {
        clearTimeout(hideControlsTimerRef.current);
      }

      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('waiting', handleWaiting);
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleNativeError);

      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.removeAttribute('src');
      video.load();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, playerMode, reloadNonce]);

  // Đồng bộ thay đổi volume/playbackRate/autoNext trực tiếp mà không reload HLS
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.volume = isMuted ? 0 : volume;
      video.muted = isMuted;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Các hàm điều khiển trình phát
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || streamError) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    resetControlsTimer();
  }, [streamError, resetControlsTimer]);

  const seekBy = useCallback(
    (deltaSeconds) => {
      const video = videoRef.current;
      if (!video || !Number.isFinite(video.duration)) return;
      const next = Math.max(0, Math.min(video.duration, video.currentTime + deltaSeconds));
      video.currentTime = next;
      setCurrentTime(next);
      setShowResumePrompt(false);
      setSeekBadge({
        dir: deltaSeconds < 0 ? 'back' : 'forward',
        amount: Math.abs(deltaSeconds),
        id: Date.now(),
      });
      resetControlsTimer();
    },
    [resetControlsTimer]
  );

  // Tự ẩn huy hiệu tua nhanh sau 650ms
  useEffect(() => {
    if (!seekBadge) return undefined;
    const timer = setTimeout(() => setSeekBadge(null), 650);
    return () => clearTimeout(timer);
  }, [seekBadge]);

  const handleVolumeChange = useCallback((newVol) => {
    const clamped = Math.max(0, Math.min(1, newVol));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Bỏ qua lỗi storage
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (isMuted) {
      const restored = volume > 0 ? volume : 0.7;
      setVolume(restored);
      setIsMuted(false);
    } else {
      setIsMuted(true);
    }
    resetControlsTimer();
  }, [isMuted, volume, resetControlsTimer]);

  const toggleFullscreen = useCallback(() => {
    requestToggleFullscreen?.(videoRef.current);
    resetControlsTimer();
  }, [requestToggleFullscreen, resetControlsTimer]);

  const toggleControlsWhilePlaying = useCallback(() => {
    if (isPlaying && !settingsOpen) {
      if (showControls) {
        if (hideControlsTimerRef.current) {
          clearTimeout(hideControlsTimerRef.current);
        }
        lastManualToggleRef.current = Date.now();
        setShowControls(false);
      } else {
        lastManualToggleRef.current = Date.now();
        resetControlsTimer();
      }
    } else {
      resetControlsTimer();
    }
  }, [isPlaying, settingsOpen, showControls, resetControlsTimer]);

  const handleVideoClick = useCallback(
    (e) => {
      if (showResumePrompt) return;
      const isSmallScreen =
        typeof window !== 'undefined' &&
        (window.innerWidth <= 768 ||
          window.innerHeight <= 540 ||
          window.matchMedia?.('(pointer: coarse)').matches);

      if (!isSmallScreen) {
        toggleControlsWhilePlaying();
        return;
      }

      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = isRotatedLandscape
        ? (rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5)
        : (rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5);
      const zone = ratio < 0.4 ? 'left' : ratio > 0.6 ? 'right' : 'center';
      const now = Date.now();
      const isDoubleTap =
        now - lastTapRef.current.time < 300 && lastTapRef.current.side === zone;

      if (isDoubleTap) {
        if (singleTapTimerRef.current) {
          clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastTapRef.current = { time: 0, side: null };

        if (zone === 'left') {
          seekBy(-10);
        } else if (zone === 'right') {
          seekBy(10);
        } else {
          toggleFullscreen();
        }
        return;
      }

      lastTapRef.current = { time: now, side: zone };
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
      singleTapTimerRef.current = setTimeout(() => {
        singleTapTimerRef.current = null;
        lastTapRef.current = { time: 0, side: null };
        toggleControlsWhilePlaying();
      }, 260);
    },
    [
      showResumePrompt,
      isRotatedLandscape,
      toggleControlsWhilePlaying,
      seekBy,
      toggleFullscreen,
    ]
  );

  const handleVideoDoubleClick = useCallback(() => {
    if (showResumePrompt) return;
    if (
      typeof window !== 'undefined' &&
      (window.innerWidth <= 768 ||
        window.innerHeight <= 540 ||
        window.matchMedia?.('(pointer: coarse)').matches)
    ) {
      return;
    }
    toggleFullscreen();
  }, [showResumePrompt, toggleFullscreen]);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !isPipSupported) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (typeof video.requestPictureInPicture === 'function') {
        await video.requestPictureInPicture();
      } else if (typeof video.webkitSetPresentationMode === 'function') {
        const nextMode =
          video.webkitPresentationMode === 'picture-in-picture'
            ? 'inline'
            : 'picture-in-picture';
        video.webkitSetPresentationMode(nextMode);
      }
    } catch {
      // Trình duyệt chưa cho phép PiP khi chưa tải metadata
    }
  }, [isPipSupported]);

  const handleSelectQuality = (levelIndex) => {
    setSelectedQuality(levelIndex);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
    setSettingsTab('main');
    setSettingsOpen(false);
  };

  const handleSelectSpeed = (speed) => {
    setPlaybackRate(speed);
    setSettingsTab('main');
    setSettingsOpen(false);
  };

  const handleToggleAutoNext = () => {
    const nextVal = !autoNext;
    setAutoNext(nextVal);
    try {
      localStorage.setItem(AUTONEXT_STORAGE_KEY, String(nextVal));
    } catch {
      // Bỏ qua lỗi storage
    }
  };

  // Xử lý kéo/click trên thanh tiến trình (Seek bar)
  const calcSeekTime = useCallback(
    (clientX, clientY) => {
      const bar = progressBarRef.current;
      if (!bar || !duration) return 0;
      const rect = bar.getBoundingClientRect();
      const ratio = isRotatedLandscape
        ? Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
        : Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return ratio * duration;
    },
    [duration, isRotatedLandscape]
  );

  const handleSeekPointerDown = (e) => {
    if (!duration) return;
    e.stopPropagation();
    isSeekingRef.current = true;
    const targetTime = calcSeekTime(e.clientX, e.clientY);
    setCurrentTime(targetTime);

    const handleMove = (moveEvt) => {
      const nextTime = calcSeekTime(moveEvt.clientX, moveEvt.clientY);
      setCurrentTime(nextTime);
    };

    const handleUp = (upEvt) => {
      const finalTime = calcSeekTime(upEvt.clientX, upEvt.clientY);
      if (videoRef.current) {
        videoRef.current.currentTime = finalTime;
      }
      setCurrentTime(finalTime);
      setShowResumePrompt(false);
      isSeekingRef.current = false;
      emitProgress(finalTime, duration, false);
      resetControlsTimer();
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleProgressHover = (e) => {
    const bar = progressBarRef.current;
    if (!bar || !duration) return;
    const rect = bar.getBoundingClientRect();
    const ratio = isRotatedLandscape
      ? Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
      : Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPercent(ratio * 100);
    setHoverTime(ratio * duration);
  };

  // Phím tắt bàn phím chuẩn trình phát chuyên nghiệp
  useEffect(() => {
    if (playerMode !== 'hls' || showResumePrompt) return undefined;

    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'arrowleft':
        case 'j':
          e.preventDefault();
          seekBy(-10);
          break;
        case 'arrowright':
        case 'l':
          e.preventDefault();
          seekBy(10);
          break;
        case 'arrowup':
          e.preventDefault();
          handleVolumeChange((isMuted ? 0 : volume) + 0.1);
          resetControlsTimer();
          break;
        case 'arrowdown':
          e.preventDefault();
          handleVolumeChange((isMuted ? 0 : volume) - 0.1);
          resetControlsTimer();
          break;
        case 'm':
          e.preventDefault();
          toggleMute();
          break;
        case 'f':
          e.preventDefault();
          toggleFullscreen();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    playerMode,
    showResumePrompt,
    togglePlay,
    seekBy,
    handleVolumeChange,
    isMuted,
    volume,
    toggleMute,
    toggleFullscreen,
    resetControlsTimer,
  ]);

  const handleResumeVideo = () => {
    const video = videoRef.current;
    const targetTime = initialTimeRef.current;
    showResumePromptRef.current = false;
    setShowResumePrompt(false);
    if (video && targetTime > 0) {
      if (video.readyState >= 1) {
        video.currentTime = targetTime;
      } else {
        pendingSeekTimeRef.current = targetTime;
      }
      setCurrentTime(targetTime);
      video.play().catch(() => {});
    }
  };

  const handleRestartVideo = () => {
    const video = videoRef.current;
    showResumePromptRef.current = false;
    setShowResumePrompt(false);
    pendingSeekTimeRef.current = null;
    if (video) {
      video.currentTime = 0;
      setCurrentTime(0);
      video.play().catch(() => {});
    }
    const dur = video?.duration || latestProgressRef.current.duration || 0;
    if (dur > 0) {
      emitProgress(0, dur, false);
    }
  };

  const handleSwitchMode = (targetMode) => {
    setStreamError('');
    setAutoNextCountdown(null);
    setPlayerMode(targetMode);
    if (targetMode === 'hls') {
      setIsBuffering(true);
      setReloadNonce((n) => n + 1);
    }
  };

  // Nếu không có cả nguồn HLS lẫn nguồn Embed
  if (!src && !embedSrc) {
    return (
      <div className="play-video-empty">
        <Film size={48} className="play-empty-icon" />
        <h3>Chưa có nguồn phát khả dụng</h3>
        <p>
          Tập phim này đang được cập nhật hoặc tạm thời gián đoạn. Vui lòng chọn
          server khác bên dưới hoặc quay lại sau.
        </p>
      </div>
    );
  }

  // Chế độ Embed dự phòng (iframe)
  if (playerMode === 'embed' && embedSrc) {
    return (
      <div className="kfilm-player-embed-wrap">
        <iframe
          src={embedSrc}
          title={`${title}${episodeName ? ` - ${episodeName}` : ''}`}
          className="play-video-iframe"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="no-referrer"
        />
        {src && (
          <button
            type="button"
            className="kfilm-switch-player-fab"
            onClick={() => handleSwitchMode('hls')}
            title="Chuyển về trình phát K'Film HLS"
          >
            <MonitorPlay size={14} />
            <span>Dùng Trình Phát K'Film</span>
          </button>
        )}
      </div>
    );
  }

  const playedPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const activeQualityLabel =
    selectedQuality === -1
      ? activeAutoHeight
        ? `Tự động (${activeAutoHeight}p)`
        : 'Tự động'
      : qualityLevels.find((q) => q.index === selectedQuality)?.label || 'Tự động';

  return (
    <div
      ref={containerRef}
      className={`kfilm-player ${showControls || !isPlaying ? 'controls-visible' : 'controls-hidden'} ${isFullscreen ? 'is-fullscreen' : ''} ${isRotatedLandscape ? 'is-rotated-landscape' : ''}`}
      onMouseMove={() => {
        const now = Date.now();
        if (now - lastTouchTimeRef.current < 600 || now - lastManualToggleRef.current < 400) {
          return;
        }
        resetControlsTimer();
      }}
      onMouseLeave={() => {
        if (isPlaying && !settingsOpen) setShowControls(false);
      }}
      onTouchStart={() => {
        lastTouchTimeRef.current = Date.now();
      }}
    >
      {/* Phần tử Video HTML5 */}
      <video
        ref={videoRef}
        className="kfilm-video-element"
        poster={poster}
        playsInline
        onClick={handleVideoClick}
        onDoubleClick={handleVideoDoubleClick}
      />

      {/* Lớp phủ mờ Gradient trên & dưới */}
      <div className="kfilm-player-gradient-top" aria-hidden="true" />
      <div className="kfilm-player-gradient-bottom" aria-hidden="true" />

      {/* Thanh tiêu đề trên cùng trong Player */}
      <div className="kfilm-player-topbar">
        <div className="kfilm-player-title-info">
          <span className="kfilm-player-brand-dot" />
          <span className="kfilm-player-movie-name">{title}</span>
          {episodeName && <span className="kfilm-player-ep-tag">{episodeName}</span>}
        </div>
      </div>

      {/* Hiệu ứng tua nhanh -10s / +10s */}
      {seekBadge && (
        <div key={seekBadge.id} className={`kfilm-seek-feedback ${seekBadge.dir}`}>
          {seekBadge.dir === 'back' ? <RotateCcw size={22} /> : <RotateCw size={22} />}
          <span>{seekBadge.dir === 'back' ? `-${seekBadge.amount}s` : `+${seekBadge.amount}s`}</span>
        </div>
      )}

      {/* Vòng xoay đang tải (Buffering) */}
      {isBuffering && !streamError && (
        <div className="kfilm-center-overlay pointer-none">
          <div className="kfilm-buffering-spinner">
            <Loader2 size={42} className="kfilm-spin-icon" />
          </div>
        </div>
      )}

      {/* Nút Play / Pause lớn ở chính giữa màn hình */}
      {!isBuffering &&
        !streamError &&
        !showResumePrompt &&
        autoNextCountdown === null &&
        (!isPlaying || showControls) && (
          <button
            type="button"
            className={`kfilm-big-play-btn ${isPlaying ? 'is-pause-mode' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            aria-label={isPlaying ? 'Tạm dừng video' : 'Phát video'}
          >
            {isPlaying ? (
              <Pause size={32} fill="currentColor" />
            ) : (
              <Play size={34} fill="currentColor" style={{ marginLeft: '4px' }} />
            )}
          </button>
        )}

      {/* Modal Xác nhận "Xem tiếp / Xem lại từ đầu" (Chờ người dùng xác nhận mới phát) */}
      {showResumePrompt && !streamError && (
        <div
          className="kfilm-resume-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kfilm-resume-modal-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="kfilm-resume-modal">
            <div className="kfilm-resume-badge-icon" aria-hidden="true">
              <Clock size={24} />
            </div>
            <h4 id="kfilm-resume-modal-title" className="kfilm-resume-title">
              Tiếp tục xem phim?
            </h4>
            <p className="kfilm-resume-desc">
              Bạn đã xem tập này đến <strong>{formatVideoTime(initialTime)}</strong>. Bạn muốn xem tiếp hay xem lại từ đầu?
            </p>
            <div className="kfilm-resume-actions">
              <button type="button" className="kfilm-resume-btn ghost" onClick={handleRestartVideo}>
                <RotateCcw size={15} />
                <span>Xem lại từ đầu</span>
              </button>
              <button type="button" className="kfilm-resume-btn primary" onClick={handleResumeVideo}>
                <Play size={15} fill="currentColor" />
                <span>Xem tiếp ({formatVideoTime(initialTime)})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Overlay Đếm ngược chuyển tập tiếp theo */}
      {autoNextCountdown !== null && hasNextEpisode && (
        <div className="kfilm-autonext-overlay" onClick={(e) => e.stopPropagation()}>
          <div className="kfilm-autonext-card">
            <p className="kfilm-autonext-label">Tập hiện tại đã kết thúc</p>
            <h4 className="kfilm-autonext-title">
              Tập tiếp theo sẽ tự động phát sau <span>{autoNextCountdown}s</span>
            </h4>
            <div className="kfilm-autonext-actions">
              <button
                type="button"
                className="kfilm-autonext-btn cancel"
                onClick={() => setAutoNextCountdown(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="kfilm-autonext-btn play"
                onClick={() => {
                  setAutoNextCountdown(null);
                  onNextEpisodeRef.current?.();
                }}
              >
                <SkipForward size={15} fill="currentColor" />
                <span>Xem ngay</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Overlay báo lỗi khi luồng HLS gặp sự cố */}
      {streamError && (
        <div className="kfilm-error-overlay" onClick={(e) => e.stopPropagation()}>
          <AlertTriangle size={38} className="kfilm-error-icon" />
          <h4>Không thể phát nguồn HLS trực tiếp</h4>
          <p>{streamError}</p>
          <div className="kfilm-error-actions">
            <button
              type="button"
              className="kfilm-err-btn retry"
              onClick={() => handleSwitchMode('hls')}
            >
              <RefreshCw size={15} />
              <span>Thử lại</span>
            </button>
            {embedSrc && (
              <button
                type="button"
                className="kfilm-err-btn fallback"
                onClick={() => handleSwitchMode('embed')}
              >
                <MonitorPlay size={15} />
                <span>Dùng trình phát dự phòng</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal chọn tập phim khi ở chế độ toàn màn hình */}
      <FullscreenEpisodeModal
        isOpen={episodeModalOpen && (isFullscreen || isRotatedLandscape)}
        onClose={() => setEpisodeModalOpen(false)}
        episodes={episodes}
        activeEpisodeIndex={activeEpisodeIndex}
        onSelectEpisode={onSelectEpisode}
        title={title}
        episodeName={episodeName}
      />

      {/* BỘ ĐIỀU KHIỂN CHÍNH PHÍA DƯỚI */}
      <div className="kfilm-controls-container" onClick={(e) => e.stopPropagation()}>
        {/* 1. Thanh tiến trình Seek Bar */}
        <div
          ref={progressBarRef}
          className="kfilm-progress-wrap"
          onPointerDown={handleSeekPointerDown}
          onMouseMove={handleProgressHover}
          onMouseLeave={() => setHoverPercent(null)}
          role="slider"
          aria-label="Thanh thời lượng video"
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration)}
          aria-valuenow={Math.floor(currentTime)}
          tabIndex={0}
        >
          {hoverPercent !== null && (
            <div
              className="kfilm-hover-tooltip"
              style={{ left: `${Math.max(4, Math.min(96, hoverPercent))}%` }}
            >
              {formatVideoTime(hoverTime)}
            </div>
          )}

          <div className="kfilm-progress-track">
            <div className="kfilm-progress-buffered" style={{ width: `${bufferedPercent}%` }} />
            <div className="kfilm-progress-played" style={{ width: `${playedPercent}%` }}>
              <span className="kfilm-progress-thumb" />
            </div>
          </div>
        </div>

        {/* 2. Hàng nút điều khiển */}
        <div className="kfilm-controls-row">
          {/* Nhóm nút bên trái */}
          <div className="kfilm-controls-left">
            <button
              type="button"
              className="kfilm-btn"
              onClick={togglePlay}
              title={isPlaying ? 'Tạm dừng (K / Space)' : 'Phát (K / Space)'}
              aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
            >
              {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>

            <button
              type="button"
              className="kfilm-btn kfilm-seek-btn"
              onClick={() => seekBy(-10)}
              title="Tua lùi 10 giây (J / ←)"
              aria-label="Tua lùi 10 giây"
            >
              <RotateCcw size={18} />
              <span className="kfilm-seek-label">10</span>
            </button>

            <button
              type="button"
              className="kfilm-btn kfilm-seek-btn"
              onClick={() => seekBy(10)}
              title="Tua tới 10 giây (L / →)"
              aria-label="Tua tới 10 giây"
            >
              <RotateCw size={18} />
              <span className="kfilm-seek-label">10</span>
            </button>

            {hasNextEpisode && onNextEpisode && (
              <button
                type="button"
                className="kfilm-btn"
                onClick={onNextEpisode}
                title="Chuyển tập tiếp theo"
                aria-label="Tập tiếp theo"
              >
                <SkipForward size={19} fill="currentColor" />
              </button>
            )}

            {/* Điều chỉnh âm lượng */}
            <div className="kfilm-volume-group">
              <button
                type="button"
                className="kfilm-btn"
                onClick={toggleMute}
                title={isMuted ? 'Bật âm thanh (M)' : 'Tắt tiếng (M)'}
                aria-label={isMuted ? 'Bật âm thanh' : 'Tắt tiếng'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX size={19} />
                ) : volume < 0.5 ? (
                  <Volume1 size={19} />
                ) : (
                  <Volume2 size={19} />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="kfilm-volume-slider"
                aria-label="Âm lượng"
              />
            </div>

            {/* Hiển thị thời gian */}
            <div className="kfilm-time-display">
              <span className="kfilm-time-current">{formatVideoTime(currentTime)}</span>
              <span className="kfilm-time-sep">/</span>
              <span className="kfilm-time-total">{formatVideoTime(duration)}</span>
            </div>
          </div>

          {/* Nhóm nút bên phải */}
          <div className="kfilm-controls-right">
            {/* Nút mở modal chọn tập khi ở chế độ toàn màn hình */}
            {(isFullscreen || isRotatedLandscape) && episodes.length > 1 && onSelectEpisode && (
              <button
                type="button"
                className={`kfilm-btn ${episodeModalOpen ? 'active' : ''}`}
                onClick={() => {
                  setSettingsOpen(false);
                  setEpisodeModalOpen((prev) => !prev);
                }}
                title="Chọn tập phim"
                aria-label="Chọn tập phim"
              >
                <ListVideo size={18} />
              </button>
            )}

            {/* Menu Cài đặt (Tốc độ, Chất lượng, Tự động phát tập mới) */}
            <div className="kfilm-settings-wrap" ref={settingsRef}>
              <button
                type="button"
                className={`kfilm-btn kfilm-settings-trigger ${settingsOpen ? 'active' : ''}`}
                onClick={() => {
                  setSettingsOpen((prev) => !prev);
                  setSettingsTab('main');
                }}
                title="Cài đặt trình phát"
                aria-label="Cài đặt trình phát"
              >
                <Settings size={18} />
                {playbackRate !== 1 && <span className="kfilm-speed-badge">{playbackRate}x</span>}
              </button>

              {settingsOpen && (
                <div className="kfilm-settings-menu">
                  {settingsTab === 'main' && (
                    <>
                      <button
                        type="button"
                        className="kfilm-menu-item"
                        onClick={() => setSettingsTab('speed')}
                      >
                        <span className="kfilm-menu-label">Tốc độ phát</span>
                        <span className="kfilm-menu-val">
                          {playbackRate === 1 ? 'Chuẩn' : `${playbackRate}x`} ›
                        </span>
                      </button>

                      {qualityLevels.length > 0 && (
                        <button
                          type="button"
                          className="kfilm-menu-item"
                          onClick={() => setSettingsTab('quality')}
                        >
                          <span className="kfilm-menu-label">Chất lượng</span>
                          <span className="kfilm-menu-val">{activeQualityLabel} ›</span>
                        </button>
                      )}

                      {hasNextEpisode && (
                        <button
                          type="button"
                          className="kfilm-menu-item"
                          onClick={handleToggleAutoNext}
                        >
                          <span className="kfilm-menu-label">Tự động qua tập</span>
                          <span className={`kfilm-switch-pill ${autoNext ? 'on' : ''}`}>
                            <span className="kfilm-switch-knob" />
                          </span>
                        </button>
                      )}
                    </>
                  )}

                  {settingsTab === 'speed' && (
                    <div className="kfilm-submenu">
                      <button
                        type="button"
                        className="kfilm-submenu-back"
                        onClick={() => setSettingsTab('main')}
                      >
                        ‹ Tốc độ phát
                      </button>
                      {PLAYBACK_SPEEDS.map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          className={`kfilm-menu-item ${playbackRate === spd ? 'selected' : ''}`}
                          onClick={() => handleSelectSpeed(spd)}
                        >
                          <span>{spd === 1 ? '1x (Chuẩn)' : `${spd}x`}</span>
                          {playbackRate === spd && <Check size={14} className="kfilm-check-icon" />}
                        </button>
                      ))}
                    </div>
                  )}

                  {settingsTab === 'quality' && (
                    <div className="kfilm-submenu">
                      <button
                        type="button"
                        className="kfilm-submenu-back"
                        onClick={() => setSettingsTab('main')}
                      >
                        ‹ Chất lượng video
                      </button>
                      <button
                        type="button"
                        className={`kfilm-menu-item ${selectedQuality === -1 ? 'selected' : ''}`}
                        onClick={() => handleSelectQuality(-1)}
                      >
                        <span>
                          Tự động{activeAutoHeight ? ` (${activeAutoHeight}p)` : ''}
                        </span>
                        {selectedQuality === -1 && <Check size={14} className="kfilm-check-icon" />}
                      </button>
                      {qualityLevels.map((lvl) => (
                        <button
                          key={lvl.index}
                          type="button"
                          className={`kfilm-menu-item ${selectedQuality === lvl.index ? 'selected' : ''}`}
                          onClick={() => handleSelectQuality(lvl.index)}
                        >
                          <span>{lvl.label}</span>
                          {selectedQuality === lvl.index && (
                            <Check size={14} className="kfilm-check-icon" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Picture-in-Picture (hiển thị trên cả điện thoại và desktop) */}
            {isPipSupported && (
              <button
                type="button"
                className="kfilm-btn"
                onClick={togglePiP}
                title="Thu nhỏ nổi (Picture-in-Picture)"
                aria-label="Picture in Picture"
              >
                <PictureInPicture2 size={18} />
              </button>
            )}

            {/* Toàn màn hình */}
            <button
              type="button"
              className="kfilm-btn kfilm-fullscreen-btn"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Thu nhỏ (F)' : 'Toàn màn hình (F)'}
              aria-label="Toàn màn hình"
            >
              {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Vỏ bọc giữ nguyên khung toàn màn hình khi chuyển tập
 */
export default function VideoPlayer(props) {
  const containerRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRotatedLandscape, setIsRotatedLandscape] = useState(false);

  // Lắng nghe thay đổi Fullscreen từ trình duyệt & giải phóng khóa xoay màn hình khi thoát
  useEffect(() => {
    const handleFsChange = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      const inFs = Boolean(fsEl);
      setIsFullscreen(inFs);
      if (!inFs) {
        setIsRotatedLandscape(false);
        try {
          if (window.screen?.orientation?.unlock) {
            window.screen.orientation.unlock();
          }
        } catch {
          // Bỏ qua nếu trình duyệt không hỗ trợ
        }
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  // Tự động tắt CSS xoay ngang nếu thiết bị đã xoay vật lý sang ngang
  useEffect(() => {
    if (!isRotatedLandscape) return undefined;
    const handleOrientationCheck = () => {
      if (window.innerWidth >= window.innerHeight) {
        setIsRotatedLandscape(false);
      }
    };
    window.addEventListener('resize', handleOrientationCheck);
    window.addEventListener('orientationchange', handleOrientationCheck);
    return () => {
      window.removeEventListener('resize', handleOrientationCheck);
      window.removeEventListener('orientationchange', handleOrientationCheck);
    };
  }, [isRotatedLandscape]);

  const toggleFullscreen = useCallback(async (videoEl = null) => {
    const container = containerRef.current;
    if (!container) return;

    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;

    if (!fsEl) {
      const wasPortraitMobile =
        typeof window !== 'undefined' &&
        window.innerWidth <= 992 &&
        window.innerHeight > window.innerWidth;

      const reqFs =
        container.requestFullscreen ||
        container.webkitRequestFullscreen ||
        container.mozRequestFullScreen ||
        container.msRequestFullscreen;

      if (reqFs) {
        try {
          await reqFs.call(container);
          if (wasPortraitMobile) {
            let locked = false;
            try {
              if (window.screen?.orientation?.lock) {
                await window.screen.orientation.lock('landscape');
                locked = true;
              }
            } catch {
              locked = false;
            }

            if (!locked) {
              setTimeout(() => {
                const currentFs = document.fullscreenElement || document.webkitFullscreenElement;
                if (currentFs && window.innerHeight > window.innerWidth) {
                  setIsRotatedLandscape(true);
                }
              }, 150);
            }
          }
        } catch {
          if (videoEl?.webkitEnterFullscreen) {
            videoEl.webkitEnterFullscreen();
          }
        }
      } else if (videoEl?.webkitEnterFullscreen) {
        videoEl.webkitEnterFullscreen();
      }
    } else {
      setIsRotatedLandscape(false);
      try {
        if (window.screen?.orientation?.unlock) {
          window.screen.orientation.unlock();
        }
      } catch {
        // Bỏ qua lỗi
      }
      const exitFs =
        document.exitFullscreen ||
        document.webkitExitFullscreen ||
        document.mozCancelFullScreen ||
        document.msExitFullscreen;
      if (exitFs) {
        exitFs.call(document).catch(() => {});
      }
    }
  }, []);

  const innerKey =
    props.episodeKey ||
    `${props.src}|${props.embedSrc}|${props.initialTime > 0 ? 'resume' : 'fresh'}`;

  return (
    <div ref={containerRef} className="kfilm-player-fs-host">
      <VideoPlayerInner
        key={innerKey}
        {...props}
        containerRef={containerRef}
        isFullscreen={isFullscreen}
        isRotatedLandscape={isRotatedLandscape}
        toggleFullscreen={toggleFullscreen}
      />
    </div>
  );
}
