import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { filmService, favoriteService, watchHistoryService, tmdbService, FAVORITES_CHANGE_EVENT } from '../services';
import { getImageUrl } from '../utils/image';
import { getYouTubeEmbedUrl } from '../utils/format';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { isUserLoggedIn } from '../utils/auth';
import { useSEO } from '../utils/seo';
import { MovieRow, LoginRequiredModal, ServerSelector, CastSection } from '../components';
import ErrorPage from './ErrorPage';
import {
  Calendar,
  Clock,
  Film,
  Globe,
  Tv,
  Bookmark,
  Share2,
  Play,
  Check,
  Info,
  X,
} from 'lucide-react';
import './css/FilmDetail.css';

const stripHtml = (html) => {
  if (!html) return '';
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
};

const EPISODES_PER_BATCH = 55;

function FilmDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [activeServerIndex, setActiveServerIndex] = useState(0);
  const [visibleEpisodeCount, setVisibleEpisodeCount] = useState(EPISODES_PER_BATCH);
  const [relatedCategoryRows, setRelatedCategoryRows] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [tmdbCast, setTmdbCast] = useState([]);
  const [loadingCast, setLoadingCast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isBookmarked, setIsBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expandSynopsis, setExpandSynopsis] = useState(false);
  const [isTrailerOpen, setIsTrailerOpen] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [remoteProgress, setRemoteProgress] = useState(null);

  const filmTitle = movie
    ? `${movie.name}${movie.origin_name ? ` (${movie.origin_name})` : ''}${movie.year ? ` - ${movie.year}` : ''}`
    : 'Thông tin phim';

  const filmDescription = movie
    ? (stripHtml(movie.content)?.slice(0, 160) || `Xem phim ${movie.name} chất lượng cao Full HD vietsub, thuyết minh miễn phí tại K'Film.`)
    : "Xem chi tiết thông tin bộ phim, trailer, dàn diễn viên và các tập phim tại K'Film.";

  const filmImage = movie
    ? getImageUrl(movie.poster_url || movie.thumb_url, DEFAULT_CDN_IMAGE)
    : undefined;

  const filmJsonLd = movie
    ? {
        '@context': 'https://schema.org',
        '@type': movie.type === 'series' || Number(movie.episode_total) > 1 ? 'TVSeries' : 'Movie',
        name: movie.name,
        alternateName: movie.origin_name || undefined,
        description: filmDescription,
        image: filmImage,
        datePublished: movie.year ? String(movie.year) : undefined,
        genre: Array.isArray(movie.category)
          ? movie.category.map((c) => c.name).filter(Boolean)
          : undefined,
        actor: Array.isArray(movie.actor)
          ? movie.actor
              .filter(Boolean)
              .slice(0, 12)
              .map((name) => ({ '@type': 'Person', name }))
          : undefined,
        director: Array.isArray(movie.director)
          ? movie.director.filter(Boolean).map((name) => ({ '@type': 'Person', name }))
          : undefined,
      }
    : null;

  useSEO({
    title: filmTitle,
    description: filmDescription,
    image: filmImage,
    type: 'video.movie',
    jsonLd: filmJsonLd,
  });

  useEffect(() => {
    if (isTrailerOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
          setIsTrailerOpen(false);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isTrailerOpen]);

  useEffect(() => {
    let isCancelled = false;

    const fetchFilm = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await filmService.getFilmDetail(slug);
        if (isCancelled) return;

        const movieData = res?.movie || res?.data?.movie;
        if (!movieData) {
          throw new Error('Không tìm thấy thông tin bộ phim!');
        }

        setMovie(movieData);
        const epData = res?.episodes || res?.data?.episodes || [];
        setEpisodes(epData);
        setActiveServerIndex(0);
        setVisibleEpisodeCount(EPISODES_PER_BATCH);
        setIsBookmarked(isUserLoggedIn() && favoriteService.isFavorite(slug));
        setTmdbCast([]);

        // Tải thông tin diễn viên từ TMDB (chạy song song không chặn giao diện chính)
        if (tmdbService.isConfigured()) {
          setLoadingCast(true);
          tmdbService
            .getMovieCast(movieData)
            .then(({ cast }) => {
              if (!isCancelled) {
                setTmdbCast(Array.isArray(cast) ? cast : []);
              }
            })
            .finally(() => {
              if (!isCancelled) {
                setLoadingCast(false);
              }
            });
        } else {
          setLoadingCast(false);
        }

        const categoriesData = Array.isArray(movieData.category) ? movieData.category : [];
        const validCats = categoriesData.filter((c) => c && c.slug).slice(0, 3);

        if (validCats.length > 0) {
          setLoadingRelated(true);
          try {
            const rowPromises = validCats.map(async (cat) => {
              try {
                const catRes = await filmService.getFilmsByCategory(cat.slug, 1, 14);
                const items = catRes?.data?.items || [];
                const filtered = items.filter((f) => f.slug !== movieData.slug);
                return {
                  name: cat.name,
                  slug: cat.slug,
                  films: filtered.slice(0, 10),
                  cdn: catRes?.data?.APP_DOMAIN_CDN_IMAGE || DEFAULT_CDN_IMAGE,
                };
              } catch (e) {
                console.warn(`Lỗi khi tải thể loại ${cat.slug}:`, e);
                return null;
              }
            });

            const rows = (await Promise.all(rowPromises)).filter(
              (r) => r && r.films && r.films.length > 0
            );

            if (!isCancelled) {
              setRelatedCategoryRows(rows);
            }
          } catch (e) {
            console.warn('Lỗi khi tải các dãy phim đề xuất:', e);
          } finally {
            if (!isCancelled) {
              setLoadingRelated(false);
            }
          }
        } else {
          setRelatedCategoryRows([]);
          setLoadingRelated(false);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Lỗi khi tải chi tiết phim:', err);
          setError(err.message || 'Không thể tải thông tin phim. Vui lòng thử lại sau!');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchFilm();

    const handleSyncFav = () => {
      setIsBookmarked(isUserLoggedIn() && favoriteService.isFavorite(slug));
    };
    window.addEventListener(FAVORITES_CHANGE_EVENT, handleSyncFav);

    return () => {
      isCancelled = true;
      window.removeEventListener(FAVORITES_CHANGE_EVENT, handleSyncFav);
    };
  }, [slug]);

  useEffect(() => {
    let isCancelled = false;
    if (!slug || !isUserLoggedIn()) return undefined;

    watchHistoryService
      .getProgress(slug)
      .then((prog) => {
        if (!isCancelled && prog) {
          setRemoteProgress(prog);
        }
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [slug]);

  const handleToggleBookmark = () => {
    if (!movie) return;
    if (!isUserLoggedIn()) {
      setShowLoginPrompt(true);
      return;
    }
    const isFav = favoriteService.toggleFavorite(movie);
    setIsBookmarked(isFav);
  };

  const handleShare = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleWatchNow = () => {
    if (!movie?.slug) return;
    const savedProgress = watchHistoryService.getBestProgress(movie.slug, remoteProgress);
    const { serverIndex, episode } = watchHistoryService.resolveTargetPlayback(
      episodes,
      savedProgress,
      activeServerIndex
    );
    const params = new URLSearchParams();
    if (episode?.slug) params.set('tap', episode.slug);
    if (serverIndex > 0) params.set('server', String(serverIndex));
    const query = params.toString();
    navigate(`/xem-phim/${movie.slug}${query ? `?${query}` : ''}`);
  };

  const handleSelectEpisode = (ep) => {
    if (!movie?.slug) return;
    const params = new URLSearchParams();
    if (ep?.slug) params.set('tap', ep.slug);
    if (activeServerIndex > 0) params.set('server', String(activeServerIndex));
    const query = params.toString();
    navigate(`/xem-phim/${movie.slug}${query ? `?${query}` : ''}`);
  };

  if (loading) {
    return (
      <div className="film-detail-page">
        <div className="detail-hero-skeleton">
          <div className="skeleton-backdrop"></div>
          <div className="detail-container">
            <div className="skeleton-breadcrumbs"></div>
            <div className="detail-main-grid">
              <div className="skeleton-poster-box"></div>
              <div className="skeleton-content-box">
                <div className="skeleton-title-line"></div>
                <div className="skeleton-sub-line"></div>
                <div className="skeleton-badge-row"></div>
                <div className="skeleton-para-line"></div>
                <div className="skeleton-para-line short"></div>
                <div className="skeleton-specs-grid"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <ErrorPage
        type={!movie ? '404' : '500'}
        title="Không tìm thấy thông tin phim"
        description={error || 'Thông tin bộ phim bạn yêu cầu không khả dụng hoặc đã bị gỡ bỏ.'}
        onRetry={() => window.location.reload()}
        showBackButton={true}
      />
    );
  }

  const posterSrc = getImageUrl(movie.poster_url || movie.thumb_url, DEFAULT_CDN_IMAGE);
  const backdropSrc = getImageUrl(movie.thumb_url || movie.poster_url, DEFAULT_CDN_IMAGE);
  const cleanSynopsis = stripHtml(movie.content) || 'Nội dung bộ phim đang được cập nhật...';
  const shouldTruncate = cleanSynopsis.length > 320;
  const displayedSynopsis =
    shouldTruncate && !expandSynopsis
      ? `${cleanSynopsis.slice(0, 320)}...`
      : cleanSynopsis;

  const categories = Array.isArray(movie.category) ? movie.category : [];
  const countries = Array.isArray(movie.country) ? movie.country : [];
  const actors = Array.isArray(movie.actor)
    ? movie.actor.filter((a) => a && a.trim() !== '')
    : [];
  const directors = Array.isArray(movie.director)
    ? movie.director.filter((d) => d && d.trim() !== '')
    : [];

  const currentServer = episodes[activeServerIndex] || episodes[0];
  const episodeList = currentServer?.server_data || [];
  const displayedEpisodes = episodeList.slice(0, visibleEpisodeCount);
  const hasMoreEpisodes = episodeList.length > visibleEpisodeCount;
  const embedTrailerUrl = getYouTubeEmbedUrl(movie.trailer_url);

  return (
    <div className="film-detail-page">
      <div
        className="detail-backdrop"
        style={{ backgroundImage: `url(${backdropSrc})` }}
      >
        <div className="detail-backdrop-overlay"></div>
      </div>

      <div className="detail-container">
        <div className="detail-top-nav">
          <nav className="detail-breadcrumbs" aria-label="Đường dẫn trang">
            <Link to="/">Trang chủ</Link>
            <span className="breadcrumb-separator">/</span>
            {categories.length > 0 ? (
              <Link to={`/tim-kiem?genre=${categories[0].slug}`}>
                {categories[0].name}
              </Link>
            ) : (
              <span>Chi tiết</span>
            )}
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">{movie.name}</span>
          </nav>
        </div>

        <div className="detail-main-grid">
          <aside className="detail-poster-col">
            <div className="detail-poster-sticky-wrap">
              <div className="detail-poster-card">
                <img
                  src={posterSrc}
                  alt={movie.name}
                  className="detail-poster-img"
                />
              </div>

              <div className="detail-action-buttons">
                {embedTrailerUrl && (
                  <button
                    type="button"
                    className="btn-action-trailer"
                    onClick={() => setIsTrailerOpen(true)}
                  >
                    <Play size={18} fill="#fff" />
                    <span>Xem Trailer</span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn-action-watch"
                  onClick={handleWatchNow}
                >
                  <Play size={18} fill="#fff" />
                  <span>Xem Ngay</span>
                </button>

                <div className="detail-action-subrow">
                  <button
                    type="button"
                    className={`btn-action-bookmark ${isBookmarked ? 'bookmarked' : ''}`}
                    onClick={handleToggleBookmark}
                    title={isBookmarked ? 'Đã lưu vào danh sách yêu thích' : 'Lưu vào danh sách'}
                  >
                    <Bookmark size={16} fill={isBookmarked ? '#ef4444' : 'none'} />
                    <span>{isBookmarked ? 'Đã Lưu' : 'Lưu Phim'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn-action-share"
                    onClick={handleShare}
                    title="Sao chép liên kết phim"
                  >
                    {copied ? <Check size={16} color="#22c55e" /> : <Share2 size={16} />}
                    <span>{copied ? 'Đã Chép' : 'Chia Sẻ'}</span>
                  </button>
                </div>
              </div>
            </div>
          </aside>

          <section className="detail-info-col">
            <h1 className="detail-film-title">{movie.name}</h1>
            {movie.origin_name && (
              <h2 className="detail-film-origin">{movie.origin_name}</h2>
            )}

            <div className="detail-meta-chips">
              {movie.year && (
                <span className="meta-chip">
                  <Calendar size={14} />
                  <span>{movie.year}</span>
                </span>
              )}
              {movie.time && (
                <span className="meta-chip">
                  <Clock size={14} />
                  <span>{movie.time}</span>
                </span>
              )}
              {movie.episode_current && (
                <span className="meta-chip">
                  <Tv size={14} />
                  <span>{movie.episode_current}</span>
                </span>
              )}
              {movie.type && (
                <span className="meta-chip">
                  <Film size={14} />
                  <span>
                    {movie.type === 'series'
                      ? 'Phim Bộ'
                      : movie.type === 'single'
                        ? 'Phim Lẻ'
                        : movie.type === 'hoat-hinh'
                          ? 'Hoạt Hình'
                          : movie.type}
                  </span>
                </span>
              )}
            </div>

            {categories.length > 0 && (
              <div className="detail-genre-row">
                <span className="detail-label">Thể loại:</span>
                <div className="genre-pill-list">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id || cat.slug}
                      to={`/tim-kiem?genre=${cat.slug}`}
                      className="genre-pill-item"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {countries.length > 0 && (
              <div className="detail-genre-row">
                <span className="detail-label">Quốc gia:</span>
                <div className="genre-pill-list">
                  {countries.map((c) => (
                    <span key={c.id || c.slug} className="country-pill-item">
                      <Globe size={13} style={{ marginRight: 4 }} />
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {movie.quality && (
              <div className="detail-genre-row">
                <span className="detail-label">Chất lượng:</span>
                <div className="genre-pill-list">
                  <span className="quality-pill-item">{movie.quality}</span>
                </div>
              </div>
            )}

            {movie.lang && (
              <div className="detail-genre-row">
                <span className="detail-label">Bản dịch:</span>
                <div className="genre-pill-list">
                  <span className="lang-pill-item">{movie.lang}</span>
                </div>
              </div>
            )}

            <div className="detail-synopsis-section">
              <h3 className="detail-section-title">
                <Film size={18} className="section-title-icon" />
                <span>Nội Dung Phim</span>
              </h3>
              <p className="detail-synopsis-text">{displayedSynopsis}</p>
              {shouldTruncate && (
                <button
                  type="button"
                  className="btn-synopsis-toggle"
                  onClick={() => setExpandSynopsis(!expandSynopsis)}
                >
                  {expandSynopsis ? 'Thu gọn nội dung' : 'Xem toàn bộ tóm tắt'}
                </button>
              )}
            </div>

            <div className="detail-specs-card">
              <h3 className="detail-section-title">
                <Info size={18} className="section-title-icon" />
                <span>Thông Tin Chi Tiết Về Phim</span>
              </h3>
              <dl className="specs-list">
                <div className="spec-row">
                  <dt>Tên chính thức:</dt>
                  <dd>{movie.name}</dd>
                </div>
                <div className="spec-row">
                  <dt>Tên quốc tế / gốc:</dt>
                  <dd>{movie.origin_name || 'Đang cập nhật'}</dd>
                </div>
                <div className="spec-row">
                  <dt>Đạo diễn:</dt>
                  <dd>
                    {directors.length > 0 ? directors.join(', ') : 'Đang cập nhật'}
                  </dd>
                </div>
                <div className="spec-row">
                  <dt>Dàn diễn viên:</dt>
                  <dd>
                    {actors.length > 0 ? actors.join(', ') : 'Đang cập nhật'}
                  </dd>
                </div>
                <div className="spec-row">
                  <dt>Tổng số tập:</dt>
                  <dd>{movie.episode_total ? `${movie.episode_total} Tập` : 'Đang cập nhật'}</dd>
                </div>
                <div className="spec-row">
                  <dt>Chất lượng phát:</dt>
                  <dd>{movie.quality || 'Full HD'}</dd>
                </div>
                <div className="spec-row">
                  <dt>Bản dịch / Ngôn ngữ:</dt>
                  <dd>{movie.lang || 'Phụ đề Tiếng Việt'}</dd>
                </div>
                {movie.view !== undefined && (
                  <div className="spec-row">
                    <dt>Lượt theo dõi / xem:</dt>
                    <dd>{Number(movie.view || 0).toLocaleString()} lượt</dd>
                  </div>
                )}
              </dl>
            </div>
          </section>
        </div>

        {episodes.length > 0 && (
          <ServerSelector
            servers={episodes}
            activeServerIndex={activeServerIndex}
            onSelectServer={(idx) => {
              setActiveServerIndex(idx);
              setVisibleEpisodeCount(EPISODES_PER_BATCH);
            }}
          />
        )}

        {episodes.length > 0 && episodeList.length > 0 && (
          <section id="detail-episodes" className="detail-episodes-section">
            <div className="episodes-header">
              <h3 className="detail-section-title">
                <Tv size={20} className="section-title-icon" />
                <span>Danh Sách Tập Phim</span>
              </h3>
            </div>

            <div className="episodes-pill-grid">
              {displayedEpisodes.map((ep, i) => (
                <button
                  key={ep.slug || `ep-${i}`}
                  type="button"
                  className="episode-item-pill"
                  title={ep.filename || ep.name}
                  onClick={() => handleSelectEpisode(ep)}
                >
                  <span className="ep-pill-name">{ep.name || `Tập ${i + 1}`}</span>
                </button>
              ))}
            </div>

            {hasMoreEpisodes && (
              <div className="episodes-more-wrap">
                <button
                  type="button"
                  className="btn-more-episodes"
                  onClick={() => setVisibleEpisodeCount((prev) => prev + EPISODES_PER_BATCH)}
                >
                  <span>
                    Xem thêm
                  </span>
                </button>
              </div>
            )}
          </section>
        )}

        <CastSection
          key={slug}
          tmdbCast={tmdbCast}
          fallbackActors={actors}
          loading={loadingCast}
        />

        {relatedCategoryRows.length > 0 && (
          <div className="detail-related-sections">
            {relatedCategoryRows.map((catRow) => (
              <MovieRow
                key={catRow.slug}
                title={`Phim ${catRow.name}`}
                icon={<i className="fa-solid fa-layer-group"></i>}
                films={catRow.films}
                cdnDomain={catRow.cdn}
                onSeeMore={() => navigate(`/tim-kiem?genre=${catRow.slug}`)}
                onSelectFilm={(selectedFilm) => {
                  if (selectedFilm?.slug) {
                    navigate(`/phim/${selectedFilm.slug}`);
                  }
                }}
                loading={loadingRelated}
              />
            ))}
          </div>
        )}

        {isTrailerOpen && embedTrailerUrl && (
          <div className="trailer-modal-root" role="dialog" aria-modal="true">
            <div
              className="trailer-modal-backdrop"
              onClick={() => setIsTrailerOpen(false)}
            />

            <div className="trailer-modal-container">
              <div className="trailer-modal-header">
                <div className="trailer-modal-title">
                  <Play size={15} fill="#ef4444" color="#ef4444" />
                  <span>Trailer: {movie.name}</span>
                </div>
                <button
                  type="button"
                  className="trailer-modal-close-btn"
                  onClick={() => setIsTrailerOpen(false)}
                  aria-label="Đóng trailer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="trailer-modal-video-wrap">
                <iframe
                  src={`${embedTrailerUrl}?autoplay=1`}
                  title={`Trailer ${movie.name}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="trailer-modal-iframe"
                ></iframe>
              </div>
            </div>
          </div>
        )}

        <LoginRequiredModal
          isOpen={showLoginPrompt}
          onClose={() => setShowLoginPrompt(false)}
          movieName={movie.name}
        />
      </div>
    </div>
  );
}

export default FilmDetail;
