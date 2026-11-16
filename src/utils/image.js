import { DEFAULT_CDN_IMAGE } from './constants';

/**
 * Lấy đường dẫn ảnh hoàn chỉnh từ dữ liệu API phimapi.com
 * @param {string} path - Đường dẫn ảnh từ API (có thể là URL tuyệt đối hoặc đường dẫn tương đối)
 * @param {string} [cdnDomain] - Tên miền CDN nếu ảnh dùng đường dẫn tương đối
 * @returns {string} Đường dẫn ảnh hoàn chỉnh
 */
export function getImageUrl(path, cdnDomain = DEFAULT_CDN_IMAGE) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  const cleanDomain = cdnDomain.replace(/\/$/, '');
  return `${cleanDomain}/${cleanPath}`;
}
