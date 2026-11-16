import { useState, useEffect, useRef } from 'react';
import { getImageUrl } from '../utils/image';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { formatEpisode } from '../utils/format';
import { Play, ChevronLeft, ChevronRight, Info, Calendar } from 'lucide-react';
import './HeroSlider.css';

/**
 * Hero Slider Component với hỗ trợ vuốt / kéo chuột trực tiếp (Touch & Mouse Drag)
 */
function HeroSlider({ films = [], cdnDomain = DEFAULT_CDN_IMAGE, onSelectFilm }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);

  const startXRef = useRef(0);
  const isDraggingRef = useRef(false);
  const hasMovedRef = useRef(false);
  const timerRef = useRef(null);
  const sliderRef = useRef(null);

  const total = films.length;

  // Tự động chuyển slide sau mỗi 5s (khi không kéo và không rê chuột)
  useEffect(() => {
    if (total <= 1 || isPaused || isDragging) return;

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % total);
    }, 5000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [total, isPaused, isDragging]);

  if (!films || films.length === 0) return null;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  // --- Bắt đầu thao tác vuốt / kéo ---
  const handleDragStart = (clientX) => {
    startXRef.current = clientX;
    isDraggingRef.current = true;
    hasMovedRef.current = false;
    setIsDragging(true);
  };

  // --- Đang di chuyển vuốt / kéo ---
  const handleDragMove = (clientX) => {
    if (!isDraggingRef.current) return;
    const diff = clientX - startXRef.current;

    // Nếu di chuyển quá 5px thì đánh dấu là đang kéo (để tránh click nhầm vào nút xem phim)
    if (Math.abs(diff) > 5) {
      hasMovedRef.current = true;
    }

    // Hiệu ứng cản nếu ở đầu hoặc cuối danh sách
    if ((currentIndex === 0 && diff > 0) || (currentIndex === total - 1 && diff < 0)) {
      setDragOffset(diff * 0.3);
    } else {
      setDragOffset(diff);
    }
  };

  // --- Kết thúc vuốt / kéo ---
  const handleDragEnd = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    const threshold = 60; // Khoảng cách kéo tối thiểu để kích hoạt chuyển slide (px)
    if (dragOffset < -threshold) {
      handleNext();
    } else if (dragOffset > threshold) {
      handlePrev();
    }
    setDragOffset(0);
  };

  // Xử lý sự kiện chuột (Desktop)
  const handleMouseDown = (e) => {
    // Chỉ kích hoạt khi nhấn chuột trái
    if (e.button !== 0) return;
    handleDragStart(e.clientX);
  };

  const handleMouseMove = (e) => {
    handleDragMove(e.clientX);
  };

  const handleMouseUp = () => {
    handleDragEnd();
  };

  const handleMouseLeave = () => {
    setIsPaused(false);
    if (isDraggingRef.current) {
      handleDragEnd();
    }
  };

  // Xử lý sự kiện cảm ứng (Mobile / Touchscreen)
  const handleTouchStart = (e) => {
    if (e.touches && e.touches[0]) {
      handleDragStart(e.touches[0].clientX);
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches && e.touches[0]) {
      handleDragMove(e.touches[0].clientX);
    }
  };

  const handleTouchEnd = () => {
    handleDragEnd();
  };

  const handleItemClick = (film) => {
    // Nếu vừa thực hiện thao tác kéo lướt thì không kích hoạt sự kiện click
    if (hasMovedRef.current) return;
    if (onSelectFilm) onSelectFilm(film);
  };

  return (
    <div
      ref={sliderRef}
      className={`hero-slider-container ${isDragging ? 'dragging' : ''}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Track chứa toàn bộ các slide - dịch chuyển ngang mượt mà khi lướt */}
      <div
        className="hero-slider-track"
        style={{
          transform: `translateX(calc(-${currentIndex * 100}% + ${dragOffset}px))`,
          transition: isDragging ? 'none' : 'transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)',
        }}
      >
        {films.map((film, index) => {
          const bgImage = getImageUrl(film.thumb_url || film.poster_url, cdnDomain);
          return (
            <div
              key={film._id || film.slug || index}
              className="hero-slide-item"
            >
              {/* Background ảnh kèm lớp gradient */}
              <div
                className="hero-slide-bg"
                style={{ backgroundImage: `url(${bgImage})` }}
              >
                <div className="hero-slide-overlay"></div>
              </div>

              {/* Thông tin phim */}
              <div className="hero-slide-content">
                <h1 className="hero-film-title">{film.name}</h1>
                <p className="hero-film-sub">{film.origin_name}</p>

                <div className="hero-film-meta">
                  <span className="meta-item">
                    <Calendar size={14} /> {film.year || '2026'}
                  </span>
                  {film.episode_current && (
                    <span className="meta-badge">
                      {formatEpisode(film.episode_current, film.episode_total)}
                    </span>
                  )}
                  {film.quality && (
                    <span className="meta-badge quality">{film.quality}</span>
                  )}
                  {film.lang && (
                    <span className="meta-badge lang">{film.lang}</span>
                  )}
                </div>

                <div className="hero-slider-actions">
                  <button
                    type="button"
                    className="btn-hero-play"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleItemClick(film);
                    }}
                  >
                    <Play size={18} fill="#fff" />
                    <span>Xem Ngay</span>
                  </button>
                  <button
                    type="button"
                    className="btn-hero-info"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleItemClick(film);
                    }}
                  >
                    <Info size={18} />
                    <span>Thông Tin</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Nút Previous & Next */}
      <button
        type="button"
        className="slider-arrow prev"
        onClick={(e) => {
          e.stopPropagation();
          handlePrev();
        }}
        aria-label="Phim trước"
      >
        <ChevronLeft size={24} />
      </button>

      <button
        type="button"
        className="slider-arrow next"
        onClick={(e) => {
          e.stopPropagation();
          handleNext();
        }}
        aria-label="Phim tiếp theo"
      >
        <ChevronRight size={24} />
      </button>

      {/* Thanh chấm tròn (Indicators) */}
      <div className="slider-indicators">
        {films.map((film, index) => (
          <button
            key={film._id || film.slug || index}
            type="button"
            className={`indicator-dot ${index === currentIndex ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setCurrentIndex(index);
            }}
            aria-label={`Chuyển đến phim ${film.name}`}
            title={film.name}
          />
        ))}
      </div>
    </div>
  );
}

export default HeroSlider;
