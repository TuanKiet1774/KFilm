import { useState, useEffect, useMemo } from 'react';
import { User, Mail, Globe, X, Check, Loader2, Sparkles, Shield } from 'lucide-react';
import { userService } from '../services';
import { updateStoredUser } from '../utils/auth';
import { PRESET_AVATARS } from '../utils/avatars';
import './css/EditProfileModal.css';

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

  // Chữ cái đầu hiển thị khi không có ảnh avatar
  const userInitials = useMemo(() => {
    const name = fullName.trim() || currentUser?.fullName || currentUser?.email || 'K';
    return name.trim().charAt(0).toUpperCase();
  }, [fullName, currentUser]);

  const isAdmin = Boolean(
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'ROLE_ADMIN' ||
    currentUser?.roles?.includes('ADMIN') ||
    currentUser?.roles?.includes('ROLE_ADMIN')
  );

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
        avatarUrl: avatarUrl ? avatarUrl.trim() : '',
      };

      const userId = currentUser?.id || currentUser?._id;
      const updatedUser = await userService.updateProfile(userId, updateData);
      const mergedUser = {
        ...currentUser,
        ...(updatedUser && typeof updatedUser === 'object' ? updatedUser : {}),
        fullName: updateData.fullName,
        avatarUrl: updateData.avatarUrl,
      };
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

      <div className="profile-modal-card edit-profile-card">
        {/* Nút đóng X góc trên bên phải */}
        <button
          type="button"
          className="profile-modal-close-btn"
          onClick={onClose}
          disabled={isSaving}
          title="Đóng (ESC)"
          aria-label="Đóng"
        >
          <X size={16} />
        </button>

        {/* Tiêu đề & Giới thiệu */}
        <div className="edit-profile-header">
          <h3 id="edit-profile-title" className="edit-profile-title">
            Chỉnh Sửa Thông Tin
          </h3>
        </div>

        {/* Thông báo lỗi (nếu có) */}
        {errorMsg && (
          <div className="profile-modal-error-banner" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Card xem trước hồ sơ thời gian thực (Live Profile Preview Hero) */}
        <div className="edit-profile-preview-card">
          <div className="edit-preview-avatar-box">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName || 'Avatar'}
                className="edit-preview-avatar-img"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (e.currentTarget.nextElementSibling) {
                    e.currentTarget.nextElementSibling.style.display = 'flex';
                  }
                }}
              />
            ) : null}
            <div
              className="edit-preview-avatar-fallback"
              style={{ display: avatarUrl ? 'none' : 'flex' }}
            >
              <span>{userInitials}</span>
            </div>
            <div className="edit-preview-status-dot" title="Đang trực tuyến" />
          </div>

          <div className="edit-preview-info">
            <span className="edit-preview-name">
              {fullName.trim() || currentUser?.fullName || 'Người dùng K-FILM'}
            </span>
            <span className="edit-preview-email">
              <Mail size={12} />
              <span>{currentUser?.email || 'Chưa cập nhật email'}</span>
            </span>

            <div className="edit-preview-badges">
              <span className={`edit-badge-pill provider ${(currentUser?.provider || 'LOCAL').toLowerCase()}`}>
                <Globe size={11} />
                <span>
                  {currentUser?.provider === 'GOOGLE'
                    ? 'Google'
                    : currentUser?.provider === 'FACEBOOK'
                    ? 'Facebook'
                    : 'Tài khoản K-Film'}
                </span>
              </span>

              <span className={`edit-badge-pill role ${isAdmin ? 'admin' : 'member'}`}>
                {isAdmin ? <Shield size={11} /> : <User size={11} />}
                <span>{isAdmin ? 'Quản trị viên' : 'Thành viên'}</span>
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="profile-modal-form">
          {/* 1. Họ và tên người dùng */}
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
                placeholder="Nhập họ và tên của bạn..."
                disabled={isSaving}
                maxLength={50}
                required
                autoFocus
              />
            </div>
          </div>

          {/* 2. Đường dẫn ảnh đại diện (Avatar URL) */}
          <div className="profile-modal-field">
            <div className="profile-modal-label-row">
              <label htmlFor="edit-avatarUrl" className="profile-modal-label">
                URL Ảnh
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  className="edit-clear-link-btn"
                  onClick={() => setAvatarUrl('')}
                  title="Xóa link ảnh để dùng chữ cái mặc định"
                >
                  <X size={12} />
                  <span>Ảnh mặc định</span>
                </button>
              )}
            </div>
            <div className="profile-modal-input-wrap">
              <Globe size={16} className="profile-input-icon" />
              <input
                id="edit-avatarUrl"
                type="text"
                className="profile-modal-input"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Dán link ảnh (https://...) hoặc chọn ảnh mẫu bên dưới..."
                disabled={isSaving}
                autoComplete="off"
                spellCheck="false"
              />
            </div>
          </div>

          {/* 3. Bộ sưu tập ảnh mẫu có sẵn */}
          <div className="edit-preset-section">
            <div className="edit-preset-header">
              <span>Chọn ảnh mẫu:</span>
            </div>

            <div className="edit-preset-grid">
              {/* Nút avatar Mặc định (chữ cái) */}
              <button
                type="button"
                className={`edit-preset-item ${!avatarUrl ? 'is-active' : ''}`}
                onClick={() => setAvatarUrl('')}
                title="Mặc định: Dùng chữ cái viết tắt"
              >
                <div className="edit-preset-thumb fallback">
                  <span>{userInitials}</span>
                </div>
                {!avatarUrl && (
                  <span className="edit-preset-check" aria-hidden="true">
                    <Check size={11} strokeWidth={3} />
                  </span>
                )}
              </button>

              {/* Danh sách các avatar mẫu trong PRESET_AVATARS */}
              {PRESET_AVATARS.map((preset, idx) => {
                const isSelected = avatarUrl === preset.url;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`edit-preset-item ${isSelected ? 'is-active' : ''}`}
                    onClick={() => setAvatarUrl(preset.url)}
                    title={preset.name}
                  >
                    <img
                      src={preset.url}
                      alt={preset.name}
                      className="edit-preset-img"
                      loading="lazy"
                    />
                    {isSelected && (
                      <span className="edit-preset-check" aria-hidden="true">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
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
                <span>Lưu thay đổi</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
