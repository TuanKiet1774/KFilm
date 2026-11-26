import { useState, useEffect } from 'react';
import {
  Mail,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { authService } from '../services';
import { validateEmail, validateNewPassword, validateConfirmPassword } from '../utils/validators';
import './css/ForgotPasswordModal.css';

export default function ForgotPasswordModal({
  isOpen,
  onClose,
  initialEmail = '',
  onSuccess,
}) {
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password, 4: Success
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [countdown, setCountdown] = useState(0);

  const [prevOpen, setPrevOpen] = useState(false);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setEmail(initialEmail || '');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setError('');
      setNotice('');
      setStep(1);
    }
  }

  // Bộ đếm ngược gửi lại OTP
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Đóng modal bằng ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Bước 1: Gửi mã OTP
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setNotice('');

    const trimmedEmail = email.trim();
    const emailErr = validateEmail(trimmedEmail);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    try {
      setLoading(true);
      await authService.forgotPassword(trimmedEmail);
      setStep(2);
      setCountdown(60);
      setNotice(`Mã OTP đã được gửi đến email ${trimmedEmail}. Vui lòng kiểm tra hộp thư.`);
    } catch (err) {
      setError(err.message || 'Không thể gửi mã OTP. Vui lòng thử lại!');
    } finally {
      setLoading(false);
    }
  };

  // Gửi lại mã OTP
  const handleResendOtp = async () => {
    if (countdown > 0 || loading) return;
    setError('');
    setNotice('');

    try {
      setLoading(true);
      await authService.forgotPassword(email.trim());
      setCountdown(60);
      setNotice('Đã gửi lại mã OTP mới. Vui lòng kiểm tra hộp thư.');
    } catch (err) {
      setError(err.message || 'Không thể gửi lại mã OTP. Vui lòng thử lại!');
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Xác thực mã OTP
  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setNotice('');

    const trimmedOtp = otp.trim();
    if (!trimmedOtp || trimmedOtp.length !== 6) {
      setError('Vui lòng nhập đầy đủ mã OTP gồm 6 chữ số');
      return;
    }

    try {
      setLoading(true);
      await authService.verifyOtp({ email: email.trim(), otp: trimmedOtp });
      setStep(3);
      setNotice('Mã OTP hợp lệ! Hãy thiết lập mật khẩu mới cho tài khoản của bạn.');
    } catch (err) {
      setError(err.message || 'Mã OTP không chính xác hoặc đã hết hạn.');
    } finally {
      setLoading(false);
    }
  };

  // Bước 3: Đặt lại mật khẩu mới
  const handleResetPassword = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setNotice('');

    const passErr = validateNewPassword(newPassword);
    if (passErr) {
      setError(passErr);
      return;
    }

    const confirmErr = validateConfirmPassword(confirmPassword, newPassword);
    if (confirmErr) {
      setError(confirmErr);
      return;
    }

    try {
      setLoading(true);
      await authService.resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      setStep(4);
    } catch (err) {
      setError(err.message || 'Không thể đặt lại mật khẩu. Vui lòng thử lại!');
    } finally {
      setLoading(false);
    }
  };

  // Bước 4: Hoàn tất -> Đăng nhập
  const handleComplete = () => {
    onClose();
    if (onSuccess) {
      onSuccess(email.trim());
    }
  };

  return (
    <div className="forgot-modal-root" role="dialog" aria-modal="true">
      <div className="forgot-modal-backdrop" onClick={onClose} />

      <div className="forgot-modal-card">
        <button
          type="button"
          className="forgot-modal-close"
          onClick={onClose}
          aria-label="Đóng"
        >
          <X size={18} />
        </button>

        {/* TIÊU ĐỀ THEO TỪNG BƯỚC */}
        <div className="forgot-modal-header">
          <div className="forgot-modal-icon-wrap">
            {step === 1 && <KeyRound size={26} className="forgot-icon" />}
            {step === 2 && <ShieldCheck size={26} className="forgot-icon" />}
            {step === 3 && <Lock size={26} className="forgot-icon" />}
            {step === 4 && <CheckCircle2 size={32} className="forgot-icon success" />}
          </div>

          <h3 className="forgot-modal-title">
            {step === 1 && 'Quên Mật Khẩu?'}
            {step === 2 && 'Xác Thực Mã OTP'}
            {step === 3 && 'Đặt Lại Mật Khẩu Mới'}
            {step === 4 && 'Thành Công!'}
          </h3>
        </div>

        {/* THÔNG BÁO THÀNH CÔNG / THÔNG TIN */}
        {notice && step !== 4 && (
          <div className="forgot-alert forgot-alert-info">
            <CheckCircle2 size={16} />
            <span>{notice}</span>
          </div>
        )}

        {/* THÔNG BÁO LỖI */}
        {error && (
          <div className="forgot-alert forgot-alert-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* BƯỚC 1: NHẬP EMAIL */}
        {step === 1 && (
          <form className="forgot-form" onSubmit={handleSendOtp} noValidate>
            <div className="forgot-field">
              <label htmlFor="forgot-email" className="forgot-label">
                Email tài khoản
              </label>
              <div className="forgot-input-wrap">
                <Mail size={17} className="forgot-input-icon" />
                <input
                  id="forgot-email"
                  type="email"
                  className="forgot-input"
                  placeholder="Nhập địa chỉ email đăng ký"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  autoFocus
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="forgot-btn-primary"
              disabled={loading || !email.trim()}
            >
              {loading ? (
                <>
                  <span className="forgot-spinner" />
                  <span>Đang gửi mã...</span>
                </>
              ) : (
                <span>Gửi Mã Xác Thực (OTP)</span>
              )}
            </button>
          </form>
        )}

        {/* BƯỚC 2: NHẬP MÃ OTP */}
        {step === 2 && (
          <form className="forgot-form" onSubmit={handleVerifyOtp} noValidate>
            <div className="forgot-field">
              <label htmlFor="forgot-otp" className="forgot-label">
                Mã OTP (6 chữ số)
              </label>
              <div className="forgot-input-wrap">
                <ShieldCheck size={17} className="forgot-input-icon" />
                <input
                  id="forgot-otp"
                  type="text"
                  maxLength={6}
                  className="forgot-input otp-code-input"
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setOtp(val);
                    if (error) setError('');
                  }}
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="forgot-resend-row">
              {countdown > 0 ? (
                <span className="forgot-countdown-text">
                  Gửi lại mã sau <strong>{countdown}s</strong>
                </span>
              ) : (
                <button
                  type="button"
                  className="forgot-resend-btn"
                  onClick={handleResendOtp}
                  disabled={loading}
                >
                  <RefreshCw size={13} />
                  <span>Gửi lại mã OTP</span>
                </button>
              )}
            </div>

            <button
              type="submit"
              className="forgot-btn-primary"
              disabled={loading || otp.trim().length !== 6}
            >
              {loading ? (
                <>
                  <span className="forgot-spinner" />
                  <span>Đang xác thực...</span>
                </>
              ) : (
                <span>Xác Nhận Mã OTP</span>
              )}
            </button>

            <button
              type="button"
              className="forgot-btn-back"
              onClick={() => {
                setStep(1);
                setError('');
                setNotice('');
              }}
            >
              <ArrowLeft size={14} />
              <span>Đổi địa chỉ email khác</span>
            </button>
          </form>
        )}

        {/* BƯỚC 3: NHẬP MẬT KHẨU MỚI */}
        {step === 3 && (
          <form className="forgot-form" onSubmit={handleResetPassword} noValidate>
            <div className="forgot-field">
              <label htmlFor="forgot-new-pass" className="forgot-label">
                Mật khẩu mới
              </label>
              <div className="forgot-input-wrap">
                <Lock size={17} className="forgot-input-icon" />
                <input
                  id="forgot-new-pass"
                  type={showPassword ? 'text' : 'password'}
                  className="forgot-input has-toggle"
                  placeholder="Tối thiểu 6 ký tự"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (error) setError('');
                  }}
                  autoFocus
                  required
                />
                <button
                  type="button"
                  className="forgot-toggle-pass"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Ẩn/hiện mật khẩu"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="forgot-field">
              <label htmlFor="forgot-confirm-pass" className="forgot-label">
                Xác nhận mật khẩu mới
              </label>
              <div className="forgot-input-wrap">
                <Lock size={17} className="forgot-input-icon" />
                <input
                  id="forgot-confirm-pass"
                  type={showConfirm ? 'text' : 'password'}
                  className="forgot-input has-toggle"
                  placeholder="Nhập lại mật khẩu mới"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError('');
                  }}
                  required
                />
                <button
                  type="button"
                  className="forgot-toggle-pass"
                  onClick={() => setShowConfirm((p) => !p)}
                  aria-label="Ẩn/hiện mật khẩu"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="forgot-btn-primary"
              disabled={loading || !newPassword || !confirmPassword}
            >
              {loading ? (
                <>
                  <span className="forgot-spinner" />
                  <span>Đang cập nhật...</span>
                </>
              ) : (
                <span>Lưu Mật Khẩu Mới</span>
              )}
            </button>
          </form>
        )}

        {/* BƯỚC 4: THÀNH CÔNG */}
        {step === 4 && (
          <div className="forgot-success-body">
            <p className="forgot-success-desc">
              Mật khẩu mới của bạn đã được áp dụng. Tất cả các phiên đăng nhập cũ đã được bảo vệ. Hãy đăng nhập lại để tiếp tục xem phim!
            </p>

            <button
              type="button"
              className="forgot-btn-primary"
              onClick={handleComplete}
            >
              <Sparkles size={16} />
              <span>Đăng Nhập Ngay</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
