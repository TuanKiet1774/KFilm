import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService } from '../../services';
import { getCurrentUser } from '../../utils/auth';
import { useSEO } from '../../utils/seo';
import SideMenuAdmin from './SideMenuAdmin';
import ErrorPage from '../ErrorPage';
import {
  Users,
  Shield,
  Menu,
  RefreshCw,
  ChevronRight,
} from 'lucide-react';
import '../css/DashBoard.css';

export default function DashBoard() {
  const navigate = useNavigate();
  const currentUser = useMemo(() => getCurrentUser(), []);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // SEO Title
  useSEO({
    title: 'Bảng Điều Khiển Quản Trị - K-Film Admin',
    description: 'Bảng điều khiển quản trị hệ thống nền tảng xem phim K-Film. Quản lý người dùng, thống kê lưu lượng xem và máy chủ.',
  });

  // Kiểm tra quyền Admin
  const isAdmin = useMemo(() => {
    if (!currentUser) return false;
    if (currentUser.role === 'ADMIN' || currentUser.role === 'ROLE_ADMIN') return true;
    if (Array.isArray(currentUser.roles)) {
      return currentUser.roles.some((r) =>
        typeof r === 'string'
          ? r === 'ROLE_ADMIN' || r === 'ADMIN'
          : r?.name === 'ROLE_ADMIN' || r?.name === 'ADMIN' || r?.authority === 'ROLE_ADMIN'
      );
    }
    return false;
  }, [currentUser]);

  // Tải danh sách người dùng thực tế từ Spring Boot
  const loadUsersData = async () => {
    try {
      const res = await userService.getAllUsers();
      if (Array.isArray(res)) {
        setUsersList(res);
      } else if (res?.data && Array.isArray(res.data)) {
        setUsersList(res.data);
      }
    } catch {
      // Giữ danh sách người dùng mẫu nếu chưa kết nối hoặc token hết hạn
    }
  };

  useEffect(() => {
    let isCancelled = false;
    if (isAdmin) {
      userService.getAllUsers()
        .then((res) => {
          if (!isCancelled) {
            if (Array.isArray(res)) setUsersList(res);
            else if (res?.data && Array.isArray(res.data)) setUsersList(res.data);
          }
        })
        .catch(() => {});
    }
    return () => {
      isCancelled = true;
    };
  }, [isAdmin]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadUsersData();
    setTimeout(() => setRefreshing(false), 600);
  };

  // 1. Kiểm tra đăng nhập & quyền hạn
  if (!currentUser) {
    return (
      <ErrorPage
        type="403"
        title="Yêu cầu đăng nhập"
        description="Bạn cần đăng nhập bằng tài khoản có quyền Quản trị viên để truy cập trang này."
        showBackButton={true}
      />
    );
  }

  if (!isAdmin) {
    return (
      <ErrorPage
        type="403"
        title="Quyền truy cập bị từ chối"
        description="Tài khoản hiện tại của bạn không có đặc quyền Quản trị viên (Admin) của hệ thống K-Film."
        showBackButton={true}
      />
    );
  }

  return (
    <div className="admin-portal-layout">
      {/* 1. SIDEBAR ADMIN */}
      <SideMenuAdmin
        activeTab="dashboard"
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentUser={currentUser}
      />

      {/* 2. KHU VỰC NỘI DUNG CHÍNH (MAIN DASHBOARD) */}
      <div className="admin-main-wrap">
        {/* 2.1 TOPBAR QUẢN TRỊ */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-toggle-btn"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Mở menu quản trị"
            >
              <Menu size={20} />
            </button>

            <div className="admin-breadcrumbs">
              <span className="admin-crumb-parent">Quản trị</span>
              <span className="admin-crumb-sep">/</span>
              <span className="admin-crumb-current">Tổng quan hệ thống</span>
            </div>
          </div>

          <div className="admin-topbar-right">
            {/* Nút làm mới dữ liệu */}
            <button
              type="button"
              className={`admin-icon-btn ${refreshing ? 'rotating' : ''}`}
              onClick={handleRefresh}
              title="Làm mới dữ liệu thống kê"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </header>

        {/* 2.2 NỘI DUNG CUỘN CHÍNH */}
        <main className="admin-content-container">
          {/* BANNER CHÀO MỪNG */}
          <section className="admin-hero-banner">
            <div className="admin-hero-text">
              <h1 className="admin-hero-title">
                Xin chào, {currentUser?.fullName || 'Quản trị viên'} 👋
              </h1>
            </div>

            <div className="admin-hero-actions">
              <button
                type="button"
                className="admin-primary-btn"
                onClick={() => navigate('/admin/account')}
              >
                <Users size={16} />
                <span>Quản lý tài khoản</span>
              </button>
            </div>
          </section>

          {/* 2 CỘT NGANG HÀNG: TÀI KHOẢN ĐĂNG KÝ GẦN ĐÂY VÀ NGUỒN ĐĂNG NHẬP */}
          <section className="admin-dashboard-grid">
            {/* Cột trái: Bảng Tài khoản người dùng gần đây */}
            <div className="admin-panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Tài Khoản Đăng Ký Gần Đây</h3>
                  <p className="panel-desc">Các thành viên mới tham gia nền tảng</p>
                </div>
                <button
                  type="button"
                  className="panel-view-all-link"
                  onClick={() => navigate('/admin/account')}
                >
                  <span>Xem tất cả</span>
                  <ChevronRight size={14} />
                </button>
              </div>

              <div className="admin-users-list">
                {(usersList.length > 0 ? usersList.slice(0, 5) : [
                  { id: '1', fullName: 'Phạm Tuấn Kiệt', email: 'kelvinkai6804@gmail.com', provider: 'GOOGLE', roles: ['ROLE_ADMIN'], isActive: true },
                  { id: '2', fullName: 'Nguyễn Văn Minh', email: 'minh.nguyen@gmail.com', provider: 'LOCAL', roles: ['ROLE_USER'], isActive: true },
                  { id: '3', fullName: 'Trần Thị Thu Thảo', email: 'thao.tran@yahoo.com', provider: 'GOOGLE', roles: ['ROLE_USER'], isActive: true },
                  { id: '4', fullName: 'Lê Hoàng Long', email: 'long.le@hotmail.com', provider: 'FACEBOOK', roles: ['ROLE_USER'], isActive: true },
                  { id: '5', fullName: 'Vũ Minh Đức', email: 'duc.vu@gmail.com', provider: 'LOCAL', roles: ['ROLE_USER'], isActive: true },
                ]).map((user, idx) => {
                  const initial = (user.fullName || user.email || 'U').trim().charAt(0).toUpperCase();

                  return (
                    <div key={user.id || idx} className="admin-user-row-item">
                      <div className="admin-row-avatar">
                        {user.avatarUrl ? (
                          <img src={user.avatarUrl} alt={user.fullName} className="user-thumb-circle" />
                        ) : (
                          <div className="user-initial-circle">{initial}</div>
                        )}
                      </div>

                      <div className="admin-row-info">
                        <span className="admin-row-name">{user.fullName || 'Người dùng'}</span>
                        <span className="admin-row-email">{user.email}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cột phải: Phương thức đăng nhập & Nguồn tài khoản */}
            <div className="admin-panel-card chart-providers-panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Nguồn Đăng Nhập</h3>
                  <p className="panel-desc">Tỷ lệ phương thức xác thực tài khoản</p>
                </div>
              </div>

              <div className="providers-stats-list">
                {/* Google */}
                <div className="provider-stat-item">
                  <div className="provider-meta">
                    <span className="provider-name">Google OAuth 2.0</span>
                    <span className="provider-percentage">64%</span>
                  </div>
                  <div className="provider-progress-track">
                    <div className="provider-progress-bar google" style={{ width: '64%' }} />
                  </div>
                </div>

                {/* Email Local */}
                <div className="provider-stat-item">
                  <div className="provider-meta">
                    <span className="provider-name">Email & Mật khẩu</span>
                    <span className="provider-percentage">26%</span>
                  </div>
                  <div className="provider-progress-track">
                    <div className="provider-progress-bar email" style={{ width: '26%' }} />
                  </div>
                </div>

                {/* Facebook */}
                <div className="provider-stat-item">
                  <div className="provider-meta">
                    <span className="provider-name">Facebook Login</span>
                    <span className="provider-percentage">10%</span>
                  </div>
                  <div className="provider-progress-track">
                    <div className="provider-progress-bar facebook" style={{ width: '10%' }} />
                  </div>
                </div>
              </div>

              {/* Thông tin nhanh an ninh */}
              <div className="security-notice-box">
                <Shield size={16} className="security-notice-icon" />
                <div className="security-notice-text">
                  <span>Hệ thống bảo vệ JWT + Spring Security đang hoạt động trên cổng 8080.</span>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
