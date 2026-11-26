import { authService } from '../services';
import { saveAuthSession } from './auth';

/**
 * Tiện ích hỗ trợ đăng nhập bằng Facebook (Facebook JavaScript SDK)
 */

let fbInitPromise = null;

/**
 * Tải và khởi tạo Facebook JavaScript SDK
 * @param {string} appId
 */
export function initFacebookSdk(appId) {
  if (window.FB) {
    return Promise.resolve(window.FB);
  }

  if (fbInitPromise) {
    return fbInitPromise;
  }

  fbInitPromise = new Promise((resolve, reject) => {
    window.fbAsyncInit = function () {
      try {
        window.FB.init({
          appId: appId.trim(),
          cookie: true,
          xfbml: true,
          version: 'v20.0',
        });
        resolve(window.FB);
      } catch (err) {
        reject(err);
      }
    };

    if (document.getElementById('facebook-jssdk')) {
      return;
    }

    const script = document.createElement('script');
    script.id = 'facebook-jssdk';
    script.src = 'https://connect.facebook.net/vi_VN/sdk.js';
    script.async = true;
    script.defer = true;
    script.onerror = (err) =>
      reject(new Error('Không thể tải Facebook JavaScript SDK: ' + (err.message || 'Lỗi mạng')));
    document.head.appendChild(script);
  });

  return fbInitPromise;
}

/**
 * Kích hoạt popup đăng nhập Facebook và xác thực với KFilm Backend
 * @param {{ rememberMe?: boolean }} options
 * @returns {Promise<{ authData: object, profile: object }>}
 */
export async function signInWithFacebook({ rememberMe = true } = {}) {
  const appId = import.meta.env.VITE_FACEBOOK_APP_ID;

  if (!appId || appId.trim() === '' || appId.includes('YOUR_FACEBOOK_APP_ID')) {
    const error = new Error(
      'MISSING_APP_ID: Chưa cấu hình VITE_FACEBOOK_APP_ID trong file .env. Vui lòng cấu hình Facebook App ID từ Meta for Developers để đăng nhập.'
    );
    error.code = 'MISSING_APP_ID';
    throw error;
  }

  await initFacebookSdk(appId);

  if (!window.FB) {
    throw new Error('Facebook SDK chưa sẵn sàng. Vui lòng thử lại!');
  }

  return new Promise((resolve, reject) => {
    window.FB.login(
      (response) => {
        if (!response || !response.authResponse) {
          if (response?.status === 'not_authorized') {
            reject(new Error('Bạn chưa cấp quyền đăng nhập cho ứng dụng K-Film.'));
          } else {
            reject(new Error('Bạn đã hủy đăng nhập bằng Facebook.'));
          }
          return;
        }

        // Lấy thông tin tài khoản Facebook từ Graph API
        window.FB.api(
          '/me',
          { fields: 'id,name,email,picture.width(400)' },
          async (profile) => {
            if (!profile || profile.error) {
              reject(
                new Error(profile?.error?.message || 'Không thể lấy thông tin tài khoản từ Facebook.')
              );
              return;
            }

            try {
              // Một số tài khoản Facebook không có email (dùng SĐT), tạo email fallback hợp lệ
              const email = profile.email || `fb_${profile.id}@facebook.kfilm.vn`;

              const payload = {
                provider: 'FACEBOOK',
                providerId: profile.id,
                email,
                fullName: profile.name || 'Người dùng Facebook',
                avatarUrl: profile.picture?.data?.url || '',
              };

              const authData = await authService.loginFacebook(payload);

              // Lưu phiên đăng nhập
              saveAuthSession(authData, rememberMe);

              resolve({ authData, profile });
            } catch (err) {
              reject(err);
            }
          }
        );
      },
      { scope: 'public_profile', return_scopes: true }
    );
  });
}
