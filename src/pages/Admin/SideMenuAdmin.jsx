import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import logoName from '../../assets/LogoName.png';
import { authService } from '../../services';
import { getCurrentUser, clearAuthSession, getRefreshToken } from '../../utils/auth';
import { LogoutConfirmModal, ExitAdminConfirmModal } from '../../components';
import {
  LayoutDashboard,
  Users,
  Shield,
  LogOut,
  X,
} from 'lucide-react';
import '../css/SideMenuAdmin.css';

/**
 * Menu điều hướng Sidebar dành riêng cho trang Quản trị viên (Admin)
 * @param {Object} props
 * @param {string} [props.activeTab='dashboard'] - Tab hiện tại đang chọn
 * @param {boolean} [props.isOpen=false] - Trạng thái mở menu trên mobile
 * @param {Function} [props.onClose] - Hàm đóng menu trên mobile
 * @param {Object} [props.currentUser] - Thông tin tài khoản admin hiện tại
 */
function SideMenuAdmin({
  activeTab = 'dashboard',
  isOpen = false,
  onClose,
  currentUser: propUser,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = propUser || getCurrentUser();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);

  // Khóa cuộn trang trên mobile khi mở drawer
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape' && onClose) onClose();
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

  // Điều hướng nội bộ trong Admin
  const handleItemClick = (path) => {
    navigate(path);
    if (onClose) onClose();
  };

  const handleOpenExitAdmin = () => {
    if (onClose) onClose();
    setShowExitModal(true);
  };

  const handleConfirmExitAdmin = () => {
    setShowExitModal(false);
    navigate('/');
  };

  const handleOpenLogout = () => {
    if (onClose) onClose();
    setShowLogoutModal(true);
  };

  const handleConfirmLogout = async () => {
    try {
      setIsLoggingOut(true);
      const refreshToken = getRefreshToken();
      await authService.logout(refreshToken);
    } catch {
      // Bỏ qua lỗi kết nối khi đăng xuất
    } finally {
      clearAuthSession();
      setIsLoggingOut(false);
      setShowLogoutModal(false);
      navigate('/dang-nhap');
    }
  };

  const userInitial = (currentUser?.fullName || currentUser?.email || 'A')
    .trim()
    .charAt(0)
    .toUpperCase();

  const isCurrentActive = (itemTab, path) => {
    if (activeTab === itemTab) return true;
    if (path === '/admin' && (location.pathname === '/admin' || location.pathname === '/admin/dashboard')) return true;
    return location.pathname === path;
  };

  return (
    <>
      {/* Backdrop mờ khi hiển thị trên mobile */}
      {isOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`admin-sidebar ${isOpen ? 'open' : ''}`} aria-label="Admin Navigation Sidebar">
        {/* 1. Header Sidebar: Logo & Nút đóng */}
        <div className="admin-sidebar-header">
          <Link
            to="/"
            className="admin-logo-link"
            title="Về trang chủ K-Film"
            onClick={(e) => {
              e.preventDefault();
              handleOpenExitAdmin();
            }}
          >
            <img src={logoName} alt="K-Film Logo" className="admin-logo-img" />
          </Link>

          {/* Nút đóng trên mobile */}
          <button
            type="button"
            className="admin-sidebar-close-btn"
            onClick={onClose}
            aria-label="Đóng menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* 2. Menu Điều Hướng Chính */}
        <div className="admin-sidebar-body">
          <div className="admin-nav-group">
            <span className="admin-nav-label">QUẢN TRỊ HỆ THỐNG</span>
            <nav className="admin-nav-list">
              {/* Tab Tổng quan / Dashboard */}
              <button
                type="button"
                className={`admin-nav-item ${isCurrentActive('dashboard', '/admin') ? 'active' : ''}`}
                onClick={() => handleItemClick('/admin')}
              >
                <LayoutDashboard size={18} className="admin-nav-icon" />
                <span className="admin-nav-text">Tổng quan</span>
                {isCurrentActive('dashboard', '/admin') && <span className="admin-nav-active-bar" />}
              </button>

              {/* Tab Quản lý tài khoản */}
              <button
                type="button"
                className={`admin-nav-item ${isCurrentActive('account', '/admin/account') ? 'active' : ''}`}
                onClick={() => handleItemClick('/admin/account')}
              >
                <Users size={18} className="admin-nav-icon" />
                <span className="admin-nav-text">Quản lý tài khoản</span>
                {isCurrentActive('account', '/admin/account') && <span className="admin-nav-active-bar" />}
              </button>
            </nav>
          </div>
        </div>

        {/* 3. Footer Sidebar: Thẻ thông tin Admin & Nút Đăng xuất */}
        <div className="admin-sidebar-footer">
          <div className="admin-user-card">
            <div className="admin-user-avatar">
              {currentUser?.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName || 'Admin'}
                  className="admin-avatar-img"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div
                className="admin-avatar-fallback"
                style={{ display: currentUser?.avatarUrl ? 'none' : 'flex' }}
              >
                <span>{userInitial}</span>
              </div>
              <span className="admin-online-dot" title="Đang trực tuyến" />
            </div>

            <div className="admin-user-meta">
              <span className="admin-user-name" title={currentUser?.fullName || 'Quản trị viên'}>
                {currentUser?.fullName || 'Quản trị viên'}
              </span>
              <span className="admin-user-role">
                <Shield size={10} />
                <span>Super Admin</span>
              </span>
            </div>

            <div className="admin-user-actions">
              <button
                type="button"
                className="admin-home-btn"
                onClick={handleOpenExitAdmin}
                title="Về trang chủ K-Film"
                aria-label="Về trang chủ"
              >
                <i className="fa-solid fa-house"></i>
              </button>

              <button
                type="button"
                className="admin-logout-btn"
                onClick={handleOpenLogout}
                title="Đăng xuất khỏi hệ thống"
                aria-label="Đăng xuất"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Modal xác nhận đăng xuất tài khoản */}
      <LogoutConfirmModal
        isOpen={showLogoutModal}
        onClose={() => {
          if (!isLoggingOut) setShowLogoutModal(false);
        }}
        onConfirm={handleConfirmLogout}
        isLoading={isLoggingOut}
        userName={currentUser?.fullName || currentUser?.email}
      />

      {/* Modal xác nhận thoát khỏi chế độ quản trị viên */}
      <ExitAdminConfirmModal
        isOpen={showExitModal}
        onClose={() => setShowExitModal(false)}
        onConfirm={handleConfirmExitAdmin}
        userName={currentUser?.fullName || currentUser?.email}
      />
    </>
  );
}

export default SideMenuAdmin;
