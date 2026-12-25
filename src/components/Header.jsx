import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import logoName from '../assets/LogoName.png';
import { filmService } from '../services';
import { DEFAULT_GENRES, DEFAULT_COUNTRIES } from '../utils/constants';
import { isAdminUser, isOAuthAccount } from '../utils/auth';
import { useHoverCardPreference } from '../utils/useHoverPreview';
import {
  Search,
  User,
  ChevronDown,
  LogIn,
  LogOut,
  UserPlus,
  Bookmark,
  Settings,
  UserCheck,
  Menu,
  Shield,
  History,
  UserCog,
  KeyRound,
  Sparkles,
} from 'lucide-react';
import SideMenu from './SideMenu';
import './css/Header.css';

function Header({
  activeTab: activeTabProp,
  selectedGenre: selectedGenreProp,
  onTabChange,
  onCategorySelect,
  searchQuery: searchQueryProp,
  onSearchChange,
  onSearch,
  onUserAction,
  currentUser = null,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const [genres, setGenres] = useState(DEFAULT_GENRES);
  const [countries, setCountries] = useState(DEFAULT_COUNTRIES);
  const [isGenreOpen, setIsGenreOpen] = useState(false);
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSettingsSubOpen, setIsSettingsSubOpen] = useState(false);
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState({ path: '', text: '' });
  const [hoverCardEnabled, toggleHoverCard] = useHoverCardPreference();

  const genreRef = useRef(null);
  const countryRef = useRef(null);
  const userRef = useRef(null);

  const currentRouteKey = `${location.pathname}${location.search}`;

  // Lấy từ khóa từ URL nếu đang ở trang /tim-kiem
  const urlSearchQuery =
    location.pathname === '/tim-kiem'
      ? new URLSearchParams(location.search).get('q') || ''
      : '';
  const currentSearchText =
    searchDraft.path === currentRouteKey ? searchDraft.text : urlSearchQuery;

  // Xác định thể loại đang xem từ URL nếu là /the-loai/:slug HOẶC /tim-kiem?genre=...
  const getGenreSlugFromUrl = () => {
    if (location.pathname.startsWith('/the-loai/')) {
      return location.pathname.replace('/the-loai/', '').split('/')[0];
    }
    if (location.pathname === '/tim-kiem') {
      return new URLSearchParams(location.search).get('genre') || null;
    }
    return null;
  };
  const currentGenreSlug = getGenreSlugFromUrl();
  const currentGenreFromUrl = currentGenreSlug
    ? genres.find((g) => g.slug === currentGenreSlug) || { name: currentGenreSlug, slug: currentGenreSlug }
    : null;
  const selectedGenre = selectedGenreProp || currentGenreFromUrl;

  const getCountrySlugFromUrl = () => {
    if (location.pathname.startsWith('/quoc-gia/')) {
      return location.pathname.replace('/quoc-gia/', '').split('/')[0];
    }
    if (location.pathname === '/tim-kiem') {
      return new URLSearchParams(location.search).get('country') || null;
    }
    return null;
  };
  const currentCountrySlug = getCountrySlugFromUrl();
  const selectedCountry = currentCountrySlug
    ? countries.find((c) => c.slug === currentCountrySlug) || { name: currentCountrySlug, slug: currentCountrySlug }
    : null;

  // Kiểm tra tài khoản có quyền Admin & OAuth
  const isAdmin = isAdminUser(currentUser);
  const isOAuthUser = isOAuthAccount(currentUser);

  // Xác định activeTab tự động từ route hiện tại
  const getComputedActiveTab = () => {
    if (activeTabProp) return activeTabProp;
    const path = location.pathname;
    if (path === '/') return 'trang-chu';
    if (path.startsWith('/phim-moi')) return 'phim-moi';
    if (path.startsWith('/phim-bo')) return 'phim-bo';
    if (path.startsWith('/phim-le')) return 'phim-le';
    if (path.startsWith('/hoat-hinh')) return 'hoat-hinh';
    if (path.startsWith('/the-loai') || currentGenreSlug) return 'the-loai';
    if (path.startsWith('/quoc-gia') || currentCountrySlug) return 'quoc-gia';
    if (path.startsWith('/tim-kiem')) return 'tim-kiem';
    return '';
  };
  const activeTab = getComputedActiveTab();

  // Tải danh mục thể loại và quốc gia từ API phimapi.com
  useEffect(() => {
    let isMounted = true;
    const fetchHeaderMenus = async () => {
      try {
        const [genreRes, countryRes] = await Promise.all([
          filmService.getCategories().catch(() => null),
          filmService.getCountries().catch(() => null),
        ]);
        if (isMounted && genreRes?.data?.items?.length) {
          setGenres(genreRes.data.items);
        }
        if (isMounted && countryRes?.data?.items?.length) {
          setCountries(countryRes.data.items);
        }
      } catch (err) {
        console.warn('Không thể tải danh mục từ API, dùng fallback:', err.message);
      }
    };

    fetchHeaderMenus();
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
      if (countryRef.current && !countryRef.current.contains(event.target)) {
        setIsCountryOpen(false);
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
    setIsCountryOpen(false);
    setIsUserMenuOpen(false);
    if (onTabChange) {
      onTabChange('trang-chu');
    }
    navigate('/');
  };

  const handleNavigate = (path, tabId) => {
    setIsGenreOpen(false);
    setIsCountryOpen(false);
    setIsUserMenuOpen(false);
    if (onTabChange && tabId) {
      onTabChange(tabId);
    }
    navigate(path);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = (searchQueryProp !== undefined ? searchQueryProp : currentSearchText).trim();
    if (onSearch) {
      onSearch(query);
    }
    if (query) {
      setSearchDraft({ path: '', text: '' });
      navigate(`/tim-kiem?q=${encodeURIComponent(query)}`);
    }
  };

  const handleGenreClick = (genre) => {
    setIsGenreOpen(false);
    setIsCountryOpen(false);
    if (onCategorySelect) {
      onCategorySelect(genre);
    } else if (onTabChange) {
      onTabChange('the-loai', genre);
    }
    navigate(`/tim-kiem?genre=${genre.slug}`);
  };

  const handleCountryClick = (country) => {
    setIsCountryOpen(false);
    setIsGenreOpen(false);
    if (onTabChange) {
      onTabChange('quoc-gia', country);
    }
    navigate(`/tim-kiem?country=${country.slug}`);
  };

  const handleUserOptionClick = (action) => {
    setIsUserMenuOpen(false);
    setIsSettingsSubOpen(false);
    if (onUserAction) {
      onUserAction(action);
    } else {
      console.log('Action người dùng chọn:', action);
    }
  };

  return (
    <header className="header">
      <div className="header-container">
        {/* Khối bên trái: Nút Hamburger trên mobile + Logo */}
        <div className="header-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setIsSideMenuOpen(true)}
            aria-label="Mở menu điều hướng"
          >
            <Menu size={22} />
          </button>

          {/* 1. LogoName.png - Nhấn vào dẫn đến trang chủ */}
          <a
            href="/"
            className="header-logo-link"
            onClick={handleGoHome}
            aria-label="KFilm Trang chủ"
          >
            <img src={logoName} alt="KFilm Logo" className="header-logo-img" />
          </a>
        </div>

        {/* Navigation Tabs (2. Trang chủ, 3. Phim bộ, 4. Phim Lẻ, 5. Dropdown Thể loại) */}
        <nav aria-label="Menu chính">
          <ul className="header-nav">
            {/* 2. Trang chủ - Nhấn vào dẫn đến trang chủ */}
            <li>
              <button
                type="button"
                className={`nav-link-btn ${activeTab === 'trang-chu' ? 'active' : ''}`}
                onClick={handleGoHome}
              >
                Trang chủ
              </button>
            </li>

            {/* Phim mới */}
            <li>
              <button
                type="button"
                className={`nav-link-btn ${activeTab === 'phim-moi' ? 'active' : ''}`}
                onClick={() => handleNavigate('/phim-moi', 'phim-moi')}
              >
                Phim mới
              </button>
            </li>

            {/* 3. Phim bộ */}
            <li>
              <button
                type="button"
                className={`nav-link-btn ${activeTab === 'phim-bo' ? 'active' : ''}`}
                onClick={() => handleNavigate('/phim-bo', 'phim-bo')}
              >
                Phim bộ
              </button>
            </li>

            {/* 4. Phim Lẻ */}
            <li>
              <button
                type="button"
                className={`nav-link-btn ${activeTab === 'phim-le' ? 'active' : ''}`}
                onClick={() => handleNavigate('/phim-le', 'phim-le')}
              >
                Phim Lẻ
              </button>
            </li>

            {/* Hoạt hình */}
            <li>
              <button
                type="button"
                className={`nav-link-btn ${activeTab === 'hoat-hinh' ? 'active' : ''}`}
                onClick={() => handleNavigate('/hoat-hinh', 'hoat-hinh')}
              >
                Hoạt hình
              </button>
            </li>

            {/* 5. Dropdown Thể loại */}
            <li className="dropdown-wrapper" ref={genreRef}>
              <button
                type="button"
                className={`dropdown-toggle ${activeTab === 'the-loai' ? 'active' : ''}`}
                onClick={() => {
                  setIsCountryOpen(false);
                  setIsGenreOpen((prev) => !prev);
                }}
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

            {/* 6. Dropdown Quốc gia */}
            <li className="dropdown-wrapper" ref={countryRef}>
              <button
                type="button"
                className={`dropdown-toggle ${activeTab === 'quoc-gia' ? 'active' : ''}`}
                onClick={() => {
                  setIsGenreOpen(false);
                  setIsCountryOpen((prev) => !prev);
                }}
                aria-expanded={isCountryOpen}
              >
                <span>{selectedCountry ? selectedCountry.name : 'Quốc gia'}</span>
                <ChevronDown
                  size={16}
                  className={`dropdown-chevron ${isCountryOpen ? 'open' : ''}`}
                />
              </button>

              {isCountryOpen && (
                <div className="genre-dropdown-menu">
                  <div className="genre-grid">
                    {countries.map((country) => (
                      <button
                        key={country.slug}
                        type="button"
                        className={`genre-item-btn ${selectedCountry?.slug === country.slug ? 'active' : ''}`}
                        onClick={() => handleCountryClick(country)}
                      >
                        {country.name}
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
              value={searchQueryProp !== undefined ? searchQueryProp : currentSearchText}
              onChange={(e) => {
                setSearchDraft({ path: currentRouteKey, text: e.target.value });
                if (onSearchChange) onSearchChange(e.target.value);
              }}
            />
            <button type="submit" className="search-btn" aria-label="Tìm kiếm">
              <Search size={16} />
            </button>
          </form>

          {/* 7. Icon User */}
          <div className="user-wrapper" ref={userRef}>
            <button
              type="button"
              className={`user-btn ${isUserMenuOpen ? 'active' : ''} ${currentUser ? 'logged-in' : ''}`}
              onClick={() => setIsUserMenuOpen((prev) => !prev)}
              aria-label="Tài khoản người dùng"
              aria-expanded={isUserMenuOpen}
              title={currentUser ? currentUser.fullName || currentUser.email : 'Tài khoản người dùng'}
            >
              {currentUser?.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName || 'Avatar'}
                  className="user-btn-avatar"
                />
              ) : currentUser ? (
                <span className="user-btn-initial">
                  {(currentUser.fullName || currentUser.email || 'U').charAt(0).toUpperCase()}
                </span>
              ) : (
                <User size={18} />
              )}
            </button>

            {isUserMenuOpen && (
              <div className="user-dropdown-menu">
                <div className="user-header-info">
                  <p title={currentUser ? currentUser.fullName || 'Thành viên K-FILM' : 'Tài khoản'}>
                    {currentUser ? currentUser.fullName || 'Thành viên K-FILM' : 'Tài khoản'}
                  </p>
                  <span title={currentUser ? currentUser.email : 'Khách xem phim'}>
                    {currentUser ? currentUser.email : 'Khách xem phim'}
                  </span>
                </div>

                {!currentUser ? (
                  <>
                    <button
                      type="button"
                      className="user-item-btn"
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
                      <span>Đăng ký</span>
                    </button>

                    <div className="user-divider user-switch-divider"></div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={hoverCardEnabled}
                      className="user-item-btn user-switch-btn"
                      onClick={toggleHoverCard}
                    >
                      <Sparkles size={16} />
                      <span>Thẻ thông tin</span>
                      <span
                        className={`user-switch-track ${hoverCardEnabled ? 'on' : ''}`}
                        aria-hidden="true"
                      >
                        <span className="user-switch-thumb" />
                      </span>
                    </button>
                  </>
                ) : (
                  <>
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
                      onClick={() => handleUserOptionClick('history')}
                    >
                      <History size={16} />
                      <span>Lịch sử xem</span>
                    </button>

                    <button
                      type="button"
                      className="user-item-btn"
                      onClick={() => handleUserOptionClick('favorites')}
                    >
                      <Bookmark size={16} />
                      <span>Phim yêu thích</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        className="user-item-btn"
                        onClick={() => handleUserOptionClick('admin')}
                      >
                        <Shield size={16} />
                        <span>Quản trị viên</span>
                      </button>
                    )}

                    {/* Cài đặt với sub-menu */}
                    <div className="user-item-settings-wrap">
                      <button
                        type="button"
                        className={`user-item-btn ${isSettingsSubOpen ? 'sub-open' : ''}`}
                        onClick={() => setIsSettingsSubOpen((prev) => !prev)}
                      >
                        <Settings size={16} />
                        <span>Cài đặt</span>
                        <ChevronDown
                          size={14}
                          className={`user-item-chevron ${isSettingsSubOpen ? 'open' : ''}`}
                          style={{ marginLeft: 'auto' }}
                        />
                      </button>

                      {isSettingsSubOpen && (
                        <div className="user-item-submenu">
                          <button
                            type="button"
                            className="user-subitem-btn"
                            onClick={() => handleUserOptionClick('edit-profile')}
                          >
                            <UserCog size={15} />
                            <span>Chỉnh sửa thông tin</span>
                          </button>
                          {!isOAuthUser && (
                            <button
                              type="button"
                              className="user-subitem-btn"
                              onClick={() => handleUserOptionClick('change-password')}
                            >
                              <KeyRound size={15} />
                              <span>Đổi mật khẩu</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="user-divider user-switch-divider"></div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={hoverCardEnabled}
                      className="user-item-btn user-switch-btn"
                      onClick={toggleHoverCard}
                    >
                      <Sparkles size={16} />
                      <span>Thẻ thông tin</span>
                      <span
                        className={`user-switch-track ${hoverCardEnabled ? 'on' : ''}`}
                        aria-hidden="true"
                      >
                        <span className="user-switch-thumb" />
                      </span>
                    </button>

                    <div className="user-divider"></div>

                    <button
                      type="button"
                      className="user-item-btn primary"
                      onClick={() => handleUserOptionClick('logout')}
                    >
                      <LogOut size={16} />
                      <span>Đăng xuất</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SideMenu Drawer cho mobile và tablet */}
      <SideMenu
        isOpen={isSideMenuOpen}
        onClose={() => setIsSideMenuOpen(false)}
        activeTab={activeTab}
        selectedGenre={selectedGenre}
        selectedCountry={selectedCountry}
        genres={genres}
        countries={countries}
        onTabChange={onTabChange}
        onCategorySelect={onCategorySelect}
        onUserAction={onUserAction}
        currentUser={currentUser}
      />
    </header>
  );
}

export default Header;
