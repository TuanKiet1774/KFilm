import { useState, useEffect, useRef, useCallback } from 'react';
import { filmService } from '../services';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { useSEO } from '../utils/seo';
import { HeroSlider, MovieCard } from '../components';
import ErrorPage from './ErrorPage';
import './css/FilmCategoryPage.css';

const INITIAL_CARD_COUNT = 30; 
const BATCH_LOAD_COUNT = 24;   
const API_PAGE_LIMIT = 24;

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

  const filmPoolRef = useRef([]);
  const apiPageRef = useRef(3);
  const isFetchingRef = useRef(false);

  const isSeries = categoryType === 'phim-bo';
  const isSingle = categoryType === 'phim-le';
  const isCartoon = categoryType === 'hoat-hinh';
  const isNew = categoryType === 'phim-moi';
  const isShort = categoryType === 'phim-ngan';
  const isGenre = categoryType === 'the-loai';

  const pageTitle =
    customTitle
      ? ((isCartoon || isNew || isShort) && !customTitle.toLowerCase().includes('phim')
          ? `Phim ${customTitle}`
          : customTitle)
      : isNew
        ? 'Phim Mới'
        : isShort
          ? 'Phim Ngắn'
          : isCartoon
            ? 'Phim Hoạt Hình'
            : isSeries
              ? 'Phim Bộ'
              : isSingle
                ? 'Phim Lẻ'
                : 'Phim Theo Thể Loại';

  const categoryDescription = isNew
    ? "Tuyển tập những bộ phim mới cập nhật hôm nay trên K'Film, xem phim online nhanh chất lượng cao Full HD vietsub."
    : isSeries
      ? "Tổng hợp phim bộ mới và hay nhất: phim Hàn Quốc, Trung Quốc, Âu Mỹ trọn bộ vietsub, thuyết minh bản quyền chất lượng cao trên K'Film."
      : isSingle
        ? "Kho phim lẻ đặc sắc, phim chiếu rạp bom tấn hành động, tình cảm, viễn tưởng hấp dẫn nhất trên K'Film."
        : isCartoon
          ? "Xem phim hoạt hình, anime Nhật Bản, hoạt hình 3D Trung Quốc vietsub và thuyết minh mới nhất trên K'Film."
          : isShort
            ? "Tuyển chọn các bộ phim ngắn đặc sắc, ý nghĩa, nội dung cô đọng và lôi cuốn trên K'Film."
            : `Khám phá danh sách ${pageTitle} được yêu thích nhất trên K'Film. Xem phim vietsub và thuyết minh mượt mà.`;

  useSEO({
    title: pageTitle,
    description: categoryDescription,
  });
  const titleIconClass = isNew
    ? 'fa-solid fa-fire'
    : isShort
      ? 'fa-solid fa-clapperboard'
      : isCartoon
        ? 'fa-solid fa-wand-magic-sparkles'
        : isGenre
          ? 'fa-solid fa-layer-group'
          : isSeries
            ? 'fa-solid fa-tv'
            : 'fa-solid fa-film';

  const getFetcher = useCallback(() => {
    if (isNew) {
      return (p, l) => filmService.getNewFilms(p, l);
    }
    if (isShort) {
      return (p, l) => filmService.getShortFilms(p, l);
    }
    if (isCartoon) {
      return (p, l) => filmService.getCartoons(p, l);
    }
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
  }, [isNew, isShort, isCartoon, isSeries, isSingle, isGenre, categorySlug]);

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

        setSliderFilms(combined.slice(0, 10));

        setFilms(combined.slice(0, INITIAL_CARD_COUNT));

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

  const handleLoadMore = useCallback(async () => {
    if (isFetchingRef.current || loadingMore || !hasMore) return;
    isFetchingRef.current = true;
    setLoadingMore(true);

    try {
      const fetcher = getFetcher();
      const currentPage = apiPageRef.current;

      let newPool = [...filmPoolRef.current];

      if (newPool.length < BATCH_LOAD_COUNT && currentPage <= totalPages) {
        const res = await fetcher(currentPage, API_PAGE_LIMIT);
        const incoming = res?.data?.items || [];
        newPool = [...newPool, ...incoming];
        apiPageRef.current = currentPage + 1;
      }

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
      <HeroSlider
        films={sliderFilms}
        cdnDomain={cdnDomain}
        onSelectFilm={onSelectFilm}
        loading={loading}
      />

      <div className="cat-section-header">
        <div className="cat-title-wrap">
          <i className={`${titleIconClass} cat-title-icon`}></i>
          <h1 className="cat-title">{pageTitle}</h1>
        </div>
      </div>

      {error && (
        <ErrorPage
          type="500"
          compact
          title="Không thể tải danh sách phim"
          description={error}
          onRetry={handleRetry}
          showHomeButton={true}
        />
      )}

      {!loading && !error && films.length === 0 && (
        <ErrorPage
          type="empty"
          compact
          title="Không tìm thấy phim trong danh mục này"
          description="Danh mục hoặc thể loại bạn chọn hiện chưa có phim hoặc không tồn tại."
          showHomeButton={true}
          showBackButton={true}
        />
      )}

      <div className="cat-movie-grid">
        {loading &&
          Array.from({ length: INITIAL_CARD_COUNT }).map((_, i) => (
            <MovieCard key={`sk-card-${i}`} skeleton={true} />
          ))}

        {!loading &&
          films.map((film) => (
            <MovieCard
              key={film._id || film.slug}
              film={film}
              cdnDomain={cdnDomain}
              onSelect={onSelectFilm}
            />
          ))}

        {loadingMore &&
          Array.from({ length: BATCH_LOAD_COUNT }).map((_, i) => (
            <MovieCard key={`sk-more-card-${i}`} skeleton={true} />
          ))}
      </div>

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
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default FilmCategoryPage;
