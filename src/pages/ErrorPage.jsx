import { useNavigate } from 'react-router-dom';
import {
  Home,
  ArrowLeft,
  RefreshCw,
  SearchX,
  ShieldAlert,
  ServerCrash,
  Film,
} from 'lucide-react';
import { useSEO } from '../utils/seo';
import './css/ErrorPage.css';

const ERROR_PRESETS = {
  404: {
    code: '404',
    badge: 'Không tìm thấy trang',
    title: 'Trang bạn tìm không tồn tại',
    description:
      'Đường dẫn bạn truy cập có thể đã bị thay đổi, xóa bỏ hoặc bộ phim này hiện không còn khả dụng trên hệ thống.',
    icon: Film,
    tone: 'danger',
    defaultShowHome: true,
    defaultShowBack: true,
    defaultShowRetry: false,
  },
  403: {
    code: '403',
    badge: 'Truy cập bị từ chối',
    title: 'Bạn không có quyền truy cập',
    description:
      'Tài nguyên hoặc trang này yêu cầu quyền hạn đặc biệt. Vui lòng kiểm tra tài khoản của bạn hoặc quay lại trang chủ.',
    icon: ShieldAlert,
    tone: 'warning',
    defaultShowHome: true,
    defaultShowBack: true,
    defaultShowRetry: false,
  },
  500: {
    code: '500',
    badge: 'Lỗi hệ thống',
    title: 'Hệ thống đang gặp sự cố',
    description:
      'Không thể kết nối tới máy chủ hoặc đã xảy ra lỗi không mong muốn. Vui lòng thử tải lại trang sau ít phút.',
    icon: ServerCrash,
    tone: 'danger',
    defaultShowHome: true,
    defaultShowBack: false,
    defaultShowRetry: true,
  },
  empty: {
    code: '',
    badge: 'Không có kết quả',
    title: 'Không tìm thấy bộ phim nào',
    description:
      'Rất tiếc, không có bộ phim nào khớp với yêu cầu của bạn. Hãy thử từ khóa khác hoặc khám phá các thể loại phim.',
    icon: SearchX,
    tone: 'neutral',
    defaultShowHome: true,
    defaultShowBack: false,
    defaultShowRetry: false,
  },
};

/**
 * Trang / Khối hiển thị lỗi dùng chung cho toàn bộ ứng dụng KFilm:
 * - type="404": Không tìm thấy trang / đường dẫn không tồn tại / phim không tồn tại
 * - type="403": Không có quyền truy cập
 * - type="500": Lỗi hệ thống / lỗi kết nối API / React crash
 * - type="empty": Tìm kiếm không có kết quả / thể loại trống
 */
function ErrorPage({
  type = '404',
  code,
  badge,
  title,
  description,
  hint,
  onRetry,
  compact = false,
  showHomeButton,
  showBackButton,
  showRetryButton,
}) {
  const navigate = useNavigate();
  const normalizedType = type === 'system' ? '500' : type === 'not-found-search' ? 'empty' : String(type);
  const preset = ERROR_PRESETS[normalizedType] || ERROR_PRESETS['404'];
  const IconComponent = preset.icon;

  const displayCode = code !== undefined ? code : preset.code;
  const displayBadge = badge !== undefined ? badge : preset.badge;
  const displayTitle = title || preset.title;
  const displayDescription = description || preset.description;

  useSEO({
    title: !compact ? `${displayCode ? `${displayCode} ` : ''}${displayBadge || displayTitle}` : undefined,
    description: !compact ? displayDescription : undefined,
  });

  const canShowHome = showHomeButton !== undefined ? showHomeButton : preset.defaultShowHome;
  const canShowBack = showBackButton !== undefined ? showBackButton : preset.defaultShowBack;
  const canShowRetry =
    showRetryButton !== undefined
      ? showRetryButton
      : Boolean(onRetry) || preset.defaultShowRetry;

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <section
      className={`error-page tone-${preset.tone} ${compact ? 'error-page-compact' : ''}`}
      role="alert"
      aria-live="polite"
    >
      {!compact && <div className="error-page-glow" aria-hidden="true" />}

      <div className="error-page-card">
        <div className="error-visual-wrap">
          {displayCode && (
            <span className="error-code-watermark" aria-hidden="true">
              {displayCode}
            </span>
          )}
          <div className="error-icon-ring">
            <IconComponent size={compact ? 34 : 42} strokeWidth={1.75} />
          </div>
        </div>

        {displayBadge && <span className="error-status-badge">{displayBadge}</span>}

        <h1 className="error-page-title">{displayTitle}</h1>

        <p className="error-page-desc">{displayDescription}</p>

        {hint && <p className="error-page-hint">{hint}</p>}

        {(canShowRetry || canShowHome || canShowBack) && (
          <div className="error-page-actions">
            {canShowRetry && (
              <button
                type="button"
                className="error-btn error-btn-primary"
                onClick={handleRetry}
              >
                <RefreshCw size={16} />
                <span>Thử lại</span>
              </button>
            )}

            {canShowHome && (
              <button
                type="button"
                className={`error-btn ${canShowRetry ? 'error-btn-secondary' : 'error-btn-primary'}`}
                onClick={() => navigate('/')}
              >
                <Home size={16} />
                <span>Về Trang Chủ</span>
              </button>
            )}

            {canShowBack && (
              <button
                type="button"
                className="error-btn error-btn-secondary"
                onClick={handleGoBack}
              >
                <ArrowLeft size={16} />
                <span>Quay Lại</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default ErrorPage;
