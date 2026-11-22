import { useState, useEffect } from 'react';
import { KeyRound, X, Check, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { userService } from '../services';
import './EditProfileModal.css';

export default function ChangePasswordModal({
  isOpen,
  onClose,
  onShowToast,
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Khóa cuộn trang và lắng nghe phím ESC
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, isSubmitting]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!currentPassword) {
      setErrorMsg('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }

    if (!newPassword) {
      setErrorMsg('Vui lòng nhập mật khẩu mới.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMsg('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsSubmitting(true);
    try {
      await userService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (onShowToast) {
        onShowToast('Đổi mật khẩu thành công!', 'success');
      }

      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại!');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="profile-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
    >
      <div
        className="profile-modal-backdrop"
        onClick={isSubmitting ? undefined : onClose}
      />

      <div className="profile-modal-card">
        {/* Nút đóng modal góc phải */}
        <button
          type="button"
          className="profile-modal-close-btn"
          onClick={onClose}
          disabled={isSubmitting}
          title="Đóng"
        >
          <X size={18} />
        </button>

        {/* Header Modal */}
        <div className="profile-modal-header">
          <div className="profile-modal-icon-wrap key-icon">
            <KeyRound size={24} />
          </div>
          <h3 id="change-password-title" className="profile-modal-title">
            Đổi Mật Khẩu
          </h3>
          <p className="profile-modal-desc">
            Tạo mật khẩu mới mạnh mẽ gồm tối thiểu 6 ký tự để bảo vệ tài khoản của bạn.
          </p>
        </div>

        {/* Thông báo lỗi */}
        {errorMsg && (
          <div className="profile-modal-error-banner" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="profile-modal-form">
          {/* 1. Mật khẩu hiện tại */}
          <div className="profile-modal-field">
            <label htmlFor="current-password" className="profile-modal-label">
              Mật khẩu hiện tại <span className="required-star">*</span>
            </label>
            <div className="profile-modal-input-wrap">
              <Lock size={16} className="profile-input-icon" />
              <input
                id="current-password"
                type={showCurrent ? 'text' : 'password'}
                className="profile-modal-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu đang dùng"
                disabled={isSubmitting}
                required
              />
              <button
                type="button"
                className="profile-input-toggle-btn"
                onClick={() => setShowCurrent((prev) => !prev)}
                title={showCurrent ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                aria-label={showCurrent ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
              >
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* 2. Mật khẩu mới */}
          <div className="profile-modal-field">
            <label htmlFor="new-password" className="profile-modal-label">
              Mật khẩu mới <span className="required-star">*</span>
            </label>
            <div className="profile-modal-input-wrap">
              <Lock size={16} className="profile-input-icon" />
              <input
                id="new-password"
                type={showNew ? 'text' : 'password'}
                className="profile-modal-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                disabled={isSubmitting}
                minLength={6}
                required
              />
              <button
                type="button"
                className="profile-input-toggle-btn"
                onClick={() => setShowNew((prev) => !prev)}
                title={showNew ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                aria-label={showNew ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
              >
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* 3. Xác nhận mật khẩu mới */}
          <div className="profile-modal-field">
            <label htmlFor="confirm-password" className="profile-modal-label">
              Xác nhận mật khẩu mới <span className="required-star">*</span>
            </label>
            <div className="profile-modal-input-wrap">
              <Lock size={16} className="profile-input-icon" />
              <input
                id="confirm-password"
                type={showConfirm ? 'text' : 'password'}
                className="profile-modal-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                disabled={isSubmitting}
                minLength={6}
                required
              />
              <button
                type="button"
                className="profile-input-toggle-btn"
                onClick={() => setShowConfirm((prev) => !prev)}
                title={showConfirm ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                aria-label={showConfirm ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Nút hành động */}
          <div className="profile-modal-actions">
            <button
              type="button"
              className="profile-modal-btn-cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Hủy
            </button>

            <button
              type="submit"
              className="profile-modal-btn-save"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="profile-spinner-icon" />
                  <span>Đang cập nhật...</span>
                </>
              ) : (
                <>
                  <Check size={16} />
                  <span>Cập nhật mật khẩu</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
