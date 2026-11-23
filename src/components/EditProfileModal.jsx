import { useState, useEffect } from 'react';
import { User, X, Check, Image, Mail, Sparkles, Loader2 } from 'lucide-react';
import { userService } from '../services';
import { updateStoredUser } from '../utils/auth';
import './EditProfileModal.css';

const PRESET_AVATARS = [
  {
    name: 'Cyber Hero',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'Neon Samurai',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'Space Explorer',
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'Mystic Detective',
    url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'Anime Phantom',
    url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=256&q=80',
  },
  {
    name: 'Movie Master',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80',
  },
];

export default function EditProfileModal({
  isOpen,
  onClose,
  currentUser,
  onProfileUpdated,
  onShowToast,
}) {
  const [fullName, setFullName] = useState(() => currentUser?.fullName || '');
  const [avatarUrl, setAvatarUrl] = useState(() => currentUser?.avatarUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Khóa cuộn trang và lắng nghe phím ESC
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose && !isSaving) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, isSaving]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Họ và tên không được để trống.');
      return;
    }

    setIsSaving(true);
    try {
      const updateData = {
        fullName: fullName.trim(),
        avatarUrl: avatarUrl.trim(),
      };

      const userId = currentUser?.id || currentUser?._id;
      const updatedUser = await userService.updateProfile(userId, updateData);
      const mergedUser = { ...currentUser, ...updatedUser };
      updateStoredUser(mergedUser);

      if (onProfileUpdated) {
        onProfileUpdated(mergedUser);
      }

      if (onShowToast) {
        onShowToast('Cập nhật thông tin tài khoản thành công!', 'success');
      }

      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Không thể cập nhật thông tin. Vui lòng thử lại!');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="profile-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
    >
      <div
        className="profile-modal-backdrop"
        onClick={isSaving ? undefined : onClose}
      />

      <div className="profile-modal-card">
        {/* Nút đóng modal góc phải */}
        <button
          type="button"
          className="profile-modal-close-btn"
          onClick={onClose}
          disabled={isSaving}
          title="Đóng"
        >
          <X size={18} />
        </button>

        {/* Header Modal */}
        <div className="profile-modal-header">
          <div className="profile-modal-icon-wrap user-icon">
            <User size={24} />
          </div>
          <h3 id="edit-profile-title" className="profile-modal-title">
            Chỉnh Sửa Thông Tin
          </h3>
          <p className="profile-modal-desc">
            Cập nhật họ tên và ảnh đại diện hiển thị của bạn trên nền tảng K-FILM.
          </p>
        </div>

        {/* Thông báo lỗi (nếu có) */}
        {errorMsg && (
          <div className="profile-modal-error-banner" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="profile-modal-form">
          {/* 1. Họ và tên */}
          <div className="profile-modal-field">
            <label htmlFor="edit-fullName" className="profile-modal-label">
              Họ và tên <span className="required-star">*</span>
            </label>
            <div className="profile-modal-input-wrap">
              <User size={16} className="profile-input-icon" />
              <input
                id="edit-fullName"
                type="text"
                className="profile-modal-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nhập họ và tên của bạn"
                disabled={isSaving}
                maxLength={50}
                required
              />
            </div>
          </div>

          {/* 2. Địa chỉ email (Cố định) */}
          <div className="profile-modal-field">
            <div className="profile-modal-label-row">
              <label htmlFor="edit-email" className="profile-modal-label">
                Địa chỉ Email
              </label>
              <span className="profile-readonly-badge">Cố định</span>
            </div>
            <div className="profile-modal-input-wrap is-disabled">
              <Mail size={16} className="profile-input-icon" />
              <input
                id="edit-email"
                type="email"
                className="profile-modal-input disabled"
                value={currentUser?.email || ''}
                readOnly
                disabled
              />
            </div>
            <span className="profile-field-hint">
              Email liên kết với bảo mật tài khoản và không thể tự ý sửa đổi.
            </span>
          </div>

          {/* 3. Avatar URL tùy chỉnh */}
          <div className="profile-modal-field">
            <label htmlFor="edit-avatar" className="profile-modal-label">
              Đường dẫn ảnh đại diện (Avatar URL)
            </label>
            <div className="profile-modal-input-wrap">
              <Image size={16} className="profile-input-icon" />
              <input
                id="edit-avatar"
                type="url"
                className="profile-modal-input"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/my-avatar.jpg"
                disabled={isSaving}
              />
            </div>
          </div>

          {/* 4. Chọn nhanh avatar preset K-FILM */}
          <div className="profile-preset-section">
            <span className="profile-preset-title">
              <Sparkles size={14} />
              <span>Hoặc chọn nhanh avatar phong cách K-FILM:</span>
            </span>

            <div className="profile-preset-grid">
              {PRESET_AVATARS.map((preset) => {
                const isSelected = avatarUrl === preset.url;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    className={`profile-preset-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => setAvatarUrl(preset.url)}
                    title={preset.name}
                  >
                    <div className="profile-preset-thumb-wrap">
                      <img
                        src={preset.url}
                        alt={preset.name}
                        className="profile-preset-img"
                      />
                      {isSelected && (
                        <div className="profile-preset-check">
                          <Check size={12} strokeWidth={3} />
                        </div>
                      )}
                    </div>
                    <span className="profile-preset-name">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nút hành động */}
          <div className="profile-modal-actions">
            <button
              type="button"
              className="profile-modal-btn-cancel"
              onClick={onClose}
              disabled={isSaving}
            >
              Hủy
            </button>

            <button
              type="submit"
              className="profile-modal-btn-save"
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 size={16} className="profile-spinner-icon" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Check size={16} />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
