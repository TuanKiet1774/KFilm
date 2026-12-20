import { Server } from 'lucide-react';
import './css/ServerSelector.css';

/**
 * Vùng hiển thị danh sách tất cả các Server của bộ phim
 */
export default function ServerSelector({
  servers = [],
  activeServerIndex = 0,
  onSelectServer,
}) {
  if (!Array.isArray(servers) || servers.length === 0) {
    return null;
  }

  return (
    <section className="server-selector-section" aria-label="Danh sách server phim">
      <div className="server-selector-header">
        <h2 className="server-selector-title">
          <Server size={20} className="server-selector-icon" />
          <span>Danh Sách Server</span>
        </h2>
      </div>

      <div className="server-selector-list">
        {servers.map((srv, idx) => {
          const isActive = activeServerIndex === idx;
          const serverName = srv?.server_name || `Server ${idx + 1}`;

          return (
            <button
              key={srv?.server_name || `server-${idx}`}
              type="button"
              className={`server-pill-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelectServer && onSelectServer(idx)}
              aria-pressed={isActive}
            >
              <Server size={14} className="server-pill-icon" />
              <span>{serverName}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
