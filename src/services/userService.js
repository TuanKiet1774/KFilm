import backendApi from './backendApi';

/**
 * Service quản lý thông tin tài khoản người dùng và phiên đăng nhập (/api/v1/users và /api/v1/auth)
 */
export const userService = {
  /**
   * Lấy thông tin tài khoản hiện tại từ Access Token
   */
  getProfile() {
    return backendApi.get('/api/v1/auth/me');
  },

  /**
   * Cập nhật thông tin tài khoản (Họ tên, avatarUrl)
   * @param {string} userId
   * @param {{ fullName?: string, avatarUrl?: string }} data
   */
  updateProfile(userId, data) {
    return backendApi.put(`/api/v1/users/${userId}`, data);
  },

  /**
   * Đổi mật khẩu tài khoản
   * @param {{ currentPassword: string, newPassword: string, confirmPassword: string }} data
   */
  changePassword(data) {
    return backendApi.post('/api/v1/auth/change-password', data);
  },

  /**
   * Lấy danh sách các phiên đăng nhập đang hoạt động của người dùng
   */
  getSessions() {
    return backendApi.get('/api/v1/auth/sessions');
  },

  /**
   * Thu hồi / đăng xuất một phiên đăng nhập cụ thể
   * @param {string} sessionId
   */
  revokeSession(sessionId) {
    return backendApi.delete(`/api/v1/auth/sessions/${sessionId}`);
  },

  /**
   * Đăng xuất khỏi tất cả các thiết bị
   */
  logoutAll() {
    return backendApi.post('/api/v1/auth/logout-all');
  },

  /**
   * [Dành cho Admin] Lấy toàn bộ danh sách người dùng trong hệ thống
   * @param {string} [q] - Từ khóa tìm kiếm (email, họ tên)
   */
  getAllUsers(q = '') {
    return backendApi.get('/api/v1/users', { params: q ? { q } : {} });
  },

  /**
   * [Dành cho Admin] Cập nhật thông tin tài khoản người dùng (Họ tên, avatarUrl, roles, isActive)
   * @param {string} userId
   * @param {{ fullName?: string, avatarUrl?: string, roles?: string[], isActive?: boolean }} data
   */
  updateUser(userId, data) {
    return backendApi.put(`/api/v1/users/${userId}`, data);
  },

  /**
   * [Dành cho Admin] Xóa người dùng theo ID
   * @param {string} userId
   */
  deleteUser(userId) {
    return backendApi.delete(`/api/v1/users/${userId}`);
  },
};

export default userService;
