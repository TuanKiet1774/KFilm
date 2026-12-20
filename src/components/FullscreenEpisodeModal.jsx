import { useEffect } from 'react';
import { X, Play, Tv } from 'lucide-react';
import './css/FullscreenEpisodeModal.css';

/**
 * Modal popup chọn tập phim hiển thị ngay bên trong trình phát ở chế độ toàn màn hình
 */
export default function FullscreenEpisodeModal({
  isOpen = false,
  onClose,
  episodes = [],
  activeEpisodeIndex = 0,
  onSelectEpisode,
  title = '',
  episodeName = '',
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen || episodes.length === 0) {
    return null;
  }

  return (
    <div
      className="kfilm-ep-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Chọn tập phim"
      onClick={(e) => {
        e.stopPropagation();
        onClose?.();
      }}
    >
      <div
        className="kfilm-ep-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="kfilm-ep-modal-header">
          <div className="kfilm-ep-modal-title-wrap">
            <Tv size={18} className="kfilm-ep-modal-icon" />
            <div className="kfilm-ep-modal-headings">
              <h3 className="kfilm-ep-modal-title">Danh Sách Tập Phim</h3>
              {(title || episodeName) && (
                <p className="kfilm-ep-modal-subtitle">
                  {title}
                  {title && episodeName ? ' • ' : ''}
                  {episodeName}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            className="kfilm-ep-modal-close"
            onClick={() => onClose?.()}
            aria-label="Đóng danh sách tập"
          >
            <X size={18} />
          </button>
        </div>

        <div className="kfilm-ep-modal-body">
          <div className="kfilm-ep-modal-grid">
            {episodes.map((ep, idx) => {
              const isActive = idx === activeEpisodeIndex;
              const label = ep?.name || `Tập ${idx + 1}`;
              return (
                <button
                  key={ep?.slug || `fs-ep-${idx}`}
                  type="button"
                  className={`kfilm-ep-modal-pill ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    onSelectEpisode?.(idx);
                    onClose?.();
                  }}
                >
                  {isActive && <Play size={11} fill="currentColor" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
