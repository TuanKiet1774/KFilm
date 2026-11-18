import { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Header, Footer, ScrollToTop, ErrorBoundary } from './components';
import {
  Home,
  FilmCategoryPage,
  GenrePage,
  SearchPage,
  FilmDetail,
  FilmPlay,
  ErrorPage,
} from './pages';
import { X } from 'lucide-react';
import './App.css';

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [userNotification, setUserNotification] = useState(null);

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
    if (film?.slug) {
      navigate(`/phim/${film.slug}`);
    }
  };

  return (
    <div className="app">
      {/* Tự động cuộn trang lên đầu khi chuyển đổi route / URL */}
      <ScrollToTop />

      {/* Toast thông báo tương tác người dùng */}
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

      {/* Header chính tích hợp điều hướng React Router */}
      <Header onUserAction={handleUserAction} />

      {/* Vùng nội dung chính tương ứng với từng URL Route */}
      <main className="main-content">
        <ErrorBoundary key={location.pathname}>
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

          {/* Xem phim: /xem-phim/:slug */}
          <Route path="/xem-phim/:slug" element={<FilmPlay />} />

          {/* Các trang lỗi hệ thống, không có quyền truy cập, 404 */}
          <Route path="/403" element={<ErrorPage type="403" />} />
          <Route path="/404" element={<ErrorPage type="404" />} />
          <Route path="/500" element={<ErrorPage type="500" />} />

          {/* Các đường dẫn không tồn tại hiển thị trang lỗi 404 */}
          <Route path="*" element={<ErrorPage type="404" />} />
        </Routes>
        </ErrorBoundary>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default App;
