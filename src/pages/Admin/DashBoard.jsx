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
  ChevronRight,
  TrendingUp,
  Film,
} from 'lucide-react';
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
    const list = usersList.length > 0 ? usersList : [
      { id: '1', fullName: 'Phạm Tuấn Kiệt', email: 'kelvinkai6804@gmail.com', provider: 'GOOGLE', roles: ['ROLE_ADMIN'], isActive: true },
      { id: '2', fullName: 'Nguyễn Văn Minh', email: 'minh.nguyen@gmail.com', provider: 'LOCAL', roles: ['ROLE_USER'], isActive: true },
      { id: '3', fullName: 'Trần Thị Thu Thảo', email: 'thao.tran@yahoo.com', provider: 'GOOGLE', roles: ['ROLE_USER'], isActive: true },
    ];

    return [...list]
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (timeA && timeB) return timeB - timeA;
        return String(b.id || '').localeCompare(String(a.id || ''));
      })
      .slice(0, 3);
  }, [usersList]);

  // 1. Phân tích thực tế tỷ lệ Nguồn đăng nhập từ danh sách User của BE
  const providerStats = useMemo(() => {
    const total = usersList.length;
    if (total === 0) {
      return [
        { name: 'Google OAuth 2.0', key: 'google', count: 0, pct: 0 },
        { name: 'Email & Mật khẩu', key: 'email', count: 0, pct: 0 },
        { name: 'Facebook Login', key: 'facebook', count: 0, pct: 0 },
      ];
    }

    const googleCount = usersList.filter(
      (u) => (u.provider || '').toUpperCase() === 'GOOGLE'
    ).length;
    const localCount = usersList.filter(
      (u) => !u.provider || (u.provider || '').toUpperCase() === 'LOCAL'
    ).length;
    const facebookCount = usersList.filter(
      (u) => (u.provider || '').toUpperCase() === 'FACEBOOK'
    ).length;

    const googlePct = Math.round((googleCount / total) * 100);
    const localPct = Math.round((localCount / total) * 100);
    const facebookPct = Math.max(0, 100 - googlePct - localPct);

    return [
      { name: 'Google OAuth 2.0', key: 'google', count: googleCount, pct: googlePct },
      { name: 'Email & Mật khẩu', key: 'email', count: localCount, pct: localPct },
      { name: 'Facebook Login', key: 'facebook', count: facebookCount, pct: facebookPct },
    ];
  }, [usersList]);

  const [nowTimestamp] = useState(() => Date.now());

  // 2. Tính toán Tăng Trưởng Tài Khoản Mới thực tế từ usersList của BE
  const realGrowthData = useMemo(() => {
    const now = new Date(nowTimestamp);

    // Dữ liệu 7 ngày gần nhất (từ 6 ngày trước đến hôm nay)
    const days = [];
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
      const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();

      const count = usersList.filter((u) => {
        if (!u.createdAt) return false;
        const uTime = new Date(u.createdAt).getTime();
        return !isNaN(uTime) && uTime >= dayStart && uTime <= dayEnd;
      }).length;

      const dateStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      days.push({
        label: i === 0 ? 'Hôm nay' : dayNames[d.getDay()],
        value: count,
        date: `${dayNames[d.getDay()]} (${dateStr})`,
      });
    }

    const total7d = days.reduce((acc, d) => acc + d.value, 0);

    // Tính 7 ngày trước đó để so sánh tỷ lệ %
    const prev7dStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13, 0, 0, 0, 0).getTime();
    const prev7dEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7, 23, 59, 59, 999).getTime();
    const prev7dCount = usersList.filter((u) => {
      if (!u.createdAt) return false;
      const uTime = new Date(u.createdAt).getTime();
      return !isNaN(uTime) && uTime >= prev7dStart && uTime <= prev7dEnd;
    }).length;

    let growthPct7d = '+100%';
    if (prev7dCount > 0) {
      const diff = Math.round(((total7d - prev7dCount) / prev7dCount) * 100);
      growthPct7d = diff >= 0 ? `+${diff}%` : `${diff}%`;
    } else if (total7d === 0) {
      growthPct7d = '0%';
    }

    // Dữ liệu 30 ngày (chia thành 4 tuần gần nhất)
    const weeks = [];
    for (let w = 3; w >= 0; w--) {
      const wEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - w * 7, 23, 59, 59, 999).getTime();
      const wStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (w + 1) * 7 + 1, 0, 0, 0, 0).getTime();
      const count = usersList.filter((u) => {
        if (!u.createdAt) return false;
        const uTime = new Date(u.createdAt).getTime();
        return !isNaN(uTime) && uTime >= wStart && uTime <= wEnd;
      }).length;
      weeks.push({
        label: `Tuần ${4 - w}`,
        value: count,
        date: `Tuần ${4 - w}`,
      });
    }
    const total30d = weeks.reduce((acc, w) => acc + w.value, 0);

    // Dữ liệu 12 tháng năm nay
    const currentYear = now.getFullYear();
    const months = [];
    for (let m = 0; m < 12; m++) {
      const count = usersList.filter((u) => {
        if (!u.createdAt) return false;
        const d = new Date(u.createdAt);
        return !isNaN(d.getTime()) && d.getFullYear() === currentYear && d.getMonth() === m;
      }).length;
      months.push({
        label: `T${m + 1}`,
        value: count,
        date: `Tháng ${m + 1}/${currentYear}`,
      });
    }
    const total12m = usersList.filter((u) => {
      if (!u.createdAt) return false;
      const d = new Date(u.createdAt);
      return !isNaN(d.getTime()) && d.getFullYear() === currentYear;
    }).length;

    return {
      '7d': {
        label: '7 ngày qua',
        total: `+${total7d}`,
        pct: growthPct7d,
        compareText: 'trong 7 ngày gần nhất',
        points: days,
      },
      '30d': {
        label: '30 ngày qua',
        total: `+${total30d}`,
        pct: total30d > 0 ? `+${total30d} tài khoản` : 'Chưa có mới',
        compareText: 'trong 30 ngày gần nhất',
        points: weeks,
      },
      '12m': {
        label: '12 tháng',
        total: `+${total12m}`,
        pct: `Tổng ${usersList.length} tài khoản`,
        compareText: `trong năm ${currentYear}`,
        points: months,
      },
    };
  }, [usersList, nowTimestamp]);

  // Bộ lọc thời gian cho biểu đồ tăng trưởng
  const [growthRange, setGrowthRange] = useState('7d');
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [hoveredGenre, setHoveredGenre] = useState(null);

  const activeGrowth = realGrowthData[growthRange] || realGrowthData['7d'];

  // Tính toán tọa độ và đường cong Bezier cho biểu đồ diện tích (Area Chart)
  const chartPaths = useMemo(() => {
    const points = activeGrowth.points;
    const width = 500;
    const height = 150;
    const paddingX = 24;
    const paddingY = 20;

    const maxVal = Math.max(...points.map((p) => p.value), 1);
    const usableW = width - paddingX * 2;
    const usableH = height - paddingY * 2;
    const stepX = usableW / (points.length - 1);

    const coords = points.map((p, idx) => {
      const x = paddingX + idx * stepX;
      const y = height - paddingY - (p.value / maxVal) * usableH;
      return { x, y, ...p };
    });

    let linePath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const cpX1 = curr.x + (next.x - curr.x) / 2;
      const cpY1 = curr.y;
      const cpX2 = curr.x + (next.x - curr.x) / 2;
      const cpY2 = next.y;
      linePath += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${next.x} ${next.y}`;
    }

    const last = coords[coords.length - 1];
    const first = coords[0];
    const areaPath = `${linePath} L ${last.x} ${height - paddingY} L ${first.x} ${height - paddingY} Z`;

    return { linePath, areaPath, coords, width, height, paddingY };
  }, [activeGrowth]);

  // 3. Tải phân bổ thể loại phim thực tế từ catalog phim KFilm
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
    } finally {
      setLoading(false);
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
        .catch(() => {})
        .finally(() => {
          if (!isCancelled) {
            setLoading(false);
          }
        });
    }
    return () => {
      isCancelled = true;
    };
  }, [isAdmin]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setLoading(true);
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
              <Link to="/admin" className="admin-crumb-parent">Quản trị</Link>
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
                {loading ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <div key={`sk-user-${idx}`} className="admin-user-row-skeleton">
                      <div className="admin-skeleton skeleton-avatar" />
                      <div className="skeleton-info">
                        <div className="admin-skeleton skeleton-name" style={{ width: `${115 + (idx % 3) * 30}px` }} />
                        <div className="admin-skeleton skeleton-email" style={{ width: `${165 + (idx % 3) * 35}px` }} />
                      </div>
                    </div>
                  ))
                ) : (
                  recentUsers.map((user, idx) => {
                    const initial = (user.fullName || user.email || 'U').trim().charAt(0).toUpperCase();

                    return (
                      <div
                        key={user.id || idx}
                        className="admin-user-row-item"
                        style={{ cursor: 'pointer' }}
                        title="Bấm để xem chi tiết hoặc chỉnh sửa tài khoản"
                        onClick={() => {
                          setSelectedUser(user);
                          setIsModalOpen(true);
                        }}
                      >
                        <div className="admin-row-avatar">
                          {user.avatarUrl ? (
                            <img
                              src={user.avatarUrl}
                              alt={user.fullName || 'Người dùng'}
                              className="user-thumb-circle"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                if (e.currentTarget.nextElementSibling) {
                                  e.currentTarget.nextElementSibling.style.display = 'flex';
                                }
                              }}
                            />
                          ) : null}
                          <div
                            className="user-initial-circle"
                            style={{ display: user.avatarUrl ? 'none' : 'flex' }}
                          >
                            {initial}
                          </div>
                        </div>

                        <div className="admin-row-info">
                          <span className="admin-row-name">{user.fullName || 'Người dùng'}</span>
                          <span className="admin-row-email">{user.email}</span>
                        </div>
                      </div>
                    );
                  })
                )}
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
                {loading ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <div key={`sk-prov-${idx}`} className="provider-stat-item-skeleton">
                      <div className="skeleton-meta">
                        <div className="admin-skeleton skeleton-provider-name" style={{ width: idx === 0 ? '125px' : idx === 1 ? '105px' : '95px' }} />
                        <div className="admin-skeleton skeleton-provider-pct" />
                      </div>
                      <div className="admin-skeleton skeleton-provider-bar" />
                    </div>
                  ))
                ) : (
                  providerStats.map((item) => (
                    <div key={item.key} className="provider-stat-item">
                      <div className="provider-meta">
                        <span className="provider-name">{item.name}</span>
                        <span className="provider-percentage">
                          {item.pct}% ({item.count} tài khoản)
                        </span>
                      </div>
                      <div className="provider-progress-track">
                        <div
                          className={`provider-progress-bar ${item.key}`}
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          {/* HÀNG 2: 2 BIỂU ĐỒ - TĂNG TRƯỞNG TÀI KHOẢN VÀ PHÂN BỔ THỂ LOẠI */}
          <section className="admin-dashboard-grid" style={{ marginTop: '20px' }}>
            {/* 1. Biểu đồ Tăng Trưởng Tài Khoản Mới */}
            <div className="admin-panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Tăng Trưởng Tài Khoản Mới</h3>
                  <p className="panel-desc">Số lượng thành viên mới đăng ký nền tảng</p>
                </div>
                <div className="chart-time-tabs">
                  <button
                    type="button"
                    className={`chart-time-tab ${growthRange === '7d' ? 'active' : ''}`}
                    onClick={() => setGrowthRange('7d')}
                  >
                    7 ngày
                  </button>
                  <button
                    type="button"
                    className={`chart-time-tab ${growthRange === '30d' ? 'active' : ''}`}
                    onClick={() => setGrowthRange('30d')}
                  >
                    30 ngày
                  </button>
                  <button
                    type="button"
                    className={`chart-time-tab ${growthRange === '12m' ? 'active' : ''}`}
                    onClick={() => setGrowthRange('12m')}
                  >
                    12 tháng
                  </button>
                </div>
              </div>

              {/* Chỉ số tóm tắt */}
              <div className="chart-stat-summary">
                <span className="chart-stat-number">{activeGrowth.total}</span>
                <span className="chart-stat-badge">
                  <TrendingUp size={13} />
                  <span>{activeGrowth.pct}</span>
                </span>
                <span className="chart-stat-compare">{activeGrowth.compareText}</span>
              </div>

              {/* Biểu đồ SVG Area Chart */}
              <div className="user-growth-svg-wrap">
                {hoveredPoint && (
                  <div className="chart-tooltip-floating">
                    <span>{hoveredPoint.date}: </span>
                    <span className="tt-highlight">+{hoveredPoint.value} tài khoản</span>
                  </div>
                )}
                <svg
                  viewBox={`0 0 ${chartPaths.width} ${chartPaths.height}`}
                  className="user-growth-svg"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id="userGrowthFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity="0.32" />
                      <stop offset="80%" stopColor="#ef4444" stopOpacity="0.04" />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
                    </linearGradient>
                    <linearGradient id="userGrowthStroke" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#ef4444" />
                      <stop offset="100%" stopColor="#f87171" />
                    </linearGradient>
                  </defs>

                  {/* Lưới ngang mờ */}
                  <line
                    x1="20"
                    y1={chartPaths.height - chartPaths.paddingY}
                    x2={chartPaths.width - 20}
                    y2={chartPaths.height - chartPaths.paddingY}
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="1"
                  />
                  <line
                    x1="20"
                    y1={chartPaths.height / 2}
                    x2={chartPaths.width - 20}
                    y2={chartPaths.height / 2}
                    stroke="rgba(255,255,255,0.04)"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />

                  {/* Vùng diện tích mờ */}
                  <path d={chartPaths.areaPath} fill="url(#userGrowthFill)" />

                  {/* Đường nét cong chính */}
                  <path
                    d={chartPaths.linePath}
                    fill="none"
                    stroke="url(#userGrowthStroke)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Các điểm mốc tương tác */}
                  {chartPaths.coords.map((pt, i) => {
                    const isHovered = hoveredPoint?.label === pt.label;
                    return (
                      <g key={i} onMouseEnter={() => setHoveredPoint(pt)} onMouseLeave={() => setHoveredPoint(null)}>
                        {/* Vùng cảm ứng chuột */}
                        <circle cx={pt.x} cy={pt.y} r="16" fill="transparent" style={{ cursor: 'pointer' }} />
                        {isHovered && (
                          <circle cx={pt.x} cy={pt.y} r="7" fill="#ef4444" fillOpacity="0.3" />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? '4.5' : '3.5'}
                          fill="#ffffff"
                          stroke="#ef4444"
                          strokeWidth="2.5"
                          style={{ transition: 'all 0.2s ease', cursor: 'pointer' }}
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Nhãn trục X */}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px 0 12px' }}>
                  {activeGrowth.points.map((pt, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 600,
                        color: hoveredPoint?.label === pt.label ? '#ef4444' : '#64748b',
                        transition: 'color 0.2s ease',
                      }}
                    >
                      {pt.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. Biểu đồ Phân Bổ Thể Loại Phim Được Yêu Thích */}
            <div className="admin-panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Phân Bổ Thể Loại Yêu Thích</h3>
                  <p className="panel-desc">Tỷ lệ lượt xem và yêu thích theo thể loại</p>
                </div>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '8px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  color: '#f87171',
                  fontSize: '11.5px',
                  fontWeight: 700,
                }}>
                  <Film size={12} />
                  <span>{analyzedMovieCount > 0 ? `${analyzedMovieCount} Phim thực tế` : 'Kho phim K-Film'}</span>
                </div>
              </div>

              <div className="genre-chart-body">
                {/* Donut Chart SVG */}
                <div className="genre-donut-wrap">
                  <svg viewBox="0 0 140 140" className="genre-donut-svg">
                    <circle
                      cx="70"
                      cy="70"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.04)"
                      strokeWidth="14"
                    />
                    {realGenres.map((slice, idx) => (
                      <circle
                        key={idx}
                        cx="70"
                        cy="70"
                        r={DONUT_RADIUS}
                        fill="none"
                        stroke={slice.color}
                        strokeWidth={hoveredGenre === slice.name ? '16' : '14'}
                        strokeDasharray={slice.strokeDasharray}
                        strokeDashoffset={slice.strokeDashoffset}
                        style={{
                          transition: 'stroke-width 0.2s ease, opacity 0.2s ease',
                          opacity: hoveredGenre && hoveredGenre !== slice.name ? 0.45 : 1,
                          cursor: 'pointer',
                        }}
                        onMouseEnter={() => setHoveredGenre(slice.name)}
                        onMouseLeave={() => setHoveredGenre(null)}
                      />
                    ))}
                  </svg>
                  <div className="genre-donut-center">
                    <span className="genre-donut-pct">
                      {hoveredGenre
                        ? `${realGenres.find((g) => g.name === hoveredGenre)?.pct}%`
                        : '100%'}
                    </span>
                    <span className="genre-donut-sub">
                      {hoveredGenre || 'Thị hiếu'}
                    </span>
                  </div>
                </div>

                {/* Danh sách thanh thể loại */}
                <div className="genre-bars-list">
                  {realGenres.map((genre, idx) => {
                    const isHovered = hoveredGenre === genre.name;
                    return (
                      <div
                        key={idx}
                        className={`genre-bar-item ${isHovered ? 'active' : ''}`}
                        onMouseEnter={() => setHoveredGenre(genre.name)}
                        onMouseLeave={() => setHoveredGenre(null)}
                      >
                        <div className="genre-bar-header">
                          <div className="genre-bar-title-wrap">
                            <span className="genre-color-dot" style={{ background: genre.color }} />
                            <span>{genre.name}</span>
                          </div>
                          <span className="genre-bar-value">
                            <span className="genre-pct">{genre.pct}%</span> • {genre.views}
                          </span>
                        </div>
                        <div className="genre-progress-track">
                          <div
                            className="genre-progress-fill"
                            style={{
                              width: `${genre.pct}%`,
                              background: genre.gradient,
                              boxShadow: isHovered ? `0 0 10px ${genre.color}88` : 'none',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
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
