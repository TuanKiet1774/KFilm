import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { filmService } from '../services';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { MovieCard } from '../components';
import { Search, RefreshCw, ChevronDown, HelpCircle } from 'lucide-react';
import './SearchPage.css';

/**
 * Trang hiển thị kết quả tìm kiếm (/tim-kiem?q=...)
 */
function SearchPage({ onSelectFilm }) {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim();

  const [films, setFilms] = useState([]);
  const [cdnDomain, setCdnDomain] = useState(DEFAULT_CDN_IMAGE);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // 1. Tải dữ liệu tìm kiếm khi query thay đổi
  useEffect(() => {
    let isCancelled = false;

    const performSearch = async () => {
      if (!query) return;

      try {
        setLoading(true);
        setError(null);
        setCurrentPage(1);

        const res = await filmService.searchFilms(query, 1, 24);

        if (isCancelled) return;

        const items = res?.data?.items || [];
        const cdn = res?.data?.APP_DOMAIN_CDN_IMAGE || DEFAULT_CDN_IMAGE;
        const pagination = res?.data?.params?.pagination;

        setCdnDomain(cdn);
        setFilms(items);

        if (pagination) {
          setTotalPages(pagination.totalPages || 1);
        } else {
          setTotalPages(1);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Lỗi khi tìm kiếm phim:', err);
          setError(err.message || 'Không thể tìm kiếm phim. Vui lòng thử lại!');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    performSearch();

    return () => {
      isCancelled = true;
    };
  }, [query]);

  // 2. Tải thêm kết quả tìm kiếm (phân trang)
  const handleLoadMore = useCallback(async () => {
    if (loadingMore || currentPage >= totalPages) return;

    try {
      setLoadingMore(true);
      const nextPage = currentPage + 1;
      const res = await filmService.searchFilms(query, nextPage, 24);
      const incoming = res?.data?.items || [];

      if (incoming.length > 0) {
        setFilms((prev) => {
          const existingIds = new Set(prev.map((f) => f._id || f.slug));
          const uniqueItems = incoming.filter((f) => !existingIds.has(f._id || f.slug));
          return [...prev, ...uniqueItems];
        });
        setCurrentPage(nextPage);
      }
    } catch (err) {
      console.error('Lỗi khi tải thêm phim tìm kiếm:', err);
    } finally {
      setLoadingMore(false);
    }
  }, [query, currentPage, totalPages, loadingMore]);

  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <div className="search-page">
      {/* 1. Trạng thái chưa nhập từ khóa */}
      {!query && (
        <div className="search-state-container">
          <HelpCircle size={48} className="search-empty-icon" />
          <p>Vui lòng nhập tên bộ phim bạn muốn xem vào ô tìm kiếm ở phía trên.</p>
        </div>
      )}

      {/* 3. Trạng thái lỗi */}
      {query && error && (
        <div className="search-state-container">
          <p style={{ color: '#ef4444' }}>{error}</p>
          <button type="button" className="btn-retry" onClick={handleRetry}>
            <RefreshCw size={14} style={{ marginRight: 6, display: 'inline' }} />
            Thử lại
          </button>
        </div>
      )}

      {/* 4. Trạng thái không tìm thấy kết quả */}
      {query && !loading && !error && films.length === 0 && (
        <div className="search-state-container">
          <Search size={48} className="search-empty-icon" />
          <p>
            Không tìm thấy bộ phim nào phù hợp với từ khóa <strong style={{ color: '#fff' }}>"{query}"</strong>.
          </p>
          <span style={{ fontSize: '0.875rem' }}>Hãy thử kiểm tra lại chính tả hoặc tìm với từ khóa ngắn gọn hơn.</span>
        </div>
      )}

      {/* 5. Lưới hiển thị Card phim */}
      {(loading || films.length > 0) && (
        <div className="search-grid">
          {/* Skeleton loading khi đang tìm kiếm */}
          {loading &&
            Array.from({ length: 24 }).map((_, i) => (
              <div key={`sk-search-${i}`} className="cat-card-skeleton">
                <div className="cat-sk-poster"></div>
                <div className="cat-sk-card-body">
                  <div className="cat-sk-line title"></div>
                  <div className="cat-sk-line origin"></div>
                  <div className="cat-sk-card-footer">
                    <div className="cat-sk-pill"></div>
                    <div className="cat-sk-pill ep"></div>
                  </div>
                </div>
              </div>
            ))}

          {/* Danh sách phim tìm được */}
          {!loading &&
            films.map((film) => (
              <MovieCard
                key={film._id || film.slug}
                film={film}
                cdnDomain={cdnDomain}
                onSelect={onSelectFilm}
              />
            ))}
        </div>
      )}

      {/* 6. Nút xem thêm kết quả tìm kiếm */}
      {!loading && query && currentPage < totalPages && (
        <div className="search-more-container">
          <button
            type="button"
            className="search-btn-more"
            onClick={handleLoadMore}
            disabled={loadingMore}
          >
            {loadingMore ? (
              <>
                <div className="cat-spinner-small"></div>
                <span>Đang tải...</span>
              </>
            ) : (
              <>
                <span>Xem thêm kết quả</span>
                <ChevronDown size={18} />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default SearchPage;
