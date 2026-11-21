/**
 * K-FILM: Các hàm kiểm tra và xác thực dữ liệu đầu vào (Validation)
 */

/**
 * Kiểm tra định dạng Họ và tên
 * - Không được để trống
 * - Có ít nhất 2 ký tự
 * - Không được chứa số
 * - Không được chứa ký tự đặc biệt (chỉ chứa chữ cái tiếng Việt/tiếng Anh và khoảng trắng)
 */
export function validateFullName(name) {
  if (!name || !name.trim()) {
    return 'Họ và tên không được để trống.';
  }

  const trimmed = name.trim();

  if (trimmed.length < 2) {
    return 'Họ và tên phải có ít nhất 2 ký tự.';
  }

  if (/\d/.test(trimmed)) {
    return 'Họ và tên không được chứa số.';
  }

  // Kiểm tra ký tự đặc biệt
  const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(trimmed);
  if (hasSpecialChar) {
    return 'Họ và tên không được chứa ký tự đặc biệt.';
  }

  // Regex kiểm tra chỉ chứa chữ cái tiếng Việt/tiếng Anh và khoảng trắng
  const validNameRegex =
    /^[A-Za-zÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúýĂăĐđĨĩŨũƠơƯưẠ-ỹ\s]+$/;
  if (!validNameRegex.test(trimmed)) {
    return 'Họ và tên chỉ được chứa chữ cái và khoảng trắng.';
  }

  return '';
}

/**
 * Kiểm tra định dạng Email
 * - Không được để trống
 * - Đúng định dạng email tiêu chuẩn
 */
export function validateEmail(email) {
  if (!email || !email.trim()) {
    return 'Email không được để trống.';
  }

  const trimmed = email.trim();
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return 'Email không đúng định dạng (vd: user@example.com).';
  }

  return '';
}

/**
 * Kiểm tra mật khẩu cho tài khoản mới (Đăng ký)
 * - Không được để trống
 * - Có ít nhất 6 ký tự
 * - Có ít nhất 1 chữ in hoa (A-Z)
 * - Có ít nhất 1 chữ số (0-9)
 * - Có ít nhất 1 ký tự đặc biệt (!@#$%...)
 */
export function validateNewPassword(password) {
  if (!password) {
    return 'Mật khẩu không được để trống.';
  }

  if (password.length < 6) {
    return 'Mật khẩu phải có ít nhất 6 ký tự.';
  }

  if (!/[A-Z]/.test(password)) {
    return 'Mật khẩu phải có ít nhất 1 chữ cái in hoa (A-Z).';
  }

  if (!/\d/.test(password)) {
    return 'Mật khẩu phải có ít nhất 1 chữ số (0-9).';
  }

  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password)) {
    return 'Mật khẩu phải có ít nhất 1 ký tự đặc biệt (!@#$%...).';
  }

  return '';
}

/**
 * Kiểm tra mật khẩu khi Đăng nhập
 * (Cho phép tài khoản cũ không bắt buộc các điều kiện phức tạp của tài khoản mới)
 * - Không được để trống
 * - Có ít nhất 6 ký tự
 */
export function validateLoginPassword(password) {
  if (!password) {
    return 'Mật khẩu không được để trống.';
  }

  if (password.length < 6) {
    return 'Mật khẩu phải có ít nhất 6 ký tự.';
  }

  return '';
}

/**
 * Kiểm tra mật khẩu xác nhận
 * - Không được để trống
 * - Tuân thủ định dạng mật khẩu mới
 * - Khớp hoàn toàn với ô mật khẩu
 */
export function validateConfirmPassword(confirmPassword, password) {
  if (!confirmPassword) {
    return 'Vui lòng nhập lại mật khẩu.';
  }

  const formatError = validateNewPassword(confirmPassword);
  if (formatError) {
    return formatError;
  }

  if (confirmPassword !== password) {
    return 'Mật khẩu xác nhận không trùng khớp.';
  }

  return '';
}
