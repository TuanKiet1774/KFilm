import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { filmService } from '../services';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { useSEO } from '../utils/seo';
import { MovieCard } from '../components';
import ErrorPage from './ErrorPage';
import {
  HelpCircle,
  Grid,
  ChevronRight,
} from 'lucide-react';
import './css/SearchPage.css';

// Danh sách thể loại dự phòng khi chưa tải xong từ API
const DEFAULT_GENRES = [
  { name: 'Hành Động', slug: 'hanh-dong' },
  { name: 'Tình Cảm', slug: 'tinh-cam' },
  { name: 'Hài Hước', slug: 'hai-huoc' },
  { name: 'Cổ Trang', slug: 'co-trang' },
  { name: 'Tâm Lý', slug: 'tam-ly' },
  { name: 'Kinh Dị', slug: 'kinh-di' },
  { name: 'Hoạt Hình', slug: 'hoat-hinh' },
  { name: 'Viễn Tưởng', slug: 'vien-tuong' },
  { name: 'Phiêu Lưu', slug: 'phieu-luu' },
  { name: 'Võ Thuật', slug: 'vo-thuat' },
  { name: 'Hình Sự', slug: 'hinh-su' },
  { name: 'Chiến Tranh', slug: 'chien-tranh' },
];

const PAGE_LIMIT = 25; 

