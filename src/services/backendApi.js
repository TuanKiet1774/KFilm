import axios from 'axios';
import { BACKEND_API_URL } from '../utils/constants';
import {
  getAccessToken,
  getRefreshToken,
  saveAuthSession,
  clearAuthSession,
  isRememberedSession,
} from '../utils/auth';

const backendApi = axios.create({
  baseURL: BACKEND_API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Tự động gắn Bearer Access Token cho các request tới Backend
backendApi.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token && !config.headers?.Authorization) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Cơ chế hàng đợi tránh gọi /refresh trùng lặp khi nhiều request cùng gặp 401
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, newToken = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(newToken);
    }
  });
  failedQueue = [];
};

const extractErrorMessage = (error) => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.code === 'ERR_NETWORK' || !error.response) {
    return 'Không thể kết nối tới máy chủ K-FILM. Vui lòng kiểm tra Backend đang hoạt động!';
  }
  return error.message || 'Đã xảy ra lỗi khi kết nối tới máy chủ';
};

backendApi.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';

    const isAuthPublicRoute =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/refresh') ||
      requestUrl.includes('/auth/oauth') ||
      requestUrl.includes('/auth/google') ||
      requestUrl.includes('/auth/facebook');

    // Tự động làm mới Access Token nếu hết hạn (401)
    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthPublicRoute) {
      const refreshToken = getRefreshToken();

      if (!refreshToken) {
        clearAuthSession();
        return Promise.reject(new Error(extractErrorMessage(error)));
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return backendApi(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshRes = await axios.post(
          `${BACKEND_API_URL}/api/v1/auth/refresh`,
          { refreshToken },
          { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
        );

        const authData = refreshRes.data;
        saveAuthSession(authData, isRememberedSession());
        processQueue(null, authData.accessToken);

        originalRequest.headers.Authorization = `Bearer ${authData.accessToken}`;
        return backendApi(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearAuthSession();
        return Promise.reject(
          new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!')
        );
      } finally {
        isRefreshing = false;
      }
    }

    const formattedError = new Error(extractErrorMessage(error));
    formattedError.status = status;
    return Promise.reject(formattedError);
  }
);

export default backendApi;
