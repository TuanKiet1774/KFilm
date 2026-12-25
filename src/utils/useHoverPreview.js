import { useState, useRef, useEffect, useCallback } from 'react';

const HOVER_CARD_STORAGE_KEY = 'kfilm_hover_card_enabled';
const HOVER_CARD_CHANGE_EVENT = 'kfilm_hover_card_change';

export function isHoverCardEnabled() {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem(HOVER_CARD_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function setHoverCardEnabled(enabled) {
  const nextVal = Boolean(enabled);
  try {
    localStorage.setItem(HOVER_CARD_STORAGE_KEY, String(nextVal));
  } catch {
    // Bỏ qua lỗi storage
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(HOVER_CARD_CHANGE_EVENT, { detail: nextVal }));
  }
}

export function useHoverCardPreference() {
  const [enabled, setEnabled] = useState(isHoverCardEnabled);

  useEffect(() => {
    const sync = () => setEnabled(isHoverCardEnabled());
    window.addEventListener(HOVER_CARD_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(HOVER_CARD_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = useCallback(() => {
    setHoverCardEnabled(!isHoverCardEnabled());
  }, []);

  return [enabled, toggle];
}

function canShowHoverPreview() {
  if (typeof window === 'undefined') return false;
  return (
    isHoverCardEnabled() &&
    window.innerWidth > 768 &&
    Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches)
  );
}

/**
 * Hook quản lý trạng thái mở/đóng khung xem trước MovieHoverCard với độ trễ hover intent
 * Dùng chung cho MovieCard và RankingRow
 */
export function useHoverPreview(delayMs = 380) {
  const openTimerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const [hoverOpen, setHoverOpen] = useState(false);
  const [hoveredFilm, setHoveredFilm] = useState(null);
  const [anchorRect, setAnchorRect] = useState(null);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Đóng ngay nếu người dùng tắt "Thẻ thông tin"
  useEffect(() => {
    const handlePrefChange = () => {
      if (!isHoverCardEnabled()) {
        clearTimers();
        setHoverOpen(false);
      }
    };
    window.addEventListener(HOVER_CARD_CHANGE_EVENT, handlePrefChange);
    window.addEventListener('storage', handlePrefChange);
    return () => {
      window.removeEventListener(HOVER_CARD_CHANGE_EVENT, handlePrefChange);
      window.removeEventListener('storage', handlePrefChange);
    };
  }, [clearTimers]);

  // Đóng khung hover khi cuộn trang hoặc thay đổi kích thước cửa sổ
  useEffect(() => {
    if (!hoverOpen) return undefined;
    const handleClose = () => {
      clearTimers();
      setHoverOpen(false);
    };
    window.addEventListener('scroll', handleClose, { passive: true, capture: true });
    window.addEventListener('resize', handleClose);
    return () => {
      window.removeEventListener('scroll', handleClose, { capture: true });
      window.removeEventListener('resize', handleClose);
    };
  }, [hoverOpen, clearTimers]);

  const handleTriggerEnter = useCallback(
    (film, targetEl) => {
      if (!canShowHoverPreview() || !film || !targetEl) return;
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (openTimerRef.current) {
        clearTimeout(openTimerRef.current);
      }
      openTimerRef.current = setTimeout(() => {
        if (!targetEl.isConnected || !isHoverCardEnabled()) return;
        setAnchorRect(targetEl.getBoundingClientRect());
        setHoveredFilm(film);
        setHoverOpen(true);
      }, delayMs);
    },
    [delayMs]
  );

  const scheduleClose = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    closeTimerRef.current = setTimeout(() => {
      setHoverOpen(false);
    }, 110);
  }, []);

  const handlePreviewEnter = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeImmediately = useCallback(() => {
    clearTimers();
    setHoverOpen(false);
  }, [clearTimers]);

  return {
    hoverOpen,
    hoveredFilm,
    anchorRect,
    handleTriggerEnter,
    scheduleClose,
    handlePreviewEnter,
    closeImmediately,
  };
}
