const FAVORITES_KEY = 'kfilm_favorites';
export const FAVORITES_CHANGE_EVENT = 'kfilm_favorites_change';

function dispatchFavoritesChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(FAVORITES_CHANGE_EVENT));
  }
}

/**
 * Service quản lý danh sách phim yêu thích (Favorites / Bookmarks)
 * Lưu trữ đồng bộ tại LocalStorage và phát sự kiện cập nhật tức thì
 */
export const favoriteService = {
  /**
   * Lấy toàn bộ danh sách phim yêu thích
   * @returns {Array} Danh sách các bộ phim đã lưu
   */
  getFavorites: () => {
    try {
      const data = localStorage.getItem(FAVORITES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.warn('Lỗi khi đọc danh sách phim yêu thích:', e);
      return [];
    }
  },

  /**
   * Thêm một bộ phim vào danh sách yêu thích
   * @param {Object} movie Thông tin phim
   */
  addFavorite: (movie) => {
    if (!movie || !movie.slug) return;
    try {
      const list = favoriteService.getFavorites();
      const exists = list.some((item) => item.slug === movie.slug);
      if (!exists) {
        const updated = [
          {
            slug: movie.slug,
            name: movie.name,
            origin_name: movie.origin_name,
            thumb_url: movie.thumb_url,
            poster_url: movie.poster_url,
            year: movie.year,
            addedAt: new Date().toISOString(),
          },
          ...list,
        ];
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
        dispatchFavoritesChange();
      }
    } catch (e) {
      console.warn('Lỗi khi thêm phim vào yêu thích:', e);
    }
  },

  /**
   * Xóa 1 bộ phim khỏi danh sách yêu thích theo slug
   * @param {string} slug Slug phim
   */
  removeFavorite: (slug) => {
    if (!slug) return;
    try {
      const list = favoriteService.getFavorites();
      const updated = list.filter((item) => item.slug !== slug);
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
      dispatchFavoritesChange();
    } catch (e) {
      console.warn('Lỗi khi xóa phim khỏi yêu thích:', e);
    }
  },

  /**
   * Xóa toàn bộ danh sách phim yêu thích
   */
  clearAllFavorites: () => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify([]));
      dispatchFavoritesChange();
    } catch (e) {
      console.warn('Lỗi khi xóa toàn bộ phim yêu thích:', e);
    }
  },

  /**
   * Kiểm tra một bộ phim đã được lưu vào yêu thích hay chưa
   * @param {string} slug Slug phim
   * @returns {boolean}
   */
  isFavorite: (slug) => {
    if (!slug) return false;
    const list = favoriteService.getFavorites();
    return list.some((item) => item.slug === slug);
  },

  /**
   * Chuyển đổi trạng thái yêu thích (thêm nếu chưa có, xóa nếu đã có)
   * @param {Object} movie Thông tin phim
   * @returns {boolean} true nếu hiện đang được lưu, false nếu đã xóa
   */
  toggleFavorite: (movie) => {
    if (!movie || !movie.slug) return false;
    const exists = favoriteService.isFavorite(movie.slug);
    if (exists) {
      favoriteService.removeFavorite(movie.slug);
      return false;
    } else {
      favoriteService.addFavorite(movie);
      return true;
    }
  },
};

export default favoriteService;
