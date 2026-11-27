import { useEffect } from 'react';
import './css/LogoutConfirmModal.css';

/**
 * Modal hỏi xác nhận khi người dùng muốn thoát khỏi trang Quản trị viên để về Trang chủ
 *
 * @param {object} props
 * @param {boolean} props.isOpen - Trạng thái hiển thị modal
 * @param {() => void} props.onClose - Đóng modal khi bấm Ở lại / nền mờ / ESC
 * @param {() => void} props.onConfirm - Xác nhận trở về trang chủ
 * @param {string} [props.userName] - Tên người dùng hiển thị (tùy chọn)
 */
export default function ExitAdminConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  userName,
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
      className="logout-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-admin-modal-title"
    >
      {/* Nền tối mờ */}
      <div
        className="logout-modal-backdrop"
        onClick={onClose}
      />

      {/* Hộp thoại xác nhận */}
      <div className="logout-modal-card">
        {/* Vòng tròn icon nổi bật */}
        <div className="logout-modal-icon-wrap" aria-hidden="true">
          <i className="fa-solid fa-house" style={{ fontSize: '24px' }}></i>
        </div>

        {/* Tiêu đề */}
        <h3 id="exit-admin-modal-title" className="logout-modal-title">
          Rời Khỏi Trang Quản Trị?
        </h3>

        {/* Nội dung mô tả */}
        <p className="logout-modal-desc">
          {userName ? (
            <>
              Xin chào <strong>{userName}</strong>, bạn có chắc chắn muốn thoát khỏi chế độ quản trị viên không?
            </>
          ) : (
            <>
              Bạn có chắc chắn muốn thoát khỏi chế độ quản trị viên và quay về <strong>Trang chủ K-Film</strong> không?
            </>
          )}
        </p>

        {/* Nút thao tác */}
        <div className="logout-modal-actions">
          {/* Nút xác nhận về trang chủ */}
          <button
            type="button"
            className="logout-modal-btn-confirm"
            onClick={onConfirm}
            autoFocus
          >
            <i className="fa-solid fa-house" style={{ fontSize: '14px' }}></i>
            <span>Xác nhận</span>
          </button>

          {/* Nút hủy bỏ / ở lại */}
          <button
            type="button"
            className="logout-modal-btn-cancel"
            onClick={onClose}
          >
            <span>Huỷ</span>
          </button>
        </div>
      </div>
    </div>
  );
}
