import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../services';
import { saveAuthSession, isUserLoggedIn } from '../utils/auth';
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
} from 'lucide-react';
import { LoginErrorModal } from '../components';
import loginHeroImg from '../assets/Login.png';
import logoNameImg from '../assets/LogoName.png';
import './LoginPage.css';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [formError, setFormError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Nếu người dùng đã đăng nhập rồi thì tự động chuyển về trang trước đó / trang chủ
  useEffect(() => {
    if (isUserLoggedIn()) {
      navigate(redirectTo, { replace: true });
    }
  }, [navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setInfoNotice('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFormError('Email không được để trống.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setFormError('Email không đúng định dạng.');
      return;
    }

    if (!password) {
      setFormError('Mật khẩu không được để trống.');
      return;
    }

    if (password.length < 6) {
      setFormError('Mật khẩu phải có ít nhất 6 ký tự.');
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

  const handleSocialLogin = (provider) => {
    setFormError('');
    setInfoNotice(`Tính năng đăng nhập bằng ${provider} đang được hoàn thiện!`);
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    setFormError('');
    setInfoNotice('Tính năng khôi phục mật khẩu đang được phát triển. Vui lòng thử lại sau!');
  };

  const handleRegisterNotice = (e) => {
    e.preventDefault();
    setFormError('');
    setInfoNotice('Trang đăng ký tài khoản mới đang được hoàn thiện!');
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
                  <div className="login-input-wrap">
                    <Mail size={17} className="login-input-icon" />
                    <input
                      id="login-email"
                      type="email"
                      className="login-input"
                      placeholder="Nhập email đăng ký của bạn"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (formError) setFormError('');
                      }}
                      autoComplete="email"
                    />
                  </div>
                </div>

                {/* Mật khẩu */}
                <div className="login-field">
                  <label htmlFor="login-password" className="login-label">
                    Mật khẩu
                  </label>
                  <div className="login-input-wrap">
                    <Lock size={17} className="login-input-icon" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      className="login-input has-toggle"
                      placeholder="Nhập mật khẩu của bạn"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (formError) setFormError('');
                      }}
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
                  disabled={submitting}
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
                >
                  <i className="fa-brands fa-google login-social-icon google" aria-hidden="true"></i>
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  className="login-social-btn"
                  onClick={() => handleSocialLogin('Facebook')}
                >
                  <i className="fa-brands fa-facebook-f login-social-icon facebook" aria-hidden="true"></i>
                  <span>Facebook</span>
                </button>
              </div>

              {/* Liên kết đăng ký */}
              <p className="login-footer-text">
                Chưa có tài khoản K-FILM?{' '}
                <a
                  href="#register"
                  className="login-register-link"
                  onClick={handleRegisterNotice}
                >
                  Đăng ký ngay
                </a>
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
    </div>
  );
}

export default LoginPage;
