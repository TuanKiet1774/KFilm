import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getImageUrl } from '../utils/image';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { formatEpisode } from '../utils/format';
import { Play, ChevronLeft, ChevronRight, Info, Calendar } from 'lucide-react';
import './css/HeroSlider.css';

function HeroSlider({ films = [], cdnDomain = DEFAULT_CDN_IMAGE, onSelectFilm, loading = false }) {
  const navigate = useNavigate();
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

  useEffect(() => {
    if (total <= 1 || isPaused || isDragging) return;

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % total);
    }, 5000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [total, isPaused, isDragging]);

  if (loading || (!films || films.length === 0)) {
    if (loading) {
      return (
        <div className="hero-slider-skeleton cat-hero-skeleton">
          <div className="hero-skeleton-content cat-hero-skeleton-content">
            <div className="hero-sk-tag cat-sk-tag"></div>
            <div className="hero-sk-title cat-sk-title"></div>
            <div className="hero-sk-sub cat-sk-subtitle"></div>
            <div className="hero-sk-meta cat-sk-meta"></div>
            <div className="hero-sk-actions cat-sk-actions">
              <div className="hero-sk-btn cat-sk-btn"></div>
              <div className="hero-sk-btn secondary cat-sk-btn secondary"></div>
            </div>
          </div>
        </div>
      );
    }
    return null;
  }

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const handleDragStart = (clientX) => {
    startXRef.current = clientX;
    isDraggingRef.current = true;
    hasMovedRef.current = false;
    setIsDragging(true);
  };

  const handleDragMove = (clientX) => {
    if (!isDraggingRef.current) return;
    const diff = clientX - startXRef.current;

    if (Math.abs(diff) > 5) {
      hasMovedRef.current = true;
    }

    if ((currentIndex === 0 && diff > 0) || (currentIndex === total - 1 && diff < 0)) {
      setDragOffset(diff * 0.3);
    } else {
      setDragOffset(diff);
    }
  };

  const handleDragEnd = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    const threshold = 60; 
    if (dragOffset < -threshold) {
      handleNext();
    } else if (dragOffset > threshold) {
      handlePrev();
    }
    setDragOffset(0);
  };

  const handleMouseDown = (e) => {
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
    if (hasMovedRef.current) return;
    if (onSelectFilm) onSelectFilm(film);
  };

  const handlePlayClick = (film) => {
    if (hasMovedRef.current) return;
    if (film?.slug) {
      navigate(`/xem-phim/${film.slug}`);
    }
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
              <div
                className="hero-slide-bg"
                style={{ backgroundImage: `url(${bgImage})` }}
              >
                <div className="hero-slide-overlay"></div>
              </div>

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
                      handlePlayClick(film);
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
