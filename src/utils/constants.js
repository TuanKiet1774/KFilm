export const API_BASE_URL = import.meta.env.VITE_API_FILM;
export const DEFAULT_CDN_IMAGE = import.meta.env.VITE_CDN_IMAGE;
export const BACKEND_API_URL = import.meta.env.VITE_API_BE;

export const FILM_TYPES = [
  { id: 'phim-moi-cap-nhat', name: 'Phim Mới Cập Nhật', path: '/danh-sach/phim-moi-cap-nhat' },
  { id: 'phim-le', name: 'Phim Lẻ', path: '/v1/api/danh-sach/phim-le' },
  { id: 'phim-bo', name: 'Phim Bộ', path: '/v1/api/danh-sach/phim-bo' },
  { id: 'hoat-hinh', name: 'Hoạt Hình', path: '/v1/api/danh-sach/hoat-hinh' },
  { id: 'tv-shows', name: 'TV Shows', path: '/v1/api/danh-sach/tv-shows' },
];
