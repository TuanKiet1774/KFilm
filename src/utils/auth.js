/**
 * Quản lý phiên đăng nhập JWT đồng bộ với KFilm Backend (Spring Boot)
 */
const AUTH_STORAGE_KEY = 'kfilm_auth';
const LEGACY_USER_KEY = 'kfilm_user';

export const AUTH_CHANGE_EVENT = 'kfilm-auth-change';

const notifyAuthChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
};

export const getAuthSession = () => {
  try {
    const raw =
      localStorage.getItem(AUTH_STORAGE_KEY) ||
      sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const isRememberedSession = () => {
  try {
    return Boolean(localStorage.getItem(AUTH_STORAGE_KEY));
  } catch {
    return true;
  }
};

export const saveAuthSession = (authData, rememberMe = true) => {
  if (!authData) return;

  const sessionPayload = {
    accessToken: authData.accessToken || '',
    refreshToken: authData.refreshToken || '',
    tokenType: authData.tokenType || 'Bearer',
    expiresIn: authData.expiresIn || null,
    refreshExpiresIn: authData.refreshExpiresIn || null,
    sessionId: authData.sessionId || null,
    user: authData.user || null,
    savedAt: Date.now(),
  };

  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(LEGACY_USER_KEY);
    sessionStorage.removeItem(LEGACY_USER_KEY);

    const targetStorage = rememberMe ? localStorage : sessionStorage;
    targetStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionPayload));
    notifyAuthChange();
  } catch (e) {
    console.warn('Không thể lưu phiên đăng nhập:', e);
  }
};

export const updateStoredUser = (user) => {
  const existing = getAuthSession();
  if (!existing || !user) return;
  saveAuthSession({ ...existing, user }, isRememberedSession());
};

export const clearAuthSession = () => {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(LEGACY_USER_KEY);
    sessionStorage.removeItem(LEGACY_USER_KEY);
    notifyAuthChange();
  } catch {
    // Bỏ qua lỗi storage
  }
};

export const getAccessToken = () => getAuthSession()?.accessToken || null;

export const getRefreshToken = () => getAuthSession()?.refreshToken || null;

export const getCurrentUser = () => getAuthSession()?.user || null;

export const isUserLoggedIn = () => {
  const session = getAuthSession();
  return Boolean(session?.accessToken && session?.user);
};

export const isAdminUser = (user) =>
  Boolean(
    user?.role === 'ADMIN' ||
      user?.role === 'ROLE_ADMIN' ||
      (Array.isArray(user?.roles) &&
        user.roles.some((r) =>
          typeof r === 'string'
            ? r === 'ROLE_ADMIN' || r === 'ADMIN'
            : r?.name === 'ROLE_ADMIN' || r?.name === 'ADMIN' || r?.authority === 'ROLE_ADMIN'
        ))
  );

export const isOAuthAccount = (user) =>
  Boolean(user?.provider && ['GOOGLE', 'FACEBOOK'].includes(user.provider.toUpperCase()));
