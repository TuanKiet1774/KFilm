import { useState, useEffect } from 'react';
import { filmService } from './services';
import { DEFAULT_CDN_IMAGE } from './utils/constants';
import { Header, Footer, MovieCard } from './components';
import { Home } from './pages';
import { RefreshCw, X } from 'lucide-react';
import './App.css';

function App() {
  const [films, setFilms] = useState([]);
  const [activeTab, setActiveTab] = useState('trang-chu');
  const [selectedGenre, setSelectedGenre] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cdnDomain, setCdnDomain] = useState(DEFAULT_CDN_IMAGE);
  const [userNotification, setUserNotification] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Tải danh sách phim cho các trang danh mục (Phim lẻ, Phim bộ, Thể loại)
  useEffect(() => {
    // Nếu là trang chủ và không tìm kiếm, trang Home sẽ tự fetch dữ liệu của nó
    if (activeTab === 'trang-chu' && !searchQuery) return;

    let isCancelled = false;

    const loadCategoryFilms = async () => {
      try {
        setLoading(true);
        setError(null);

        let response;
        if (activeTab === 'phim-bo') {
          response = await filmService.getSeriesFilms(1);
        } else if (activeTab === 'phim-le') {
          response = await filmService.getSingleFilms(1);
        } else if (activeTab === 'the-loai' && selectedGenre?.slug) {
          response = await filmService.getFilmsByCategory(selectedGenre.slug, 1);
        }

        if (!isCancelled && response?.data) {
          const items = response.data.items || [];
          const cdn = response.data.APP_DOMAIN_CDN_IMAGE || 'https://phimimg.com';
          setCdnDomain(cdn);
          setFilms(items);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Lỗi khi tải danh sách phim:', err);
          setError(err.message || 'Không thể tải danh sách phim. Vui lòng thử lại!');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadCategoryFilms();

    return () => {
      isCancelled = true;
    };
  }, [activeTab, selectedGenre, refreshKey, searchQuery]);

  const handleTabChange = (tabId) => {
    setError(null);
    setSearchQuery('');
    if (tabId !== 'the-loai') {
      setSelectedGenre(null);
    }
    if (activeTab === tabId) {
      setRefreshKey((prev) => prev + 1);
    } else {
      setActiveTab(tabId);
    }
  };

  const handleCategorySelect = (genre) => {
    setError(null);
    setSelectedGenre(genre);
    setActiveTab('the-loai');
    setSearchQuery('');
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((prev) => prev + 1);
  };

  const handleSearch = async (query) => {
    const term = (query ?? searchQuery).trim();
    if (!term) return;

    try {
      setLoading(true);
      setError(null);
      const res = await filmService.searchFilms(term, 1);
      const items = res?.data?.items || [];
      const cdn = res?.data?.APP_DOMAIN_CDN_IMAGE || 'https://phimimg.com';
      setCdnDomain(cdn);
      setFilms(items);
    } catch (err) {
      setError('Lỗi khi tìm kiếm phim: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUserAction = (action) => {
    const actionNames = {
      login: 'Đăng nhập',
      register: 'Đăng ký tài khoản',
      profile: 'Trang cá nhân',
      favorites: 'Phim yêu thích',
      settings: 'Cài đặt tài khoản',
    };
    setUserNotification(`Tính năng "${actionNames[action] || action}" đang được hoàn thiện!`);
  };

  const handleSelectFilm = (film) => {
    setUserNotification(`Bạn đã chọn xem phim: "${film.name}"`);
  };

  const getSectionTitle = () => {
    if (searchQuery) return `Kết quả tìm kiếm cho: "${searchQuery}"`;
    switch (activeTab) {
      case 'phim-bo':
        return 'Toàn Bộ Phim Bộ';
      case 'phim-le':
        return 'Toàn Bộ Phim Lẻ';
      case 'the-loai':
        return selectedGenre ? `Thể Loại: ${selectedGenre.name}` : 'Danh Sách Phim';
      default:
        return 'Danh Sách Phim';
    }
  };

  return (
    <div className="app">
      {/* Toast Notification khi tương tác */}
      {userNotification && (
        <div className="user-toast">
          <span>{userNotification}</span>
          <button
            type="button"
            className="toast-close-btn"
            onClick={() => setUserNotification(null)}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Header */}
      <Header
        activeTab={activeTab}
        selectedGenre={selectedGenre}
        onTabChange={handleTabChange}
        onCategorySelect={handleCategorySelect}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearch={handleSearch}
        onUserAction={handleUserAction}
      />

      {/* Main Content */}
      <main className="main-content">
        {/* Nếu đang ở Trang chủ và không tìm kiếm -> Hiển thị Trang Home mới */}
        {activeTab === 'trang-chu' && !searchQuery ? (
          <Home
            onNavigateTab={handleTabChange}
            onSelectCategory={handleCategorySelect}
            onSelectFilm={handleSelectFilm}
          />
        ) : (
          /* Nếu chuyển tab Phim lẻ, Phim bộ, Thể loại hoặc Tìm kiếm -> Hiển thị danh sách dạng lưới */
          <>
            <div className="section-header">
              <div className="section-title-wrap">
                <h2 className="section-title">{getSectionTitle()}</h2>
                {!loading && <span className="section-badge">{films.length} phim</span>}
              </div>
            </div>

            {loading ? (
              <div className="state-container">
                <div className="spinner"></div>
                <p>Đang tải danh sách phim...</p>
              </div>
            ) : error ? (
              <div className="state-container">
                <p style={{ color: '#ef4444' }}>{error}</p>
                <button type="button" className="btn-retry" onClick={handleRetry}>
                  <RefreshCw size={14} style={{ marginRight: 6, display: 'inline' }} />
                  Thử lại
                </button>
              </div>
            ) : films.length === 0 ? (
              <div className="state-container">
                <p>Không tìm thấy phim nào phù hợp.</p>
              </div>
            ) : (
              <div className="movie-grid">
                {films.map((film) => (
                  <MovieCard
                    key={film._id || film.slug}
                    film={film}
                    cdnDomain={cdnDomain}
                    onSelect={handleSelectFilm}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default App;
