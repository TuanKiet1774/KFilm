import { useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import {
  Header,
  Footer,
  ScrollToTop,
  ErrorBoundary,
  LogoutConfirmModal,
  UserToast,
  EditProfileModal,
  ChangePasswordModal,
  MascotWidget,
} from './components';
import Home from './pages/Home';
import ErrorPage from './pages/ErrorPage';

// Lazy loading các trang cho Code Splitting tối ưu dung lượng tải ban đầu
const FilmCategoryPage = lazy(() => import('./pages/FilmCategoryPage'));
const GenrePage = lazy(() => import('./pages/GenrePage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const FilmDetail = lazy(() => import('./pages/FilmDetail'));
const ActorDetail = lazy(() => import('./pages/ActorDetail'));
const FilmPlay = lazy(() => import('./pages/FilmPlay'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const FavouritePage = lazy(() => import('./pages/FavouritePage'));
const DashBoard = lazy(() => import('./pages/Admin/DashBoard'));
const Account = lazy(() => import('./pages/Admin/Account'));
import { authService } from './services';
import {
  AUTH_CHANGE_EVENT,
  getCurrentUser,
  getAccessToken,
  getRefreshToken,
  updateStoredUser,
  clearAuthSession,
} from './utils/auth';
import './App.css';

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [userNotification, setUserNotification] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);

  const isAuthPage =
    location.pathname === '/dang-nhap' ||
    location.pathname === '/login' ||
    location.pathname === '/dang-ky' ||
    location.pathname === '/register';

  const isAdminPage = location.pathname.startsWith('/admin');

  // Đồng bộ trạng thái đăng nhập khi đăng nhập/đăng xuất hoặc đổi tab
  useEffect(() => {
    const syncUser = () => setCurrentUser(getCurrentUser());
    window.addEventListener(AUTH_CHANGE_EVENT, syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  // Xác thực phiên hiện tại với Backend khi tải lại ứng dụng nếu có token
  useEffect(() => {
    if (!getAccessToken()) return;
    let isCancelled = false;

    authService
      .getMe()
      .then((user) => {
        if (!isCancelled && user) {
          updateStoredUser(user);
        }
      })
      .catch(() => {
        // backendApi tự xử lý refresh hoặc xóa phiên nếu hết hạn
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    const refreshToken = getRefreshToken();
    try {
      if (getAccessToken()) {
        await authService.logout(refreshToken);
      }
    } catch {
      // Luôn dọn phiên cục bộ dù API lỗi hoặc token đã hết hạn
    } finally {
      clearAuthSession();
      setIsLoggingOut(false);
      setShowLogoutModal(false);
      setUserNotification('Đăng xuất thành công, hẹn gặp lại!');
      navigate('/');
    }
  };

  const handleUserAction = (action) => {
    if (action === 'login') {
      setUserNotification(null);
      navigate('/dang-nhap');
      return;
    }

    if (action === 'register') {
      setUserNotification(null);
      navigate('/dang-ky');
      return;
    }

    if (action === 'profile') {
      setUserNotification(null);
      navigate('/trang-ca-nhan');
      return;
    }

    if (action === 'history') {
      navigate('/lich-su');
      return;
    }

    if (action === 'favorites' || action === 'favourite') {
      navigate('/phim-yeu-thich');
      return;
    }

    if (action === 'admin') {
      navigate('/admin');
      return;
    }

    if (action === 'logout') {
      setShowLogoutModal(true);
      return;
    }

    if (action === 'edit-profile') {
      if (!currentUser) {
        navigate('/dang-nhap');
        return;
      }
      setShowEditProfileModal(true);
      return;
    }

    if (action === 'change-password') {
      if (!currentUser) {
        navigate('/dang-nhap');
        return;
      }
      const provider = (currentUser.provider || '').toUpperCase();
      if (provider === 'GOOGLE' || provider === 'FACEBOOK') {
        setUserNotification('Tài khoản đăng nhập bằng Google / Facebook không sử dụng mật khẩu.');
        return;
      }
      setShowChangePasswordModal(true);
      return;
    }

    const actionNames = {
      register: 'Đăng ký tài khoản',
      profile: 'Trang cá nhân',
      favorites: 'Phim yêu thích',
      admin: 'Quản trị viên',
      settings: 'Cài đặt tài khoản',
    };
    setUserNotification(`Tính năng "${actionNames[action] || action}" đang được hoàn thiện!`);
  };

  const handleSelectFilm = (film) => {
    if (film?.slug) {
      navigate(`/phim/${film.slug}`);
    }
  };

  return (
    <div className="app">
      {/* Tự động cuộn trang lên đầu khi chuyển đổi route / URL */}
      <ScrollToTop />

      {/* Toast thông báo tương tác người dùng (Bottom Left, tự ẩn sau 2s kèm thanh tiến trình) */}
      <UserToast
        message={userNotification}
        duration={2000}
        onClose={() => setUserNotification(null)}
      />

      {/* Header chính tích hợp điều hướng React Router (ẩn ở trang auth và trang admin) */}
      {!isAuthPage && !isAdminPage && <Header currentUser={currentUser} onUserAction={handleUserAction} />}

      {/* Vùng nội dung chính tương ứng với từng URL Route */}
      <main className={`main-content ${isAuthPage ? 'auth-layout' : ''} ${isAdminPage ? 'admin-layout' : ''}`}>
        <ErrorBoundary key={location.pathname}>
          <Suspense
            fallback={
              <div className="route-loading-fallback">
                <div className="route-loading-spinner" />
              </div>
            }
          >
            <Routes>
          {/* Trang chủ: / */}
          <Route path="/" element={<Home onSelectFilm={handleSelectFilm} />} />

          {/* Phim mới: /phim-moi */}
          <Route
            path="/phim-moi"
            element={
              <FilmCategoryPage
                categoryType="phim-moi"
                onSelectFilm={handleSelectFilm}
              />
            }
          />

          {/* Phim bộ: /phim-bo */}
          <Route
            path="/phim-bo"
            element={
              <FilmCategoryPage
                categoryType="phim-bo"
                onSelectFilm={handleSelectFilm}
              />
            }
          />

          {/* Phim lẻ: /phim-le */}
          <Route
            path="/phim-le"
            element={
              <FilmCategoryPage
                categoryType="phim-le"
                onSelectFilm={handleSelectFilm}
              />
            }
          />

          {/* Phim hoạt hình: /hoat-hinh */}
          <Route
            path="/hoat-hinh"
            element={
              <FilmCategoryPage
                categoryType="hoat-hinh"
                onSelectFilm={handleSelectFilm}
              />
            }
          />

          {/* Phim ngắn: /phim-ngan */}
          <Route
            path="/phim-ngan"
            element={
              <FilmCategoryPage
                categoryType="phim-ngan"
                onSelectFilm={handleSelectFilm}
              />
            }
          />

          {/* Danh mục theo thể loại: /the-loai/:slug (vd: /the-loai/hanh-dong, /the-loai/kinh-di, ...) */}
          <Route
            path="/the-loai/:slug"
            element={<GenrePage onSelectFilm={handleSelectFilm} />}
          />

          {/* Tìm kiếm phim: /tim-kiem?q=... */}
          <Route
            path="/tim-kiem"
            element={<SearchPage onSelectFilm={handleSelectFilm} />}
          />

          {/* Chi tiết phim: /phim/:slug */}
          <Route path="/phim/:slug" element={<FilmDetail />} />

          {/* Chi tiết diễn viên: /dien-vien/:id */}
          <Route path="/dien-vien/:id" element={<ActorDetail />} />

          {/* Xem phim: /xem-phim/:slug */}
          <Route path="/xem-phim/:slug" element={<FilmPlay />} />

          {/* Đăng nhập: /dang-nhap và /login */}
          <Route path="/dang-nhap" element={<LoginPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Đăng ký: /dang-ky và /register */}
          <Route path="/dang-ky" element={<RegisterPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Trang cá nhân: /trang-ca-nhan và /profile */}
          <Route path="/trang-ca-nhan" element={<ProfilePage />} />
          <Route path="/profile" element={<ProfilePage />} />

          {/* Lịch sử xem phim: /lich-su và /history */}
          <Route path="/lich-su" element={<HistoryPage />} />
          <Route path="/history" element={<HistoryPage />} />

          {/* Phim yêu thích: /phim-yeu-thich, /yeu-thich, /favorites */}
          <Route path="/phim-yeu-thich" element={<FavouritePage />} />
          <Route path="/yeu-thich" element={<FavouritePage />} />
          <Route path="/favorites" element={<FavouritePage />} />

          {/* Cổng Quản trị viên (Admin Portal): /admin, /admin/dashboard, /admin/account */}
          <Route path="/admin" element={<DashBoard />} />
          <Route path="/admin/dashboard" element={<DashBoard />} />
          <Route path="/admin/account" element={<Account />} />

          {/* Các trang lỗi hệ thống, không có quyền truy cập, 404 */}
          <Route path="/403" element={<ErrorPage type="403" />} />
          <Route path="/404" element={<ErrorPage type="404" />} />
          <Route path="/500" element={<ErrorPage type="500" />} />

          {/* Các đường dẫn không tồn tại hiển thị trang lỗi 404 */}
          <Route path="*" element={<ErrorPage type="404" />} />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>

      {/* Footer (ẩn ở trang auth và trang admin) */}
      {!isAuthPage && !isAdminPage && <Footer />}

      {/* Mascot TuanKiet cố định tại góc dưới bên phải */}
      {!isAuthPage && !isAdminPage && <MascotWidget />}

      {/* Modal xác nhận đăng xuất tài khoản */}
      <LogoutConfirmModal
        isOpen={showLogoutModal}
        onClose={() => {
          if (!isLoggingOut) setShowLogoutModal(false);
        }}
        onConfirm={handleConfirmLogout}
        isLoading={isLoggingOut}
        userName={currentUser?.fullName || currentUser?.name || currentUser?.email}
      />

      {/* Modal Chỉnh sửa thông tin cá nhân */}
      {showEditProfileModal && (
        <EditProfileModal
          isOpen={showEditProfileModal}
          onClose={() => setShowEditProfileModal(false)}
          currentUser={currentUser}
          onProfileUpdated={(updated) => {
            setCurrentUser(updated);
            updateStoredUser(updated);
          }}
          onShowToast={(msg) => setUserNotification(msg)}
        />
      )}

      {/* Modal Đổi mật khẩu */}
      {showChangePasswordModal && (
        <ChangePasswordModal
          isOpen={showChangePasswordModal}
          onClose={() => setShowChangePasswordModal(false)}
          onShowToast={(msg) => setUserNotification(msg)}
        />
      )}
    </div>
  );
}

export default App;
