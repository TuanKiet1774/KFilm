import { useState, useEffect, useRef, useCallback } from 'react';
import { filmService } from '../services';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { HeroSlider, MovieCard } from '../components';
import { RefreshCw, ChevronDown } from 'lucide-react';
import './FilmCategoryPage.css';

const INITIAL_CARD_COUNT = 30; // Ban đầu hiển thị 30 Card phim
const BATCH_LOAD_COUNT = 24;   // Mỗi lần bấm "Xem thêm" tải tiếp 24 phim
const API_PAGE_LIMIT = 24;

/**
 * Trang hiển thị phim theo thể loại Phim Bộ hoặc Phim Lẻ (Tái sử dụng cho cả 2 tab)
 * - Slide ảnh hiển thị 10 thumb của phim mới nhất tương ứng
 * - Ban đầu hiển thị 30 card phim
 * - Nút "Xem thêm" khi nhấn sẽ tải tiếp 24 phim liên tục
 * - Hiệu ứng Skeleton Loading cho cả 30 card đầu và 24 card kế tiếp
 */
function FilmCategoryPage({ categoryType = 'phim-bo', categorySlug = null, onSelectFilm }) {
  const [sliderFilms, setSliderFilms] = useState([]);
  const [films, setFilms] = useState([]);
  const [cdnDomain, setCdnDomain] = useState(DEFAULT_CDN_IMAGE);
  const [totalPages, setTotalPages] = useState(1);
  const [customTitle, setCustomTitle] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  // Bộ đệm lưu trữ số phim còn dư giữa các trang API để luôn trả về đúng 24 phim mỗi lần nhấn
  const filmPoolRef = useRef([]);
  const apiPageRef = useRef(3);
  const isFetchingRef = useRef(false);

  const isSeries = categoryType === 'phim-bo';
  const isSingle = categoryType === 'phim-le';
  const isGenre = categoryType === 'the-loai';

  const pageTitle =
    customTitle ||
    (isSeries ? 'Phim Bộ Tuyển Chọn' : isSingle ? 'Phim Lẻ Đặc Sắc' : 'Phim Theo Thể Loại');
  const titleIconClass = isGenre
    ? 'fa-solid fa-layer-group'
    : isSeries
      ? 'fa-solid fa-tv'
      : 'fa-solid fa-film';

  const getFetcher = useCallback(() => {
    if (isSeries) {
      return (p, l) => filmService.getSeriesFilms(p, l);
    }
    if (isSingle) {
      return (p, l) => filmService.getSingleFilms(p, l);
    }
    if (isGenre && categorySlug) {
      return (p, l) => filmService.getFilmsByCategory(categorySlug, p, l);
    }
    return (p, l) => filmService.getSeriesFilms(p, l);
  }, [isSeries, isSingle, isGenre, categorySlug]);

  // 1. Tải ban đầu: Slide 10 thumb và đúng 30 Card phim
  useEffect(() => {
    let isCancelled = false;

    const loadInitialData = async () => {
      try {
        setLoading(true);
        setError(null);
        setFilms([]);
        setSliderFilms([]);
        setCustomTitle('');
        filmPoolRef.current = [];
        apiPageRef.current = 3;

        const fetcher = getFetcher();

        // Gọi đồng thời Page 1 và Page 2 (24 + 24 = 48 phim) để lấy đủ 30 phim đầu và đệm 18 phim
        const [res1, res2] = await Promise.all([
          fetcher(1, API_PAGE_LIMIT),
          fetcher(2, API_PAGE_LIMIT),
        ]);

        if (isCancelled) return;

        if (res1?.data?.titlePage) {
          setCustomTitle(res1.data.titlePage);
        }

        const items1 = res1?.data?.items || [];
        const items2 = res2?.data?.items || [];
        const combined = [...items1, ...items2];
        const cdn = res1?.data?.APP_DOMAIN_CDN_IMAGE || DEFAULT_CDN_IMAGE;
        const pagination = res1?.data?.params?.pagination;

        setCdnDomain(cdn);

        if (pagination) {
          const pages = pagination.totalPages || 1;
          setTotalPages(pages);
          setHasMore(pages > 2 || combined.length > INITIAL_CARD_COUNT);
        }

        // 10 phim đầu tiên cho Slide ảnh
        setSliderFilms(combined.slice(0, 10));

        // 30 phim đầu tiên cho danh sách Card phim
        setFilms(combined.slice(0, INITIAL_CARD_COUNT));

        // 18 phim còn lại được lưu vào bộ đệm để dành cho lần bấm "Xem thêm" kế tiếp
        filmPoolRef.current = combined.slice(INITIAL_CARD_COUNT);
      } catch (err) {
        if (!isCancelled) {
          console.error(`Lỗi khi tải dữ liệu ${categoryType}:`, err);
          setError(err.message || 'Không thể tải danh sách phim. Vui lòng thử lại sau!');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadInitialData();

    return () => {
      isCancelled = true;
    };
  }, [categoryType, categorySlug, getFetcher]);

  // 2. Hàm khi nhấn nút "Xem thêm": Tải tiếp đúng 24 phim
  const handleLoadMore = useCallback(async () => {
    if (isFetchingRef.current || loadingMore || !hasMore) return;
    isFetchingRef.current = true;
    setLoadingMore(true);

    try {
      const fetcher = getFetcher();
      const currentPage = apiPageRef.current;

      let newPool = [...filmPoolRef.current];

      // Nếu trong bộ đệm chưa đủ 24 phim và vẫn còn trang trên API -> gọi API trang tiếp theo
      if (newPool.length < BATCH_LOAD_COUNT && currentPage <= totalPages) {
        const res = await fetcher(currentPage, API_PAGE_LIMIT);
        const incoming = res?.data?.items || [];
        newPool = [...newPool, ...incoming];
        apiPageRef.current = currentPage + 1;
      }

      // Cắt đúng 24 phim tiếp theo để đưa vào danh sách hiển thị
      const batchToAdd = newPool.slice(0, BATCH_LOAD_COUNT);
      const remainingPool = newPool.slice(BATCH_LOAD_COUNT);
      filmPoolRef.current = remainingPool;

      if (batchToAdd.length > 0) {
        setFilms((prev) => {
          const existingIds = new Set(prev.map((f) => f._id || f.slug));
          const uniqueItems = batchToAdd.filter((f) => !existingIds.has(f._id || f.slug));
          return [...prev, ...uniqueItems];
        });
      }

      // Kiểm tra còn phim để tải tiếp nữa không
      if (apiPageRef.current > totalPages && remainingPool.length === 0) {
        setHasMore(false);
      }
    } catch (err) {
      console.error(`Lỗi khi tải thêm 24 phim tiếp theo:`, err);
    } finally {
      setLoadingMore(false);
      isFetchingRef.current = false;
    }
  }, [getFetcher, loadingMore, hasMore, totalPages]);

  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <div className="film-category-page">
      {/* 1. SLIDE ẢNH HIỂN THỊ 10 THUMB CỦA BỘ PHIM TƯƠNG ỨNG MỚI NHẤT */}
      {loading ? (
        <div className="cat-hero-skeleton">
          <div className="cat-hero-skeleton-content">
            <div className="cat-sk-tag"></div>
            <div className="cat-sk-title"></div>
            <div className="cat-sk-subtitle"></div>
            <div className="cat-sk-meta"></div>
            <div className="cat-sk-actions">
              <div className="cat-sk-btn"></div>
              <div className="cat-sk-btn secondary"></div>
            </div>
          </div>
        </div>
      ) : sliderFilms.length > 0 ? (
        <HeroSlider films={sliderFilms} cdnDomain={cdnDomain} onSelectFilm={onSelectFilm} />
      ) : null}

      {/* 2. TIÊU ĐỀ KHỐI */}
      <div className="cat-section-header">
        <div className="cat-title-wrap">
          <i className={`${titleIconClass} cat-title-icon`}></i>
          <h1 className="cat-title">{pageTitle}</h1>
        </div>
      </div>

      {/* Thông báo lỗi nếu xảy ra sự cố */}
      {error && (
        <div className="cat-error-container">
          <p className="cat-error-text">{error}</p>
          <button type="button" className="cat-btn-retry" onClick={handleRetry}>
            <RefreshCw size={15} style={{ marginRight: 6 }} />
            Thử lại
          </button>
        </div>
      )}

      {/* 3. LƯỚI CARD PHIM (BAN ĐẦU 30 CARD) */}
      <div className="cat-movie-grid">
        {/* Khi đang tải ban đầu -> Hiển thị đúng 30 Skeleton Cards */}
        {loading &&
          Array.from({ length: INITIAL_CARD_COUNT }).map((_, i) => (
            <div key={`sk-card-${i}`} className="cat-card-skeleton">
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

        {/* Danh sách các card phim đã nạp */}
        {!loading &&
          films.map((film) => (
            <MovieCard
              key={film._id || film.slug}
              film={film}
              cdnDomain={cdnDomain}
              onSelect={onSelectFilm}
            />
          ))}

        {/* Khi nhấn "Xem thêm" -> Hiển thị đúng 24 Skeleton Cards tiếp theo */}
        {loadingMore &&
          Array.from({ length: BATCH_LOAD_COUNT }).map((_, i) => (
            <div key={`sk-more-card-${i}`} className="cat-card-skeleton">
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
      </div>

      {/* 4. NÚT "XEM THÊM" - TẢI TIẾP 24 PHIM TIẾP THEO */}
      {!loading && hasMore && (
        <div className="cat-actions-container">
          <button
            type="button"
            className="cat-btn-see-more"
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
                <span>Xem thêm</span>
                <ChevronDown size={18} className="cat-btn-icon" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default FilmCategoryPage;
