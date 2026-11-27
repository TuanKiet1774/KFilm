import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { userService, filmService } from '../../services';
import { getCurrentUser } from '../../utils/auth';
import { useSEO } from '../../utils/seo';
import SideMenuAdmin from './SideMenuAdmin';
import UserDetailModal from './UserDetailModal';
import { UserToast } from '../../components';
import ErrorPage from '../ErrorPage';
import {
  Users,
  Menu,
  RefreshCw,
} from 'lucide-react';
import {
  RecentUsersCard,
  LoginSourcesCard,
  UserGrowthChart,
  GenreDonutChart,
} from './components';
import '../css/DashBoard.css';

const DONUT_RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

const DEFAULT_GENRES = [
  { name: 'Hành Động', count: 18, pct: 36, views: '18 bộ phim', color: '#ef4444', gradient: 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)', strokeDasharray: `${0.36 * CIRCUMFERENCE} ${CIRCUMFERENCE}`, strokeDashoffset: 0 },
  { name: 'Hoạt Hình', count: 13, pct: 26, views: '13 bộ phim', color: '#38bdf8', gradient: 'linear-gradient(90deg, #38bdf8 0%, #0284c7 100%)', strokeDasharray: `${0.26 * CIRCUMFERENCE} ${CIRCUMFERENCE}`, strokeDashoffset: -(0.36 * CIRCUMFERENCE) },
  { name: 'Viễn Tưởng', count: 9, pct: 18, views: '9 bộ phim', color: '#a855f7', gradient: 'linear-gradient(90deg, #a855f7 0%, #7c3aed 100%)', strokeDasharray: `${0.18 * CIRCUMFERENCE} ${CIRCUMFERENCE}`, strokeDashoffset: -(0.62 * CIRCUMFERENCE) },
  { name: 'Tình Cảm', count: 6, pct: 12, views: '6 bộ phim', color: '#ec4899', gradient: 'linear-gradient(90deg, #ec4899 0%, #db2777 100%)', strokeDasharray: `${0.12 * CIRCUMFERENCE} ${CIRCUMFERENCE}`, strokeDashoffset: -(0.80 * CIRCUMFERENCE) },
  { name: 'Kinh Dị', count: 4, pct: 8, views: '4 bộ phim', color: '#f59e0b', gradient: 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)', strokeDasharray: `${0.08 * CIRCUMFERENCE} ${CIRCUMFERENCE}`, strokeDashoffset: -(0.92 * CIRCUMFERENCE) },
];

