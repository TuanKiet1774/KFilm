import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { userService } from '../../services';
import { getCurrentUser } from '../../utils/auth';
import { useSEO } from '../../utils/seo';
import SideMenuAdmin from './SideMenuAdmin';
import ErrorPage from '../ErrorPage';
import {
  Search,
  RefreshCw,
  Menu,
} from 'lucide-react';
import '../css/DashBoard.css';

export default function Account() {
  const currentUser = useMemo(() => getCurrentUser(), []);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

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
    userService.getAllUsers(searchQuery)
      .then((res) => {
        if (Array.isArray(res)) {
          setUsersList(res);
        } else if (res?.data && Array.isArray(res.data)) {
          setUsersList(res.data);
        }
      })
      .catch(() => {});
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
        .catch(() => {});
    }
    return () => {
      isCancelled = true;
    };
  }, [isAdmin, searchQuery]);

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

  // Lọc theo search và role
  const filteredUsers = (usersList.length > 0 ? usersList : [
    { id: '1', fullName: 'Phạm Tuấn Kiệt', email: 'kelvinkai6804@gmail.com', provider: 'GOOGLE', roles: ['ROLE_ADMIN'], isActive: true, createdAt: '2026-11-15' },
    { id: '2', fullName: 'Nguyễn Văn Minh', email: 'minh.nguyen@gmail.com', provider: 'LOCAL', roles: ['ROLE_USER'], isActive: true, createdAt: '2026-11-18' },
    { id: '3', fullName: 'Trần Thị Thu Thảo', email: 'thao.tran@yahoo.com', provider: 'GOOGLE', roles: ['ROLE_USER'], isActive: true, createdAt: '2026-11-20' },
    { id: '4', fullName: 'Lê Hoàng Long', email: 'long.le@hotmail.com', provider: 'FACEBOOK', roles: ['ROLE_USER'], isActive: true, createdAt: '2026-11-21' },
    { id: '5', fullName: 'Vũ Minh Đức', email: 'duc.vu@gmail.com', provider: 'LOCAL', roles: ['ROLE_USER'], isActive: false, createdAt: '2026-11-22' },
  ]).filter((u) => {
    const matchName = (u.fullName || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchEmail = (u.email || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSearch = matchName || matchEmail;

    const uIsAdmin = u.roles?.includes('ROLE_ADMIN') || u.role === 'ADMIN';
    if (roleFilter === 'ADMIN') return matchesSearch && uIsAdmin;
    if (roleFilter === 'USER') return matchesSearch && !uIsAdmin;
    return matchesSearch;
  });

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
              className="admin-icon-btn"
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
                <p className="panel-desc">Quản lý danh sách thành viên, trạng thái hoạt động và phân quyền quản trị.</p>
              </div>

              {/* Toolbar: Tìm kiếm & Lọc */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: '260px' }}>
                  <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                  <input
                    type="text"
                    placeholder="Tìm theo tên hoặc email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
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
                    onClick={() => setRoleFilter('ALL')}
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
                    onClick={() => setRoleFilter('ADMIN')}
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
                    onClick={() => setRoleFilter('USER')}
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
                  {filteredUsers.map((user) => {
                    const isUserAdmin = user.roles?.includes('ROLE_ADMIN') || user.role === 'ADMIN';
                    const initial = (user.fullName || user.email || 'U').trim().charAt(0).toUpperCase();

                    return (
                      <tr key={user.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div className="user-initial-circle" style={{ width: '32px', height: '32px', fontSize: '13px' }}>
                              {initial}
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
                              padding: '5px 10px',
                              borderRadius: '6px',
                              border: '1px solid rgba(255,255,255,0.1)',
                              background: 'rgba(255,255,255,0.04)',
                              color: '#cbd5e1',
                              fontSize: '12px',
                              cursor: 'pointer',
                            }}
                            onClick={() => alert(`Chi tiết người dùng: ${user.fullName || user.email}`)}
                          >
                            Chi tiết
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
