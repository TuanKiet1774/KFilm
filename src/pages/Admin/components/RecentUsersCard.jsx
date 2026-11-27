import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function RecentUsersCard({ users = [], loading = false, onSelectUser }) {
  const navigate = useNavigate();

  return (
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
                <div
                  className="admin-skeleton skeleton-name"
                  style={{ width: `${115 + (idx % 3) * 30}px` }}
                />
                <div
                  className="admin-skeleton skeleton-email"
                  style={{ width: `${165 + (idx % 3) * 35}px` }}
                />
              </div>
            </div>
          ))
        ) : (
          users.map((user, idx) => {
            const initial = (user.fullName || user.email || 'U').trim().charAt(0).toUpperCase();

            return (
              <div
                key={user.id || idx}
                className="admin-user-row-item"
                style={{ cursor: 'pointer' }}
                title="Bấm để xem chi tiết hoặc chỉnh sửa tài khoản"
                onClick={() => onSelectUser && onSelectUser(user)}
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
  );
}
