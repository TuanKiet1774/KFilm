import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { filmService } from '../services';
import { tmdbService } from '../services/tmdbService';
import { DEFAULT_CDN_IMAGE, DEFAULT_GENRES, DEFAULT_COUNTRIES } from '../utils/constants';
import { useSEO } from '../utils/seo';
import { MovieCard } from '../components';
import ErrorPage from './ErrorPage';
import {
  HelpCircle,
  Grid,
  ChevronRight,
  User,
} from 'lucide-react';
import './css/SearchPage.css';

const SMALL_SCREEN_QUERY = '(max-width: 768px)';

function SearchPage({ onSelectFilm }) {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim();
  const genreSlug = (searchParams.get('genre') || '').trim();
  const countrySlug = (searchParams.get('country') || '').trim();

  const [isSmallScreen, setIsSmallScreen] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(SMALL_SCREEN_QUERY).matches : false
  );
  const pageLimit = isSmallScreen ? 24 : 25;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia(SMALL_SCREEN_QUERY);
    const handleChange = (e) => setIsSmallScreen(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const [genres, setGenres] = useState(DEFAULT_GENRES);
  const [countries, setCountries] = useState(DEFAULT_COUNTRIES);
  const [films, setFilms] = useState([]);
  const [matchedActor, setMatchedActor] = useState(null);
  const [cdnDomain, setCdnDomain] = useState(DEFAULT_CDN_IMAGE);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const activeGenreRef = useRef(null);

  const activeGenre = genres.find((g) => g.slug === genreSlug);
  const activeCountry = countries.find((c) => c.slug === countrySlug);
  const searchTitle = query
    ? `Tìm kiếm: "${query}"`
    : activeGenre
      ? `Phim Thể Loại ${activeGenre.name}`
      : activeCountry
        ? `Phim Quốc Gia ${activeCountry.name}`
        : 'Tìm Kiếm Phim & Khám Phá';

  const searchDescription = query
    ? `Kết quả tìm kiếm phim cho từ khóa "${query}" trên K'Film. Xem phim Full HD vietsub, thuyết minh miễn phí.`
    : activeGenre
      ? `Tuyển tập danh sách phim thể loại ${activeGenre.name} chọn lọc hay nhất trên K'Film.`
      : activeCountry
        ? `Tuyển tập danh sách phim ${activeCountry.name} chọn lọc hay nhất trên K'Film.`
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

  // 1. Tải danh mục thể loại & quốc gia cho sidebar và tiêu đề
  useEffect(() => {
    let isCancelled = false;
    const fetchSidebarMeta = async () => {
      try {
        const [catRes, countryRes] = await Promise.all([
          filmService.getCategories().catch(() => null),
          filmService.getCountries().catch(() => null),
        ]);
        if (!isCancelled && catRes?.data?.items?.length) {
          setGenres(catRes.data.items);
        }
        if (!isCancelled && countryRes?.data?.items?.length) {
          setCountries(countryRes.data.items);
        }
      } catch (err) {
        console.warn('Lỗi khi tải danh mục:', err.message);
      }
    };

    fetchSidebarMeta();
    return () => {
      isCancelled = true;
    };
  }, []);

  // 2. Tải dữ liệu tìm kiếm hoặc phim theo thể loại / quốc gia khi query / genreSlug / countrySlug thay đổi
  useEffect(() => {
    let isCancelled = false;

    const performFetch = async () => {
      if (!query && !genreSlug && !countrySlug) {
        setFilms([]);
        setMatchedActor(null);
        setTotalPages(1);
        setLoading(false);
        setError(null);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        setCurrentPage(1);
        setMatchedActor(null);

        let res;
        let actorData = null;

        if (query) {
          const [filmRes, tmdbActorRes] = await Promise.all([
            filmService.searchFilms(query, 1, pageLimit),
            tmdbService.isConfigured()
              ? tmdbService.searchActorFilmography(query).catch(() => null)
              : Promise.resolve(null),
          ]);
          res = filmRes;
          actorData = tmdbActorRes;
        } else if (genreSlug) {
          res = await filmService.getFilmsByCategory(genreSlug, 1, pageLimit);
        } else if (countrySlug) {
          res = await filmService.getFilmsByCountry(countrySlug, 1, pageLimit);
        }

        if (isCancelled) return;

        let items = res?.data?.items || [];
        let cdn = res?.data?.APP_DOMAIN_CDN_IMAGE || DEFAULT_CDN_IMAGE;
        const pagination = res?.data?.params?.pagination;

        // Nếu từ khóa khớp tên diễn viên trên TMDB, tìm thêm các phim liên quan của diễn viên đó trong kho KFilm
        if (query && actorData?.person && Array.isArray(actorData.credits)) {
          const qLower = query.toLowerCase();
          const personNameLower = (actorData.person.name || '').toLowerCase();
          const isRelevantActor =
            personNameLower.includes(qLower) ||
            qLower.includes(personNameLower) ||
            items.length < 5;

          if (isRelevantActor) {
            setMatchedActor(actorData.person);

            const creditQueries = actorData.credits.slice(0, 10);
            const creditResponses = await Promise.all(
              creditQueries.map(async (credit) => {
                try {
                  let searchRes = await filmService.searchFilms(credit.title, 1, 3);
                  let found = searchRes?.data?.items || [];
                  if (
                    found.length === 0 &&
                    credit.originalTitle &&
                    credit.originalTitle !== credit.title
                  ) {
                    searchRes = await filmService.searchFilms(credit.originalTitle, 1, 3);
                    found = searchRes?.data?.items || [];
                  }
                  if (found.length > 0 && searchRes?.data?.APP_DOMAIN_CDN_IMAGE) {
                    cdn = searchRes.data.APP_DOMAIN_CDN_IMAGE;
                  }
                  // Ưu tiên phim khớp năm phát hành nếu có nhiều kết quả
                  const yearMatch = credit.year
                    ? found.find((f) => String(f.year || '') === String(credit.year))
                    : null;
                  return yearMatch || found[0] || null;
                } catch {
                  return null;
                }
              })
            );

            if (isCancelled) return;

            const seenIds = new Set(items.map((f) => f._id || f.slug));
            const extraActorFilms = [];
            for (const filmItem of creditResponses) {
              if (!filmItem) continue;
              const key = filmItem._id || filmItem.slug;
              if (!key || seenIds.has(key)) continue;
              seenIds.add(key);
              extraActorFilms.push(filmItem);
            }

            if (extraActorFilms.length > 0) {
              items = [...items, ...extraActorFilms];
            }
          }
        }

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
  }, [query, genreSlug, countrySlug, pageLimit]);

  // 3. Tải thêm kết quả tìm kiếm hoặc phim thể loại / quốc gia (phân trang)
  const handleLoadMore = useCallback(async () => {
    if (loadingMore || currentPage >= totalPages) return;

    try {
      setLoadingMore(true);
      const nextPage = currentPage + 1;
      let res;
      if (query) {
        res = await filmService.searchFilms(query, nextPage, pageLimit);
      } else if (genreSlug) {
        res = await filmService.getFilmsByCategory(genreSlug, nextPage, pageLimit);
      } else if (countrySlug) {
        res = await filmService.getFilmsByCountry(countrySlug, nextPage, pageLimit);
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
  }, [query, genreSlug, countrySlug, pageLimit, currentPage, totalPages, loadingMore]);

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
          {/* 1. Trạng thái chưa nhập từ khóa và chưa chọn thể loại / quốc gia */}
          {!query && !genreSlug && !countrySlug && (
            <div className="search-state-container">
              <HelpCircle size={48} className="search-empty-icon" />
              <p>Vui lòng nhập tên phim vào ô tìm kiếm hoặc chọn một thể loại ở bên góc trái để xem phim.</p>
            </div>
          )}

          {/* 2. Trạng thái lỗi */}
          {(query || genreSlug || countrySlug) && error && (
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
          {query && !loading && !error && films.length === 0 && !matchedActor && (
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

          {/* 4. Trạng thái thể loại / quốc gia trống */}
          {!query && (genreSlug || countrySlug) && !loading && !error && films.length === 0 && (
            <ErrorPage
              type="empty"
              compact
              title={
                countrySlug
                  ? 'Quốc gia này hiện chưa có phim'
                  : 'Thể loại này hiện chưa có phim'
              }
              description={
                <>
                  Hiện tại chưa có bộ phim nào thuộc{' '}
                  {countrySlug ? 'quốc gia' : 'thể loại'}{' '}
                  <strong>
                    &ldquo;
                    {countrySlug
                      ? activeCountry?.name || countrySlug
                      : selectedGenreObj?.name || genreSlug}
                    &rdquo;
                  </strong>
                  .
                </>
              }
              hint="Vui lòng chọn mục khác hoặc quay lại trang chủ."
              showHomeButton={true}
            />
          )}

          {/* Thẻ diễn viên phù hợp khi tìm kiếm theo tên diễn viên */}
          {query && !loading && !error && matchedActor && (
            <Link
              to={`/dien-vien/${matchedActor.id}`}
              state={{
                actorName: matchedActor.name,
                profileUrl: matchedActor.profileUrl,
              }}
              className="search-actor-banner"
            >
              <div className="search-actor-avatar">
                {matchedActor.profileUrl ? (
                  <img src={matchedActor.profileUrl} alt={matchedActor.name} />
                ) : (
                  <User size={22} />
                )}
              </div>
              <div className="search-actor-meta">
                <span className="search-actor-kicker">Diễn viên phù hợp</span>
                <strong className="search-actor-name">{matchedActor.name}</strong>
                <span className="search-actor-dept">
                  {matchedActor.knownForDepartment || 'Diễn xuất'} • Xem tiểu sử &amp; timeline phim ›
                </span>
              </div>
            </Link>
          )}

          {/* 5. Lưới hiển thị Card phim */}
          {(loading || films.length > 0) && (
            <div className="search-grid">
              {/* Skeleton loading khi đang tải ban đầu */}
              {loading &&
                Array.from({ length: pageLimit }).map((_, i) => (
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

              {/* Skeleton loading khi bấm Xem thêm kết quả */}
              {loadingMore &&
                Array.from({ length: pageLimit }).map((_, i) => (
                  <MovieCard key={`sk-search-more-${i}`} skeleton={true} />
                ))}
            </div>
          )}

          {/* 6. Nút xem thêm*/}
          {!loading && (query || genreSlug || countrySlug) && currentPage < totalPages && (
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
