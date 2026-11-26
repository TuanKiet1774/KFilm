import { authService } from '../services';
import { saveAuthSession } from './auth';

/**
 * Tiện ích hỗ trợ đăng nhập bằng Google (Google Identity Services OAuth 2.0)
 */

/**
 * Đảm bảo script Google Identity Services SDK đã sẵn sàng
 */
export function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve(window.google);
      return;
    }

    const existingScript = document.getElementById('google-gsi-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.google));
      existingScript.addEventListener('error', (err) => reject(err));
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = (err) => reject(new Error('Không thể tải Google Identity Services SDK: ' + err.message));
    document.head.appendChild(script);
  });
}

/**
 * Kích hoạt popup đăng nhập Google và hoàn tất xác thực với KFilm Backend
 * @param {{ rememberMe?: boolean }} options
 * @returns {Promise<{ authData: object, profile: object }>}
 */
export async function signInWithGoogle({ rememberMe = true } = {}) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  if (!clientId || clientId.trim() === '' || clientId.includes('YOUR_GOOGLE_CLIENT_ID')) {
    const error = new Error(
      'MISSING_CLIENT_ID: Chưa cấu hình VITE_GOOGLE_CLIENT_ID trong file .env. Vui lòng cấu hình Google Client ID để đăng nhập tài khoản Google thực tế.'
    );
    error.code = 'MISSING_CLIENT_ID';
    throw error;
  }

  await loadGoogleScript();

  if (!window.google?.accounts?.oauth2) {
    throw new Error('Google Identity Services SDK chưa sẵn sàng. Vui lòng thử lại!');
  }

  return new Promise((resolve, reject) => {
    try {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId.trim(),
        scope: 'email profile openid',
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            if (tokenResponse.error === 'access_denied') {
              reject(new Error('Bạn đã hủy đăng nhập bằng Google.'));
            } else {
              reject(new Error(`Đăng nhập Google thất bại (${tokenResponse.error}).`));
            }
            return;
          }

          try {
            // Lấy thông tin tài khoản người dùng từ Google
            const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: {
                Authorization: `Bearer ${tokenResponse.access_token}`,
              },
            });

            if (!userInfoRes.ok) {
              throw new Error('Không thể lấy thông tin tài khoản từ Google.');
            }

            const profile = await userInfoRes.json();

            // Gửi dữ liệu OAuth về KFilm Backend
            const payload = {
              providerId: profile.sub,
              email: profile.email,
              fullName: profile.name || profile.email,
              avatarUrl: profile.picture || '',
            };

            const authData = await authService.loginGoogle(payload);

            // Lưu phiên đăng nhập
            saveAuthSession(authData, rememberMe);

            resolve({ authData, profile });
          } catch (err) {
            reject(err);
          }
        },
      });

      // Mở popup chọn tài khoản Google
      client.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      reject(err);
    }
  });
}
