import { useEffect } from 'react';
import { ExternalLink, Check, X } from 'lucide-react';
import './css/FacebookSetupModal.css';

export default function FacebookSetupModal({
  isOpen,
  onClose,
}) {
  // Đóng bằng phím ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="facebook-setup-root" role="dialog" aria-modal="true">
      <div className="facebook-setup-backdrop" onClick={onClose} />

      <div className="facebook-setup-card">
        <button
          type="button"
          className="facebook-setup-close-btn"
          onClick={onClose}
          aria-label="Đóng"
        >
          <X size={18} />
        </button>

        <div className="facebook-setup-header">
          <div className="facebook-setup-icon-wrap">
            <i className="fa-brands fa-facebook-f facebook-setup-fb-icon" aria-hidden="true"></i>
          </div>
          <h3 className="facebook-setup-title">Cấu hình Đăng nhập Facebook</h3>
          <p className="facebook-setup-desc">
            Để đăng nhập bằng tài khoản Facebook, bạn cần tạo <strong>Facebook App ID</strong> từ Meta for Developers và dán vào file <code>.env</code>.
          </p>
        </div>

        <div className="facebook-setup-steps">
          <div className="facebook-setup-step-item">
            <span className="facebook-step-num">1</span>
            <div className="facebook-step-content">
              <span>Truy cập </span>
              <a
                href="https://developers.facebook.com/apps/"
                target="_blank"
                rel="noreferrer"
                className="facebook-setup-link"
              >
                Meta for Developers &rarr; My Apps <ExternalLink size={12} />
              </a>
            </div>
          </div>

          <div className="facebook-setup-step-item">
            <span className="facebook-step-num">2</span>
            <div className="facebook-step-content">
              <span>Tạo ứng dụng mới và thêm sản phẩm <strong>Facebook Login</strong> (Đăng nhập bằng Facebook cho Web), cấu hình <code>http://localhost:5173/</code> vào mục <em>Valid OAuth Redirect URIs</em>.</span>
            </div>
          </div>

          <div className="facebook-setup-step-item">
            <span className="facebook-step-num">3</span>
            <div className="facebook-setup-content">
              <span>Sao chép <strong>App ID</strong> (ID ứng dụng) và dán vào file <code>.env</code>:</span>
              <pre className="facebook-setup-code">VITE_FACEBOOK_APP_ID=your-facebook-app-id</pre>
            </div>
          </div>
        </div>

        <div className="facebook-setup-actions">
          <button
            type="button"
            className="facebook-setup-btn-close"
            onClick={onClose}
          >
            <Check size={16} />
            <span>Đã hiểu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
