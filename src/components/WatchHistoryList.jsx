import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  Trash2,
  Play,
  Clock,
  Film,
  ArrowRight,
  Tv,
  Server,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { watchHistoryService } from '../services';
import { getImageUrl } from '../utils/image';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import UserToast from './UserToast';
import './css/WatchHistoryList.css';

/**
 * Format thời gian xem gần nhất
 */
function formatWatchedTime(timeStr) {
  if (!timeStr) return 'Gần đây';
  try {
    const d = new Date(timeStr);
    if (isNaN(d.getTime())) return 'Gần đây';

    const now = new Date();
    const diffMs = now - d;
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return 'Vừa xong';
    if (diffMinutes < 60) return `${diffMinutes} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays === 1) return 'Hôm qua';
    if (diffDays < 7) return `${diffDays} ngày trước`;

    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return 'Gần đây';
  }
}

export default function WatchHistoryList() {
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  // Modal xác nhận xóa 1 phim
  const [movieToDelete, setMovieToDelete] = useState(null);
  const [isDeletingMovie, setIsDeletingMovie] = useState(false);

  // Toast thông báo
  const [toastMessage, setToastMessage] = useState(null);
  const [toastType, setToastType] = useState('auto');

  // Điều khiển thanh trượt / slide
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);

  // Tải danh sách lịch sử xem phim
  useEffect(() => {
    let isCancelled = false;

    watchHistoryService
      .getWatchHistory()
      .then((data) => {
        if (!isCancelled) {
          setHistoryList(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        console.warn('Lỗi khi tải lịch sử xem phim:', err);
        if (!isCancelled) {
          setHistoryList([]);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  // Chỉ lấy tối đa 6 bộ phim xem gần đây nhất để hiển thị slide
  const recentList = useMemo(() => {
    return historyList.slice(0, 6);
  }, [historyList]);

  // Cập nhật trạng thái nút cuộn trái / phải
  const updateScrollButtons = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 8);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 8);
  };

  useEffect(() => {
    updateScrollButtons();
    const timer = setTimeout(updateScrollButtons, 150);
    window.addEventListener('resize', updateScrollButtons);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [recentList]);

  // Cuộn slide bằng nút mũi tên
  const handleScroll = (direction) => {
    if (!scrollRef.current) return;
    const scrollAmount = 340;
    scrollRef.current.scrollBy({
      left: direction * scrollAmount,
      behavior: 'smooth',
    });
  };

  // Kéo chuột để lướt slide
  const handleMouseDown = (e) => {
    if (!scrollRef.current || e.button !== 0) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeftState(scrollRef.current.scrollLeft);
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.35;
    scrollRef.current.scrollLeft = scrollLeftState - walk;
  };

  // Đóng modal bằng phím ESC
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (movieToDelete && !isDeletingMovie) setMovieToDelete(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movieToDelete, isDeletingMovie]);

  // Xác nhận xóa 1 bộ phim khỏi lịch sử
  const handleConfirmDeleteSingleMovie = async () => {
    if (!movieToDelete) return;
    const targetKey = movieToDelete.id || movieToDelete.movieSlug;
    setDeletingId(targetKey);
    setIsDeletingMovie(true);

    try {
      await watchHistoryService.removeMovie(movieToDelete.id, movieToDelete.movieSlug);
      setHistoryList((prev) =>
        prev.filter((i) =>
          movieToDelete.id ? i.id !== movieToDelete.id : i.movieSlug !== movieToDelete.movieSlug
        )
      );
      setToastType('success');
      setToastMessage(`Đã xóa "${movieToDelete.movieName || 'phim'}" khỏi lịch sử xem!`);
      setMovieToDelete(null);
    } catch (err) {
      setToastType('error');
      setToastMessage(err.message || 'Không thể xóa phim khỏi lịch sử xem!');
    } finally {
      setDeletingId(null);
      setIsDeletingMovie(false);
    }
  };

  return (
    <div className="watch-history-wrapper">
      {/* Toast thông báo */}
      <UserToast
        message={toastMessage}
        type={toastType}
        duration={2200}
        onClose={() => setToastMessage(null)}
      />

      {/* HEADER TAB */}
      <div className="watch-history-header">
        <div className="watch-history-header-left">
          <div className="watch-history-title-row">
            <h2 className="watch-history-title">Lịch sử xem phim</h2>
          </div>
        </div>

        {/* NÚT XEM THÊM CHUYỂN SANG HISTORYPAGE */}
        {!loading && recentList.length > 0 && (
          <div className="watch-history-toolbar">
            <Link
              to="/lich-su"
              className="watch-history-see-more-btn"
              title="Xem toàn bộ danh sách lịch sử phim đã xem"
            >
              <span>Xem thêm</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </div>

      {/* NỘI DUNG CHÍNH (DẠNG SLIDE 6 PHIM) */}
      {loading ? (
        // SKELETON LOADING
        <div className="watch-history-slide-wrapper">
          <div className="watch-history-slider-track">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="watch-history-card-skeleton">
                <div className="skeleton-thumb" />
                <div className="skeleton-body">
                  <div className="skeleton-line-title" />
                  <div className="skeleton-line-meta" />
                  <div className="skeleton-line-bar" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : historyList.length === 0 ? (
        // EMPTY STATE: Chưa có lịch sử nào
        <div className="watch-history-empty">
          <div className="watch-history-empty-icon-wrap">
            <History size={40} />
          </div>
          <h3 className="watch-history-empty-title">Chưa có lịch sử xem phim</h3>
          <p className="watch-history-empty-desc">
            Những bộ phim bạn đã xem trên K-FILM sẽ được tự động lưu lại tại đây, giúp bạn dễ dàng tiếp tục theo dõi bất cứ lúc nào.
          </p>
          <Link to="/phim-moi" className="watch-history-explore-btn">
            <Film size={17} />
            <span>Khám phá phim mới ngay</span>
          </Link>
        </div>
      ) : (
        // SLIDE HÀNG NGANG 6 BỘ PHIM CÓ 2 NÚT NẰM TRÊN MÉP SLIDE
        <div className="watch-history-slide-wrapper">
          {/* Nút lướt Trái nằm đè trên mép trái của slide */}
          <button
            type="button"
            className="watch-history-edge-btn prev"
            onClick={() => handleScroll(-1)}
            disabled={!canScrollLeft}
            title="Lướt sang trái"
            aria-label="Lướt sang trái"
          >
            <ChevronLeft size={22} />
          </button>

          <div
            ref={scrollRef}
            className={`watch-history-slider-track ${isDragging ? 'is-dragging' : ''}`}
            onScroll={updateScrollButtons}
            onMouseDown={handleMouseDown}
            onMouseLeave={handleMouseUpOrLeave}
            onMouseUp={handleMouseUpOrLeave}
            onMouseMove={handleMouseMove}
          >
            {recentList.map((item) => {
            const itemKey = item.id || item.movieSlug;
            const isDeleting = deletingId === itemKey;
            const posterSrc = getImageUrl(item.posterUrl, DEFAULT_CDN_IMAGE);
            const tapParam = item.episodeName ? `?tap=${encodeURIComponent(item.episodeName)}` : '';
            const serverParam = item.serverIndex && item.serverIndex > 0 ? `${tapParam ? '&' : '?'}server=${item.serverIndex}` : '';
            const playUrl = `/xem-phim/${item.movieSlug}${tapParam}${serverParam}`;
            const percent =
              typeof item.progressPercent === 'number' && item.progressPercent > 0
                ? Math.min(100, Math.round(item.progressPercent))
                : 0;

            return (
              <div
                key={itemKey}
                className={`watch-history-card ${isDeleting ? 'is-deleting' : ''}`}
              >
                {/* ẢNH THUMBNAIL */}
                <Link to={playUrl} className="watch-history-thumb-wrap">
                  {posterSrc ? (
                    <img
                      src={posterSrc}
                      alt={item.movieName || 'Phim'}
                      className="watch-history-thumb-img"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        e.currentTarget.nextElementSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div
                    className="watch-history-thumb-fallback"
                    style={{ display: posterSrc ? 'none' : 'flex' }}
                  >
                    <Film size={28} />
                  </div>

                  {/* Nút Play overlay khi hover */}
                  <div className="watch-history-play-overlay">
                    <span className="watch-history-play-circle">
                      <Play size={20} fill="#ffffff" />
                    </span>
                  </div>

                  {/* Thanh tiến độ xem */}
                  {percent > 0 && (
                    <div className="watch-history-progress-bar-wrap">
                      <div
                        className="watch-history-progress-bar-fill"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  )}
                </Link>

                {/* THÔNG TIN PHIM */}
                <div className="watch-history-card-body">
                  <div className="watch-history-info-top">
                    <Link to={playUrl} className="watch-history-movie-name" title={item.movieName}>
                      {item.movieName || item.movieSlug}
                    </Link>

                    {/* THÔNG TIN CHI TIẾT: TẬP HIỆN TẠI, THỜI GIAN HIỆN TẠI, STATUS */}
                    <div className="watch-history-meta-row">
                      {/* 1. Tập hiện tại */}
                      <span className="watch-history-meta-ep" title="Tập hiện tại">
                        <Tv size={11} />
                        <span>{item.episodeName || (item.currentEpisode ? `Tập ${item.currentEpisode}` : 'Tập 1')}</span>
                      </span>

                      {/* Server đã xem */}
                      {item.serverName && (
                        <span className="watch-history-meta-server" title="Server phát">
                          <Server size={11} />
                          <span>{item.serverName}</span>
                        </span>
                      )}

                      {/* 2. Thời gian hiện tại */}
                      <span className="watch-history-meta-time" title="Thời gian xem gần nhất">
                        <Clock size={11} />
                        <span>
                          {item.currentTime && item.currentTime > 0
                            ? `${Math.floor(item.currentTime / 60)}:${String(Math.floor(item.currentTime % 60)).padStart(2, '0')} • `
                            : ''}
                          {formatWatchedTime(item.lastWatchedAt || item.updatedAt)}
                        </span>
                      </span>

                      {/* 3. Status */}
                      {item.isCompleted ? (
                        <span className="watch-history-status-badge completed" title="Trạng thái">
                          Đã xem xong
                        </span>
                      ) : percent > 0 ? (
                        <span className="watch-history-status-badge in-progress" title="Trạng thái">
                          Đã xem {percent}%
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* NÚT THAO TÁC (CHỈ HIỂN THỊ ICON, GIÃN ĐỀU 50-50) */}
                  <div className="watch-history-card-actions">
                    <Link
                      to={playUrl}
                      className="watch-history-resume-btn"
                      title="Tiếp tục xem phim"
                      aria-label="Tiếp tục xem"
                    >
                      <Play size={15} fill="currentColor" />
                    </Link>

                    <button
                      type="button"
                      className="watch-history-remove-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setMovieToDelete(item);
                      }}
                      disabled={isDeleting}
                      title="Xóa phim này khỏi lịch sử"
                      aria-label="Xóa khỏi lịch sử"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>

          {/* Nút lướt Phải nằm đè trên mép phải của slide */}
          <button
            type="button"
            className="watch-history-edge-btn next"
            onClick={() => handleScroll(1)}
            disabled={!canScrollRight}
            title="Lướt sang phải"
            aria-label="Lướt sang phải"
          >
            <ChevronRight size={22} />
          </button>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA 1 BỘ PHIM KHỎI LỊCH SỬ (PHONG CÁCH K-FILM CHUẨN) */}
      {movieToDelete && (
        <div
          className="watch-history-modal-root"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-single-title"
        >
          <div
            className="watch-history-modal-backdrop"
            onClick={isDeletingMovie ? undefined : () => setMovieToDelete(null)}
          />

          <div className="watch-history-modal-card">
            <div className="watch-history-modal-icon-wrap" aria-hidden="true">
              <Trash2 size={28} />
            </div>

            <h3 id="delete-single-title" className="watch-history-modal-title">
              Xác Nhận Xóa Phim
            </h3>

            <p className="watch-history-modal-desc">
              Bạn có chắc chắn muốn xóa bộ phim{' '}
              <strong style={{ color: '#ffffff' }}>"{movieToDelete.movieName || movieToDelete.movieSlug}"</strong>{' '}
              khỏi lịch sử xem không?
            </p>

            <div className="watch-history-modal-actions">
              <button
                type="button"
                className="watch-history-modal-btn-confirm"
                onClick={handleConfirmDeleteSingleMovie}
                disabled={isDeletingMovie}
                autoFocus
              >
                {isDeletingMovie ? (
                  <>
                    <span className="watch-history-spinner" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    <span>Xác nhận xóa</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className="watch-history-modal-btn-cancel"
                onClick={() => setMovieToDelete(null)}
                disabled={isDeletingMovie}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
