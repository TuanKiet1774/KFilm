import backendApi from './backendApi';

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
   * Lấy thông tin người dùng hiện tại từ Access Token
   */
  getMe() {
    return backendApi.get('/api/v1/auth/me');
  },
};

export default authService;
