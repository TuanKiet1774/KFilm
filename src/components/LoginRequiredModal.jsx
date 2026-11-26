import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Bookmark, LogIn } from 'lucide-react';
import './css/LoginRequiredModal.css';

function LoginRequiredModal({
  isOpen,
  onClose,
  title = 'Yêu Cầu Đăng Nhập',
  message,
  movieName,
}) {
  const navigate = useNavigate();
  const location = useLocation();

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

  const handleGoToLogin = () => {
    if (onClose) onClose();
    navigate('/dang-nhap', {
      state: { from: `${location.pathname}${location.search}` },
    });
  };

  return (
    <div
      className="login-prompt-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-prompt-title"
    >
      <div className="login-prompt-backdrop" onClick={onClose} />

      <div className="login-prompt-card">
        <div className="login-prompt-icon-wrap" aria-hidden="true">
          <Bookmark size={28} />
        </div>

        <h3 id="login-prompt-title" className="login-prompt-title">
          {title}
        </h3>

        <p className="login-prompt-desc">
          {message ? (
            message
          ) : movieName ? (
            <>
              Vui lòng đăng nhập tài khoản <strong>K-FILM</strong> để lưu{' '}
              <strong>&ldquo;{movieName}&rdquo;</strong> vào danh sách yêu thích và đồng bộ
              trên mọi thiết bị.
            </>
          ) : (
            <>
              Vui lòng đăng nhập tài khoản <strong>K-FILM</strong> để lưu phim vào danh sách
              yêu thích và đồng bộ trên mọi thiết bị.
            </>
          )}
        </p>

        <div className="login-prompt-actions">
          <button
            type="button"
            className="login-prompt-btn-primary"
            onClick={handleGoToLogin}
            autoFocus
          >
            <LogIn size={16} />
            <span>Đăng nhập</span>
          </button>

          <button
            type="button"
            className="login-prompt-btn-secondary"
            onClick={onClose}
          >
            <span>Huỷ</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginRequiredModal;
