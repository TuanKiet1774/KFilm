import { useState, useMemo } from 'react';
import { TrendingUp } from 'lucide-react';

export default function UserGrowthChart({ usersList = [], nowTimestamp }) {
  const [growthRange, setGrowthRange] = useState('7d');
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const realGrowthData = useMemo(() => {
    const now = new Date(nowTimestamp);

    // 1. Dữ liệu 7 ngày qua
    const days = [];
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
      const endOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();

      const count = usersList.filter((u) => {
        if (!u.createdAt) return false;
        const uTime = new Date(u.createdAt).getTime();
        return !isNaN(uTime) && uTime >= startOfDay && uTime <= endOfDay;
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

    // 2. Dữ liệu 30 ngày (chia thành 4 tuần gần nhất)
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

    // 3. Dữ liệu 12 tháng năm nay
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

  return (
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
  );
}
