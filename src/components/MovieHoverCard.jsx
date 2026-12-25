import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Play, Bookmark, Share2, Check, X, Film } from 'lucide-react';
import {
  filmService,
  favoriteService,
  watchHistoryService,
  FAVORITES_CHANGE_EVENT,
} from '../services';
import { getImageUrl } from '../utils/image';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { formatEpisode, getYouTubeEmbedUrl } from '../utils/format';
import { isUserLoggedIn } from '../utils/auth';
import LoginRequiredModal from './LoginRequiredModal';
import './css/MovieHoverCard.css';

const detailCache = new Map();

const PREVIEW_WIDTH = 500;
const ESTIMATED_HEIGHT = 480;

/**
 * Khung xem trước thông tin phim nổi lên khi hover vào MovieCard
 */
export default function MovieHoverCard({
  isOpen = false,
  anchorRect = null,
  film,
  cdnDomain = DEFAULT_CDN_IMAGE,
  onMouseEnter,
  onMouseLeave,
  onClose,
  onSelect,
}) {
  const navigate = useNavigate();
  const previewRef = useRef(null);
  const [detailData, setDetailData] = useState(() =>
    film?.slug && detailCache.has(film.slug) ? detailCache.get(film.slug) : null
  );
  const [fetchedSlug, setFetchedSlug] = useState(() =>
    film?.slug && detailCache.has(film.slug) ? film.slug : ''
  );
  const loadingDetail = Boolean(film?.slug && fetchedSlug !== film.slug && !detailData);
  const [isBookmarked, setIsBookmarked] = useState(() =>
    Boolean(film?.slug && isUserLoggedIn() && favoriteService.isFavorite(film.slug))
  );
  const [isTrailerOpen, setIsTrailerOpen] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [copied, setCopied] = useState(false);

  // Đồng bộ trạng thái yêu thích khi có thay đổi
  useEffect(() => {
    const syncFav = () => {
      setIsBookmarked(
        Boolean(film?.slug && isUserLoggedIn() && favoriteService.isFavorite(film.slug))
      );
    };
    syncFav();
    window.addEventListener(FAVORITES_CHANGE_EVENT, syncFav);
    return () => window.removeEventListener(FAVORITES_CHANGE_EVENT, syncFav);
  }, [film?.slug]);

  // Tải bổ sung chi tiết (trailer_url, điểm IMDb/TMDB, thể loại) khi mở khung hover
  useEffect(() => {
    if (!isOpen || !film?.slug) return undefined;
    if (detailCache.has(film.slug)) {
      return undefined;
    }

    let isCancelled = false;

    filmService
      .getFilmDetail(film.slug)
      .then((res) => {
        if (isCancelled) return;
        const movie = res?.movie || res?.data?.movie || null;
        const episodes = res?.episodes || res?.data?.episodes || [];
        const payload = movie ? { movie, episodes } : null;
        if (payload) {
          detailCache.set(film.slug, payload);
          setDetailData(payload);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!isCancelled) setFetchedSlug(film.slug);
      });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, film?.slug]);

  // Đóng modal trailer bằng ESC
  useEffect(() => {
    if (!isTrailerOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsTrailerOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isTrailerOpen]);

  const position = useMemo(() => {
    if (!anchorRect || typeof window === 'undefined') {
      return { top: 0, left: 0, rawTop: 0, width: PREVIEW_WIDTH };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(PREVIEW_WIDTH, vw - 24);
    const rawLeft = anchorRect.left + anchorRect.width / 2 - width / 2;
    const left = Math.max(12, Math.min(vw - width - 12, rawLeft));

    const rawTop = anchorRect.top - 26;
    const top = Math.max(76, Math.min(vh - ESTIMATED_HEIGHT - 16, rawTop));
    return { top, left, rawTop, width };
  }, [anchorRect]);

  // Đo chiều cao thực tế của khung xem trước để căn chỉnh không bị che khuất ở mép dưới/trên màn hình
  useLayoutEffect(() => {
    const el = previewRef.current;
    if (!isOpen || !el || !anchorRect || typeof window === 'undefined') return;
    const realHeight = el.offsetHeight;
    if (!realHeight) return;
    const vh = window.innerHeight;
    const maxTop = Math.max(16, vh - realHeight - 16);
    const minTop = Math.min(76, maxTop);
    const clampedTop = Math.max(minTop, Math.min(maxTop, position.rawTop));
    el.style.top = `${clampedTop}px`;
  }, [isOpen, anchorRect, detailData, position.rawTop]);

  if (typeof document === 'undefined' || !film) return null;
  if (typeof window !== 'undefined' && window.innerWidth <= 768 && !isTrailerOpen && !showLoginPrompt) {
    return null;
  }
  if (!isOpen && !isTrailerOpen && !showLoginPrompt) return null;

  const movie = detailData?.movie || film;
  const episodes = detailData?.episodes || [];
  const backdropSrc = getImageUrl(
    movie.thumb_url || movie.poster_url || film.thumb_url || film.poster_url,
    cdnDomain
  );
  const categories = Array.isArray(movie.category)
    ? movie.category.filter((c) => c && c.name).slice(0, 3)
    : [];
  const episodeLabel = formatEpisode(
    movie.episode_current || film.episode_current,
    movie.episode_total || film.episode_total
  );
  const embedTrailerUrl = getYouTubeEmbedUrl(movie.trailer_url, true);

  const handleWatchNow = (e) => {
    e.stopPropagation();
    onClose?.();
    const savedProgress = watchHistoryService.getBestProgress(film.slug, null);
    if (episodes.length > 0) {
      const { serverIndex, episode } = watchHistoryService.resolveTargetPlayback(
        episodes,
        savedProgress,
        0
      );
      const params = new URLSearchParams();
      if (episode?.slug) params.set('tap', episode.slug);
      if (serverIndex > 0) params.set('server', String(serverIndex));
      const query = params.toString();
      navigate(`/xem-phim/${film.slug}${query ? `?${query}` : ''}`);
      return;
    }
    const tapQuery = savedProgress?.episodeSlug ? `?tap=${savedProgress.episodeSlug}` : '';
    navigate(`/xem-phim/${film.slug}${tapQuery}`);
  };

  const handleToggleLike = (e) => {
    e.stopPropagation();
    if (!isUserLoggedIn()) {
      onClose?.();
      setShowLoginPrompt(true);
      return;
    }
    const added = favoriteService.toggleFavorite({
      slug: film.slug,
      name: movie.name || film.name,
      origin_name: movie.origin_name || film.origin_name,
      thumb_url: movie.thumb_url || film.thumb_url,
      poster_url: movie.poster_url || film.poster_url,
      year: movie.year || film.year,
      quality: movie.quality || film.quality,
      episode_current: movie.episode_current || film.episode_current,
      episode_total: movie.episode_total || film.episode_total,
      category: movie.category || film.category,
    });
    setIsBookmarked(added);
  };

  const handleShare = (e) => {
    e.stopPropagation();
    try {
      const shareUrl = `${window.location.origin}/phim/${film.slug}`;
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleOpenTrailer = (e) => {
    e.stopPropagation();
    onClose?.();
    setIsTrailerOpen(true);
  };

  const handleCardClick = (e) => {
    e.stopPropagation();
    onClose?.();
    if (onSelect) {
      onSelect(film);
    } else {
      navigate(`/phim/${film.slug}`);
    }
  };

  return createPortal(
    <>
      {isOpen && anchorRect && (
        <div
          ref={previewRef}
          className="movie-hover-preview"
          style={{
            top: `${position.top}px`,
            left: `${position.left}px`,
            width: `${position.width}px`,
          }}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
          onClick={handleCardClick}
          role="dialog"
          aria-label={`Thông tin nhanh ${movie.name || film.name}`}
        >
          <div className="hover-preview-media">
            <img
              src={backdropSrc}
              alt={movie.name || film.name}
              className="hover-preview-img"
            />
            <div className="hover-preview-gradient" />
          </div>

          <div className="hover-preview-body">
            <h3 className="hover-preview-title">{movie.name || film.name}</h3>
            {(movie.origin_name || film.origin_name) && (
              <p className="hover-preview-origin">
                {movie.origin_name || film.origin_name}
              </p>
            )}

            <div className="hover-preview-actions">
              <button
                type="button"
                className="hover-btn hover-btn-watch"
                onClick={handleWatchNow}
              >
                <Play size={13} fill="currentColor" />
                <span>Xem ngay</span>
              </button>

              <button
                type="button"
                className={`hover-btn hover-btn-secondary ${isBookmarked ? 'liked' : ''}`}
                onClick={handleToggleLike}
              >
                <Bookmark
                  size={13}
                  fill={isBookmarked ? '#ef4444' : 'none'}
                  color={isBookmarked ? '#ef4444' : 'currentColor'}
                />
                <span>{isBookmarked ? 'Đã lưu' : 'Lưu Phim'}</span>
              </button>

              <button
                type="button"
                className={`hover-btn hover-btn-secondary ${copied ? 'copied' : ''}`}
                onClick={handleShare}
              >
                {copied ? (
                  <Check size={13} color="#22c55e" />
                ) : (
                  <Share2 size={13} />
                )}
                <span>{copied ? 'Đã chép' : 'Chia sẻ'}</span>
              </button>

              {embedTrailerUrl && (
                <button
                  type="button"
                  className="hover-btn hover-btn-trailer"
                  onClick={handleOpenTrailer}
                >
                  <Play size={13} fill="currentColor" />
                  <span>Xem Trailer</span>
                </button>
              )}
            </div>

            <div className="hover-preview-badges">
              {(movie.year || film.year) && (
                <span className="hover-badge">{movie.year || film.year}</span>
              )}
              {episodeLabel && (
                <span className="hover-badge">{episodeLabel}</span>
              )}
            </div>

            {categories.length > 0 && (
              <p className="hover-preview-genres">
                {categories.map((c) => c.name).join(' • ')}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Modal Xem Trailer */}
      {isTrailerOpen && (
        <div
          className="hover-trailer-backdrop"
          onClick={() => setIsTrailerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Trailer ${movie.name || film.name}`}
        >
          <div
            className="hover-trailer-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hover-trailer-header">
              <div className="hover-trailer-title-wrap">
                <Film size={18} className="hover-trailer-icon" />
                <h3>Trailer: {movie.name || film.name}</h3>
              </div>
              <button
                type="button"
                className="hover-trailer-close"
                onClick={() => setIsTrailerOpen(false)}
                aria-label="Đóng trailer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="hover-trailer-body">
              {loadingDetail ? (
                <div className="hover-trailer-empty">Đang tải trailer...</div>
              ) : embedTrailerUrl ? (
                <iframe
                  src={embedTrailerUrl}
                  title={`Trailer ${movie.name || film.name}`}
                  className="hover-trailer-iframe"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="hover-trailer-empty">
                  Phim này hiện chưa có trailer chính thức.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <LoginRequiredModal
        isOpen={showLoginPrompt}
        onClose={() => setShowLoginPrompt(false)}
        movieName={movie.name || film.name}
      />
    </>,
    document.body
  );
}
