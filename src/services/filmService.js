import apiClient from './api';

/**
 * Service quản lý các yêu cầu API từ phimapi.com
 */
export const filmService = {
  /**
   * Lấy danh sách phim mới cập nhật
   * @param {number} page - Trang hiện tại (mặc định: 1)
   * @returns {Promise<any>}
   */
  getNewUpdatedFilms(page = 1) {
    return apiClient.get('/danh-sach/phim-moi-cap-nhat', {
      params: { page },
    });
  },

  /**
   * Lấy thông tin chi tiết phim và danh sách tập phim theo slug
   * @param {string} slug - Slug định danh của phim (vd: 'yeu-mot-ke-ngoc')
   * @returns {Promise<any>}
   */
  getFilmDetail(slug) {
    return apiClient.get(`/phim/${slug}`);
  },

  /**
   * Lấy danh sách phim lẻ
   * @param {number} page - Trang hiện tại
   * @param {number} limit - Số lượng mỗi trang (mặc định: 24)
   * @returns {Promise<any>}
   */
  getSingleFilms(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/phim-le', {
      params: { page, limit },
    });
  },

  /**
   * Lấy danh sách phim bộ
   * @param {number} page - Trang hiện tại
   * @param {number} limit - Số lượng mỗi trang (mặc định: 24)
   * @returns {Promise<any>}
   */
  getSeriesFilms(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/phim-bo', {
      params: { page, limit },
    });
  },

  /**
   * Lấy danh sách phim hoạt hình
   * @param {number} page - Trang hiện tại
   * @param {number} limit - Số lượng mỗi trang (mặc định: 24)
   * @returns {Promise<any>}
   */
  getCartoons(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/hoat-hinh', {
      params: { page, limit },
    });
  },

  /**
   * Lấy danh sách phim mới cập nhật (v1 API có phân trang & limit)
   * @param {number} page - Trang hiện tại
   * @param {number} limit - Số lượng mỗi trang (mặc định: 24)
   * @returns {Promise<any>}
   */
  getNewFilms(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/phim-moi-cap-nhat', {
      params: { page, limit },
    });
  },

  /**
   * Lấy danh sách phim ngắn
   * @param {number} page - Trang hiện tại
   * @param {number} limit - Số lượng mỗi trang (mặc định: 24)
   * @returns {Promise<any>}
   */
  getShortFilms(page = 1, limit = 24) {
    return apiClient.get('/v1/api/the-loai/phim-ngan', {
      params: { page, limit },
    });
  },

  /**
   * Lấy danh sách TV Shows
   * @param {number} page - Trang hiện tại
   * @param {number} limit - Số lượng mỗi trang (mặc định: 24)
   * @returns {Promise<any>}
   */
  getTvShows(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/tv-shows', {
      params: { page, limit },
    });
  },

  /**
   * Lấy danh mục tất cả thể loại
   * @returns {Promise<any>}
   */
  getCategories() {
    return apiClient.get('/v1/api/the-loai');
  },

  /**
   * Lấy danh sách phim theo thể loại
   * @param {string} categorySlug - Slug thể loại (vd: 'hanh-dong')
   * @param {number} page - Trang hiện tại
   * @param {number} limit - Số lượng mỗi trang
   * @returns {Promise<any>}
   */
  getFilmsByCategory(categorySlug, page = 1, limit = 24) {
    return apiClient.get(`/v1/api/the-loai/${categorySlug}`, {
      params: { page, limit },
    });
  },

  /**
   * Lấy danh sách tất cả quốc gia
   * @returns {Promise<any>}
   */
  getCountries() {
    return apiClient.get('/v1/api/quoc-gia');
  },

  /**
   * Lấy danh sách phim theo quốc gia
   * @param {string} countrySlug - Slug quốc gia (vd: 'han-quoc', 'trung-quoc')
   * @param {number} page - Trang hiện tại
   * @param {number} limit - Số lượng mỗi trang
   * @returns {Promise<any>}
   */
  getFilmsByCountry(countrySlug, page = 1, limit = 24) {
    return apiClient.get(`/v1/api/quoc-gia/${countrySlug}`, {
      params: { page, limit },
    });
  },

  /**
   * Tìm kiếm phim theo từ khóa
   * @param {string} keyword - Từ khóa tìm kiếm
   * @param {number} page - Trang hiện tại
   * @param {number} limit - Số lượng kết quả mỗi trang
   * @returns {Promise<any>}
   */
  searchFilms(keyword, page = 1, limit = 25) {
    return apiClient.get('/v1/api/tim-kiem', {
      params: { keyword, page, limit },
    });
  },
};

export default filmService;
