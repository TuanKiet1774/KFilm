import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Shield,
  Globe,
  ArrowLeft,
  User,
} from 'lucide-react';
import { getCurrentUser, isUserLoggedIn, updateStoredUser, AUTH_CHANGE_EVENT } from '../utils/auth';
import { userService } from '../services';
import { useSEO } from '../utils/seo';
import { WatchHistoryList } from '../components';
import './css/ProfilePage.css';

function ProfilePage() {
  const navigate = useNavigate();

  // Kiểm tra đăng nhập
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());

  useSEO({
    title: 'Trang Cá Nhân & Quản Lý Tài Khoản',
    description: "Quản lý thông tin tài khoản cá nhân, xem thống kê và tùy chỉnh bảo mật tài khoản của bạn trên K'Film.",
  });

  // Redirect về đăng nhập nếu chưa có phiên
  useEffect(() => {
    if (!isUserLoggedIn()) {
      navigate('/dang-nhap', {
        replace: true,
        state: {
          from: '/trang-ca-nhan',
          notice: 'Vui lòng đăng nhập để truy cập trang cá nhân!',
        },
      });
    }
  }, [navigate]);

  // Lắng nghe sự kiện cập nhật profile để đồng bộ thông tin tức thì
  useEffect(() => {
    const syncUser = () => setCurrentUser(getCurrentUser());
    window.addEventListener(AUTH_CHANGE_EVENT, syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  // Đồng bộ thông tin mới nhất từ API /auth/me
  useEffect(() => {
    let isCancelled = false;
    userService
      .getProfile()
      .then((user) => {
        if (!isCancelled && user) {
          setCurrentUser(user);
          updateStoredUser(user);
        }
      })
      .catch((err) => {
        console.warn('Không thể làm mới hồ sơ:', err.message);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  // Chữ cái đại diện avatar
  const userInitials = useMemo(() => {
    const name = currentUser?.fullName || currentUser?.email || 'K';
    return name.trim().charAt(0).toUpperCase();
  }, [currentUser]);

  const isAdmin = currentUser?.roles?.includes('ROLE_ADMIN');

  return (
    <div className="profile-page">
      <div className="profile-container">
        {/* Thanh điều hướng quay lại */}
        <div className="profile-breadcrumbs">
          <Link to="/" className="profile-back-link">
            <ArrowLeft size={16} />
            <span>Trang chủ</span>
          </Link>
          <span className="profile-sep">/</span>
          <span className="profile-current-crumb">Trang cá nhân</span>
        </div>

        {/* HERO PROFILE CARD */}
        <section className="profile-hero-card">
          <div className="profile-hero-bg-glow" aria-hidden="true" />

          <div className="profile-hero-main">
            {/* Ảnh Avatar đại diện */}
            <div className="profile-avatar-wrap">
              {currentUser?.avatarUrl ? (
                <img
                  key={currentUser.avatarUrl}
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName || 'User Avatar'}
                  className="profile-avatar-img"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div
                className="profile-avatar-fallback"
                style={{ display: currentUser?.avatarUrl ? 'none' : 'flex' }}
              >
                <span>{userInitials}</span>
              </div>
              <div className="profile-avatar-status" title="Đang trực tuyến" />
            </div>

            {/* Thông tin chính */}
            <div className="profile-hero-info">
              <div className="profile-name-row">
                <h1 className="profile-display-name">
                  {currentUser?.fullName || 'Người dùng K-FILM'}
                </h1>
                {isAdmin ? (
                  <span className="profile-badge badge-admin" title="Quản trị viên">
                    <Shield size={13} />
                  </span>
                ) : (
                  <span className="profile-badge badge-member" title="Thành viên K-FILM">
                    <User size={13} />
                  </span>
                )}
              </div>

              <div className="profile-meta-tags">
                <span className="profile-meta-item">
                  <Mail size={14} />
                  <span>{currentUser?.email || 'Chưa cập nhật email'}</span>
                </span>

                {currentUser?.provider && currentUser.provider !== 'LOCAL' && (
                  <span className="profile-meta-item badge-provider">
                    <Globe size={14} />
                    <span>{currentUser.provider === 'GOOGLE' ? 'Google' : 'Facebook'}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* NỘI DUNG LỊCH SỬ XEM PHIM */}
        <div className="profile-tab-content">
          <div className="profile-card profile-history-card">
            <WatchHistoryList />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
