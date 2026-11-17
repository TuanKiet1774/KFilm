import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import logoName from '../assets/LogoName.png';
import {
  X,
  Home,
  Tv,
  Film,
  Grid,
  ChevronDown,
  User,
  LogIn,
  UserPlus,
  UserCheck,
  Bookmark,
  Settings,
} from 'lucide-react';
import './SideMenu.css';

/**
 * SideMenu (Drawer Navigation) cho máy tính bảng và điện thoại di động
 * Sử dụng React Portal để mount trực tiếp vào document.body,
 * tránh bị giới hạn bới backdrop-filter hay overflow của Header.
 */
function SideMenu({
  isOpen = false,
  onClose,
  activeTab = 'trang-chu',
  selectedGenre = null,
  genres = [],
  onTabChange,
  onCategorySelect,
  onUserAction,
}) {
  const navigate = useNavigate();
  const [isGenresExpanded, setIsGenresExpanded] = useState(false);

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
    navigate(`/the-loai/${genre.slug}`);
    if (onClose) onClose();
  };

  const handleUserClick = (action) => {
    if (onUserAction) {
      onUserAction(action);
    }
    if (onClose) onClose();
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
            </nav>
          </div>

          {/* TOÀN BỘ OPTION CỦA ICON USER Ở HEADER */}
          <div className="sidemenu-section sidemenu-user-section">
            <span className="sidemenu-section-title">Tài Khoản Người Dùng</span>

            {/* Danh sách toàn bộ các option của icon User */}
            <div className="sidemenu-user-options-list">
              <button
                type="button"
                className="user-opt-btn primary"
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
                <span>Đăng Ký Tài Khoản</span>
              </button>

              <div className="user-opt-divider"></div>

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
                onClick={() => handleUserClick('favorites')}
              >
                <Bookmark size={16} />
                <span>Phim Yêu Thích</span>
              </button>

              <button
                type="button"
                className="user-opt-btn"
                onClick={() => handleUserClick('settings')}
              >
                <Settings size={16} />
                <span>Cài Đặt</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. Ghim phần thông tin Khách Xem Phim dưới cùng của SideMenu */}
        <div className="sidemenu-pinned-bottom">
          <div
            className="sidemenu-user-info-card"
            onClick={() => handleUserClick('login')}
            role="button"
            tabIndex={0}
            title="Đăng nhập tài khoản"
          >
            <div className="user-avatar-circle">
              <User size={18} />
            </div>
            <div className="user-info-text">
              <strong>Khách Xem Phim</strong>
              <small>Đăng nhập để đồng bộ phim</small>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );

  return createPortal(content, document.body);
}

export default SideMenu;
