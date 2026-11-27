import { useState } from 'react';
import { Film } from 'lucide-react';

export default function GenreDonutChart({
  realGenres = [],
  analyzedMovieCount = 0,
  donutRadius = 52,
}) {
  const [hoveredGenre, setHoveredGenre] = useState(null);

  return (
    <div className="admin-panel-card">
      <div className="panel-header">
        <div>
          <h3 className="panel-title">Phân Bổ Thể Loại Yêu Thích</h3>
          <p className="panel-desc">Tỷ lệ lượt xem và yêu thích theo thể loại</p>
        </div>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '4px 10px',
            borderRadius: '8px',
            background: 'rgba(239, 68, 68, 0.1)',
            color: '#f87171',
            fontSize: '11.5px',
            fontWeight: 700,
          }}
        >
          <Film size={12} />
          <span>
            {analyzedMovieCount > 0 ? `${analyzedMovieCount} Phim thực tế` : 'Kho phim K-Film'}
          </span>
        </div>
      </div>

      <div className="genre-chart-body">
        {/* Donut Chart SVG */}
        <div className="genre-donut-wrap">
          <svg viewBox="0 0 140 140" className="genre-donut-svg">
            <circle
              cx="70"
              cy="70"
              r={donutRadius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.04)"
              strokeWidth="14"
            />
            {realGenres.map((slice, idx) => (
              <circle
                key={idx}
                cx="70"
                cy="70"
                r={donutRadius}
                fill="none"
                stroke={slice.color}
                strokeWidth={hoveredGenre === slice.name ? '16' : '14'}
                strokeDasharray={slice.strokeDasharray}
                strokeDashoffset={slice.strokeDashoffset}
                style={{
                  transition: 'stroke-width 0.2s ease, opacity 0.2s ease',
                  opacity: hoveredGenre && hoveredGenre !== slice.name ? 0.45 : 1,
                  cursor: 'pointer',
                }}
                onMouseEnter={() => setHoveredGenre(slice.name)}
                onMouseLeave={() => setHoveredGenre(null)}
              />
            ))}
          </svg>
          <div className="genre-donut-center">
            <span className="genre-donut-pct">
              {hoveredGenre
                ? `${realGenres.find((g) => g.name === hoveredGenre)?.pct}%`
                : '100%'}
            </span>
            <span className="genre-donut-sub">{hoveredGenre || 'Thị hiếu'}</span>
          </div>
        </div>

        {/* Danh sách thanh thể loại */}
        <div className="genre-bars-list">
          {realGenres.map((genre, idx) => {
            const isHovered = hoveredGenre === genre.name;
            return (
              <div
                key={idx}
                className={`genre-bar-item ${isHovered ? 'active' : ''}`}
                onMouseEnter={() => setHoveredGenre(genre.name)}
                onMouseLeave={() => setHoveredGenre(null)}
              >
                <div className="genre-bar-header">
                  <div className="genre-bar-title-wrap">
                    <span className="genre-color-dot" style={{ background: genre.color }} />
                    <span>{genre.name}</span>
                  </div>
                  <span className="genre-bar-value">
                    <span className="genre-pct">{genre.pct}%</span> • {genre.views}
                  </span>
                </div>
                <div className="genre-progress-track">
                  <div
                    className="genre-progress-fill"
                    style={{
                      width: `${genre.pct}%`,
                      background: genre.gradient,
                      boxShadow: isHovered ? `0 0 10px ${genre.color}88` : 'none',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
