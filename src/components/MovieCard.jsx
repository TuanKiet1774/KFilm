import { getImageUrl } from '../utils/image';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { formatEpisode } from '../utils/format';
import { Play } from 'lucide-react';
import './css/MovieCard.css';

function MovieCard({ film, cdnDomain = DEFAULT_CDN_IMAGE, onSelect, skeleton = false }) {
  if (skeleton || !film) {
    return (
      <div className="movie-card skeleton-card">
        <div className="card-poster-wrap skeleton-poster"></div>
        <div className="card-body">
          <div className="skeleton-line title"></div>
          <div className="skeleton-line origin"></div>
          <div className="card-footer">
            <div className="skeleton-pill"></div>
            <div className="skeleton-pill ep"></div>
          </div>
        </div>
      </div>
    );
  }

  const imageSrc = getImageUrl(film.poster_url || film.thumb_url, cdnDomain);

  return (
    <article
      className="movie-card"
      onClick={() => onSelect && onSelect(film)}
      title={film.name}
    >
      <div className="card-poster-wrap">
        <img
          src={imageSrc}
          alt={film.name}
          className="card-poster"
          loading="lazy"
          onError={(e) => {
            // Fallback nếu ảnh thumb_url lỗi
            if (film.poster_url && e.target.src !== getImageUrl(film.poster_url, cdnDomain)) {
              e.target.src = getImageUrl(film.poster_url, cdnDomain);
            }
          }}
        />
        <div className="card-play-hover">
          <div className="card-play-icon">
            <Play size={20} fill="#fff" />
          </div>
        </div>
      </div>

      <div className="card-body">
        <h3 className="card-title">{film.name}</h3>
        <p className="card-origin-title">{film.origin_name || '...'}</p>
        <div className="card-footer">
          <span className="card-year">{film.year || '2026'}</span>
          <span className="card-episode">
            {formatEpisode(film.episode_current, film.episode_total)}
          </span>
        </div>
      </div>
    </article>
  );
}

export default MovieCard;
