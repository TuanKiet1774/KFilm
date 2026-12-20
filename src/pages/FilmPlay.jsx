import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { filmService, watchHistoryService, favoriteService, FAVORITES_CHANGE_EVENT } from '../services';
import { tmdbService } from '../services/tmdbService';
import { getImageUrl } from '../utils/image';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { isUserLoggedIn } from '../utils/auth';
import { useSEO } from '../utils/seo';
import { MovieRow, LoginRequiredModal, ServerSelector, CastSection } from '../components';
import VideoPlayer from '../components/VideoPlayer';
import ErrorPage from './ErrorPage';
import {
  Tv,
  Play,
  Bookmark,
  Share2,
  Check,
} from 'lucide-react';
import './css/FilmPlay.css';

const EPISODES_PER_BATCH = 55;
const COMPACT_EPISODES_STORAGE_KEY = 'kfilm_compact_episodes';

function readStoredCompactEpisodes() {
  try {
    const saved = localStorage.getItem(COMPACT_EPISODES_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

function FilmPlay() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [movie, setMovie] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [visibleEpisodeCount, setVisibleEpisodeCount] = useState(EPISODES_PER_BATCH);
  const [isCompactEpisodes, setIsCompactEpisodes] = useState(readStoredCompactEpisodes);
  const [tmdbCast, setTmdbCast] = useState([]);
  const [loadingCast, setLoadingCast] = useState(false);
  const [episodeStills, setEpisodeStills] = useState({});

  const [relatedCategoryRows, setRelatedCategoryRows] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isBookmarked, setIsBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [remoteProgress, setRemoteProgress] = useState(null);

  // Tải thông tin phim, danh sách tập và các dãy phim đề xuất theo thể loại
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

        const epData = res?.episodes || res?.data?.episodes || [];
        setMovie(movieData);
        setEpisodes(epData);
        setVisibleEpisodeCount(EPISODES_PER_BATCH);
        setIsBookmarked(isUserLoggedIn() && favoriteService.isFavorite(slug));

        // Tải song song danh sách diễn viên và ảnh thumbnail từng tập từ TMDB
        setTmdbCast([]);
        setEpisodeStills({});
        if (tmdbService.isConfigured()) {
          setLoadingCast(true);
          Promise.all([
            tmdbService.getMovieCast(movieData),
            tmdbService.getEpisodeStills(movieData),
          ])
            .then(([castRes, stillsRes]) => {
              if (!isCancelled) {
                setTmdbCast(castRes?.cast || []);
                setEpisodeStills(stillsRes || {});
              }
            })
            .catch(() => {})
            .finally(() => {
              if (!isCancelled) setLoadingCast(false);
            });
        } else {
          setLoadingCast(false);
        }

        // Tải tối đa 3 dãy phim đề xuất theo 3 thể loại đầu tiên của bộ phim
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
          console.error('Lỗi khi tải trang xem phim:', err);
          setError(err.message || 'Không thể tải trình phát phim. Vui lòng thử lại sau!');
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

  // Đồng bộ tiến độ xem từ máy chủ nếu đã đăng nhập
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

  const savedProgress = useMemo(
    () => watchHistoryService.getBestProgress(slug, remoteProgress),
    [slug, remoteProgress]
  );

  // Suy ra server & tập phim hiện tại trực tiếp từ URL query (?tap=...&server=...) hoặc từ lịch sử xem
  const activeServerIndex = useMemo(() => {
    if (!episodes || episodes.length === 0) return 0;
    const serverParam = searchParams.get('server');
    if (serverParam !== null) {
      const parsed = parseInt(serverParam, 10);
      return !Number.isNaN(parsed) && parsed >= 0 && parsed < episodes.length ? parsed : 0;
    }
    return watchHistoryService.resolveTargetPlayback(episodes, savedProgress).serverIndex;
  }, [episodes, searchParams, savedProgress]);

  const currentServer = episodes[activeServerIndex] || episodes[0] || null;
  const episodeList = useMemo(
    () => currentServer?.server_data || [],
    [currentServer]
  );

  const activeEpisodeIndex = useMemo(() => {
    if (episodeList.length === 0) return 0;
    const tapParam = searchParams.get('tap');
    if (tapParam) {
      const foundIdx = episodeList.findIndex(
        (ep) => ep.slug === tapParam || ep.name === tapParam
      );
      if (foundIdx !== -1) return foundIdx;
    }
    return watchHistoryService.resolveTargetPlayback(episodes, savedProgress, activeServerIndex).episodeIndex;
  }, [episodeList, searchParams, episodes, savedProgress, activeServerIndex]);

  const currentEpisode = episodeList[activeEpisodeIndex] || episodeList[0] || null;

  // Lấy thời gian đã xem dở (giây) cho tập phim hiện tại để trình phát đề xuất "Tiếp tục xem"
  const initialResumeTime = useMemo(() => {
    if (!savedProgress || !currentEpisode) return 0;
    const isSameEpisode =
      savedProgress.episodeName === currentEpisode.name ||
      savedProgress.episodeName === currentEpisode.slug ||
      savedProgress.currentEpisode === activeEpisodeIndex + 1;
    if (!isSameEpisode) return 0;
    const t = Number(savedProgress.currentTime || 0);
    const d = Number(savedProgress.duration || 0);
    if (t >= 5 && (!d || t < d - 15)) {
      return t;
    }
    return 0;
  }, [savedProgress, currentEpisode, activeEpisodeIndex]);

  const playTitle = movie
    ? `Xem phim ${movie.name}${currentEpisode?.name ? ` - ${currentEpisode.name}` : ''}`
    : 'Xem phim online';

  const playDescription = movie
    ? `Xem phim ${movie.name} ${currentEpisode?.name || 'Full'} vietsub, thuyết minh chất lượng Full HD, tốc độ cao không giật lag tại K'Film.`
    : "Xem phim trực tuyến chất lượng cao tại K'Film.";

  const playImage = movie
    ? getImageUrl(movie.poster_url || movie.thumb_url, DEFAULT_CDN_IMAGE)
    : undefined;

  useSEO({
    title: playTitle,
    description: playDescription,
    image: playImage,
    type: 'video.episode',
  });

  const effectiveVisibleCount = Math.max(
    visibleEpisodeCount,
    Math.ceil((activeEpisodeIndex + 1) / EPISODES_PER_BATCH) * EPISODES_PER_BATCH
  );
  const displayedEpisodes = episodeList.slice(0, effectiveVisibleCount);
  const hasMoreEpisodes = episodeList.length > effectiveVisibleCount;

  const hasPrevEpisode = activeEpisodeIndex > 0;
  const hasNextEpisode = activeEpisodeIndex < episodeList.length - 1;

  // Chuyển tập phim
  const handleSelectEpisode = (epIndex, serverIdx = activeServerIndex) => {
    const targetServer = episodes[serverIdx] || episodes[0];
    const targetList = targetServer?.server_data || [];
    const targetEp = targetList[epIndex];
    if (!targetEp) return;

    const nextParams = new URLSearchParams();
    if (targetEp.slug) nextParams.set('tap', targetEp.slug);
    if (serverIdx > 0) nextParams.set('server', String(serverIdx));
    setSearchParams(nextParams, { replace: false });
  };

  // Chuyển server (giữ lại tập tương ứng nếu có)
  const handleSelectServer = (newServerIdx) => {
    const newServer = episodes[newServerIdx];
    const newList = newServer?.server_data || [];
    const currentEpSlug = currentEpisode?.slug;

    let nextEpIdx = 0;
    if (currentEpSlug) {
      const matchedIdx = newList.findIndex((ep) => ep.slug === currentEpSlug);
      if (matchedIdx !== -1) {
        nextEpIdx = matchedIdx;
      } else if (activeEpisodeIndex < newList.length) {
        nextEpIdx = activeEpisodeIndex;
      }
    }

    setVisibleEpisodeCount(
      Math.max(
        EPISODES_PER_BATCH,
        Math.ceil((nextEpIdx + 1) / EPISODES_PER_BATCH) * EPISODES_PER_BATCH
      )
    );
    handleSelectEpisode(nextEpIdx, newServerIdx);
  };

  // Lưu / Hủy lưu phim
  const handleToggleBookmark = () => {
    if (!movie) return;
    if (!isUserLoggedIn()) {
      setShowLoginPrompt(true);
      return;
    }
    const isFav = favoriteService.toggleFavorite(movie);
    setIsBookmarked(isFav);
  };

  // Ghi nhận tiến độ xem phim thực tế từ trình phát video
  const handlePlayerProgress = useCallback(
    (time, dur, isCompleted = false) => {
      if (!movie?.slug || !currentEpisode) return;
      const epName =
        currentEpisode.name ||
        (activeEpisodeIndex >= 0 ? `Tập ${activeEpisodeIndex + 1}` : 'Tập 1');
      const poster = movie.poster_url || movie.thumb_url || '';

      watchHistoryService
        .recordProgress({
          movieSlug: movie.slug,
          movieName: movie.name,
          posterUrl: poster,
          currentEpisode: activeEpisodeIndex + 1,
          episodeName: epName,
          serverIndex: activeServerIndex,
          serverName: currentServer?.server_name || `Server ${activeServerIndex + 1}`,
          currentTime: time,
          duration: dur,
          isCompleted,
        })
        .catch((err) => {
          console.debug('Lỗi ghi nhận lịch sử xem:', err);
        });
    },
    [
      movie,
      currentEpisode,
      activeEpisodeIndex,
      activeServerIndex,
      currentServer,
    ]
  );

  // Tự động lưu lịch sử khi bắt đầu xem (dự phòng cho chế độ Embed Iframe không đọc được timeupdate)
  useEffect(() => {
    if (!movie?.slug || !currentEpisode) return undefined;

    const timer = setTimeout(() => {
      const isSameEp =
        savedProgress &&
        (savedProgress.episodeName === currentEpisode.name ||
          savedProgress.episodeName === currentEpisode.slug ||
          savedProgress.currentEpisode === activeEpisodeIndex + 1);
      if (isSameEp && (savedProgress.currentTime || 0) >= 5) {
        return;
      }
      handlePlayerProgress(0, 0, false);
    }, 5000);

    return () => clearTimeout(timer);
  }, [movie?.slug, currentEpisode, activeEpisodeIndex, savedProgress, handlePlayerProgress]);

  // Chia sẻ liên kết
  const handleShare = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  // 1. GIAO DIỆN LOADING SKELETON
  if (loading) {
    return (
      <div className="film-play-page">
        <div className="play-container">
          <div className="play-skeleton-breadcrumbs" />
          <div className="play-skeleton-stage" />
          <div className="play-skeleton-bar" />

          {/* Skeleton ServerSelector */}
          <div className="play-skeleton-card">
            <div className="play-skeleton-heading" />
            <div className="play-skeleton-servers">
              <div className="play-skeleton-server-pill" />
              <div className="play-skeleton-server-pill" />
            </div>
          </div>

          {/* Skeleton Danh Sách Tập Phim (tùy theo chế độ Rút gọn / Ảnh tập) */}
          <div className="play-skeleton-card">
            <div className="play-skeleton-ep-header">
              <div className="play-skeleton-heading" />
              <div className="play-skeleton-toggle" />
            </div>
            {isCompactEpisodes ? (
              <div className="play-skeleton-episodes">
                {Array.from({ length: 12 }).map((_, idx) => (
                  <div key={idx} className="play-skeleton-ep-pill" />
                ))}
              </div>
            ) : (
              <div className="play-episodes-image-grid">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="play-episode-card play-ep-card-skeleton">
                    <div className="play-ep-card-thumb-wrap skeleton-box" />
                    <div className="play-ep-card-body">
                      <div className="play-ep-sk-line" />
                      <div className="play-ep-sk-line short" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Skeleton Danh Sách Diễn Viên */}
          <CastSection loading={true} />
        </div>
      </div>
    );
  }

  // 2. GIAO DIỆN LỖI
  if (error || !movie) {
    return (
      <ErrorPage
        type={!movie ? '404' : '500'}
        title="Không thể phát bộ phim này"
        description={error || 'Dữ liệu phim hiện không khả dụng hoặc đã bị gỡ bỏ.'}
        onRetry={() => window.location.reload()}
        showBackButton={true}
      />
    );
  }

  const backdropSrc = getImageUrl(movie.thumb_url || movie.poster_url, DEFAULT_CDN_IMAGE);
  const categories = Array.isArray(movie.category) ? movie.category : [];
  const episodeDisplayName = currentEpisode?.name || `Tập ${activeEpisodeIndex + 1}`;
  const embedSrc = currentEpisode?.link_embed || '';
  const m3u8Src = currentEpisode?.link_m3u8 || '';

  return (
    <div className="film-play-page">
      {/* ẢNH NỀN BACKDROP MỜ */}
      <div
        className="play-backdrop"
        style={{ backgroundImage: `url(${backdropSrc})` }}
      >
        <div className="play-backdrop-overlay" />
      </div>

      <div className="play-container">
        {/* THANH BREADCRUMBS */}
        <div className="play-top-nav">
          <nav className="play-breadcrumbs" aria-label="Đường dẫn xem phim">
            <Link to="/">Trang chủ</Link>
            <span className="play-breadcrumb-sep">/</span>
            {categories.length > 0 && (
              <>
                <Link to={`/tim-kiem?genre=${categories[0].slug}`}>
                  {categories[0].name}
                </Link>
                <span className="play-breadcrumb-sep">/</span>
              </>
            )}
            <Link to={`/phim/${movie.slug}`} className="play-breadcrumb-film">
              {movie.name}
            </Link>
            {currentEpisode && (
              <>
                <span className="play-breadcrumb-sep">/</span>
                <span className="play-breadcrumb-current">{episodeDisplayName}</span>
              </>
            )}
          </nav>
        </div>

        {/* 1. MÀN HÌNH XEM PHIM (TRÌNH PHÁT TỰ THIẾT LẬP K'FILM) */}
        <section className="play-stage-section">
          <div className="play-video-wrapper">
            <VideoPlayer
              key={slug}
              episodeKey={`${activeServerIndex}-${currentEpisode?.slug || activeEpisodeIndex}-${initialResumeTime > 0 ? 'resume' : 'fresh'}`}
              src={m3u8Src}
              embedSrc={embedSrc}
              poster={backdropSrc}
              title={movie.name}
              episodeName={episodeDisplayName}
              initialTime={initialResumeTime}
              hasNextEpisode={hasNextEpisode}
              onNextEpisode={() => handleSelectEpisode(activeEpisodeIndex + 1)}
              episodes={episodeList}
              activeEpisodeIndex={activeEpisodeIndex}
              onSelectEpisode={handleSelectEpisode}
              onProgress={handlePlayerProgress}
            />
          </div>

          {/* THANH ĐIỀU KHIỂN & THÔNG TIN PHIM ĐANG PHÁT */}
          <div className="play-control-bar">
            <div className="play-now-info">
              <div className="play-title-row">
                <h1 className="play-film-title">{movie.name}</h1>
                {currentEpisode && (
                  <span className="play-current-ep-badge">
                    <Play size={11} fill="currentColor" />
                    <span>{episodeDisplayName}</span>
                  </span>
                )}
              </div>
              {movie.origin_name && (
                <p className="play-film-origin">
                  {movie.origin_name}
                  {movie.year ? ` (${movie.year})` : ''}
                  {currentServer?.server_name ? ` • ${currentServer.server_name}` : ''}
                </p>
              )}
            </div>

            <div className="play-action-controls">
              {/* Chuyển tập trước / tập tiếp */}
              {episodeList.length > 1 && (
                <>
                  <button
                    type="button"
                    className="play-ctrl-btn play-ctrl-icon-btn"
                    disabled={!hasPrevEpisode}
                    onClick={() => handleSelectEpisode(activeEpisodeIndex - 1)}
                    title="Tập trước"
                    aria-label="Tập trước"
                  >
                    <i className="fa-solid fa-backward-fast" aria-hidden="true"></i>
                  </button>
                  <button
                    type="button"
                    className="play-ctrl-btn play-ctrl-icon-btn"
                    disabled={!hasNextEpisode}
                    onClick={() => handleSelectEpisode(activeEpisodeIndex + 1)}
                    title="Tập tiếp theo"
                    aria-label="Tập tiếp theo"
                  >
                    <i className="fa-solid fa-forward-fast" aria-hidden="true"></i>
                  </button>
                </>
              )}

              {/* Lưu Phim */}
              <button
                type="button"
                className={`play-ctrl-btn play-ctrl-icon-btn ${isBookmarked ? 'bookmarked' : ''}`}
                onClick={handleToggleBookmark}
                title={isBookmarked ? 'Đã lưu vào danh sách yêu thích' : 'Lưu phim'}
                aria-label={isBookmarked ? 'Đã lưu phim' : 'Lưu phim'}
              >
                <Bookmark size={16} fill={isBookmarked ? '#ef4444' : 'none'} />
              </button>

              {/* Chia Sẻ */}
              <button
                type="button"
                className={`play-ctrl-btn play-ctrl-icon-btn ${copied ? 'copied' : ''}`}
                onClick={handleShare}
                title={copied ? 'Đã sao chép liên kết' : 'Chia sẻ liên kết xem phim'}
                aria-label={copied ? 'Đã sao chép liên kết' : 'Chia sẻ liên kết xem phim'}
              >
                {copied ? <Check size={16} color="#22c55e" /> : <Share2 size={16} />}
              </button>
            </div>
          </div>
        </section>

        {/* 2. VÙNG HIỂN THỊ TẤT CẢ SERVER CỦA PHIM */}
        {episodes.length > 0 && (
          <ServerSelector
            servers={episodes}
            activeServerIndex={activeServerIndex}
            onSelectServer={handleSelectServer}
          />
        )}

        {/* 3. DANH SÁCH TẬP PHIM */}
        {episodes.length > 0 && episodeList.length > 0 && (
          <section className="play-episodes-section">
            <div className="play-episodes-header">
              <h2 className="play-section-title">
                <Tv size={20} className="play-section-icon" />
                <span>Danh Sách Tập Phim</span>
              </h2>

              <button
                type="button"
                role="switch"
                aria-checked={isCompactEpisodes}
                className={`play-ep-compact-toggle ${isCompactEpisodes ? 'is-compact' : ''}`}
                onClick={() =>
                  setIsCompactEpisodes((prev) => {
                    const next = !prev;
                    try {
                      localStorage.setItem(COMPACT_EPISODES_STORAGE_KEY, String(next));
                    } catch {
                      // Bỏ qua nếu trình duyệt chặn localStorage
                    }
                    return next;
                  })
                }
                title={
                  isCompactEpisodes
                    ? 'Tắt rút gọn để xem định dạng ảnh từng tập'
                    : 'Bật chế độ rút gọn'
                }
              >
                <span className="play-ep-toggle-track" aria-hidden="true">
                  <span className="play-ep-toggle-thumb" />
                </span>
                <span className="play-ep-toggle-label">Rút gọn</span>
              </button>
            </div>

            {isCompactEpisodes ? (
              <div className="play-episodes-grid">
                {displayedEpisodes.map((ep, i) => {
                  const isActive = i === activeEpisodeIndex;
                  return (
                    <button
                      key={ep.slug || `ep-${i}`}
                      type="button"
                      className={`play-episode-pill ${isActive ? 'active' : ''}`}
                      title={ep.filename || ep.name}
                      onClick={() => handleSelectEpisode(i)}
                    >
                      {isActive && <Play size={11} fill="currentColor" className="ep-playing-icon" />}
                      <span className="play-ep-name">{ep.name || `Tập ${i + 1}`}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="play-episodes-image-grid">
                {displayedEpisodes.map((ep, i) => {
                  const isActive = i === activeEpisodeIndex;
                  const epNumMatch = String(ep.name || ep.slug || '').match(/\d+/);
                  const epNum = epNumMatch ? parseInt(epNumMatch[0], 10) : i + 1;
                  const stillInfo = episodeStills[epNum] || episodeStills[i + 1] || null;
                  const epThumb =
                    stillInfo?.stillUrl || getImageUrl(movie.thumb_url || movie.poster_url);
                  const epLabel = ep.name || `Tập ${i + 1}`;
                  const epSubTitle =
                    stillInfo?.title && stillInfo.title !== epLabel ? stillInfo.title : '';

                  return (
                    <button
                      key={ep.slug || `ep-img-${i}`}
                      type="button"
                      className={`play-episode-card ${isActive ? 'active' : ''}`}
                      title={epSubTitle ? `${epLabel} - ${epSubTitle}` : epLabel}
                      onClick={() => handleSelectEpisode(i)}
                    >
                      <div className="play-ep-card-thumb-wrap">
                        {loadingCast ? (
                          <div className="play-ep-card-thumb-skeleton" />
                        ) : epThumb ? (
                          <img
                            src={epThumb}
                            alt={epLabel}
                            className="play-ep-card-thumb"
                            loading="lazy"
                          />
                        ) : (
                          <div className="play-ep-card-thumb-fallback">
                            <Tv size={22} />
                          </div>
                        )}
                        <div className="play-ep-card-overlay">
                          <span className="play-ep-card-play">
                            <Play size={16} fill="currentColor" />
                          </span>
                        </div>
                        {isActive && <span className="play-ep-card-badge">Đang phát</span>}
                      </div>

                      <div className="play-ep-card-body">
                        <span className="play-ep-card-title">{epLabel}</span>
                        {epSubTitle && (
                          <span className="play-ep-card-subtitle">{epSubTitle}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* NÚT XEM THÊM TẬP */}
            {hasMoreEpisodes && (
              <div className="play-episodes-more-wrap">
                <button
                  type="button"
                  className="btn-play-more-episodes"
                  onClick={() => setVisibleEpisodeCount(effectiveVisibleCount + EPISODES_PER_BATCH)}
                >
                  <span>Xem thêm</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* 4. DANH SÁCH DIỄN VIÊN (GIỐNG TRANG CHI TIẾT PHIM) */}
        <CastSection
          key={slug}
          tmdbCast={tmdbCast}
          fallbackActors={Array.isArray(movie?.actor) ? movie.actor.filter(Boolean) : []}
          loading={loadingCast}
        />

        {/* 3. CÁC DÃY PHIM ĐỀ XUẤT TƯƠNG ỨNG VỚI TỪNG THỂ LOẠI (TƯƠNG TỰ FILMDETAIL) */}
        {relatedCategoryRows.length > 0 && (
          <div className="play-related-sections">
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

        <LoginRequiredModal
          isOpen={showLoginPrompt}
          onClose={() => setShowLoginPrompt(false)}
          movieName={movie.name}
        />
      </div>
    </div>
  );
}

export default FilmPlay;