export default function DashBoard() {
  const navigate = useNavigate();
  const currentUser = useMemo(() => getCurrentUser(), []);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal chi tiết & chỉnh sửa người dùng
  const [selectedUser, setSelectedUser] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastNotification, setToastNotification] = useState(null);

  // SEO Title
  useSEO({
    title: 'Bảng Điều Khiển Quản Trị - K-Film Admin',
    description: 'Bảng điều khiển quản trị hệ thống nền tảng xem phim K-Film. Quản lý người dùng, thống kê lưu lượng xem và máy chủ.',
  });

  // 3 tài khoản đăng ký mới nhất
  const recentUsers = useMemo(() => {
    return [...usersList]
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      })
      .slice(0, 3);
  }, [usersList]);

  // Thống kê nguồn đăng nhập tài khoản thực tế từ usersList
  const providerStats = useMemo(() => {
    const total = usersList.length;
    if (total === 0) {
      return [
        { key: 'google', name: 'Google OAuth 2.0', pct: 64, count: 0 },
        { key: 'local', name: 'Email & Mật khẩu', pct: 26, count: 0 },
        { key: 'facebook', name: 'Facebook Login', pct: 10, count: 0 },
      ];
    }

    let googleCount = 0;
    let localCount = 0;
    let facebookCount = 0;

    usersList.forEach((u) => {
      const p = (u.provider || 'LOCAL').toUpperCase();
      if (p === 'GOOGLE') googleCount++;
      else if (p === 'FACEBOOK') facebookCount++;
      else localCount++;
    });

    const googlePct = Math.round((googleCount / total) * 100);
    const localPct = Math.round((localCount / total) * 100);
    const fbPct = Math.max(0, 100 - googlePct - localPct);

    return [
      { key: 'google', name: 'Google OAuth 2.0', pct: googlePct, count: googleCount },
      { key: 'local', name: 'Email & Mật khẩu', pct: localPct, count: localCount },
      { key: 'facebook', name: 'Facebook Login', pct: fbPct, count: facebookCount },
    ];
  }, [usersList]);

  const [nowTimestamp] = useState(() => Date.now());

  // Tải phân bổ thể loại phim thực tế từ catalog phim KFilm
  const [realGenres, setRealGenres] = useState(DEFAULT_GENRES);
  const [analyzedMovieCount, setAnalyzedMovieCount] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    const loadRealGenres = async () => {
      try {
        const [singleRes, seriesRes] = await Promise.allSettled([
          filmService.getSingleFilms(1, 24),
          filmService.getSeriesFilms(1, 24),
        ]);

        const allFilms = [];
        if (singleRes.status === 'fulfilled' && singleRes.value?.data?.items) {
          allFilms.push(...singleRes.value.data.items);
        }
        if (seriesRes.status === 'fulfilled' && seriesRes.value?.data?.items) {
          allFilms.push(...seriesRes.value.data.items);
        }

        const genreCountMap = {};
        allFilms.forEach((film) => {
          if (Array.isArray(film.category)) {
            film.category.forEach((cat) => {
              const name = cat.name || cat;
              if (name && typeof name === 'string') {
                genreCountMap[name] = (genreCountMap[name] || 0) + 1;
              }
            });
          }
        });

        const sorted = Object.entries(genreCountMap)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5);

        const totalTop5 = sorted.reduce((acc, [, count]) => acc + count, 0);

        const PALETTE = [
          { color: '#ef4444', gradient: 'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)' },
          { color: '#38bdf8', gradient: 'linear-gradient(90deg, #38bdf8 0%, #0284c7 100%)' },
          { color: '#a855f7', gradient: 'linear-gradient(90deg, #a855f7 0%, #7c3aed 100%)' },
          { color: '#ec4899', gradient: 'linear-gradient(90deg, #ec4899 0%, #db2777 100%)' },
          { color: '#f59e0b', gradient: 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)' },
        ];

        if (!isCancelled && sorted.length > 0 && totalTop5 > 0) {
          let accumulatedOffset = 0;
          const computedGenres = sorted.map(([name, count], idx) => {
            const pct = Math.round((count / totalTop5) * 100);
            const style = PALETTE[idx] || PALETTE[0];
            const strokeDasharray = `${(pct / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`;
            const strokeDashoffset = -accumulatedOffset;
            accumulatedOffset += (pct / 100) * CIRCUMFERENCE;

            return {
              name,
              count,
              pct,
              views: `${count} bộ phim`,
              color: style.color,
              gradient: style.gradient,
              strokeDasharray,
              strokeDashoffset,
            };
          });

          setRealGenres(computedGenres);
          setAnalyzedMovieCount(allFilms.length);
        }
      } catch (err) {
        console.warn('Lỗi khi tải dữ liệu thể loại phim:', err);
      }
    };

    loadRealGenres();
    return () => {
      isCancelled = true;
    };
  }, []);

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
  useEffect(() => {
    let isCancelled = false;

    async function fetchUsers() {
      try {
        const res = await userService.getAllUsers();
        if (!isCancelled) {
          if (Array.isArray(res)) {
            setUsersList(res);
          } else if (res?.data && Array.isArray(res.data)) {
            setUsersList(res.data);
          }
        }
      } catch {
        if (!isCancelled) {
          setUsersList([
            {
              id: 1,
              fullName: 'Phạm Tuấn Kiệt',
              email: 'kelvinkai6804@gmail.com',
              role: 'ADMIN',
              roles: ['ROLE_ADMIN', 'ROLE_USER'],
              active: true,
              provider: 'LOCAL',
              createdAt: new Date().toISOString(),
            },
          ]);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    fetchUsers();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Làm mới dữ liệu
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await userService.getAllUsers();
      if (Array.isArray(res)) {
        setUsersList(res);
      } else if (res?.data && Array.isArray(res.data)) {
        setUsersList(res.data);
      }
    } catch {
      // Giữ nguyên dữ liệu hiện tại
    } finally {
      setRefreshing(false);
    }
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
              <Link to="/admin" className="admin-crumb-parent">Quản trị</Link>
              <span className="admin-crumb-sep">/</span>
              <span className="admin-crumb-current">Tổng quan hệ thống</span>
            </div>
          </div>

          <div className="admin-topbar-right">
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
                Xin chào, {currentUser?.fullName || 'Quản trị viên'}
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
            <RecentUsersCard
              users={recentUsers}
              loading={loading}
              onSelectUser={(user) => {
                setSelectedUser(user);
                setIsModalOpen(true);
              }}
            />
            <LoginSourcesCard providerStats={providerStats} loading={loading} />
          </section>

          {/* HÀNG 2: 2 BIỂU ĐỒ - TĂNG TRƯỞNG TÀI KHOẢN VÀ PHÂN BỔ THỂ LOẠI */}
          <section className="admin-dashboard-grid" style={{ marginTop: '20px' }}>
            <UserGrowthChart usersList={usersList} nowTimestamp={nowTimestamp} />
            <GenreDonutChart
              realGenres={realGenres}
              analyzedMovieCount={analyzedMovieCount}
              donutRadius={DONUT_RADIUS}
            />
          </section>
        </main>
      </div>

      {/* Modal chi tiết & chỉnh sửa người dùng */}
      {isModalOpen && selectedUser && (
        <UserDetailModal
          key={`${selectedUser.id}-${isModalOpen}`}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedUser(null);
          }}
          user={selectedUser}
          currentAdmin={currentUser}
          onUserUpdated={(updatedUser) => {
            setUsersList((prev) =>
              prev.map((u) => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u))
            );
            setSelectedUser(updatedUser);
          }}
          onUserDeleted={(deletedId) => {
            setUsersList((prev) => prev.filter((u) => u.id !== deletedId));
            setSelectedUser(null);
          }}
          onShowToast={(toast) => setToastNotification(toast)}
        />
      )}

      {/* Thông báo Toast */}
      <UserToast
        notification={toastNotification}
        onClose={() => setToastNotification(null)}
      />
    </div>
  );
}
