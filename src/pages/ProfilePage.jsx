import { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Shield,
  Key,
  Laptop,
  Smartphone,
  Globe,
  Sparkles,
  ArrowLeft,
  History,
  Settings,
  User,
  KeyRound,
  LogOut,
} from 'lucide-react';
import { getCurrentUser, isUserLoggedIn, updateStoredUser } from '../utils/auth';
import { userService } from '../services';
import {
  UserToast,
  LogoutConfirmModal,
  WatchHistoryList,
  EditProfileModal,
  ChangePasswordModal,
} from '../components';
import './ProfilePage.css';

function ProfilePage() {
  const navigate = useNavigate();

  // Kiểm tra đăng nhập
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  // Tab mặc định: 'history' (Lịch sử xem phim)
  const [activeTab, setActiveTab] = useState('history'); // 'history' | 'security'

  // Tab Bảo mật: Quản lý phiên đăng nhập
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState(null);
  const [revokingAll, setRevokingAll] = useState(false);

  // Modal đăng xuất
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Menu cài đặt bánh răng
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const settingsMenuRef = useRef(null);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(e.target)) {
        setIsSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Toast thông báo
  const [toastMessage, setToastMessage] = useState(null);
  const [toastType, setToastType] = useState('auto');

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

  // Tải danh sách phiên đăng nhập khi chọn tab Security
  useEffect(() => {
    if (activeTab !== 'security') return;

    let isCancelled = false;

    userService
      .getSessions()
      .then((data) => {
        if (!isCancelled && Array.isArray(data)) {
          setSessions(data);
        }
      })
      .catch(() => {
        // Fallback: nếu API chưa khả dụng, tạo mock session cục bộ để giao diện đẹp
        if (!isCancelled) {
          setSessions([
            {
              id: 'current-session',
              userAgent: navigator.userAgent,
              ipAddress: '127.0.0.1 (Local)',
              isCurrent: true,
              createdAt: new Date().toISOString(),
              lastActiveAt: new Date().toISOString(),
            },
          ]);
        }
      })
      .finally(() => {
        if (!isCancelled) setLoadingSessions(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [activeTab]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'security' && sessions.length === 0) {
      setLoadingSessions(true);
    }
  };

  // Thu hồi một phiên thiết bị
  const handleRevokeSession = async (sessionId) => {
    setRevokingSessionId(sessionId);
    try {
      await userService.revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setToastType('success');
      setToastMessage('Đã thu hồi phiên đăng nhập của thiết bị!');
    } catch (err) {
      setToastType('error');
      setToastMessage(err.message || 'Không thể thu hồi phiên. Vui lòng thử lại!');
    } finally {
      setRevokingSessionId(null);
    }
  };

  // Đăng xuất khỏi mọi thiết bị
  const handleLogoutAll = async () => {
    setRevokingAll(true);
    try {
      await userService.logoutAll();
      setToastType('success');
      setToastMessage('Đã đăng xuất khỏi tất cả các thiết bị khác!');
      // Giữ lại phiên hiện tại
      setSessions((prev) => prev.filter((s) => s.isCurrent));
    } catch (err) {
      setToastType('error');
      setToastMessage(err.message || 'Thao tác không thành công.');
    } finally {
      setRevokingAll(false);
    }
  };

  // Đăng xuất tài khoản hiện tại
  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await userService.logoutAll();
    } catch {
      // Bỏ qua lỗi mạng
    } finally {
      setIsLoggingOut(false);
      setShowLogoutModal(false);
      navigate('/');
    }
  };

  // Phân tích loại thiết bị từ User-Agent
  const getDeviceIcon = (ua = '') => {
    const lower = ua.toLowerCase();
    if (lower.includes('mobile') || lower.includes('android') || lower.includes('iphone')) {
      return <Smartphone size={18} />;
    }
    if (lower.includes('tablet') || lower.includes('ipad')) {
      return <Smartphone size={18} />;
    }
    return <Laptop size={18} />;
  };

  const getDeviceLabel = (ua = '') => {
    if (!ua || ua === 'Unknown') return 'Trình duyệt Web K-FILM';
    if (ua.includes('Chrome')) return 'Google Chrome';
    if (ua.includes('Firefox')) return 'Mozilla Firefox';
    if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Apple Safari';
    if (ua.includes('Edge')) return 'Microsoft Edge';
    return 'Thiết bị Web';
  };

  // Chữ cái đại diện avatar
  const userInitials = useMemo(() => {
    const name = currentUser?.fullName || currentUser?.email || 'K';
    return name.trim().charAt(0).toUpperCase();
  }, [currentUser]);

  const isAdmin = currentUser?.roles?.includes('ROLE_ADMIN');

  return (
    <div className="profile-page">
      {/* Toast thông báo chung cho trang */}
      <UserToast
        message={toastMessage}
        type={toastType}
        duration={2200}
        onClose={() => setToastMessage(null)}
      />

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
                    <span>Quản trị viên</span>
                  </span>
                ) : (
                  <span className="profile-badge badge-member" title="Thành viên K-FILM">
                    <Sparkles size={13} />
                    <span>Thành viên K-FILM</span>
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
                    <span>Đăng nhập qua {currentUser.provider}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Nút Cài đặt (Bánh răng) */}
            <div className="profile-hero-actions" ref={settingsMenuRef}>
              <button
                type="button"
                className={`profile-settings-btn ${isSettingsOpen ? 'active' : ''}`}
                onClick={() => setIsSettingsOpen((prev) => !prev)}
                title="Cài đặt tài khoản"
                aria-label="Cài đặt tài khoản"
                aria-expanded={isSettingsOpen}
              >
                <Settings size={21} />
              </button>

              {isSettingsOpen && (
                <div className="profile-settings-dropdown" role="menu">
                  <button
                    type="button"
                    className="profile-settings-item"
                    onClick={() => {
                      setIsSettingsOpen(false);
                      setShowEditProfileModal(true);
                    }}
                    role="menuitem"
                  >
                    <User size={16} />
                    <span>Chỉnh sửa thông tin</span>
                  </button>

                  <button
                    type="button"
                    className="profile-settings-item"
                    onClick={() => {
                      setIsSettingsOpen(false);
                      setShowChangePasswordModal(true);
                    }}
                    role="menuitem"
                  >
                    <KeyRound size={16} />
                    <span>Đổi mật khẩu</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* PROFILE TABS NAVIGATION */}
        <div className="profile-nav-tabs">
          {/* Tab 1: Lịch sử xem phim (Mặc định) */}
          <button
            type="button"
            className={`profile-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => handleTabChange('history')}
          >
            <History size={16} />
            <span>Lịch sử xem phim</span>
          </button>

          {/* Tab 2: Bảo mật & Thiết bị */}
          <button
            type="button"
            className={`profile-tab-btn ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => handleTabChange('security')}
          >
            <Key size={16} />
            <span>Bảo mật & Thiết bị</span>
          </button>
        </div>

        {/* NỘI DUNG TỪNG TAB */}
        <div className="profile-tab-content">
          {/* ========================================================
              TAB 1: LỊCH SỬ XEM PHIM (MẶC ĐỊNH)
              ======================================================== */}
          {activeTab === 'history' && (
            <div className="profile-card profile-history-card">
              <WatchHistoryList />
            </div>
          )}

          {/* ========================================================
              TAB 2: BẢO MẬT & PHIÊN ĐĂNG NHẬP
              ======================================================== */}
          {activeTab === 'security' && (
            <div className="profile-card profile-security-card">
              <div className="profile-card-header flex-between">
                <div>
                  <h2 className="profile-card-title">Quản lý phiên đăng nhập</h2>
                  <p className="profile-card-desc">
                    Kiểm tra các thiết bị đang đăng nhập tài khoản của bạn và thu hồi quyền truy cập khi cần thiết.
                  </p>
                </div>

                {sessions.length > 1 && (
                  <button
                    type="button"
                    className="profile-danger-btn"
                    onClick={handleLogoutAll}
                    disabled={revokingAll}
                  >
                    <LogOut size={15} />
                    <span>{revokingAll ? 'Đang xử lý...' : 'Đăng xuất tất cả thiết bị khác'}</span>
                  </button>
                )}
              </div>

              {loadingSessions ? (
                <div className="profile-loading-state">
                  <span className="profile-spinner large" />
                  <span>Đang tải danh sách thiết bị...</span>
                </div>
              ) : sessions.length === 0 ? (
                <div className="profile-empty-state">
                  <Laptop size={36} />
                  <p>Không có phiên đăng nhập nào khác.</p>
                </div>
              ) : (
                <div className="profile-sessions-list">
                  {sessions.map((sess) => {
                    const isRevoking = revokingSessionId === sess.id;
                    return (
                      <div
                        key={sess.id || sess._id}
                        className={`profile-session-item ${sess.isCurrent ? 'is-current' : ''}`}
                      >
                        <div className="profile-session-icon">
                          {getDeviceIcon(sess.userAgent)}
                        </div>

                        <div className="profile-session-details">
                          <div className="profile-session-title-row">
                            <h4 className="profile-session-name">
                              {getDeviceLabel(sess.userAgent)}
                            </h4>
                            {sess.isCurrent ? (
                              <span className="profile-current-badge">
                                <span className="profile-pulse-dot" />
                                <span>Thiết bị hiện tại</span>
                              </span>
                            ) : (
                              <span className="profile-active-badge">Đang hoạt động</span>
                            )}
                          </div>

                          <div className="profile-session-meta">
                            <span>IP: {sess.ipAddress || 'Không xác định'}</span>
                            <span className="profile-dot-sep">•</span>
                            <span>
                              Đăng nhập: {sess.createdAt ? new Date(sess.createdAt).toLocaleDateString('vi-VN') : 'Gần đây'}
                            </span>
                          </div>
                        </div>

                        {!sess.isCurrent && (
                          <button
                            type="button"
                            className="profile-session-revoke-btn"
                            onClick={() => handleRevokeSession(sess.id)}
                            disabled={isRevoking}
                            title="Đăng xuất khỏi thiết bị này"
                          >
                            {isRevoking ? 'Đang gỡ...' : 'Đăng xuất'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Thông tin mật khẩu */}
              <div className="profile-security-notice">
                <div className="profile-security-notice-icon">
                  <Shield size={20} />
                </div>
                <div className="profile-security-notice-body">
                  <h4>Bảo mật mật khẩu</h4>
                  <p>
                    Để đảm bảo an toàn tối đa cho tài khoản, hãy sử dụng mật khẩu mạnh gồm tối thiểu 6 ký tự,
                    kết hợp chữ hoa, chữ thường, số và ký tự đặc biệt.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal xác nhận đăng xuất */}
      <LogoutConfirmModal
        isOpen={showLogoutModal}
        onClose={() => {
          if (!isLoggingOut) setShowLogoutModal(false);
        }}
        onConfirm={handleConfirmLogout}
        isLoading={isLoggingOut}
        userName={currentUser?.fullName || currentUser?.email}
      />

      {/* Modal Chỉnh sửa thông tin */}
      {showEditProfileModal && (
        <EditProfileModal
          isOpen={showEditProfileModal}
          onClose={() => setShowEditProfileModal(false)}
          currentUser={currentUser}
          onProfileUpdated={(updated) => {
            setCurrentUser(updated);
          }}
          onShowToast={(msg, type = 'success') => {
            setToastType(type);
            setToastMessage(msg);
          }}
        />
      )}

      {/* Modal Đổi mật khẩu */}
      {showChangePasswordModal && (
        <ChangePasswordModal
          isOpen={showChangePasswordModal}
          onClose={() => setShowChangePasswordModal(false)}
          onShowToast={(msg, type = 'success') => {
            setToastType(type);
            setToastMessage(msg);
          }}
        />
      )}
    </div>
  );
}

export default ProfilePage;
