import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  Trash2,
  Play,
  Search,
  Clock,
  Film,
  AlertTriangle,
  RefreshCw,
  X,
  Tv,
  Server,
  ArrowLeft,
  ChevronDown,
} from 'lucide-react';
import { watchHistoryService } from '../services';
import { getImageUrl } from '../utils/image';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { useSEO } from '../utils/seo';
import { UserToast } from '../components';
import './css/HistoryPage.css';

const ITEMS_PER_PAGE = 9;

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

export default function HistoryPage() {
  useSEO({
    title: 'Lịch Sử Xem Phim',
    description: "Xem lại toàn bộ lịch sử các bộ phim và tập phim bạn đã xem trên K'Film, tiếp tục theo dõi dễ dàng bất cứ lúc nào.",
  });

  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  // Modal xác nhận xóa 1 phim
  const [movieToDelete, setMovieToDelete] = useState(null);
  const [isDeletingMovie, setIsDeletingMovie] = useState(false);

  // Modal xác nhận xóa toàn bộ
  const [showClearModal, setShowClearModal] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  // Toast thông báo
  const [toastMessage, setToastMessage] = useState(null);
  const [toastType, setToastType] = useState('auto');

  // Tải toàn bộ danh sách lịch sử xem phim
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

  // Đóng modal bằng phím ESC
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (movieToDelete && !isDeletingMovie) setMovieToDelete(null);
        if (showClearModal && !isClearingAll) setShowClearModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movieToDelete, isDeletingMovie, showClearModal, isClearingAll]);

  // Lọc theo từ khóa tìm kiếm
  const filteredList = useMemo(() => {
    if (!searchQuery.trim()) return historyList;
    const q = searchQuery.toLowerCase().trim();
    return historyList.filter(
      (item) =>
        item.movieName?.toLowerCase().includes(q) ||
        item.movieSlug?.toLowerCase().includes(q) ||
        item.episodeName?.toLowerCase().includes(q)
    );
  }, [historyList, searchQuery]);

  // Số lượng hiển thị mặc định 9 card, phân trang lũy tiến qua nút Xem thêm
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  // Xử lý thay đổi tìm kiếm: cập nhật từ khóa và reset số lượng về 9
  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setVisibleCount(ITEMS_PER_PAGE);
  };

  // Danh sách cắt theo số lượng hiện tại
  const displayedList = useMemo(() => {
    return filteredList.slice(0, visibleCount);
  }, [filteredList, visibleCount]);

  const hasMore = visibleCount < filteredList.length;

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

  // Xóa toàn bộ lịch sử xem
  const handleConfirmClearAll = async () => {
    setIsClearingAll(true);
    try {
      await watchHistoryService.clearAllHistory();
      setHistoryList([]);
      setShowClearModal(false);
      setToastType('success');
      setToastMessage('Đã xóa toàn bộ lịch sử xem phim thành công!');
    } catch (err) {
      setToastType('error');
      setToastMessage(err.message || 'Không thể xóa lịch sử xem. Vui lòng thử lại!');
    } finally {
      setIsClearingAll(false);
    }
  };

  return (
    <div className="history-page">
      {/* Toast thông báo */}
      <UserToast
        message={toastMessage}
        type={toastType}
        duration={2200}
        onClose={() => setToastMessage(null)}
      />

      <div className="history-page-container">
        {/* THANH BREADCRUMB */}
        <div className="history-breadcrumbs">
          <Link to="/" className="history-back-link">
            <ArrowLeft size={16} />
            <span>Trang chủ</span>
          </Link>
          <span className="history-sep">/</span>
          <Link to="/trang-ca-nhan" className="history-back-link">
            <span>Trang cá nhân</span>
          </Link>
          <span className="history-sep">/</span>
          <span className="history-current-crumb">Lịch sử xem phim</span>
        </div>

        {/* HEADER TRANG */}
        <div className="history-page-header">
          <div className="history-header-left">
            <div className="history-title-row">
              <div className="history-title-icon-wrap">
                <History size={24} />
              </div>
              <h1 className="history-page-title">Lịch Sử Xem Phim</h1>
            </div>
          </div>

          {/* THANH TÌM KIẾM & NÚT XÓA TẤT CẢ */}
          {!loading && historyList.length > 0 && (
            <div className="history-toolbar">
              <div className="history-search-box">
                <Search size={15} className="history-search-icon" />
                <input
                  type="text"
                  placeholder="Tìm kiếm phim trong lịch sử..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="history-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="history-search-clear"
                    onClick={() => handleSearchChange('')}
                    title="Xóa tìm kiếm"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <button
                type="button"
                className="history-clear-all-btn"
                onClick={() => setShowClearModal(true)}
                title="Xóa toàn bộ lịch sử xem"
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>

        {/* NỘI DUNG CHÍNH */}
        {loading ? (
          // SKELETON LOADING
          <div className="history-page-grid">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="history-card-skeleton">
                <div className="skeleton-thumb" />
                <div className="skeleton-body">
                  <div className="skeleton-line-title" />
                  <div className="skeleton-line-meta" />
                  <div className="skeleton-line-actions" />
                </div>
              </div>
            ))}
          </div>
        ) : historyList.length === 0 ? (
          // EMPTY STATE
          <div className="history-page-empty">
            <div className="history-empty-icon-wrap">
              <History size={46} />
            </div>
            <h3 className="history-empty-title">Chưa có lịch sử xem phim</h3>
            <p className="history-empty-desc">
              Bạn chưa xem bộ phim nào gần đây trên K-FILM. Hãy cùng khám phá kho phim phong phú và thưởng thức ngay những tác phẩm đặc sắc nhất!
            </p>
            <Link to="/phim-moi" className="history-explore-btn">
              <Film size={17} />
              <span>Khám phá phim mới ngay</span>
            </Link>
          </div>
        ) : filteredList.length === 0 ? (
          // KHÔNG TÌM THẤY PHIM PHÙ HỢP
          <div className="history-page-empty no-match">
            <Search size={40} className="history-no-match-icon" />
            <h4 className="history-empty-title">Không tìm thấy phim phù hợp</h4>
            <p className="history-empty-desc">
              Không có bộ phim nào trong lịch sử xem khớp với từ khóa "{searchQuery}".
            </p>
            <button
              type="button"
              className="history-reset-search-btn"
              onClick={() => handleSearchChange('')}
            >
              <RefreshCw size={14} />
              <span>Đặt lại tìm kiếm</span>
            </button>
          </div>
        ) : (
          // GRID DANH SÁCH TOÀN BỘ PHIM
          <>
            <div className="history-page-grid">
              {displayedList.map((item) => {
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
                    className={`history-movie-card ${isDeleting ? 'is-deleting' : ''}`}
                  >
                    {/* ẢNH THUMBNAIL */}
                    <Link to={playUrl} className="history-thumb-wrap">
                      {posterSrc ? (
                        <img
                          src={posterSrc}
                          alt={item.movieName || 'Phim'}
                          className="history-thumb-img"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className="history-thumb-fallback"
                        style={{ display: posterSrc ? 'none' : 'flex' }}
                      >
                        <Film size={28} />
                      </div>

                      {/* Play Overlay */}
                      <div className="history-play-overlay">
                        <span className="history-play-circle">
                          <Play size={20} fill="#ffffff" />
                        </span>
                      </div>

                      {/* Thanh tiến độ xem */}
                      {percent > 0 && (
                        <div className="history-progress-bar-wrap">
                          <div
                            className="history-progress-bar-fill"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      )}
                    </Link>

                    {/* THÔNG TIN CHI TIẾT */}
                    <div className="history-card-body">
                      <div className="history-info-top">
                        <Link to={playUrl} className="history-movie-name" title={item.movieName}>
                          {item.movieName || item.movieSlug}
                        </Link>

                        <div className="history-meta-row">
                          {/* Tập hiện tại */}
                          <span className="history-meta-ep" title="Tập hiện tại">
                            <Tv size={11} />
                            <span>
                              {item.episodeName || (item.currentEpisode ? `Tập ${item.currentEpisode}` : 'Tập 1')}
                            </span>
                          </span>

                          {/* Server đã xem */}
                          {item.serverName && (
                            <span className="history-meta-server" title="Server phát">
                              <Server size={11} />
                              <span>{item.serverName}</span>
                            </span>
                          )}

                          {/* Thời gian xem gần nhất */}
                          <span className="history-meta-time" title="Thời gian xem gần nhất">
                            <Clock size={11} />
                            <span>
                              {item.currentTime && item.currentTime > 0
                                ? `${Math.floor(item.currentTime / 60)}:${String(Math.floor(item.currentTime % 60)).padStart(2, '0')} • `
                               : ''}
                              {formatWatchedTime(item.lastWatchedAt || item.updatedAt)}
                            </span>
                          </span>

                          {/* Status */}
                          {item.isCompleted ? (
                            <span className="history-status-badge completed" title="Trạng thái">
                              Đã xem xong
                            </span>
                          ) : percent > 0 ? (
                            <span className="history-status-badge in-progress" title="Trạng thái">
                              Đã xem {percent}%
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {/* NÚT THAO TÁC (GIÃN ĐỀU 50-50) */}
                      <div className="history-card-actions">
                        <Link
                          to={playUrl}
                          className="history-resume-btn"
                          title="Tiếp tục xem phim"
                          aria-label="Tiếp tục xem"
                        >
                          <Play size={15} fill="currentColor" />
                        </Link>

                        <button
                          type="button"
                          className="history-remove-btn"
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

            {/* NÚT XEM THÊM */}
            {hasMore && (
              <div className="history-actions-container">
                <button
                  type="button"
                  className="history-btn-see-more"
                  onClick={() => setVisibleCount((prev) => prev + ITEMS_PER_PAGE)}
                >
                  <span>Xem thêm</span>
                  <ChevronDown size={18} className="history-btn-icon" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* MODAL XÁC NHẬN XÓA 1 BỘ PHIM */}
      {movieToDelete && (
        <div
          className="history-modal-root"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-movie-dialog-title"
        >
          <div
            className="history-modal-backdrop"
            onClick={isDeletingMovie ? undefined : () => setMovieToDelete(null)}
          />

          <div className="history-modal-card">
            <div className="history-modal-icon-wrap" aria-hidden="true">
              <Trash2 size={28} />
            </div>

            <h3 id="delete-movie-dialog-title" className="history-modal-title">
              Xác Nhận Xóa Phim
            </h3>

            <p className="history-modal-desc">
              Bạn có chắc chắn muốn xóa bộ phim{' '}
              <strong style={{ color: '#ffffff' }}>
                "{movieToDelete.movieName || movieToDelete.movieSlug}"
              </strong>{' '}
              khỏi danh sách lịch sử xem phim không?
            </p>

            <div className="history-modal-actions">
              <button
                type="button"
                className="history-modal-btn-confirm"
                onClick={handleConfirmDeleteSingleMovie}
                disabled={isDeletingMovie}
                autoFocus
              >
                {isDeletingMovie ? (
                  <>
                    <span className="history-spinner" />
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
                className="history-modal-btn-cancel"
                onClick={() => setMovieToDelete(null)}
                disabled={isDeletingMovie}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA TOÀN BỘ LỊCH SỬ XEM */}
      {showClearModal && (
        <div
          className="history-modal-root"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-dialog-title"
        >
          <div
            className="history-modal-backdrop"
            onClick={isClearingAll ? undefined : () => setShowClearModal(false)}
          />

          <div className="history-modal-card">
            <div className="history-modal-icon-wrap" aria-hidden="true">
              <AlertTriangle size={28} />
            </div>

            <h3 id="clear-history-dialog-title" className="history-modal-title">
              Xác Nhận Xóa Lịch Sử
            </h3>

            <p className="history-modal-desc">
              Bạn có chắc chắn muốn xóa toàn bộ danh sách lịch sử xem phim trên K-FILM?
              Tiến độ của các tập phim đang xem dở sẽ bị xóa và không thể khôi phục lại.
            </p>

            <div className="history-modal-actions">
              <button
                type="button"
                className="history-modal-btn-confirm"
                onClick={handleConfirmClearAll}
                disabled={isClearingAll}
                autoFocus
              >
                {isClearingAll ? (
                  <>
                    <span className="history-spinner" />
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
                className="history-modal-btn-cancel"
                onClick={() => setShowClearModal(false)}
                disabled={isClearingAll}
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
