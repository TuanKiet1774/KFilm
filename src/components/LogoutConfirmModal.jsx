import { useEffect } from 'react';
import { LogOut } from 'lucide-react';
import './css/LogoutConfirmModal.css';

/**
 * Modal hỏi xác nhận khi người dùng muốn đăng xuất tài khoản
 *
 * @param {object} props
 * @param {boolean} props.isOpen - Trạng thái hiển thị modal
 * @param {() => void} props.onClose - Đóng modal khi bấm Hủy / nền mờ / ESC
 * @param {() => void | Promise<void>} props.onConfirm - Xác nhận đăng xuất
 * @param {boolean} [props.isLoading=false] - Trạng thái đang xử lý đăng xuất
 * @param {string} [props.userName] - Tên người dùng hiển thị (tùy chọn)
 */
export default function LogoutConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  userName,
}) {
  // Khóa cuộn trang và lắng nghe phím ESC
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose && !isLoading) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, isLoading]);

  if (!isOpen) return null;

  return (
    <div
      className="logout-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
    >
      {/* Nền tối mờ */}
      <div
        className="logout-modal-backdrop"
        onClick={isLoading ? undefined : onClose}
      />

      {/* Hộp thoại xác nhận */}
      <div className="logout-modal-card">
        {/* Vòng tròn icon nổi bật */}
        <div className="logout-modal-icon-wrap" aria-hidden="true">
          <LogOut size={28} />
        </div>

        {/* Tiêu đề */}
        <h3 id="logout-modal-title" className="logout-modal-title">
          Xác Nhận Đăng Xuất
        </h3>

        {/* Nội dung mô tả */}
        <p className="logout-modal-desc">
          {userName ? (
            <>
              Bạn có chắc chắn muốn đăng xuất khỏi K-FILM?
            </>
          ) : (
            'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản K-FILM trên thiết bị này?'
          )}
        </p>

        {/* Nút thao tác */}
        <div className="logout-modal-actions">
          {/* Nút xác nhận đăng xuất */}
          <button
            type="button"
            className="logout-modal-btn-confirm"
            onClick={onConfirm}
            disabled={isLoading}
            autoFocus
          >
            {isLoading ? (
              <>
                <span className="logout-modal-spinner" />
                <span>Đang đăng xuất...</span>
              </>
            ) : (
              <>
                <LogOut size={16} />
                <span>Đăng xuất</span>
              </>
            )}
          </button>

          {/* Nút hủy bỏ / ở lại */}
          <button
            type="button"
            className="logout-modal-btn-cancel"
            onClick={onClose}
            disabled={isLoading}
          >
            <span>Huỷ</span>
          </button>
        </div>
      </div>
    </div>
  );
}
