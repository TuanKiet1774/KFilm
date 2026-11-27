export default function LoginSourcesCard({ providerStats = [], loading = false }) {
  return (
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
                <div
                  className="admin-skeleton skeleton-provider-name"
                  style={{ width: idx === 0 ? '125px' : idx === 1 ? '105px' : '95px' }}
                />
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
  );
}
