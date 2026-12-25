import { useRef, useState } from 'react';
import { getImageUrl } from '../utils/image';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { useHoverPreview } from '../utils/useHoverPreview';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MovieHoverCard from './MovieHoverCard';
import './css/RankingRow.css';

function RankingRow({
  title = 'Bảng Xếp Hạng',
  icon,
  films = [],
  cdnDomain = DEFAULT_CDN_IMAGE,
  onSelectFilm,
  loading = false,
}) {
  const scrollRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);
  const hasMovedRef = useRef(false);
  const {
    hoverOpen,
    hoveredFilm,
    anchorRect,
    handleTriggerEnter,
    scheduleClose,
    handlePreviewEnter,
    closeImmediately,
  } = useHoverPreview();

  // Cuộn bằng nút mũi tên
  const handleScroll = (direction) => {
    closeImmediately();
    if (!scrollRef.current) return;
    const scrollAmount = 480;
    scrollRef.current.scrollBy({
      left: direction * scrollAmount,
      behavior: 'smooth',
    });
  };

  // Drag to scroll
  const handleMouseDown = (e) => {
    if (!scrollRef.current || e.button !== 0) return;
    closeImmediately();
    setIsDragging(true);
    hasMovedRef.current = false;
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeftState(scrollRef.current.scrollLeft);
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !scrollRef.current) return;
    const x = e.pageX - scrollRef.current.offsetLeft;
    const diff = Math.abs(x - startX);
    if (diff > 5) {
      hasMovedRef.current = true;
    }
    const walk = (x - startX) * 1.4;
    scrollRef.current.scrollLeft = scrollLeftState - walk;
  };

  const handleCardClick = (film) => {
    if (hasMovedRef.current) return;
    if (onSelectFilm) onSelectFilm(film);
  };

  // Định dạng hiển thị số tập
  const formatEpisodeText = (film) => {
    if (film.episode_total) {
      return `All ${film.episode_total} EPs`;
    }
    if (film.episode_current) {
      const numMatch = film.episode_current.match(/\d+/);
      return numMatch ? `All ${numMatch[0]} EPs` : film.episode_current;
    }
    return 'Full HD';
  };

  return (
    <section className="ranking-section">
      {/* Header: Tiêu đề */}
      <div className="ranking-header">
        <div className="ranking-title-wrap">
          {icon ? (
            <span className="ranking-icon">{icon}</span>
          ) : (
            <i className="fa-solid fa-trophy ranking-icon"></i>
          )}
          <h2 className="ranking-title">{title}</h2>
        </div>
      </div>

      {/* Vùng Bảng Xếp Hạng kèm 2 nút bấm ở 2 mép */}
      <div className="ranking-track-container">
        {/* Nút lướt Trái ở mép trái */}
        <button
          type="button"
          className="ranking-edge-btn prev"
          onClick={() => handleScroll(-1)}
          aria-label="Lướt sang trái"
        >
          <ChevronLeft size={22} />
        </button>

        {loading ? (
          <div className="ranking-skeleton-wrap">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="ranking-skeleton-card">
                <div className="ranking-sk-poster"></div>
                <div className="ranking-sk-number">{i + 1}</div>
                <div className="ranking-sk-body">
                  <div className="ranking-sk-line title"></div>
                  <div className="ranking-sk-line sub"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            ref={scrollRef}
            className={`ranking-slider ${isDragging ? 'dragging' : ''}`}
            onMouseDown={handleMouseDown}
            onMouseLeave={handleMouseUpOrLeave}
            onMouseUp={handleMouseUpOrLeave}
            onMouseMove={handleMouseMove}
          >
            {films.map((film, index) => {
              const rankNumber = index + 1;
              const imageSrc = getImageUrl(film.poster_url || film.thumb_url, cdnDomain);

              return (
                <article
                  key={film._id || film.slug || index}
                  className={`ranking-card rank-${rankNumber}`}
                  onClick={() => handleCardClick(film)}
                  onMouseEnter={(e) => {
                    if (!isDragging) handleTriggerEnter(film, e.currentTarget);
                  }}
                  onMouseLeave={scheduleClose}
                >
                  {/* Poster phim với gradient hòa vào thân card */}
                  <div className="ranking-poster-wrap">
                    <img
                      src={imageSrc}
                      alt={film.name}
                      className="ranking-poster"
                      loading="lazy"
                    />
                    <div className="ranking-poster-gradient"></div>
                  </div>

                  {/* Con số to hơn nằm giữa phần ảnh và phần thông tin bên dưới */}
                  <div className={`ranking-number rank-${rankNumber}`}>
                    {rankNumber}
                  </div>

                  {/* Phần thông tin bên dưới: Tên + Số tập */}
                  <div className="ranking-body">
                    <h3 className="ranking-film-title" title={film.name}>
                      {film.origin_name || film.name}
                    </h3>
                    <p className="ranking-episode">{formatEpisodeText(film)}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Nút lướt Phải ở mép phải */}
        <button
          type="button"
          className="ranking-edge-btn next"
          onClick={() => handleScroll(1)}
          aria-label="Lướt sang phải"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      <MovieHoverCard
        key={hoveredFilm?.slug || 'ranking-hover'}
        isOpen={hoverOpen}
        anchorRect={anchorRect}
        film={hoveredFilm}
        cdnDomain={cdnDomain}
        onMouseEnter={handlePreviewEnter}
        onMouseLeave={scheduleClose}
        onClose={closeImmediately}
        onSelect={onSelectFilm}
      />
    </section>
  );
}

export default RankingRow;
