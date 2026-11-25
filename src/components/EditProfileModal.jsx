import { useState, useEffect, useMemo, useRef } from 'react';
import { User, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { userService } from '../services';
import { updateStoredUser } from '../utils/auth';
import './EditProfileModal.css';

// Import ảnh đại diện từ thư mục assets/Avatar
import chiikawaZootopia1 from '../assets/Avatar/Chiikawa x Zootopia (1).jpg';
import chiikawaZootopia2 from '../assets/Avatar/Chiikawa x Zootopia (2).jpg';
import doraemon1 from '../assets/Avatar/Doreamon (1).jpg';
import doraemon2 from '../assets/Avatar/Doreamon (2).jpg';
import hattoriHeiji from '../assets/Avatar/HattoriHeji.jpg';
import kaitoKid from '../assets/Avatar/KaitoKid.jpg';
import kudoShinichi from '../assets/Avatar/KudoShinichi.jpg';
import ranMori from '../assets/Avatar/RanMori.jpg';
import toyamaKazuha from '../assets/Avatar/ToyamaKazuha.jpg';

const PRESET_AVATARS = [
  {
    name: 'Kudo Shinichi',
    url: kudoShinichi,
  },
  {
    name: 'Ran Mori',
    url: ranMori,
  },
  {
    name: 'Kaito Kid',
    url: kaitoKid,
  },
  {
    name: 'Hattori Heiji',
    url: hattoriHeiji,
  },
  {
    name: 'Toyama Kazuha',
    url: toyamaKazuha,
  },
  {
    name: 'Doraemon 1',
    url: doraemon1,
  },
  {
    name: 'Doraemon 2',
    url: doraemon2,
  },
  {
    name: 'Chiikawa Judy',
    url: chiikawaZootopia1,
  },
  {
    name: 'Chiikawa Nick',
    url: chiikawaZootopia2,
  },
];

const ALL_AVATARS = [
  {
    name: 'Mặc định',
    url: '',
  },
  ...PRESET_AVATARS,
];

// 11 slots relative offsets quanh tâm [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]
const OFFSETS = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

export default function EditProfileModal({
  isOpen,
  onClose,
  currentUser,
  onProfileUpdated,
  onShowToast,
}) {
  const [fullName, setFullName] = useState(() => currentUser?.fullName || '');
  const [selectedIndex, setSelectedIndex] = useState(() => {
    if (!currentUser?.avatarUrl) return 0;
    const idx = ALL_AVATARS.findIndex((p) => p.url === currentUser?.avatarUrl);
    return idx >= 0 ? idx : 0;
  });
  const [avatarUrl, setAvatarUrl] = useState(() => currentUser?.avatarUrl || '');
  const [dragX, setDragX] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [stepWidth, setStepWidth] = useState(88);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Refs điều khiển Animation & Drag
  const isTransitioningRef = useRef(false);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const hasMovedRef = useRef(false);

  // Chữ cái đầu hiển thị khi không có ảnh avatar
  const userInitials = useMemo(() => {
    const name = fullName || currentUser?.fullName || currentUser?.email || 'K';
    return name.trim().charAt(0).toUpperCase();
  }, [fullName, currentUser]);

  // Điều chỉnh stepWidth theo độ rộng màn hình
  useEffect(() => {
    const handleResize = () => {
      setStepWidth(window.innerWidth <= 350 ? 74 : 88);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Tiến tới avatar tiếp theo trong vòng lặp liên tục
  const handleNext = () => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    setIsAnimating(true);
    const step = window.innerWidth <= 350 ? 74 : 88;
    setDragX(-step);

    setTimeout(() => {
      setIsAnimating(false);
      setDragX(0);
      setSelectedIndex((prev) => {
        const next = (prev + 1) % ALL_AVATARS.length;
        setAvatarUrl(ALL_AVATARS[next].url);
        return next;
      });
      isTransitioningRef.current = false;
    }, 280);
  };

  // Lùi về avatar trước đó trong vòng lặp liên tục
  const handlePrev = () => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    setIsAnimating(true);
    const step = window.innerWidth <= 350 ? 74 : 88;
    setDragX(step);

    setTimeout(() => {
      setIsAnimating(false);
      setDragX(0);
      setSelectedIndex((prev) => {
        const next = (prev - 1 + ALL_AVATARS.length) % ALL_AVATARS.length;
        setAvatarUrl(ALL_AVATARS[next].url);
        return next;
      });
      isTransitioningRef.current = false;
    }, 280);
  };

  // Chọn avatar khi click trực tiếp vào một item trong dãy
  const handleItemClick = (k) => {
    if (isTransitioningRef.current || k === 0) return;
    isTransitioningRef.current = true;
    setIsAnimating(true);
    const step = window.innerWidth <= 350 ? 74 : 88;
    setDragX(-k * step);

    setTimeout(() => {
      setIsAnimating(false);
      setDragX(0);
      setSelectedIndex((prev) => {
        const next =
          ((prev + k) % ALL_AVATARS.length + ALL_AVATARS.length) % ALL_AVATARS.length;
        setAvatarUrl(ALL_AVATARS[next].url);
        return next;
      });
      isTransitioningRef.current = false;
    }, 280);
  };

  // Kéo chuột hoặc vuốt cảm ứng trên Slider
  const handleDragStart = (clientX) => {
    if (isTransitioningRef.current) return;
    isDraggingRef.current = true;
    hasMovedRef.current = false;
    startXRef.current = clientX;
    setIsAnimating(false);
  };

  const handleDragMove = (clientX) => {
    if (!isDraggingRef.current) return;
    const dx = clientX - startXRef.current;
    if (Math.abs(dx) > 4) {
      hasMovedRef.current = true;
    }
    setDragX(dx);
  };

  const handleDragEnd = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const step = window.innerWidth <= 350 ? 74 : 88;
    const threshold = step * 0.35;

    if (dragX < -threshold) {
      handleNext();
    } else if (dragX > threshold) {
      handlePrev();
    } else {
      setIsAnimating(true);
      setDragX(0);
      setTimeout(() => {
        setIsAnimating(false);
      }, 200);
    }
  };

  const handleWheel = (e) => {
    if (isTransitioningRef.current) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (delta > 25) {
      handleNext();
    } else if (delta < -25) {
      handlePrev();
    }
  };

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

      <div className="profile-modal-card">
        {/* Tiêu đề phía trên, nằm bên trái modal */}
        <div className="edit-profile-top-header">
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

        <form onSubmit={handleSubmit} className="profile-modal-form">
          {/* 1. Slide chọn ảnh đại diện dạng Carousel */}
          <div className="profile-carousel-section">
            {/* Slider container với con trỏ tam giác tại vị trí tâm */}
            <div
              className="profile-carousel-wrapper"
              onMouseDown={(e) => handleDragStart(e.pageX)}
              onMouseMove={(e) => handleDragMove(e.pageX)}
              onMouseUp={handleDragEnd}
              onMouseLeave={handleDragEnd}
              onTouchStart={(e) => handleDragStart(e.touches[0].pageX)}
              onTouchMove={(e) => handleDragMove(e.touches[0].pageX)}
              onTouchEnd={handleDragEnd}
              onWheel={handleWheel}
            >
              {/* Nút lùi về trước (luôn hoạt động, quay vòng liên tục) */}
              <button
                type="button"
                className="profile-carousel-arrow left"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handlePrev();
                }}
                title="Avatar trước"
                aria-label="Avatar trước"
              >
                <ChevronLeft size={16} />
              </button>

              {/* Hình tam giác chỉ thị vị trí avatar được chọn */}
              <div className="profile-carousel-indicator-triangle" aria-hidden="true" />

              {/* Dãy ảnh avatar vòng tròn vô tận bằng Transform relative offsets */}
              <div className="profile-carousel-stage">
                {OFFSETS.map((k) => {
                  const avatarIndex =
                    ((selectedIndex + k) % ALL_AVATARS.length + ALL_AVATARS.length) %
                    ALL_AVATARS.length;
                  const item = ALL_AVATARS[avatarIndex];
                  const isSelected = k === 0;

                  return (
                    <button
                      key={`slot-${k}-${item.name}`}
                      type="button"
                      className={`profile-carousel-item ${isSelected ? 'is-selected' : ''}`}
                      style={{
                        transform: `translate3d(calc(-50% + ${k * stepWidth + dragX}px), -50%, 0)`,
                        transition: isAnimating
                          ? 'transform 0.28s cubic-bezier(0.2, 0.9, 0.3, 1)'
                          : 'none',
                        zIndex: isSelected ? 8 : 4 - Math.abs(k),
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!hasMovedRef.current) {
                          handleItemClick(k);
                        }
                      }}
                      title={item.name}
                      aria-label={item.name}
                    >
                      <div className="profile-carousel-thumb">
                        {item.url ? (
                          <img
                            src={item.url}
                            alt={item.name}
                            className="profile-carousel-img"
                            loading="lazy"
                            draggable="false"
                          />
                        ) : (
                          <div className="profile-carousel-fallback">
                            <span>{userInitials}</span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Nút tiến tới tiếp theo (luôn hoạt động, quay vòng liên tục) */}
              <button
                type="button"
                className="profile-carousel-arrow right"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleNext();
                }}
                title="Avatar tiếp theo"
                aria-label="Avatar tiếp theo"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* 2. Họ và tên */}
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
                autoFocus
              />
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
