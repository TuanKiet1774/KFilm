import { useState, useEffect, useRef } from 'react';
import logoName from '../assets/LogoName.png';
import { filmService } from '../services';
import {
  Search,
  User,
  ChevronDown,
  LogIn,
  UserPlus,
  Bookmark,
  Settings,
  UserCheck,
} from 'lucide-react';
import './Header.css';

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


function Header({
  activeTab = 'trang-chu',
  selectedGenre = null,
  onTabChange,
  onCategorySelect,
  searchQuery = '',
  onSearchChange,
  onSearch,
  onUserAction,
}) {
  const [genres, setGenres] = useState(DEFAULT_GENRES);
  const [isGenreOpen, setIsGenreOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const genreRef = useRef(null);
  const userRef = useRef(null);

  // Tải danh mục thể loại từ API phimapi.com
  useEffect(() => {
    let isMounted = true;
    const fetchGenres = async () => {
      try {
        const res = await filmService.getCategories();
        if (isMounted && res?.data?.items?.length) {
          setGenres(res.data.items);
        }
      } catch (err) {
        console.warn('Không thể tải danh sách thể loại từ API, dùng fallback:', err.message);
      }
    };

    fetchGenres();
    return () => {
      isMounted = false;
    };
  }, []);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (genreRef.current && !genreRef.current.contains(event.target)) {
        setIsGenreOpen(false);
      }
      if (userRef.current && !userRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleGoHome = (e) => {
    if (e) e.preventDefault();
    setIsGenreOpen(false);
    setIsUserMenuOpen(false);
    if (onTabChange) {
      onTabChange('trang-chu');
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(searchQuery);
    }
  };

  const handleGenreClick = (genre) => {
    setIsGenreOpen(false);
    if (onCategorySelect) {
      onCategorySelect(genre);
    } else if (onTabChange) {
      onTabChange('the-loai', genre);
    }
  };

  const handleUserOptionClick = (action) => {
    setIsUserMenuOpen(false);
    if (onUserAction) {
      onUserAction(action);
    } else {
      console.log('Action người dùng chọn:', action);
    }
  };

  return (
    <header className="header">
      <div className="header-container">
        {/* 1. LogoName.png - Nhấn vào dẫn đến trang chủ */}
        <a
          href="/"
          className="header-logo-link"
          onClick={handleGoHome}
          aria-label="KFilm Trang chủ"
        >
          <img src={logoName} alt="KFilm Logo" className="header-logo-img" />
        </a>

        {/* Navigation Tabs (2. Trang chủ, 3. Phim bộ, 4. Phim Lẻ, 5. Dropdown Thể loại) */}
        <nav aria-label="Menu chính">
          <ul className="header-nav">
            {/* 2. Trang chủ - Nhấn vào dẫn đến trang chủ */}
            <li>
              <button
                type="button"
                className={`nav-link-btn ${activeTab === 'trang-chu' && !searchQuery ? 'active' : ''}`}
                onClick={handleGoHome}
              >
                Trang chủ
              </button>
            </li>

            {/* 3. Phim bộ */}
            <li>
              <button
                type="button"
                className={`nav-link-btn ${activeTab === 'phim-bo' && !searchQuery ? 'active' : ''}`}
                onClick={() => onTabChange && onTabChange('phim-bo')}
              >
                Phim bộ
              </button>
            </li>

            {/* 4. Phim Lẻ */}
            <li>
              <button
                type="button"
                className={`nav-link-btn ${activeTab === 'phim-le' && !searchQuery ? 'active' : ''}`}
                onClick={() => onTabChange && onTabChange('phim-le')}
              >
                Phim Lẻ
              </button>
            </li>

            {/* 5. Dropdown Thể loại */}
            <li className="dropdown-wrapper" ref={genreRef}>
              <button
                type="button"
                className={`dropdown-toggle ${activeTab === 'the-loai' && !searchQuery ? 'active' : ''}`}
                onClick={() => setIsGenreOpen((prev) => !prev)}
                aria-expanded={isGenreOpen}
              >
                <span>{selectedGenre ? selectedGenre.name : 'Thể loại'}</span>
                <ChevronDown
                  size={16}
                  className={`dropdown-chevron ${isGenreOpen ? 'open' : ''}`}
                />
              </button>

              {isGenreOpen && (
                <div className="genre-dropdown-menu">
                  <div className="genre-grid">
                    {genres.map((genre) => (
                      <button
                        key={genre.slug}
                        type="button"
                        className={`genre-item-btn ${selectedGenre?.slug === genre.slug ? 'active' : ''}`}
                        onClick={() => handleGenreClick(genre)}
                      >
                        {genre.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </li>
          </ul>
        </nav>

        {/* Phần bên phải: 6. Ô tìm kiếm & 7. Icon User */}
        <div className="header-right">
          {/* 6. Ô tìm kiếm */}
          <form className="search-form" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              className="search-input"
              placeholder="Tìm kiếm phim..."
              value={searchQuery}
              onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            />
            <button type="submit" className="search-btn" aria-label="Tìm kiếm">
              <Search size={16} />
            </button>
          </form>

          {/* 7. Icon User */}
          <div className="user-wrapper" ref={userRef}>
            <button
              type="button"
              className={`user-btn ${isUserMenuOpen ? 'active' : ''}`}
              onClick={() => setIsUserMenuOpen((prev) => !prev)}
              aria-label="Tài khoản người dùng"
              aria-expanded={isUserMenuOpen}
            >
              <User size={18} />
            </button>

            {isUserMenuOpen && (
              <div className="user-dropdown-menu">
                <div className="user-header-info">
                  <p>Tài khoản</p>
                  <span>Khách xem phim</span>
                </div>

                <button
                  type="button"
                  className="user-item-btn primary"
                  onClick={() => handleUserOptionClick('login')}
                >
                  <LogIn size={16} />
                  <span>Đăng nhập</span>
                </button>

                <button
                  type="button"
                  className="user-item-btn"
                  onClick={() => handleUserOptionClick('register')}
                >
                  <UserPlus size={16} />
                  <span>Đăng ký tài khoản</span>
                </button>

                <div className="user-divider"></div>

                <button
                  type="button"
                  className="user-item-btn"
                  onClick={() => handleUserOptionClick('profile')}
                >
                  <UserCheck size={16} />
                  <span>Trang cá nhân</span>
                </button>

                <button
                  type="button"
                  className="user-item-btn"
                  onClick={() => handleUserOptionClick('favorites')}
                >
                  <Bookmark size={16} />
                  <span>Phim yêu thích</span>
                </button>

                <button
                  type="button"
                  className="user-item-btn"
                  onClick={() => handleUserOptionClick('settings')}
                >
                  <Settings size={16} />
                  <span>Cài đặt</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
