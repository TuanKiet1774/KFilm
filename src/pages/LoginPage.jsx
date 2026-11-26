import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../services';
import { saveAuthSession, isUserLoggedIn } from '../utils/auth';
import { useSEO } from '../utils/seo';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  LogIn,
  CheckCircle2,
  Tv,
  Sparkles,
  BookmarkCheck,
  AlertCircle,
} from 'lucide-react';
import { LoginErrorModal, GoogleSetupModal, FacebookSetupModal, ForgotPasswordModal } from '../components';
import { signInWithGoogle } from '../utils/googleAuth';
import { signInWithFacebook } from '../utils/facebookAuth';
import { validateEmail, validateLoginPassword } from '../utils/validators';
import loginHeroImg from '../assets/Login.webp';
import logoNameImg from '../assets/LogoName.png';
import './css/LoginPage.css';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';
  const prefilledEmail = location.state?.prefilledEmail || '';
  const initialNotice = location.state?.notice || '';

  const [email, setEmail] = useState(prefilledEmail);

  useSEO({
    title: 'Đăng Nhập Tài Khoản',
    description: "Đăng nhập tài khoản K'Film để lưu danh sách phim yêu thích, tiếp tục xem lịch sử và nhận đề xuất phim dành riêng cho bạn.",
  });
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });

  const [formError, setFormError] = useState('');
  const [infoNotice, setInfoNotice] = useState(initialNotice);
  const [submitting, setSubmitting] = useState(false);
  const [showGoogleSetup, setShowGoogleSetup] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showFacebookSetup, setShowFacebookSetup] = useState(false);
  const [facebookLoading, setFacebookLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Kiểm tra tính hợp lệ của dữ liệu đầu vào
  const rawEmailError = validateEmail(email);
  const rawPasswordError = validateLoginPassword(password);
  const emailError = touched.email ? rawEmailError : '';
  const passwordError = touched.password ? rawPasswordError : '';

  // Nút đăng nhập chỉ cho phép nhấn khi đã nhập đầy đủ và không có lỗi
  const isFormValid =
    email.trim().length > 0 &&
    password.length > 0 &&
    !rawEmailError &&
    !rawPasswordError;

  // Nếu người dùng đã đăng nhập rồi thì tự động chuyển về trang trước đó / trang chủ
  useEffect(() => {
    if (isUserLoggedIn()) {
      navigate(redirectTo, { replace: true });
    }
  }, [navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setFormError('');
    setInfoNotice('');

    const trimmedEmail = email.trim();
    const emailErr = validateEmail(trimmedEmail);
    const passErr = validateLoginPassword(password);

    if (emailErr || passErr) {
      return;
    }

    setSubmitting(true);

    try {
      const authData = await authService.login({
        email: trimmedEmail,
        password,
      });

      saveAuthSession(authData, rememberMe);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFormError(err.message || 'Email hoặc mật khẩu không chính xác.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSocialLogin = async (provider) => {
    setFormError('');
    setInfoNotice('');

    if (provider === 'Google') {
      try {
        setGoogleLoading(true);
        await signInWithGoogle({ rememberMe });
        navigate(redirectTo, { replace: true });
      } catch (err) {
        if (err.code === 'MISSING_CLIENT_ID') {
          setShowGoogleSetup(true);
        } else if (err.message && err.message.includes('hủy đăng nhập')) {
          setInfoNotice('Đã hủy đăng nhập bằng Google.');
        } else {
          setFormError(err.message || 'Đăng nhập bằng Google thất bại. Vui lòng thử lại!');
        }
      } finally {
        setGoogleLoading(false);
      }
      return;
    }

    if (provider === 'Facebook') {
      try {
        setFacebookLoading(true);
        await signInWithFacebook({ rememberMe });
        navigate(redirectTo, { replace: true });
      } catch (err) {
        if (err.code === 'MISSING_APP_ID') {
          setShowFacebookSetup(true);
        } else if (err.message && err.message.includes('hủy đăng nhập')) {
          setInfoNotice('Đã hủy đăng nhập bằng Facebook.');
        } else {
          setFormError(err.message || 'Đăng nhập bằng Facebook thất bại. Vui lòng thử lại!');
        }
      } finally {
        setFacebookLoading(false);
      }
      return;
    }

    setInfoNotice(`Tính năng đăng nhập bằng ${provider} đang được hoàn thiện!`);
  };

  const handleForgotPassword = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    setFormError('');
    setShowForgotPassword(true);
  };

  return (
    <div className="login-page">
      {/* Lớp nền mờ đồng điệu với Login.png */}
      <div
        className="login-ambient-bg"
        style={{ backgroundImage: `url(${loginHeroImg})` }}
        aria-hidden="true"
      />
      <div className="login-ambient-overlay" aria-hidden="true" />

      <div className="login-shell">
        <div className="login-card">
          {/* CỘT TRÁI: TRƯNG BÀY ẢNH LOGIN.PNG */}
          <aside className="login-visual-panel">
            <img
              src={loginHeroImg}
              alt="KFilm - Xem phim đa thiết bị"
              className="login-hero-image"
            />
            <div className="login-visual-overlay" />

            {/* Khối nội dung giới thiệu phía dưới */}
            <div className="login-visual-bottom">
              <h2 className="login-visual-heading">
                Thế giới điện ảnh trong tầm tay bạn
              </h2>
              <p className="login-visual-subtext">
                Khám phá hàng nghìn bộ phim bộ, phim lẻ, hoạt hình chất lượng cao và đồng bộ
                trải nghiệm mượt mà trên mọi thiết bị.
              </p>

              <div className="login-feature-chips">
                <span className="login-feature-chip">
                  <Tv size={14} />
                  <span>Đa thiết bị</span>
                </span>
                <span className="login-feature-chip">
                  <Sparkles size={14} />
                  <span>Full HD</span>
                </span>
                <span className="login-feature-chip">
                  <BookmarkCheck size={14} />
                  <span>Lưu phim yêu thích</span>
                </span>
              </div>
            </div>
          </aside>

          {/* CỘT PHẢI: FORM ĐĂNG NHẬP SỬ DỤNG LOGONAME.PNG */}
          <section className="login-form-panel">
            <div className="login-form-topbar">
              <Link to="/" className="login-back-home">
                <ArrowLeft size={16} />
                <span>Trang chủ</span>
              </Link>
            </div>

            <div className="login-form-body">
              <div className="login-brand-header">
                <Link to="/" className="login-logoname-link" aria-label="K-FILM Trang chủ">
                  <img src={logoNameImg} alt="K-FILM" className="login-logoname-img" />
                </Link>
                <h1 className="login-heading">ĐĂNG NHẬP TÀI KHOẢN</h1>
              </div>

              {infoNotice && (
                <div className="login-alert login-alert-info" role="status">
                  <CheckCircle2 size={16} className="login-alert-icon" />
                  <span>{infoNotice}</span>
                </div>
              )}

              <form className="login-form" onSubmit={handleSubmit} noValidate>
                {/* Email */}
                <div className="login-field">
                  <label htmlFor="login-email" className="login-label">
                    Email
                  </label>
                  <div className={`login-input-wrap ${emailError ? 'is-invalid' : ''}`}>
                    <Mail size={17} className="login-input-icon" />
                    <input
                      id="login-email"
                      type="email"
                      className={`login-input ${emailError ? 'is-invalid' : ''}`}
                      placeholder="Nhập email đăng ký của bạn"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (formError) setFormError('');
                      }}
                      onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                      autoComplete="email"
                    />
                  </div>
                  {emailError && (
                    <div className="login-field-error" role="alert">
                      <AlertCircle size={13} />
                      <span>{emailError}</span>
                    </div>
                  )}
                </div>

                {/* Mật khẩu */}
                <div className="login-field">
                  <label htmlFor="login-password" className="login-label">
                    Mật khẩu
                  </label>
                  <div className={`login-input-wrap ${passwordError ? 'is-invalid' : ''}`}>
                    <Lock size={17} className="login-input-icon" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      className={`login-input has-toggle ${passwordError ? 'is-invalid' : ''}`}
                      placeholder="Nhập mật khẩu của bạn"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (formError) setFormError('');
                      }}
                      onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {passwordError && (
                    <div className="login-field-error" role="alert">
                      <AlertCircle size={13} />
                      <span>{passwordError}</span>
                    </div>
                  )}
                </div>

                {/* Ghi nhớ & Quên mật khẩu */}
                <div className="login-options-row">
                  <label className="login-remember">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Ghi nhớ đăng nhập</span>
                  </label>

                  <a
                    href="#forgot-password"
                    className="login-forgot-link"
                    onClick={handleForgotPassword}
                  >
                    Quên mật khẩu?
                  </a>
                </div>

                {/* Nút đăng nhập chính */}
                <button
                  type="submit"
                  className="login-submit-btn"
                  disabled={!isFormValid || submitting}
                >
                  {submitting ? (
                    <>
                      <span className="login-spinner" />
                      <span>Đang đăng nhập...</span>
                    </>
                  ) : (
                    <>
                      <LogIn size={18} />
                      <span>Đăng Nhập</span>
                    </>
                  )}
                </button>
              </form>

              {/* Hoặc đăng nhập mạng xã hội */}
              <div className="login-divider">
                <span>Hoặc đăng nhập với</span>
              </div>

              <div className="login-social-grid">
                <button
                  type="button"
                  className="login-social-btn"
                  onClick={() => handleSocialLogin('Google')}
                  disabled={submitting || googleLoading || facebookLoading}
                >
                  <i className="fa-brands fa-google login-social-icon google" aria-hidden="true"></i>
                  <span>{googleLoading ? 'Đang xử lý...' : 'Google'}</span>
                </button>

                <button
                  type="button"
                  className="login-social-btn"
                  onClick={() => handleSocialLogin('Facebook')}
                  disabled={submitting || googleLoading || facebookLoading}
                >
                  <i className="fa-brands fa-facebook-f login-social-icon facebook" aria-hidden="true"></i>
                  <span>{facebookLoading ? 'Đang xử lý...' : 'Facebook'}</span>
                </button>
              </div>

              {/* Liên kết đăng ký */}
              <p className="login-footer-text">
                Chưa có tài khoản K-FILM?{' '}
                <Link to="/dang-ky" className="login-register-link">
                  Đăng ký ngay
                </Link>
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Modal popup hiển thị lỗi khi đăng nhập thất bại hoặc sai mật khẩu/email */}
      <LoginErrorModal
        isOpen={Boolean(formError)}
        error={formError}
        onClose={() => setFormError('')}
        onForgotPassword={handleForgotPassword}
      />

      {/* Modal hướng dẫn cấu hình Google Client ID */}
      <GoogleSetupModal
        isOpen={showGoogleSetup}
        onClose={() => setShowGoogleSetup(false)}
      />

      {/* Modal hướng dẫn cấu hình Facebook App ID */}
      <FacebookSetupModal
        isOpen={showFacebookSetup}
        onClose={() => setShowFacebookSetup(false)}
      />

      {/* Modal khôi phục mật khẩu qua mã OTP gửi về Email */}
      <ForgotPasswordModal
        isOpen={showForgotPassword}
        onClose={() => setShowForgotPassword(false)}
        initialEmail={email}
        onSuccess={(updatedEmail) => {
          setEmail(updatedEmail);
          setPassword('');
          setInfoNotice('Đổi mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.');
        }}
      />
    </div>
  );
}

export default LoginPage;
