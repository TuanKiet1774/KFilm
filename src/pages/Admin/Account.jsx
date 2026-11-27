import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { userService } from '../../services';
import { getCurrentUser } from '../../utils/auth';
import { useSEO } from '../../utils/seo';
import SideMenuAdmin from './SideMenuAdmin';
import UserDetailModal from './UserDetailModal';
import { UserToast } from '../../components';
import ErrorPage from '../ErrorPage';
import {
  Search,
  RefreshCw,
  Menu,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import '../css/DashBoard.css';

const PAGE_SIZE = 5;

function getPaginationPages(current, total) {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 3) {
    return [1, 2, 3, 4, '...', total];
  }
  if (current >= total - 2) {
    return [1, '...', total - 3, total - 2, total - 1, total];
  }
  return [1, '...', current - 1, current, current + 1, '...', total];
}

export default function Account() {
  const currentUser = useMemo(() => getCurrentUser(), []);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  // Modal xem và chỉnh sửa thông tin tài khoản
  const [selectedUser, setSelectedUser] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastNotification, setToastNotification] = useState(null);

  useSEO({
    title: 'Quản Lý Tài Khoản - K-Film Admin',
    description: 'Trang quản trị danh sách tài khoản người dùng, phân quyền và trạng thái hoạt động trên hệ thống K-Film.',
  });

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

  const loadUsers = useCallback(() => {
    setLoading(true);
    userService.getAllUsers(searchQuery)
      .then((res) => {
        if (Array.isArray(res)) {
          setUsersList(res);
        } else if (res?.data && Array.isArray(res.data)) {
          setUsersList(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, [searchQuery]);

  useEffect(() => {
    let isCancelled = false;
    if (isAdmin) {
      userService.getAllUsers(searchQuery)
        .then((res) => {
          if (!isCancelled) {
            if (Array.isArray(res)) {
              setUsersList(res);
            } else if (res?.data && Array.isArray(res.data)) {
              setUsersList(res.data);
            }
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
  }, [isAdmin, searchQuery]);

  // Lọc theo search và role
  const filteredUsers = useMemo(() => {
    const list = usersList.length > 0 ? usersList : [
      { id: '1', fullName: 'Phạm Tuấn Kiệt', email: 'kelvinkai6804@gmail.com', provider: 'GOOGLE', roles: ['ROLE_ADMIN'], isActive: true, createdAt: '2026-11-15' },
      { id: '2', fullName: 'Nguyễn Văn Minh', email: 'minh.nguyen@gmail.com', provider: 'LOCAL', roles: ['ROLE_USER'], isActive: true, createdAt: '2026-11-18' },
      { id: '3', fullName: 'Trần Thị Thu Thảo', email: 'thao.tran@yahoo.com', provider: 'GOOGLE', roles: ['ROLE_USER'], isActive: true, createdAt: '2026-11-20' },
      { id: '4', fullName: 'Lê Hoàng Long', email: 'long.le@hotmail.com', provider: 'FACEBOOK', roles: ['ROLE_USER'], isActive: true, createdAt: '2026-11-21' },
      { id: '5', fullName: 'Vũ Minh Đức', email: 'duc.vu@gmail.com', provider: 'LOCAL', roles: ['ROLE_USER'], isActive: false, createdAt: '2026-11-22' },
    ];

    return list.filter((u) => {
      const matchName = (u.fullName || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchEmail = (u.email || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSearch = matchName || matchEmail;

      const uIsAdmin = u.roles?.includes('ROLE_ADMIN') || u.role === 'ADMIN';
      if (roleFilter === 'ADMIN') return matchesSearch && uIsAdmin;
      if (roleFilter === 'USER') return matchesSearch && !uIsAdmin;
      return matchesSearch;
    });
  }, [usersList, searchQuery, roleFilter]);

  // Tính toán phân trang (5 bản ghi / trang)
  const totalItems = filteredUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedUsers = useMemo(() => {
    const startIndex = (validCurrentPage - 1) * PAGE_SIZE;
    return filteredUsers.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredUsers, validCurrentPage]);

  if (!currentUser || !isAdmin) {
    return (
      <ErrorPage
        type="403"
        title="Quyền truy cập bị từ chối"
        description="Bạn không có quyền quản trị viên để truy cập trang này."
        showBackButton={true}
      />
    );
  }

  return (
    <div className="admin-portal-layout">
      <SideMenuAdmin
        activeTab="account"
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentUser={currentUser}
      />

      <div className="admin-main-wrap">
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
              <span className="admin-crumb-current">Quản lý tài khoản</span>
            </div>
          </div>

          <div className="admin-topbar-right">
            <button
              type="button"
              className={`admin-icon-btn ${loading ? 'rotating' : ''}`}
              onClick={loadUsers}
              title="Làm mới danh sách"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </header>

        <main className="admin-content-container">
          <div className="admin-panel-card">
            <div className="panel-header" style={{ flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <h2 className="panel-title" style={{ fontSize: '1.25rem' }}>Danh Sách Tài Khoản Người Dùng</h2>
              </div>

              {/* Toolbar: Tìm kiếm & Lọc */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: '260px' }}>
                  <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                  <input
                    type="text"
                    placeholder="Tìm theo tên hoặc email..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                      setLoading(true);
                    }}
                    style={{
                      width: '100%',
                      padding: '9px 12px 9px 36px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#fff',
                      fontSize: '13px',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('ALL');
                      setCurrentPage(1);
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid ' + (roleFilter === 'ALL' ? '#ef4444' : 'rgba(255,255,255,0.1)'),
                      background: roleFilter === 'ALL' ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.04)',
                      color: roleFilter === 'ALL' ? '#f87171' : '#94a3b8',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    Tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('ADMIN');
                      setCurrentPage(1);
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid ' + (roleFilter === 'ADMIN' ? '#ef4444' : 'rgba(255,255,255,0.1)'),
                      background: roleFilter === 'ADMIN' ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.04)',
                      color: roleFilter === 'ADMIN' ? '#f87171' : '#94a3b8',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('USER');
                      setCurrentPage(1);
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid ' + (roleFilter === 'USER' ? '#ef4444' : 'rgba(255,255,255,0.1)'),
                      background: roleFilter === 'USER' ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.04)',
                      color: roleFilter === 'USER' ? '#f87171' : '#94a3b8',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    Member
                  </button>
                </div>
              </div>
            </div>

            {/* Table Users */}
            <div className="admin-table-wrapper" style={{ marginTop: '12px' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Thành viên</th>
                    <th>Email</th>
                    <th>Phương thức</th>
                    <th>Vai trò</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: PAGE_SIZE }).map((_, idx) => (
                      <tr key={`sk-acc-${idx}`} className="admin-table-row-skeleton">
                        <td>
                          <div className="skeleton-user-cell">
                            <div className="admin-skeleton skeleton-user-avatar" />
                            <div className="admin-skeleton skeleton-user-name" style={{ width: `${110 + (idx % 3) * 30}px` }} />
                          </div>
                        </td>
                        <td>
                          <div className="admin-skeleton skeleton-email" style={{ width: `${150 + (idx % 2) * 40}px` }} />
                        </td>
                        <td>
                          <div className="admin-skeleton skeleton-badge" />
                        </td>
                        <td>
                          <div className="admin-skeleton skeleton-role" />
                        </td>
                        <td>
                          <div className="admin-skeleton skeleton-status" />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="admin-skeleton skeleton-action-btn" />
                        </td>
                      </tr>
                    ))
                  ) : paginatedUsers.length > 0 ? (
                    paginatedUsers.map((user) => {
                      const isUserAdmin = user.roles?.includes('ROLE_ADMIN') || user.role === 'ADMIN';
                      const initial = (user.fullName || user.email || 'U').trim().charAt(0).toUpperCase();

                      return (
                        <tr key={user.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{ width: '32px', height: '32px', flexShrink: 0, position: 'relative' }}>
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
                                  style={{
                                    fontSize: '13px',
                                    display: user.avatarUrl ? 'none' : 'flex',
                                  }}
                                >
                                  {initial}
                                </div>
                              </div>
                              <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{user.fullName || 'Người dùng'}</span>
                            </div>
                          </td>
                          <td className="cell-muted">{user.email}</td>
                          <td>
                            <span className={`provider-badge ${(user.provider || 'LOCAL').toLowerCase()}`}>
                              {user.provider || 'LOCAL'}
                            </span>
                          </td>
                          <td>
                            <span className={`role-tag-badge ${isUserAdmin ? 'admin' : 'user'}`}>
                              {isUserAdmin ? 'Admin' : 'Member'}
                            </span>
                          </td>
                          <td>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              color: user.isActive !== false ? '#34d399' : '#f87171',
                              fontSize: '12px',
                              fontWeight: 600,
                            }}>
                              {user.isActive !== false ? 'Hoạt động' : 'Đã khóa'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              style={{
                                padding: '5px 12px',
                                borderRadius: '6px',
                                border: '1px solid rgba(255,255,255,0.12)',
                                background: 'rgba(255,255,255,0.06)',
                                color: '#cbd5e1',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                              }}
                              onClick={() => {
                                setSelectedUser(user);
                                setIsModalOpen(true);
                              }}
                            >
                              Chi tiết
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '36px 16px', color: '#64748b' }}>
                        Không tìm thấy tài khoản người dùng nào phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang (Pagination) */}
            {!loading && totalItems > 0 && (
              <div className="admin-pagination-wrapper">
                <div className="admin-pagination-info">
                  Trang <span className="highlight">{validCurrentPage}</span> / <span className="highlight">{totalPages}</span>
                </div>

                {totalPages > 1 && (
                  <div className="admin-pagination-controls">
                    <button
                      type="button"
                      className="admin-page-btn nav-btn"
                      onClick={() => setCurrentPage(1)}
                      disabled={validCurrentPage === 1}
                      title="Trang đầu tiên"
                      aria-label="Trang đầu tiên"
                    >
                      <ChevronsLeft size={15} />
                    </button>

                    <button
                      type="button"
                      className="admin-page-btn nav-btn"
                      onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      disabled={validCurrentPage === 1}
                      title="Trang trước"
                      aria-label="Trang trước"
                    >
                      <ChevronLeft size={15} />
                    </button>

                    {getPaginationPages(validCurrentPage, totalPages).map((p, idx) =>
                      p === '...' ? (
                        <span key={`ellipsis-${idx}`} className="admin-page-ellipsis">
                          ...
                        </span>
                      ) : (
                        <button
                          key={`page-${p}`}
                          type="button"
                          className={`admin-page-btn ${p === validCurrentPage ? 'active' : ''}`}
                          onClick={() => setCurrentPage(p)}
                        >
                          {p}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      className="admin-page-btn nav-btn"
                      onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                      disabled={validCurrentPage === totalPages}
                      title="Trang sau"
                      aria-label="Trang sau"
                    >
                      <ChevronRight size={15} />
                    </button>

                    <button
                      type="button"
                      className="admin-page-btn nav-btn"
                      onClick={() => setCurrentPage(totalPages)}
                      disabled={validCurrentPage === totalPages}
                      title="Trang cuối cùng"
                      aria-label="Trang cuối cùng"
                    >
                      <ChevronsRight size={15} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modal chi tiết và chỉnh sửa người dùng */}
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
