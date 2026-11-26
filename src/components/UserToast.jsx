import { useEffect, useState, useRef, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Sparkles, X } from 'lucide-react';
import './css/UserToast.css';

/**
 * ToastItem: Hiển thị một thông báo với thanh tiến trình và animation đóng
 */
function ToastItem({ message, type, duration, onClose }) {
  const [isExiting, setIsExiting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const remainingTimeRef = useRef(duration);
  const startTimeRef = useRef(0);

  // Xác định loại thông báo nếu để auto
  const resolvedType = (() => {
    if (type !== 'auto') return type;
    if (!message) return 'info';
    const lower = String(message).toLowerCase();
    if (
      lower.includes('thành công') ||
      lower.includes('đã lưu') ||
      lower.includes('hoàn tất')
    ) {
      return 'success';
    }
    if (
      lower.includes('lỗi') ||
      lower.includes('thất bại') ||
      lower.includes('không thể')
    ) {
      return 'error';
    }
    if (lower.includes('cảnh báo') || lower.includes('chú ý')) {
      return 'warning';
    }
    return 'info';
  })();

  const triggerClose = useCallback(() => {
    setIsExiting(true);
  }, []);

  // Đếm ngược thời gian hiển thị (mặc định 2 giây)
  useEffect(() => {
    if (isExiting || isPaused) return;

    startTimeRef.current = Date.now();
    const timer = setTimeout(() => {
      triggerClose();
    }, remainingTimeRef.current);

    return () => {
      clearTimeout(timer);
    };
  }, [isExiting, isPaused, triggerClose]);

  // Khi bắt đầu animation thoát (220ms), gọi onClose sau khi kết thúc animation
  useEffect(() => {
    if (!isExiting) return;
    const exitTimer = setTimeout(() => {
      if (onClose) onClose();
    }, 220);

    return () => {
      clearTimeout(exitTimer);
    };
  }, [isExiting, onClose]);

  // Tạm dừng khi rê chuột vào toast
  const handleMouseEnter = () => {
    if (isExiting) return;
    const elapsed = Date.now() - startTimeRef.current;
    remainingTimeRef.current = Math.max(0, remainingTimeRef.current - elapsed);
    setIsPaused(true);
  };

  // Tiếp tục đếm ngược khi rời chuột khỏi toast
  const handleMouseLeave = () => {
    if (isExiting || !isPaused) return;
    setIsPaused(false);
  };

  const renderIcon = () => {
    switch (resolvedType) {
      case 'success':
        return <CheckCircle2 size={17} className="user-toast-icon" />;
      case 'error':
        return <AlertCircle size={17} className="user-toast-icon" />;
      case 'warning':
        return <AlertCircle size={17} className="user-toast-icon" />;
      case 'info':
      default:
        return <Sparkles size={17} className="user-toast-icon" />;
    }
  };

  return (
    <div
      className={`user-toast-wrapper ${isExiting ? 'exit' : 'enter'}`}
      role="status"
      aria-live="polite"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className={`user-toast-container type-${resolvedType}`}>
        {/* Biểu tượng trạng thái */}
        <div className="user-toast-icon-wrap" aria-hidden="true">
          {renderIcon()}
        </div>

        {/* Nội dung thông báo */}
        <div className="user-toast-content">
          <span className="user-toast-message">{message}</span>
        </div>

        {/* Nút đóng nhanh */}
        <button
          type="button"
          className="user-toast-close"
          onClick={triggerClose}
          aria-label="Đóng thông báo"
          title="Đóng thông báo"
        >
          <X size={15} />
        </button>

        {/* Thanh chạy tiến trình thời gian còn lại (2s) */}
        <div className="user-toast-progress-track">
          <div
            className={`user-toast-progress-bar type-${resolvedType} ${isPaused ? 'paused' : ''}`}
            style={{ animationDuration: `${duration}ms` }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * UserToast: Component hiển thị thông báo góc dưới phải (Bottom Right)
 * Tự động biến mất sau 2s kèm thanh tiến trình thời gian mượt mà
 */
export default function UserToast({
  message,
  type = 'auto',
  duration = 2000,
  onClose,
}) {
  if (!message) return null;

  return (
    <ToastItem
      key={typeof message === 'string' ? message : 'user-toast-item'}
      message={message}
      type={type}
      duration={duration}
      onClose={onClose}
    />
  );
}
