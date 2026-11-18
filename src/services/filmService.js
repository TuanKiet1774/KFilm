import apiClient from './api';

export const filmService = {
  getNewUpdatedFilms(page = 1) {
    return apiClient.get('/danh-sach/phim-moi-cap-nhat', {
      params: { page },
    });
  },


  getFilmDetail(slug) {
    return apiClient.get(`/phim/${slug}`);
  },

  getSingleFilms(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/phim-le', {
      params: { page, limit },
    });
  },

  getSeriesFilms(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/phim-bo', {
      params: { page, limit },
    });
  },

  getCartoons(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/hoat-hinh', {
      params: { page, limit },
    });
  },

  getNewFilms(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/phim-moi-cap-nhat', {
      params: { page, limit },
    });
  },

  getShortFilms(page = 1, limit = 24) {
    return apiClient.get('/v1/api/the-loai/phim-ngan', {
      params: { page, limit },
    });
  },

  getTvShows(page = 1, limit = 24) {
    return apiClient.get('/v1/api/danh-sach/tv-shows', {
      params: { page, limit },
    });
  },

  getCategories() {
    return apiClient.get('/v1/api/the-loai');
  },

  getFilmsByCategory(categorySlug, page = 1, limit = 24) {
    return apiClient.get(`/v1/api/the-loai/${categorySlug}`, {
      params: { page, limit },
    });
  },

  getCountries() {
    return apiClient.get('/v1/api/quoc-gia');
  },

  getFilmsByCountry(countrySlug, page = 1, limit = 24) {
    return apiClient.get(`/v1/api/quoc-gia/${countrySlug}`, {
      params: { page, limit },
    });
  },

  searchFilms(keyword, page = 1, limit = 25) {
    return apiClient.get('/v1/api/tim-kiem', {
      params: { keyword, page, limit },
    });
  },
};

export default filmService;
