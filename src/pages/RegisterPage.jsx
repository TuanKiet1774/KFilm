import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../services';
import { isUserLoggedIn } from '../utils/auth';
import { useSEO } from '../utils/seo';
import {
  User,
  Mail,
  Lock,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowLeft,
  UserPlus,
  CheckCircle2,
  Tv,
  Sparkles,
  BookmarkCheck,
  AlertCircle,
} from 'lucide-react';
import { LoginErrorModal, RegisterSuccessModal, GoogleSetupModal, FacebookSetupModal } from '../components';
import { signInWithGoogle } from '../utils/googleAuth';
import { signInWithFacebook } from '../utils/facebookAuth';
import {
  validateFullName,
  validateEmail,
  validateNewPassword,
  validateConfirmPassword,
} from '../utils/validators';
import loginHeroImg from '../assets/Login.webp';
import logoNameImg from '../assets/LogoName.png';
import './css/LoginPage.css';
import './css/RegisterPage.css';

function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [fullName, setFullName] = useState('');

  useSEO({
    title: 'Đăng Ký Tài Khoản',
    description: "Đăng ký tài khoản thành viên K'Film miễn phí để trải nghiệm xem phim không giới hạn, đồng bộ lịch sử xem và cá nhân hóa trải nghiệm.",
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [touched, setTouched] = useState({
    fullName: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [duplicateEmails, setDuplicateEmails] = useState(new Set());

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formError, setFormError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showGoogleSetup, setShowGoogleSetup] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showFacebookSetup, setShowFacebookSetup] = useState(false);
  const [facebookLoading, setFacebookLoading] = useState(false);

  // Xác thực các ô dữ liệu
  const rawFullNameError = validateFullName(fullName);
  const hasNameIllegalChars =
    fullName.length > 0 &&
    (/\d/.test(fullName) ||
      /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(fullName));
  const fullNameError =
    touched.fullName || hasNameIllegalChars ? rawFullNameError : '';

  const rawEmailError = validateEmail(email);
  const isDuplicateEmail = duplicateEmails.has(email.trim().toLowerCase());
  const emailError = isDuplicateEmail
    ? 'Email này đã được sử dụng. Vui lòng chọn email khác.'
    : touched.email
      ? rawEmailError
      : '';

  const rawPasswordError = validateNewPassword(password);
  const passwordError = touched.password ? rawPasswordError : '';

  const rawConfirmPasswordError = validateConfirmPassword(
    confirmPassword,
    password
  );
  const confirmPasswordError = touched.confirmPassword
    ? rawConfirmPasswordError
    : '';

  // Form chỉ hợp lệ khi đã điền đầy đủ và không có bất kỳ lỗi nào
  const isFormValid =
    fullName.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length > 0 &&
    confirmPassword.length > 0 &&
    !rawFullNameError &&
    !rawEmailError &&
    !isDuplicateEmail &&
    !rawPasswordError &&
    !rawConfirmPasswordError;

  // Nếu người dùng đã đăng nhập thì tự động chuyển về trang trước hoặc trang chủ
  useEffect(() => {
    if (isUserLoggedIn()) {
      navigate(redirectTo, { replace: true });
    }
  }, [navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({
      fullName: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    setFormError('');
    setInfoNotice('');

    const trimmedFullName = fullName.trim();
    const trimmedEmail = email.trim();

    const nameErr = validateFullName(trimmedFullName);
    const emailErr = validateEmail(trimmedEmail);
    const passErr = validateNewPassword(password);
    const confirmErr = validateConfirmPassword(confirmPassword, password);

    if (
      nameErr ||
      emailErr ||
      passErr ||
      confirmErr ||
      duplicateEmails.has(trimmedEmail.toLowerCase())
    ) {
      return;
    }

    setSubmitting(true);

    try {
      await authService.register({
        fullName: trimmedFullName,
        email: trimmedEmail,
        password,
      });

      // Hiển thị modal thông báo thành công
      setShowSuccessModal(true);
    } catch (err) {
      const errMsg = err.message || '';
      if (
        errMsg.toLowerCase().includes('đã được sử dụng') ||
        errMsg.toLowerCase().includes('tồn tại') ||
        err.status === 409
      ) {
        setDuplicateEmails(
          (prev) => new Set([...prev, trimmedEmail.toLowerCase()])
        );
        setTouched((prev) => ({ ...prev, email: true }));
      } else {
        setFormError(
          errMsg || 'Đăng ký tài khoản không thành công. Vui lòng thử lại!'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuccessConfirm = () => {
    setShowSuccessModal(false);
    navigate('/dang-nhap', {
      state: {
        from: redirectTo,
        prefilledEmail: email.trim(),
        notice: 'Đăng ký tài khoản thành công! Vui lòng đăng nhập.',
      },
    });
  };

  const handleSuccessCancel = () => {
    setShowSuccessModal(false);
  };

  const handleSocialLogin = async (provider) => {
    setFormError('');
    setInfoNotice('');

    if (provider === 'Google') {
      try {
        setGoogleLoading(true);
        await signInWithGoogle({ rememberMe: true });
        navigate(redirectTo, { replace: true });
      } catch (err) {
        if (err.code === 'MISSING_CLIENT_ID') {
          setShowGoogleSetup(true);
        } else if (err.message && err.message.includes('hủy đăng nhập')) {
          setInfoNotice('Đã hủy đăng nhập / đăng ký bằng Google.');
        } else {
          setFormError(err.message || 'Đăng ký / đăng nhập bằng Google thất bại. Vui lòng thử lại!');
        }
      } finally {
        setGoogleLoading(false);
      }
      return;
    }

    if (provider === 'Facebook') {
      try {
        setFacebookLoading(true);
        await signInWithFacebook({ rememberMe: true });
        navigate(redirectTo, { replace: true });
      } catch (err) {
        if (err.code === 'MISSING_APP_ID') {
          setShowFacebookSetup(true);
        } else if (err.message && err.message.includes('hủy đăng nhập')) {
          setInfoNotice('Đã hủy đăng ký / đăng nhập bằng Facebook.');
        } else {
          setFormError(err.message || 'Đăng ký / đăng nhập bằng Facebook thất bại. Vui lòng thử lại!');
        }
      } finally {
        setFacebookLoading(false);
      }
      return;
    }

    setInfoNotice(`Tính năng đăng ký bằng ${provider} đang được hoàn thiện!`);
  };

  return (
    <div className="login-page register-page">
      {/* Lớp nền mờ đồng điệu với Login.png */}
      <div
        className="login-ambient-bg"
        style={{ backgroundImage: `url(${loginHeroImg})` }}
        aria-hidden="true"
      />
      <div className="login-ambient-overlay" aria-hidden="true" />

      <div className="login-shell">
        <div className="login-card">
          {/* CỘT TRÁI: VISUAL PANEL TƯƠNG TỰ LOGIN */}
          <aside className="login-visual-panel">
            <img
              src={loginHeroImg}
              alt="KFilm - Trải nghiệm điện ảnh đỉnh cao"
              className="login-hero-image"
            />
            <div className="login-visual-overlay" />

            <div className="login-visual-bottom">
              <h2 className="login-visual-heading">
                Gia nhập thế giới điện ảnh K-FILM
              </h2>
              <p className="login-visual-subtext">
                Tạo tài khoản miễn phí để lưu phim yêu thích, nhận gợi ý phim theo sở thích và tiếp tục xem dở trên mọi thiết bị.
              </p>

              <div className="login-feature-chips">
                <span className="login-feature-chip">
                  <Sparkles size={14} />
                  <span>Miễn phí 100%</span>
                </span>
                <span className="login-feature-chip">
                  <BookmarkCheck size={14} />
                  <span>Đồng bộ yêu thích</span>
                </span>
                <span className="login-feature-chip">
                  <Tv size={14} />
                  <span>Mọi thiết bị</span>
                </span>
              </div>
            </div>
          </aside>

          {/* CỘT PHẢI: FORM ĐĂNG KÝ */}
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
                <h1 className="login-heading">ĐĂNG KÝ TÀI KHOẢN</h1>
              </div>

              {infoNotice && (
                <div className="login-alert login-alert-info" role="status">
                  <CheckCircle2 size={16} className="login-alert-icon" />
                  <span>{infoNotice}</span>
                </div>
              )}

              <form className="login-form" onSubmit={handleSubmit} noValidate>
                {/* Họ và tên */}
                <div className="login-field">
                  <label htmlFor="register-fullname" className="login-label">
                    Họ và tên
                  </label>
                  <div className={`login-input-wrap ${fullNameError ? 'is-invalid' : ''}`}>
                    <User size={17} className="login-input-icon" />
                    <input
                      id="register-fullname"
                      type="text"
                      className={`login-input ${fullNameError ? 'is-invalid' : ''}`}
                      placeholder="Nhập tên tài khoản"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (formError) setFormError('');
                      }}
                      onBlur={() => setTouched((prev) => ({ ...prev, fullName: true }))}
                      autoComplete="name"
                    />
                  </div>
                  {fullNameError && (
                    <div className="login-field-error" role="alert">
                      <AlertCircle size={13} />
                      <span>{fullNameError}</span>
                    </div>
                  )}
                </div>

                {/* Email */}
                <div className="login-field">
                  <label htmlFor="register-email" className="login-label">
                    Email
                  </label>
                  <div className={`login-input-wrap ${emailError ? 'is-invalid' : ''}`}>
                    <Mail size={17} className="login-input-icon" />
                    <input
                      id="register-email"
                      type="email"
                      className={`login-input ${emailError ? 'is-invalid' : ''}`}
                      placeholder="Nhập email để đăng ký"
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
                  <label htmlFor="register-password" className="login-label">
                    Mật khẩu
                  </label>
                  <div className={`login-input-wrap ${passwordError ? 'is-invalid' : ''}`}>
                    <Lock size={17} className="login-input-icon" />
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      className={`login-input has-toggle ${passwordError ? 'is-invalid' : ''}`}
                      placeholder="Tối thiểu 6 ký tự (Hoa, số, ký tự đặc biệt)"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (formError) setFormError('');
                      }}
                      onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                      autoComplete="new-password"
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

                {/* Xác nhận mật khẩu */}
                <div className="login-field">
                  <label htmlFor="register-confirm-password" className="login-label">
                    Xác nhận mật khẩu
                  </label>
                  <div className={`login-input-wrap ${confirmPasswordError ? 'is-invalid' : ''}`}>
                    <ShieldCheck size={17} className="login-input-icon" />
                    <input
                      id="register-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      className={`login-input has-toggle ${confirmPasswordError ? 'is-invalid' : ''}`}
                      placeholder="Nhập lại mật khẩu"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (formError) setFormError('');
                      }}
                      onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {confirmPasswordError && (
                    <div className="login-field-error" role="alert">
                      <AlertCircle size={13} />
                      <span>{confirmPasswordError}</span>
                    </div>
                  )}
                </div>

                {/* Nút Đăng Ký */}
                <button
                  type="submit"
                  className="login-submit-btn"
                  disabled={!isFormValid || submitting}
                >
                  {submitting ? (
                    <>
                      <span className="login-spinner" />
                      <span>Đang tạo tài khoản...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus size={18} />
                      <span>Đăng Ký Tài Khoản</span>
                    </>
                  )}
                </button>
              </form>

              {/* Hoặc đăng ký qua mạng xã hội */}
              <div className="login-divider">
                <span>Hoặc đăng ký nhanh với</span>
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

              {/* Chuyển sang đăng nhập */}
              <p className="login-footer-text">
                Đã có tài khoản K-FILM?{' '}
                <Link to="/dang-nhap" className="login-register-link">
                  Đăng nhập ngay
                </Link>
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Modal báo lỗi đăng ký */}
      <LoginErrorModal
        isOpen={Boolean(formError)}
        error={formError}
        onClose={() => setFormError('')}
        title="Đăng ký không thành công"
      />

      {/* Modal thông báo đăng ký thành công */}
      <RegisterSuccessModal
        isOpen={showSuccessModal}
        onClose={handleSuccessCancel}
        onConfirm={handleSuccessConfirm}
        confirmText="Đăng nhập"
        cancelText="Huỷ"
        email={email}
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
    </div>
  );
}

export default RegisterPage;
