import { useEffect } from 'react';
import { CheckCircle2, LogIn } from 'lucide-react';
import './css/RegisterSuccessModal.css';

/**
 * Modal thông báo khi người dùng đăng ký tài khoản K-FILM thành công
 */
export default function RegisterSuccessModal({
  isOpen,
  onClose,
  onConfirm,
  confirmText = 'Đăng nhập',
  cancelText = 'Huỷ',
  email,
}) {
  // Khóa cuộn trang và lắng nghe phím ESC
  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="register-success-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-success-modal-title"
    >
      {/* Lớp nền tối mờ */}
      <div className="register-success-modal-backdrop" onClick={onClose} />

      {/* Thẻ Modal chính */}
      <div className="register-success-modal-card">
        {/* Vòng tròn Icon nổi bật ở trên */}
        <div className="register-success-icon-wrap" aria-hidden="true">
          <CheckCircle2 size={28} />
        </div>

        {/* Tiêu đề */}
        <h3 id="register-success-modal-title" className="register-success-modal-title">
          Đăng Ký Thành Công
        </h3>

        {/* Nội dung thông báo */}
        <p className="register-success-modal-desc">
          Chúc mừng bạn đã tạo tài khoản <strong>K-FILM</strong> thành công
          {email ? (
            <>
              {' '}với email <strong>{email}</strong>.
            </>
          ) : (
            '.'
          )}
        </p>

        {/* Các nút hành động */}
        <div className="register-success-modal-actions">
          {/* Nút xác nhận: Đăng nhập */}
          <button
            type="button"
            className="register-success-btn-primary"
            onClick={onConfirm}
            autoFocus
          >
            <LogIn size={16} />
            <span>{confirmText}</span>
          </button>

          {/* Nút Huỷ */}
          <button
            type="button"
            className="register-success-btn-secondary"
            onClick={onClose}
          >
            <span>{cancelText}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
