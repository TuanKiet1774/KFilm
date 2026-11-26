import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Trash2,
  Play,
  Search,
  Calendar,
  Film,
  AlertTriangle,
  RefreshCw,
  X,
  ArrowLeft,
} from 'lucide-react';
import { favoriteService, FAVORITES_CHANGE_EVENT } from '../services/favoriteService';
import { getImageUrl } from '../utils/image';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { useSEO } from '../utils/seo';
import { UserToast } from '../components';
import './css/FavouritePage.css';

const ITEMS_PER_PAGE = 9;

export default function FavouritePage() {
  useSEO({
    title: 'Phim Yêu Thích',
    description:
      "Danh sách các bộ phim yêu thích đã lưu của bạn trên K'Film. Thưởng thức lại những bộ phim bom tấn đỉnh cao bất cứ lúc nào.",
  });

  const [favoritesList, setFavoritesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingSlug, setDeletingSlug] = useState(null);

  // Modal xác nhận xóa 1 phim
  const [movieToDelete, setMovieToDelete] = useState(null);
  const [isDeletingMovie, setIsDeletingMovie] = useState(false);

  // Modal xác nhận xóa toàn bộ
  const [showClearModal, setShowClearModal] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  // Toast thông báo
  const [toastMessage, setToastMessage] = useState(null);
  const [toastType, setToastType] = useState('auto');

  // Số lượng hiển thị lũy tiến
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  // Tải danh sách phim yêu thích và đăng ký đồng bộ sự kiện
  useEffect(() => {
    const syncFavorites = () => {
      setFavoritesList(favoriteService.getFavorites());
    };

    // Tải dữ liệu ban đầu kèm hiệu ứng skeleton nhẹ nhàng
    syncFavorites();
    const timer = setTimeout(() => {
      setLoading(false);
    }, 150);

    window.addEventListener(FAVORITES_CHANGE_EVENT, syncFavorites);
    window.addEventListener('storage', syncFavorites);

    return () => {
      clearTimeout(timer);
      window.removeEventListener(FAVORITES_CHANGE_EVENT, syncFavorites);
      window.removeEventListener('storage', syncFavorites);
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
    if (!searchQuery.trim()) return favoritesList;
    const q = searchQuery.toLowerCase().trim();
    return favoritesList.filter(
      (item) =>
        item.name?.toLowerCase().includes(q) ||
        item.origin_name?.toLowerCase().includes(q) ||
        item.slug?.toLowerCase().includes(q) ||
        String(item.year || '').includes(q)
    );
  }, [favoritesList, searchQuery]);

  // Xử lý thay đổi tìm kiếm
  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setVisibleCount(ITEMS_PER_PAGE);
  };

  // Danh sách cắt theo số lượng hiện tại
  const displayedList = useMemo(() => {
    return filteredList.slice(0, visibleCount);
  }, [filteredList, visibleCount]);

  const hasMore = visibleCount < filteredList.length;

  // Xác nhận xóa 1 bộ phim khỏi yêu thích
  const handleConfirmDeleteSingleMovie = () => {
    if (!movieToDelete) return;
    const targetSlug = movieToDelete.slug;
    setDeletingSlug(targetSlug);
    setIsDeletingMovie(true);

    try {
      favoriteService.removeFavorite(targetSlug);
      setToastType('success');
      setToastMessage(`Đã xóa "${movieToDelete.name || 'phim'}" khỏi danh sách yêu thích!`);
      setMovieToDelete(null);
    } catch {
      setToastType('error');
      setToastMessage('Không thể xóa phim khỏi danh sách yêu thích!');
    } finally {
      setDeletingSlug(null);
      setIsDeletingMovie(false);
    }
  };

  // Xóa toàn bộ danh sách yêu thích
  const handleConfirmClearAll = () => {
    setIsClearingAll(true);
    try {
      favoriteService.clearAllFavorites();
      setShowClearModal(false);
      setToastType('success');
      setToastMessage('Đã xóa toàn bộ danh sách phim yêu thích thành công!');
    } catch {
      setToastType('error');
      setToastMessage('Không thể xóa danh sách yêu thích. Vui lòng thử lại!');
    } finally {
      setIsClearingAll(false);
    }
  };

  return (
    <div className="favourite-page">
      {/* Toast thông báo */}
      <UserToast
        message={toastMessage}
        type={toastType}
        duration={2200}
        onClose={() => setToastMessage(null)}
      />

      <div className="favourite-page-container">
        {/* THANH BREADCRUMB */}
        <div className="favourite-breadcrumbs">
          <Link to="/" className="favourite-back-link">
            <ArrowLeft size={16} />
            <span>Trang chủ</span>
          </Link>
          <span className="favourite-sep">/</span>
          <Link to="/trang-ca-nhan" className="favourite-back-link">
            <span>Trang cá nhân</span>
          </Link>
          <span className="favourite-sep">/</span>
          <span className="favourite-current-crumb">Phim yêu thích</span>
        </div>

        {/* HEADER TRANG */}
        <div className="favourite-page-header">
          <div className="favourite-header-left">
            <div className="favourite-title-row">
              <div className="favourite-title-icon-wrap">
                <Bookmark size={22} />
              </div>
              <h1 className="favourite-page-title">Phim Yêu Thích</h1>
            </div>
          </div>

          {/* THANH TÌM KIẾM & NÚT XÓA TẤT CẢ */}
          {!loading && favoritesList.length > 0 && (
            <div className="favourite-toolbar">
              <div className="favourite-search-box">
                <Search size={15} className="favourite-search-icon" />
                <input
                  type="text"
                  placeholder="Tìm kiếm trong phim yêu thích..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="favourite-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="favourite-search-clear"
                    onClick={() => handleSearchChange('')}
                    title="Xóa tìm kiếm"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <button
                type="button"
                className="favourite-clear-all-btn"
                onClick={() => setShowClearModal(true)}
                title="Xóa toàn bộ phim yêu thích"
              >
                <Trash2 size={16} />
                <span>Xóa tất cả</span>
              </button>
            </div>
          )}
        </div>

        {/* NỘI DUNG CHÍNH */}
        {loading ? (
          // SKELETON LOADING
          <div className="favourite-page-grid">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="favourite-card-skeleton">
                <div className="skeleton-thumb" />
                <div className="skeleton-body">
                  <div className="skeleton-line-title" />
                  <div className="skeleton-line-meta" />
                  <div className="skeleton-line-actions" />
                </div>
              </div>
            ))}
          </div>
        ) : favoritesList.length === 0 ? (
          // EMPTY STATE
          <div className="favourite-page-empty">
            <div className="favourite-empty-icon-wrap">
              <Bookmark size={44} />
            </div>
            <h3 className="favourite-empty-title">Chưa có phim yêu thích</h3>
            <p className="favourite-empty-desc">
              Bạn chưa lưu bộ phim nào vào danh sách yêu thích trên K-FILM. Hãy cùng khám phá kho phim phong phú và lưu lại những tác phẩm đặc sắc nhất!
            </p>
            <Link to="/phim-moi" className="favourite-explore-btn">
              <Film size={17} />
              <span>Khám phá phim mới ngay</span>
            </Link>
          </div>
        ) : filteredList.length === 0 ? (
          // KHÔNG TÌM THẤY PHIM PHÙ HỢP
          <div className="favourite-page-empty no-match">
            <Search size={40} style={{ color: '#64748b', marginBottom: 12 }} />
            <h4 className="favourite-empty-title">Không tìm thấy phim phù hợp</h4>
            <p className="favourite-empty-desc">
              Không có bộ phim nào trong danh sách yêu thích khớp với từ khóa "{searchQuery}".
            </p>
            <button
              type="button"
              className="favourite-reset-search-btn"
              onClick={() => handleSearchChange('')}
            >
              <RefreshCw size={14} />
              <span>Đặt lại tìm kiếm</span>
            </button>
          </div>
        ) : (
          // GRID DANH SÁCH TOÀN BỘ PHIM
          <>
            <div className="favourite-page-grid">
              {displayedList.map((item) => {
                const itemKey = item.slug;
                const isDeleting = deletingSlug === itemKey;
                const posterSrc = getImageUrl(
                  item.poster_url || item.posterUrl || item.thumb_url || item.thumbUrl,
                  DEFAULT_CDN_IMAGE
                );
                const detailUrl = `/phim/${item.slug}`;
                const playUrl = `/xem-phim/${item.slug}`;

                return (
                  <div
                    key={itemKey}
                    className={`favourite-movie-card ${isDeleting ? 'is-deleting' : ''}`}
                  >
                    {/* ẢNH THUMBNAIL */}
                    <Link to={detailUrl} className="favourite-thumb-wrap" title={item.name}>
                      {posterSrc ? (
                        <img
                          src={posterSrc}
                          alt={item.name || 'Phim'}
                          className="favourite-thumb-img"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.nextElementSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className="favourite-thumb-fallback"
                        style={{ display: posterSrc ? 'none' : 'flex' }}
                      >
                        <Film size={28} />
                      </div>

                      {/* Play Overlay */}
                      <div className="favourite-play-overlay">
                        <span className="favourite-play-circle">
                          <Play size={20} fill="#ffffff" />
                        </span>
                      </div>
                    </Link>

                    {/* THÔNG TIN CHI TIẾT */}
                    <div className="favourite-card-body">
                      <div className="favourite-info-top">
                        <Link to={detailUrl} className="favourite-movie-name" title={item.name}>
                          {item.name || item.slug}
                        </Link>

                        {item.origin_name && (
                          <span className="favourite-origin-name" title={item.origin_name}>
                            {item.origin_name}
                          </span>
                        )}

                        <div className="favourite-meta-row">
                          {item.year && (
                            <span className="favourite-meta-year" title="Năm phát hành">
                              <Calendar size={11} />
                              <span>{item.year}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* NÚT THAO TÁC */}
                      <div className="favourite-card-actions">
                        <Link
                          to={playUrl}
                          className="favourite-watch-btn"
                          title="Xem phim ngay"
                          aria-label="Xem phim"
                        >
                          <Play size={15} fill="currentColor" />
                        </Link>

                        <button
                          type="button"
                          className="favourite-remove-btn"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setMovieToDelete(item);
                          }}
                          disabled={isDeleting}
                          title="Xóa khỏi danh sách yêu thích"
                          aria-label="Xóa khỏi yêu thích"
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
              <div className="favourite-actions-container">
                <button
                  type="button"
                  className="favourite-btn-see-more"
                  onClick={() => setVisibleCount((prev) => prev + ITEMS_PER_PAGE)}
                >
                  <span>Xem thêm</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* MODAL XÁC NHẬN XÓA 1 BỘ PHIM */}
      {movieToDelete && (
        <div
          className="favourite-modal-root"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-fav-movie-dialog-title"
        >
          <div
            className="favourite-modal-backdrop"
            onClick={isDeletingMovie ? undefined : () => setMovieToDelete(null)}
          />

          <div className="favourite-modal-card">
            <div className="favourite-modal-icon-wrap" aria-hidden="true">
              <Bookmark size={28} />
            </div>

            <h3 id="delete-fav-movie-dialog-title" className="favourite-modal-title">
              Bỏ Lưu Phim
            </h3>

            <p className="favourite-modal-desc">
              Bạn có chắc chắn muốn bỏ bộ phim{' '}
              <strong style={{ color: '#ffffff' }}>"{movieToDelete.name || movieToDelete.slug}"</strong>{' '}
              khỏi danh sách yêu thích không?
            </p>

            <div className="favourite-modal-actions">
              <button
                type="button"
                className="favourite-modal-btn-confirm"
                onClick={handleConfirmDeleteSingleMovie}
                disabled={isDeletingMovie}
                autoFocus
              >
                <Trash2 size={16} />
                <span>Bỏ lưu phim</span>
              </button>

              <button
                type="button"
                className="favourite-modal-btn-cancel"
                onClick={() => setMovieToDelete(null)}
                disabled={isDeletingMovie}
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA TOÀN BỘ PHIM YÊU THÍCH */}
      {showClearModal && (
        <div
          className="favourite-modal-root"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-favorites-dialog-title"
        >
          <div
            className="favourite-modal-backdrop"
            onClick={isClearingAll ? undefined : () => setShowClearModal(false)}
          />

          <div className="favourite-modal-card">
            <div className="favourite-modal-icon-wrap" aria-hidden="true">
              <AlertTriangle size={28} />
            </div>

            <h3 id="clear-favorites-dialog-title" className="favourite-modal-title">
              Xác Nhận Xóa Tất Cả
            </h3>

            <p className="favourite-modal-desc">
              Bạn có chắc chắn muốn xóa toàn bộ danh sách phim yêu thích trên K-FILM?
              Danh sách các bộ phim đã lưu sẽ bị xóa và không thể khôi phục lại.
            </p>

            <div className="favourite-modal-actions">
              <button
                type="button"
                className="favourite-modal-btn-confirm"
                onClick={handleConfirmClearAll}
                disabled={isClearingAll}
                autoFocus
              >
                <Trash2 size={16} />
                <span>Xóa tất cả</span>
              </button>

              <button
                type="button"
                className="favourite-modal-btn-cancel"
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
