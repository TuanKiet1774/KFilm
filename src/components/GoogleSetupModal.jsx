import { useEffect } from 'react';
import { ExternalLink, Check, X } from 'lucide-react';
import './css/GoogleSetupModal.css';

export default function GoogleSetupModal({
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
    <div className="google-setup-root" role="dialog" aria-modal="true">
      <div className="google-setup-backdrop" onClick={onClose} />

      <div className="google-setup-card">
        <button
          type="button"
          className="google-setup-close-btn"
          onClick={onClose}
          aria-label="Đóng"
        >
          <X size={18} />
        </button>

        <div className="google-setup-header">
          <div className="google-setup-icon-wrap">
            <i className="fa-brands fa-google google-setup-g-icon" aria-hidden="true"></i>
          </div>
          <h3 className="google-setup-title">Cấu hình Đăng nhập Google</h3>
          <p className="google-setup-desc">
            Để đăng nhập bằng tài khoản Google thật, bạn cần tạo <strong>Google Client ID</strong> miễn phí từ Google Cloud Console và dán vào file <code>.env</code>.
          </p>
        </div>

        <div className="google-setup-steps">
          <div className="google-setup-step-item">
            <span className="google-step-num">1</span>
            <div className="google-step-content">
              <span>Truy cập </span>
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noreferrer"
                className="google-setup-link"
              >
                Google Cloud Console &rarr; Credentials <ExternalLink size={12} />
              </a>
            </div>
          </div>

          <div className="google-setup-step-item">
            <span className="google-step-num">2</span>
            <div className="google-step-content">
              <span>Tạo <strong>OAuth 2.0 Client ID</strong> (Application Type: <em>Web application</em>), thêm <code>http://localhost:5173</code> vào mục <em>Authorized JavaScript origins</em>.</span>
            </div>
          </div>

          <div className="google-setup-step-item">
            <span className="google-step-num">3</span>
            <div className="google-step-content">
              <span>Sao chép <strong>Client ID</strong> và dán vào file <code>.env</code>:</span>
              <pre className="google-setup-code">VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com</pre>
            </div>
          </div>
        </div>

        <div className="google-setup-actions">
          <button
            type="button"
            className="google-setup-btn-close"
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
