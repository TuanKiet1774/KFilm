import backendApi from './backendApi';
import { isUserLoggedIn } from '../utils/auth';

const LOCAL_STORAGE_KEY = 'kfilm_watch_history';

/**
 * Lấy lịch sử xem từ LocalStorage (dùng cho khách hoặc fallback khi offline)
 */
function getLocalHistory() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Lỗi khi đọc lịch sử từ LocalStorage:', e);
    return [];
  }
}

/**
 * Lưu danh sách lịch sử vào LocalStorage
 */
function saveLocalHistory(list) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
  } catch (e) {
    console.warn('Lỗi khi ghi lịch sử vào LocalStorage:', e);
  }
}

/**
 * Service quản lý lịch sử xem phim kết nối với Backend (/api/v1/watch-history)
 * và đồng bộ mượt mà với LocalStorage.
 */
export const watchHistoryService = {
  /**
   * Lấy nhanh thông tin tiến độ và server xem gần nhất từ LocalStorage (đồng bộ)
   * @param {string} movieSlug
   */
  getLocalProgress(movieSlug) {
    if (!movieSlug) return null;
    const localList = getLocalHistory();
    return localList.find((item) => item.movieSlug === movieSlug) || null;
  },

  /**
   * Kết hợp tiến độ từ Backend và LocalStorage, ưu tiên bản ghi mới nhất
   * @param {string} movieSlug
   * @param {Object|null} remoteProgress
   */
  getBestProgress(movieSlug, remoteProgress = null) {
    const localProgress = this.getLocalProgress(movieSlug);
    if (!remoteProgress) return localProgress;
    if (!localProgress) return remoteProgress;

    const remoteTime = remoteProgress.lastWatchedAt
      ? new Date(remoteProgress.lastWatchedAt).getTime()
      : 0;
    const localTime = localProgress.lastWatchedAt
      ? new Date(localProgress.lastWatchedAt).getTime()
      : 0;

    return remoteTime >= localTime ? remoteProgress : localProgress;
  },

  /**
   * Xác định serverIndex và episodeIndex cần phát dựa vào lịch sử xem (mặc định tập 1 nếu chưa xem)
   * @param {Array} episodes
   * @param {Object|null} savedProgress
   * @param {number} [fallbackServerIndex=0]
   */
  resolveTargetPlayback(episodes = [], savedProgress = null, fallbackServerIndex = 0) {
    if (!Array.isArray(episodes) || episodes.length === 0) {
      return { serverIndex: 0, episodeIndex: 0, episode: null };
    }

    const safeFallbackServer =
      fallbackServerIndex >= 0 && fallbackServerIndex < episodes.length
        ? fallbackServerIndex
        : 0;

    const serverIndex =
      savedProgress &&
      savedProgress.serverIndex !== undefined &&
      savedProgress.serverIndex !== null &&
      savedProgress.serverIndex >= 0 &&
      savedProgress.serverIndex < episodes.length
        ? savedProgress.serverIndex
        : safeFallbackServer;

    const serverData = episodes[serverIndex]?.server_data || [];
    if (serverData.length === 0) {
      return { serverIndex, episodeIndex: 0, episode: null };
    }

    let episodeIndex = 0;
    if (savedProgress) {
      if (savedProgress.episodeName) {
        const matchedIdx = serverData.findIndex(
          (ep) => ep.slug === savedProgress.episodeName || ep.name === savedProgress.episodeName
        );
        if (matchedIdx !== -1) {
          episodeIndex = matchedIdx;
        } else if (
          savedProgress.currentEpisode &&
          savedProgress.currentEpisode >= 1 &&
          savedProgress.currentEpisode <= serverData.length
        ) {
          episodeIndex = savedProgress.currentEpisode - 1;
        }
      } else if (
        savedProgress.currentEpisode &&
        savedProgress.currentEpisode >= 1 &&
        savedProgress.currentEpisode <= serverData.length
      ) {
        episodeIndex = savedProgress.currentEpisode - 1;
      }
    }

    return {
      serverIndex,
      episodeIndex,
      episode: serverData[episodeIndex] || serverData[0] || null,
    };
  },

  /**
   * Lấy toàn bộ danh sách lịch sử xem phim của người dùng
   * @returns {Promise<Array>}
   */
  async getWatchHistory() {
    if (isUserLoggedIn()) {
      try {
        const data = await backendApi.get('/api/v1/watch-history');
        if (Array.isArray(data)) {
          // Lưu cache vào LocalStorage để truy cập offline
          saveLocalHistory(data);
          return data;
        }
      } catch (err) {
        console.warn('Không thể lấy lịch sử từ Backend, chuyển sang LocalStorage:', err?.message || err);
      }
    }
    return getLocalHistory();
  },

  /**
   * Ghi nhận hoặc cập nhật tiến độ xem phim
   * @param {Object} payload
   * @param {string} payload.movieSlug
   * @param {string} [payload.movieName]
   * @param {string} [payload.posterUrl]
   * @param {number} [payload.currentTime]
   * @param {number} [payload.duration]
   * @param {number} [payload.currentEpisode]
   * @param {string} [payload.episodeName]
   * @param {boolean} [payload.isCompleted]
   */
  async recordProgress(payload) {
    if (!payload?.movieSlug) return null;

    const historyItem = {
      id: payload.id || `local_${payload.movieSlug}`,
      movieSlug: payload.movieSlug,
      movieName: payload.movieName || '',
      posterUrl: payload.posterUrl || '',
      currentTime: payload.currentTime || 0,
      duration: payload.duration || 0,
      currentEpisode: payload.currentEpisode || 1,
      episodeName: payload.episodeName || 'Tập 1',
      serverIndex: payload.serverIndex !== undefined && payload.serverIndex !== null ? payload.serverIndex : 0,
      serverName: payload.serverName || '',
      progressPercent:
        payload.duration && payload.duration > 0
          ? Math.min(100, Math.round(((payload.currentTime || 0) / payload.duration) * 100))
          : 0,
      isCompleted: Boolean(payload.isCompleted),
      lastWatchedAt: new Date().toISOString(),
    };

    // Luôn cập nhật LocalStorage ngay lập tức để phản hồi tức thì trên UI
    const localList = getLocalHistory();
    const existingIndex = localList.findIndex((item) => item.movieSlug === payload.movieSlug);
    if (existingIndex !== -1) {
      localList[existingIndex] = { ...localList[existingIndex], ...historyItem };
      // Đưa phim vừa xem lên đầu danh sách
      const [updated] = localList.splice(existingIndex, 1);
      localList.unshift(updated);
    } else {
      localList.unshift(historyItem);
    }
    saveLocalHistory(localList);

    // Nếu đã đăng nhập, gửi request lên Backend Spring Boot
    if (isUserLoggedIn()) {
      try {
        const response = await backendApi.post('/api/v1/watch-history', {
          movieSlug: payload.movieSlug,
          movieName: payload.movieName,
          posterUrl: payload.posterUrl,
          currentTime: payload.currentTime,
          duration: payload.duration,
          currentEpisode: payload.currentEpisode,
          episodeName: payload.episodeName,
          serverIndex: payload.serverIndex !== undefined && payload.serverIndex !== null ? payload.serverIndex : 0,
          serverName: payload.serverName || '',
          isCompleted: payload.isCompleted,
        });
        return response;
      } catch (err) {
        console.warn('Lỗi khi ghi lịch sử xem lên máy chủ:', err?.message || err);
      }
    }

    return historyItem;
  },

  /**
   * Lấy tiến độ xem của 1 bộ phim cụ thể
   * @param {string} movieSlug
   */
  async getProgress(movieSlug) {
    if (!movieSlug) return null;

    if (isUserLoggedIn()) {
      try {
        const res = await backendApi.get('/api/v1/watch-history/progress', {
          params: { movieSlug },
        });
        if (res) return res;
      } catch {
        // Fallback sang local
      }
    }

    const localList = getLocalHistory();
    return localList.find((item) => item.movieSlug === movieSlug) || null;
  },

  /**
   * Xóa một phim khỏi lịch sử xem
   * @param {string} id - ID bản ghi trong MongoDB (nếu có)
   * @param {string} movieSlug - Slug của phim cần xóa
   */
  async removeMovie(id, movieSlug) {
    // Cập nhật LocalStorage
    const localList = getLocalHistory();
    const filtered = localList.filter((item) => {
      if (id && item.id === id) return false;
      if (movieSlug && item.movieSlug === movieSlug) return false;
      return true;
    });
    saveLocalHistory(filtered);

    // Gửi request xóa lên Backend
    if (isUserLoggedIn()) {
      try {
        if (id && !id.startsWith('local_')) {
          await backendApi.delete(`/api/v1/watch-history/${id}`);
        } else if (movieSlug) {
          await backendApi.delete('/api/v1/watch-history', {
            params: { movieSlug },
          });
        }
      } catch (err) {
        console.warn('Lỗi khi xóa phim khỏi lịch sử trên máy chủ:', err?.message || err);
      }
    }

    return true;
  },

  /**
   * Xóa toàn bộ lịch sử xem phim của người dùng
   */
  async clearAllHistory() {
    saveLocalHistory([]);

    if (isUserLoggedIn()) {
      try {
        await backendApi.delete('/api/v1/watch-history', {
          params: { clearAll: true },
        });
      } catch (err) {
        console.warn('Lỗi khi xóa toàn bộ lịch sử xem trên máy chủ:', err?.message || err);
      }
    }

    return true;
  },
};

export default watchHistoryService;
