import backendApi from './backendApi';
import { getCurrentUser } from '../utils/auth';

/**
 * Service gọi các API xác thực từ KFilm Backend (/api/v1/auth)
 */
export const authService = {
  /**
   * Đăng nhập bằng email và mật khẩu
   * @param {{ email: string, password: string }} credentials
   * @returns {Promise<{ accessToken: string, refreshToken: string, tokenType: string, expiresIn: number, refreshExpiresIn: number, sessionId: string, user: object }>}
   */
  login({ email, password }) {
    return backendApi.post('/api/v1/auth/login', { email, password });
  },

  /**
   * Đăng nhập / đăng ký tài khoản qua Google OAuth
   * @param {{ providerId: string, email: string, fullName?: string, avatarUrl?: string }} payload
   */
  loginGoogle(payload) {
    return backendApi.post('/api/v1/auth/google', payload);
  },

  /**
   * Đăng nhập / đăng ký tài khoản qua Facebook OAuth
   * @param {{ providerId: string, email: string, fullName?: string, avatarUrl?: string }} payload
   */
  loginFacebook(payload) {
    return backendApi.post('/api/v1/auth/facebook', payload);
  },

  /**
   * Đăng ký tài khoản mới
   * @param {{ email: string, password: string, fullName: string }} payload
   */
  register({ email, password, fullName }) {
    return backendApi.post('/api/v1/auth/register', { email, password, fullName });
  },

  /**
   * Làm mới Access Token từ Refresh Token
   * @param {string} refreshToken
   */
  refreshToken(refreshToken) {
    return backendApi.post('/api/v1/auth/refresh', { refreshToken });
  },

  /**
   * Đăng xuất khỏi phiên hiện tại
   * @param {string | null} refreshToken
   */
  logout(refreshToken) {
    return backendApi.post(
      '/api/v1/auth/logout',
      refreshToken ? { refreshToken } : {}
    );
  },

  /**
   * Đăng xuất khỏi tất cả các thiết bị
   */
  logoutAll() {
    return backendApi.post('/api/v1/auth/logout-all');
  },

  /**
   * Yêu cầu gửi mã OTP đặt lại mật khẩu qua email
   * @param {string} email
   */
  forgotPassword(email) {
    return backendApi.post('/api/v1/auth/forgot-password', { email });
  },

  /**
   * Xác thực mã OTP 6 số
   * @param {{ email: string, otp: string }} payload
   */
  verifyOtp({ email, otp }) {
    return backendApi.post('/api/v1/auth/verify-otp', { email, otp });
  },

  /**
   * Đặt lại mật khẩu mới bằng mã OTP
   * @param {{ email: string, otp: string, newPassword: string }} payload
   */
  resetPassword({ email, otp, newPassword }) {
    return backendApi.post('/api/v1/auth/reset-password', { email, otp, newPassword });
  },

  /**
   * Lấy thông tin người dùng hiện tại từ Access Token
   */
  getMe() {
    return backendApi.get('/api/v1/auth/me');
  },

  /**
   * Lấy thông tin người dùng hiện tại đang lưu trong storage
   */
  getCurrentUser() {
    return getCurrentUser();
  },
};

export default authService;
