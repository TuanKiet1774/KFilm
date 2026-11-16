import { useRef, useState } from 'react';
import MovieCard from './MovieCard';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import './MovieRow.css';

/**
 * Reusable MovieRow Component
 * Hỗ trợ kéo chuột để cuộn và 2 nút mũi tên trái / phải nằm ở 2 mép dải phim
 */
function MovieRow({
  title,
  icon,
  films = [],
  cdnDomain = DEFAULT_CDN_IMAGE,
  onSeeMore,
  onSelectFilm,
  loading = false,
}) {
  const scrollRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);

  // Cuộn bằng nút mũi tên
  const handleScroll = (direction) => {
    if (!scrollRef.current) return;
    const scrollAmount = 480;
    scrollRef.current.scrollBy({
      left: direction * scrollAmount,
      behavior: 'smooth',
    });
  };

  // Bắt đầu kéo chuột
  const handleMouseDown = (e) => {
    if (!scrollRef.current || e.button !== 0) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeftState(scrollRef.current.scrollLeft);
  };

  // Dừng kéo khi thả chuột hoặc chuột rời khỏi vùng
  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  // Đang kéo chuột
  const handleMouseMove = (e) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.4;
    scrollRef.current.scrollLeft = scrollLeftState - walk;
  };

  return (
    <section className="movie-row-section">
      {/* Header: Tiêu đề + Nút Xem thêm */}
      <div className="movie-row-header">
        <div className="movie-row-title-wrap">
          {icon && <span className="movie-row-icon">{icon}</span>}
          <h2 className="movie-row-title">{title}</h2>
        </div>

        {/* Nút Xem thêm */}
        {onSeeMore && (
          <button
            type="button"
            className="btn-see-more"
            onClick={onSeeMore}
          >
            <span>Xem thêm</span>
            <ArrowRight size={15} />
          </button>
        )}
      </div>

      {/* Vùng dải phim kèm nút bấm Trái / Phải ở 2 mép */}
      <div className="movie-row-track-container">
        {/* Nút lướt Trái ở mép trái */}
        <button
          type="button"
          className="row-edge-btn prev"
          onClick={() => handleScroll(-1)}
          aria-label="Lướt sang trái"
        >
          <ChevronLeft size={22} />
        </button>

        {loading ? (
          <div className="row-skeleton-wrap">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="row-skeleton-card"></div>
            ))}
          </div>
        ) : (
          <div
            ref={scrollRef}
            className={`movie-row-slider ${isDragging ? 'dragging' : ''}`}
            onMouseDown={handleMouseDown}
            onMouseLeave={handleMouseUpOrLeave}
            onMouseUp={handleMouseUpOrLeave}
            onMouseMove={handleMouseMove}
          >
            {films.map((film) => (
              <div key={film._id || film.slug} className="movie-row-item">
                <MovieCard
                  film={film}
                  cdnDomain={cdnDomain}
                  onSelect={onSelectFilm}
                />
              </div>
            ))}
          </div>
        )}

        {/* Nút lướt Phải ở mép phải */}
        <button
          type="button"
          className="row-edge-btn next"
          onClick={() => handleScroll(1)}
          aria-label="Lướt sang phải"
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </section>
  );
}

export default MovieRow;