function SearchPage({ onSelectFilm }) {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim();
  const genreSlug = (searchParams.get('genre') || '').trim();

  const [genres, setGenres] = useState(DEFAULT_GENRES);
  const [films, setFilms] = useState([]);
  const [cdnDomain, setCdnDomain] = useState(DEFAULT_CDN_IMAGE);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const activeGenreRef = useRef(null);

  const activeGenre = genres.find((g) => g.slug === genreSlug);
  const searchTitle = query
    ? `Tìm kiếm: "${query}"`
    : activeGenre
      ? `Phim Thể Loại ${activeGenre.name}`
      : 'Tìm Kiếm Phim & Khám Phá';

  const searchDescription = query
    ? `Kết quả tìm kiếm phim cho từ khóa "${query}" trên K'Film. Xem phim Full HD vietsub, thuyết minh miễn phí.`
    : activeGenre
      ? `Tuyển tập danh sách phim thể loại ${activeGenre.name} chọn lọc hay nhất trên K'Film.`
      : "Tìm kiếm nhanh chóng phim lẻ, phim bộ, hoạt hình anime theo tên phim, diễn viên và thể loại yêu thích trên K'Film.";

  useSEO({
    title: searchTitle,
    description: searchDescription,
  });

  // Tự động cuộn danh mục bên góc trái đến vị trí thể loại đang được chọn
  useEffect(() => {
    if (genreSlug && activeGenreRef.current) {
      activeGenreRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [genreSlug]);

  // 1. Tải danh mục thể loại cho sidebar góc trái
  useEffect(() => {
    let isCancelled = false;
    const fetchGenres = async () => {
      try {
        const res = await filmService.getCategories();
        if (!isCancelled && res?.data?.items?.length) {
          setGenres(res.data.items);
        }
      } catch (err) {
        console.warn('Lỗi khi tải danh sách thể loại:', err.message);
      }
    };

    fetchGenres();
    return () => {
      isCancelled = true;
    };
  }, []);

  // 2. Tải dữ liệu tìm kiếm hoặc phim theo thể loại khi query / genreSlug thay đổi
  useEffect(() => {
    let isCancelled = false;

    const performFetch = async () => {
      if (!query && !genreSlug) {
        setFilms([]);
        setTotalPages(1);
        setLoading(false);
        setError(null);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        setCurrentPage(1);

        let res;
        if (query) {
          res = await filmService.searchFilms(query, 1, PAGE_LIMIT);
        } else if (genreSlug) {
          res = await filmService.getFilmsByCategory(genreSlug, 1, PAGE_LIMIT);
        }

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
          console.error('Lỗi khi tải dữ liệu phim:', err);
          setError(err.message || 'Không thể tải danh sách phim. Vui lòng thử lại!');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    performFetch();

    return () => {
      isCancelled = true;
    };
  }, [query, genreSlug]);

  // 3. Tải thêm kết quả tìm kiếm hoặc phim thể loại (phân trang)
  const handleLoadMore = useCallback(async () => {
    if (loadingMore || currentPage >= totalPages) return;

    try {
      setLoadingMore(true);
      const nextPage = currentPage + 1;
      let res;
      if (query) {
        res = await filmService.searchFilms(query, nextPage, PAGE_LIMIT);
      } else if (genreSlug) {
        res = await filmService.getFilmsByCategory(genreSlug, nextPage, PAGE_LIMIT);
      }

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
      console.error('Lỗi khi tải thêm phim:', err);
    } finally {
      setLoadingMore(false);
    }
  }, [query, genreSlug, currentPage, totalPages, loadingMore]);

  const handleRetry = () => {
    window.location.reload();
  };

  const selectedGenreObj = genreSlug ? genres.find((g) => g.slug === genreSlug) : null;

  return (
    <div className="search-page">
      <div className="search-layout">
        {/* BÊN GÓC TRÁI: KHỐI HIỂN THỊ CÁC THỂ LOẠI */}
        <aside className="search-sidebar">
          <div className="search-sidebar-inner">
            <div className="search-sidebar-header">
              <Grid size={18} className="sidebar-main-icon" />
              <h2 className="sidebar-main-title">Thể Loại Phim</h2>
            </div>

            {/* Thể loại phim (Highlight thể loại được chọn) */}
            <div className="sidebar-group">
              <div className="sidebar-genre-list">
                {genres.map((genre) => {
                  const isSelected = genreSlug === genre.slug;
                  return (
                    <Link
                      key={genre.slug}
                      to={`/tim-kiem?genre=${genre.slug}`}
                      ref={isSelected ? activeGenreRef : null}
                      className={`sidebar-genre-item ${isSelected ? 'active' : ''}`}
                    >
                      <span className="genre-bullet"></span>
                      <span className="sidebar-item-name">{genre.name}</span>
                      <ChevronRight size={13} className="sidebar-item-arrow" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* VÙNG BÊN PHẢI: KẾT QUẢ TÌM KIẾM / PHIM THEO THỂ LOẠI */}
        <section className="search-main-content">
          {/* 1. Trạng thái chưa nhập từ khóa và chưa chọn thể loại */}
          {!query && !genreSlug && (
            <div className="search-state-container">
              <HelpCircle size={48} className="search-empty-icon" />
              <p>Vui lòng nhập tên phim vào ô tìm kiếm hoặc chọn một thể loại ở bên góc trái để xem phim.</p>
            </div>
          )}

          {/* 2. Trạng thái lỗi */}
          {(query || genreSlug) && error && (
            <ErrorPage
              type="500"
              compact
              title="Không thể tải kết quả tìm kiếm"
              description={error}
              onRetry={handleRetry}
              showHomeButton={true}
            />
          )}

          {/* 3. Trạng thái không tìm thấy kết quả từ khóa */}
          {query && !loading && !error && films.length === 0 && (
            <ErrorPage
              type="empty"
              compact
              title="Không tìm thấy kết quả phù hợp"
              description={
                <>
                  Không tìm thấy bộ phim nào khớp với từ khóa{' '}
                  <strong>&ldquo;{query}&rdquo;</strong>.
                </>
              }
              hint="Hãy thử kiểm tra lại chính tả, tìm bằng tên gốc hoặc chọn một thể loại ở thanh bên trái."
              showHomeButton={true}
            />
          )}

          {/* 4. Trạng thái thể loại trống */}
          {!query && genreSlug && !loading && !error && films.length === 0 && (
            <ErrorPage
              type="empty"
              compact
              title="Thể loại này hiện chưa có phim"
              description={
                <>
                  Hiện tại chưa có bộ phim nào thuộc thể loại{' '}
                  <strong>&ldquo;{selectedGenreObj?.name || genreSlug}&rdquo;</strong>.
                </>
              }
              hint="Vui lòng chọn thể loại khác ở thanh bên trái hoặc quay lại trang chủ."
              showHomeButton={true}
            />
          )}

          {/* 5. Lưới hiển thị Card phim */}
          {(loading || films.length > 0) && (
            <div className="search-grid">
              {/* Skeleton loading khi đang tải ban đầu (25 cards) */}
              {loading &&
                Array.from({ length: PAGE_LIMIT }).map((_, i) => (
                  <MovieCard key={`sk-search-${i}`} skeleton={true} />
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

              {/* Skeleton loading khi bấm Xem thêm kết quả (25 cards) */}
              {loadingMore &&
                Array.from({ length: PAGE_LIMIT }).map((_, i) => (
                  <MovieCard key={`sk-search-more-${i}`} skeleton={true} />
                ))}
            </div>
          )}

          {/* 6. Nút xem thêm*/}
          {!loading && (query || genreSlug) && currentPage < totalPages && (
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
                    <span>Xem thêm</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default SearchPage;
