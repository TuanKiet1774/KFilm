import { useEffect, useMemo } from 'react';
import {
  KeyRound,
  ShieldAlert,
  WifiOff,
  AlertTriangle,
  RotateCcw,
  HelpCircle,
} from 'lucide-react';
import './LoginErrorModal.css';

/**
 * Phân tích lỗi đăng nhập để xác định tiêu đề, nội dung và icon tương ứng
 */
function parseLoginError(error, customTitle, customMessage) {
  if (!error) return null;

  const rawMsg =
    typeof error === 'string'
      ? error
      : error?.message || error?.error || 'Đã có lỗi xảy ra khi đăng nhập.';

  const lower = rawMsg.toLowerCase();

  // 1. Sai mật khẩu hoặc email
  if (
    lower.includes('mật khẩu') ||
    lower.includes('password') ||
    lower.includes('không chính xác') ||
    lower.includes('sai thông tin') ||
    lower.includes('bad credentials')
  ) {
    return {
      type: 'credentials',
      title: customTitle || 'Đăng nhập không thành công',
      message:
        customMessage ||
        'Email hoặc mật khẩu bạn nhập chưa chính xác. Vui lòng kiểm tra lại phím Caps Lock hoặc thử lại.',
      icon: KeyRound,
      canForgotPassword: true,
      buttonText: 'Thử lại',
    };
  }

  // 2. Tài khoản bị khóa / vô hiệu hóa
  if (
    lower.includes('vô hiệu hóa') ||
    lower.includes('bị khóa') ||
    lower.includes('disabled') ||
    lower.includes('locked')
  ) {
    return {
      type: 'disabled',
      title: customTitle || 'Tài khoản bị vô hiệu hóa',
      message:
        customMessage ||
        'Tài khoản này đã bị khóa hoặc tạm ngưng hoạt động. Vui lòng liên hệ ban quản trị K-FILM để được trợ giúp mở lại.',
      icon: ShieldAlert,
      canForgotPassword: false,
      buttonText: 'Đã hiểu',
    };
  }

  // 3. Lỗi kết nối máy chủ / mạng
  if (
    lower.includes('máy chủ') ||
    lower.includes('kết nối') ||
    lower.includes('err_network') ||
    lower.includes('timeout') ||
    lower.includes('network')
  ) {
    return {
      type: 'network',
      title: customTitle || 'Không thể kết nối máy chủ',
      message:
        customMessage ||
        'Không thể kết nối tới máy chủ K-FILM. Vui lòng kiểm tra lại kết nối mạng hoặc thử lại sau ít phút.',
      icon: WifiOff,
      canForgotPassword: false,
      buttonText: 'Thử lại',
    };
  }

  // 4. Lỗi định dạng / validation
  if (
    lower.includes('định dạng') ||
    lower.includes('để trống') ||
    lower.includes('ký tự') ||
    lower.includes('hợp lệ')
  ) {
    return {
      type: 'validation',
      title: customTitle || 'Thông tin chưa hợp lệ',
      message: customMessage || rawMsg,
      icon: AlertTriangle,
      canForgotPassword: false,
      buttonText: 'Kiểm tra lại',
    };
  }

  // 5. Lỗi đăng nhập chung khác
  return {
    type: 'general',
    title: customTitle || 'Đăng nhập thất bại',
    message: customMessage || rawMsg,
    icon: AlertTriangle,
    canForgotPassword: true,
    buttonText: 'Thử lại',
  };
}

/**
 * Modal popup hiển thị khi đăng nhập thất bại hoặc sai email / mật khẩu
 *
 * @param {object} props
 * @param {boolean} [props.isOpen] - Trạng thái hiển thị modal (nếu không truyền sẽ dựa vào props.error)
 * @param {string | object} props.error - Chuỗi lỗi hoặc Error object
 * @param {() => void} props.onClose - Hàm đóng modal
 * @param {() => void} [props.onForgotPassword] - Hàm xử lý khi bấm "Quên mật khẩu?"
 * @param {string} [props.title] - Tiêu đề tùy biến
 * @param {string} [props.message] - Nội dung tùy biến
 */
export default function LoginErrorModal({
  isOpen,
  error,
  onClose,
  onForgotPassword,
  title,
  message,
}) {
  const show = isOpen !== undefined ? isOpen && Boolean(error) : Boolean(error);

  const errorData = useMemo(
    () => parseLoginError(error, title, message),
    [error, title, message]
  );

  // Khóa cuộn trang và lắng nghe phím ESC để đóng modal
  useEffect(() => {
    if (!show) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [show, onClose]);

  if (!show || !errorData) return null;

  const IconComponent = errorData.icon;

  const handleForgotPasswordClick = () => {
    if (onClose) onClose();
    if (onForgotPassword) {
      onForgotPassword();
    }
  };

  return (
    <div
      className="login-error-modal-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="login-error-modal-title"
    >
      {/* Lớp nền tối mờ */}
      <div className="login-error-modal-backdrop" onClick={onClose} />

      {/* Thẻ Modal chính */}
      <div className={`login-error-modal-box type-${errorData.type}`}>
        {/* Vòng tròn Icon nổi bật ở giữa phía trên */}
        <div className={`login-error-modal-icon-wrap ${errorData.type}`} aria-hidden="true">
          <IconComponent size={28} />
        </div>

        {/* Tiêu đề lỗi */}
        <h3 id="login-error-modal-title" className="login-error-modal-title">
          {errorData.title}
        </h3>

        {/* Nội dung chi tiết lỗi */}
        <p className="login-error-modal-desc">
          {errorData.message}
        </p>

        {/* Các nút hành động phía dưới */}
        <div className="login-error-modal-actions">
          <button
            type="button"
            className="login-error-modal-btn-primary"
            onClick={onClose}
            autoFocus
          >
            <RotateCcw size={16} />
            <span>{errorData.buttonText}</span>
          </button>

          {errorData.canForgotPassword && onForgotPassword && (
            <button
              type="button"
              className="login-error-modal-btn-secondary"
              onClick={handleForgotPasswordClick}
            >
              <HelpCircle size={16} />
              <span>Quên mật khẩu?</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
