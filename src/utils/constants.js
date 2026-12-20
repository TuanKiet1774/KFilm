export const API_BASE_URL = import.meta.env.VITE_API_FILM;
export const DEFAULT_CDN_IMAGE = import.meta.env.VITE_CDN_IMAGE;
export const BACKEND_API_URL = import.meta.env.VITE_API_BE;
export const TMDB_WEB_URL = (import.meta.env.VITE_TMDB_URL || 'https://www.themoviedb.org').replace(/\/+$/, '');
export const TMDB_API_URL = (import.meta.env.VITE_TMDB_API_URL || 'https://api.themoviedb.org/3').replace(/\/+$/, '');
export const TMDB_IMAGE_URL = (import.meta.env.VITE_TMDB_IMAGE_URL || 'https://image.tmdb.org/t/p').replace(/\/+$/, '');

export const DEFAULT_GENRES = [
  { name: 'Hành Động', slug: 'hanh-dong' },
  { name: 'Tình Cảm', slug: 'tinh-cam' },
  { name: 'Hài Hước', slug: 'hai-huoc' },
  { name: 'Cổ Trang', slug: 'co-trang' },
  { name: 'Tâm Lý', slug: 'tam-ly' },
  { name: 'Kinh Dị', slug: 'kinh-di' },
  { name: 'Hoạt Hình', slug: 'hoat-hinh' },
  { name: 'Viễn Tưởng', slug: 'vien-tuong' },
  { name: 'Phiêu Lưu', slug: 'phieu-luu' },
  { name: 'Võ Thuật', slug: 'vo-thuat' },
  { name: 'Hình Sự', slug: 'hinh-su' },
  { name: 'Chiến Tranh', slug: 'chien-tranh' },
];

export const DEFAULT_COUNTRIES = [
  { name: 'Trung Quốc', slug: 'trung-quoc' },
  { name: 'Hàn Quốc', slug: 'han-quoc' },
  { name: 'Nhật Bản', slug: 'nhat-ban' },
  { name: 'Âu Mỹ', slug: 'au-my' },
  { name: 'Thái Lan', slug: 'thai-lan' },
  { name: 'Đài Loan', slug: 'dai-loan' },
  { name: 'Hồng Kông', slug: 'hong-kong' },
  { name: 'Ấn Độ', slug: 'an-do' },
  { name: 'Việt Nam', slug: 'viet-nam' },
  { name: 'Anh', slug: 'anh' },
  { name: 'Pháp', slug: 'phap' },
  { name: 'Đức', slug: 'duc' },
];
