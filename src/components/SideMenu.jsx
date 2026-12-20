import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import logoName from '../assets/LogoName.png';
import {
  X,
  Home,
  Flame,
  Tv,
  Film,
  Sparkles,
  Globe,
  Grid,
  ChevronDown,
  User,
  LogIn,
  LogOut,
  UserPlus,
  UserCheck,
  History,
  Bookmark,
  Shield,
  Settings,
  UserCog,
  KeyRound,
} from 'lucide-react';
import './css/SideMenu.css';

function SideMenu({
  isOpen = false,
  onClose,
  activeTab = 'trang-chu',
  selectedGenre = null,
  selectedCountry = null,
  genres = [],
  countries = [],
  onTabChange,
  onCategorySelect,
  onUserAction,
  currentUser = null,
}) {
  const navigate = useNavigate();
  const [isGenresExpanded, setIsGenresExpanded] = useState(false);
  const [isCountriesExpanded, setIsCountriesExpanded] = useState(false);
  const [isSettingsExpanded, setIsSettingsExpanded] = useState(false);

  // Kiểm tra tài khoản có quyền Admin không
  const isAdmin = Boolean(
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'ROLE_ADMIN' ||
    (Array.isArray(currentUser?.roles) &&
      currentUser.roles.some((r) =>
        typeof r === 'string'
          ? r === 'ROLE_ADMIN' || r === 'ADMIN'
          : r?.name === 'ROLE_ADMIN' || r?.name === 'ADMIN' || r?.authority === 'ROLE_ADMIN'
      ))
  );

  // Kiểm tra tài khoản đăng nhập qua mạng xã hội (Google / Facebook)
  const isOAuthUser = Boolean(
    currentUser?.provider &&
    ['GOOGLE', 'FACEBOOK'].includes(currentUser.provider.toUpperCase())
  );

  // Khóa cuộn trang khi mở menu & lắng nghe phím ESC để đóng
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape' && onClose) {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen, onClose]);

  const handleNavClick = (tabId) => {
    if (onTabChange) {
      onTabChange(tabId);
    }
    if (tabId === 'trang-chu') {
      navigate('/');
    } else {
      navigate(`/${tabId}`);
    }
    if (onClose) onClose();
  };

  const handleGenreItemClick = (genre) => {
    if (onCategorySelect) {
      onCategorySelect(genre);
    }
    navigate(`/tim-kiem?genre=${genre.slug}`);
    if (onClose) onClose();
  };

  const handleCountryItemClick = (country) => {
    if (onTabChange) {
      onTabChange('quoc-gia', country);
    }
    navigate(`/tim-kiem?country=${country.slug}`);
    if (onClose) onClose();
  };

  const handleUserClick = (action) => {
    if (onUserAction) {
      onUserAction(action);
    }
    if (action !== 'edit-profile' && action !== 'change-password') {
      if (onClose) onClose();
    } else {
      if (onClose) onClose();
    }
  };

  if (typeof document === 'undefined') return null;

  const content = (
    <div className={`sidemenu-root ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
      {/* Nền mờ Backdrop */}
      <div
        className="sidemenu-overlay"
        onClick={onClose}
        aria-label="Đóng menu"
      />

      {/* Drawer trượt từ bên trái */}
      <aside className="sidemenu-drawer" aria-label="Menu điều hướng di động">
        {/* 1. Header của Drawer */}
        <div className="sidemenu-header">
          <button
            type="button"
            className="sidemenu-logo-btn"
            onClick={() => handleNavClick('trang-chu')}
            aria-label="Về trang chủ"
          >
            <img src={logoName} alt="KFilm Logo" className="sidemenu-logo-img" />
          </button>
          <button
            type="button"
            className="sidemenu-close-btn"
            onClick={onClose}
            aria-label="Đóng menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* 2. Nội dung menu có thể cuộn */}
        <div className="sidemenu-body">
          {/* TAB ĐIỀU HƯỚNG CHÍNH CỦA HEADER */}
          <div className="sidemenu-section">
            <span className="sidemenu-section-title">Danh Mục Chính</span>
            <nav className="sidemenu-nav">
              {/* Tab Trang Chủ */}
              <button
                type="button"
                className={`sidemenu-nav-item ${activeTab === 'trang-chu' ? 'active' : ''}`}
                onClick={() => handleNavClick('trang-chu')}
              >
                <Home size={18} className="sidemenu-nav-icon" />
                <span>Trang Chủ</span>
              </button>

              {/* Tab Phim Mới */}
              <button
                type="button"
                className={`sidemenu-nav-item ${activeTab === 'phim-moi' ? 'active' : ''}`}
                onClick={() => handleNavClick('phim-moi')}
              >
                <Flame size={18} className="sidemenu-nav-icon" />
                <span>Phim Mới</span>
              </button>

              {/* Tab Phim Bộ */}
              <button
                type="button"
                className={`sidemenu-nav-item ${activeTab === 'phim-bo' ? 'active' : ''}`}
                onClick={() => handleNavClick('phim-bo')}
              >
                <Tv size={18} className="sidemenu-nav-icon" />
                <span>Phim Bộ</span>
              </button>

              {/* Tab Phim Lẻ */}
              <button
                type="button"
                className={`sidemenu-nav-item ${activeTab === 'phim-le' ? 'active' : ''}`}
                onClick={() => handleNavClick('phim-le')}
              >
                <Film size={18} className="sidemenu-nav-icon" />
                <span>Phim Lẻ</span>
              </button>

              {/* Tab Hoạt Hình */}
              <button
                type="button"
                className={`sidemenu-nav-item ${activeTab === 'hoat-hinh' ? 'active' : ''}`}
                onClick={() => handleNavClick('hoat-hinh')}
              >
                <Sparkles size={18} className="sidemenu-nav-icon" />
                <span>Hoạt Hình</span>
              </button>

              {/* Tab Thể Loại (Accordion) */}
              <div className="sidemenu-accordion-wrap">
                <button
                  type="button"
                  className={`sidemenu-nav-item accordion-btn ${
                    isGenresExpanded ? 'expanded' : ''
                  } ${activeTab === 'the-loai' ? 'active' : ''}`}
                  onClick={() => setIsGenresExpanded((prev) => !prev)}
                  aria-expanded={isGenresExpanded}
                >
                  <Grid size={18} className="sidemenu-nav-icon" />
                  <span style={{ flex: 1, textAlign: 'left' }}>Thể Loại</span>
                  {selectedGenre && activeTab === 'the-loai' && (
                    <span className="active-genre-tag">{selectedGenre.name}</span>
                  )}
                  <ChevronDown
                    size={16}
                    className={`accordion-chevron ${isGenresExpanded ? 'open' : ''}`}
                  />
                </button>

                {isGenresExpanded && (
                  <div className="sidemenu-genres-grid">
                    {genres.map((genre) => (
                      <button
                        key={genre.slug}
                        type="button"
                        className={`sidemenu-genre-btn ${
                          activeTab === 'the-loai' && selectedGenre?.slug === genre.slug
                            ? 'active'
                            : ''
                        }`}
                        onClick={() => handleGenreItemClick(genre)}
                      >
                        {genre.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Tab Quốc Gia (Accordion) */}
              <div className="sidemenu-accordion-wrap">
                <button
                  type="button"
                  className={`sidemenu-nav-item accordion-btn ${
                    isCountriesExpanded ? 'expanded' : ''
                  } ${activeTab === 'quoc-gia' ? 'active' : ''}`}
                  onClick={() => setIsCountriesExpanded((prev) => !prev)}
                  aria-expanded={isCountriesExpanded}
                >
                  <Globe size={18} className="sidemenu-nav-icon" />
                  <span style={{ flex: 1, textAlign: 'left' }}>Quốc Gia</span>
                  {selectedCountry && activeTab === 'quoc-gia' && (
                    <span className="active-genre-tag">{selectedCountry.name}</span>
                  )}
                  <ChevronDown
                    size={16}
                    className={`accordion-chevron ${isCountriesExpanded ? 'open' : ''}`}
                  />
                </button>

                {isCountriesExpanded && (
                  <div className="sidemenu-genres-grid">
                    {countries.map((country) => (
                      <button
                        key={country.slug}
                        type="button"
                        className={`sidemenu-genre-btn ${
                          activeTab === 'quoc-gia' && selectedCountry?.slug === country.slug
                            ? 'active'
                            : ''
                        }`}
                        onClick={() => handleCountryItemClick(country)}
                      >
                        {country.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* TOÀN BỘ OPTION CỦA ICON USER Ở HEADER */}
          <div className="sidemenu-section sidemenu-user-section">
            <span className="sidemenu-section-title">Tài Khoản Người Dùng</span>

            {/* Danh sách toàn bộ các option của icon User */}
            <div className="sidemenu-user-options-list">
              {!currentUser ? (
                <>
                  <button
                    type="button"
                    className="user-opt-btn"
                    onClick={() => handleUserClick('login')}
                  >
                    <LogIn size={16} />
                    <span>Đăng Nhập</span>
                  </button>

                  <button
                    type="button"
                    className="user-opt-btn"
                    onClick={() => handleUserClick('register')}
                  >
                    <UserPlus size={16} />
                    <span>Đăng Ký</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="user-opt-btn"
                    onClick={() => handleUserClick('profile')}
                  >
                    <UserCheck size={16} />
                    <span>Trang Cá Nhân</span>
                  </button>

                  <button
                    type="button"
                    className="user-opt-btn"
                    onClick={() => handleUserClick('history')}
                  >
                    <History size={16} />
                    <span>Lịch Sử Xem</span>
                  </button>

                  <button
                    type="button"
                    className="user-opt-btn"
                    onClick={() => handleUserClick('favorites')}
                  >
                    <Bookmark size={16} />
                    <span>Phim Yêu Thích</span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      className="user-opt-btn"
                      onClick={() => handleUserClick('admin')}
                    >
                      <Shield size={16} />
                      <span>Quản Trị Viên</span>
                    </button>
                  )}

                  {/* Cài đặt với sub-menu accordion */}
                  <div className="sidemenu-settings-wrap">
                    <button
                      type="button"
                      className="user-opt-btn"
                      onClick={() => setIsSettingsExpanded((prev) => !prev)}
                    >
                      <Settings size={16} />
                      <span>Cài Đặt</span>
                      <ChevronDown
                        size={14}
                        className={`accordion-chevron ${isSettingsExpanded ? 'open' : ''}`}
                        style={{ marginLeft: 'auto' }}
                      />
                    </button>

                    {isSettingsExpanded && (
                      <div className="sidemenu-settings-submenu">
                        <button
                          type="button"
                          className="sidemenu-subitem-btn"
                          onClick={() => handleUserClick('edit-profile')}
                        >
                          <UserCog size={15} />
                          <span>Chỉnh sửa thông tin</span>
                        </button>
                        {!isOAuthUser && (
                          <button
                            type="button"
                            className="sidemenu-subitem-btn"
                            onClick={() => handleUserClick('change-password')}
                          >
                            <KeyRound size={15} />
                            <span>Đổi mật khẩu</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="user-opt-divider"></div>

                  <button
                    type="button"
                    className="user-opt-btn primary"
                    onClick={() => handleUserClick('logout')}
                  >
                    <LogOut size={16} />
                    <span>Đăng Xuất</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 3. Ghim phần thông tin người dùng dưới cùng của SideMenu */}
        <div className="sidemenu-pinned-bottom">
          <div
            className="sidemenu-user-info-card"
            onClick={() => handleUserClick(currentUser ? 'profile' : 'login')}
            role="button"
            tabIndex={0}
            title={currentUser ? currentUser.fullName || currentUser.email : 'Đăng nhập tài khoản'}
          >
            <div className="user-avatar-circle">
              {currentUser?.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName || 'User Avatar'}
                  className="user-avatar-img"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    if (e.currentTarget.nextElementSibling) {
                      e.currentTarget.nextElementSibling.style.display = 'inline';
                    }
                  }}
                />
              ) : null}
              {currentUser ? (
                <span style={{ display: currentUser.avatarUrl ? 'none' : 'inline' }}>
                  {(currentUser.fullName || currentUser.email || 'U').charAt(0).toUpperCase()}
                </span>
              ) : (
                <User size={18} />
              )}
            </div>
            <div className="user-info-text">
              <strong>
                {currentUser ? currentUser.fullName || 'Thành Viên K-FILM' : 'Khách Xem Phim'}
              </strong>
              <small>
                {currentUser ? currentUser.email : 'Đăng nhập để đồng bộ phim'}
              </small>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );

  return createPortal(content, document.body);
}

export default SideMenu;
