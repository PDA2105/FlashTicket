import axios from 'axios';
import { create } from 'zustand';
import { jwtDecode } from 'jwt-decode';
import { ENV } from '../../../config/env';
import {
  AUTH_EXPIRED_EVENT,
  AUTH_REFRESHED_EVENT,
  refreshAccessTokenSilently,
} from '../../../api/axiosClient';
import type { AuthState, AuthResponse, User, DecodedJwtToken } from '../types/auth.types';

const extractRoleFromToken = (token: string): string => {
  try {
    const decoded = jwtDecode<DecodedJwtToken>(token);
    return (
      decoded.role ||
      decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      'Customer'
    );
  } catch {
    return 'Customer';
  }
};

const isAccessTokenValid = (token: string | null, skewSeconds = 15): boolean => {
  if (!token) return false;
  try {
    const decoded = jwtDecode<DecodedJwtToken>(token);
    const currentTime = Date.now() / 1000;
    return !decoded.exp || decoded.exp >= currentTime + skewSeconds;
  } catch {
    return false;
  }
};

// Khôi phục đồng bộ ngay khi load store vào RAM.
// Nếu Access Token 15 phút vừa hết hạn nhưng thông tin User vẫn còn, giữ tạm trạng thái đăng nhập để silent-refresh qua HttpOnly Cookie.
const getInitialAuthState = (): {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  role: string | null;
} => {
  try {
    const storedToken = localStorage.getItem('accessToken');
    const storedUser = localStorage.getItem('user');

    if (storedUser) {
      const parsedUser: User = JSON.parse(storedUser);
      const validToken = isAccessTokenValid(storedToken, 0) ? storedToken : null;
      const role = parsedUser.role || (validToken ? extractRoleFromToken(validToken) : 'Customer');

      return {
        user: parsedUser,
        token: validToken,
        isAuthenticated: true,
        role,
      };
    }
  } catch (error) {
    console.error('Lỗi khi khôi phục trạng thái đăng nhập:', error);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
  }

  return {
    user: null,
    token: null,
    isAuthenticated: false,
    role: null,
  };
};

const initialAuth = getInitialAuthState();

export const useAuthStore = create<AuthState>((set) => ({
  user: initialAuth.user,
  token: initialAuth.token,
  isAuthenticated: initialAuth.isAuthenticated,
  role: initialAuth.role,

  login: (authData: AuthResponse) => {
    const role = authData.role || extractRoleFromToken(authData.token);
    const user: User = {
      id: authData.id,
      name: authData.name,
      email: authData.email,
      role,
    };

    localStorage.setItem('accessToken', authData.token);
    localStorage.setItem('user', JSON.stringify(user));

    set({
      user,
      token: authData.token,
      isAuthenticated: true,
      role,
    });
  },

  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');

    // Gọi ngầm endpoint /auth/logout để thu hồi Refresh Token trên Redis và xóa HttpOnly Cookie
    void axios
      .post(`${ENV.API_BASE_URL}/auth/logout`, {}, { withCredentials: true, timeout: 5000 })
      .catch(() => undefined);

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      role: null,
    });
  },

  initializeAuth: () => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('accessToken');

    if (!storedUser) {
      set({ user: null, token: null, isAuthenticated: false, role: null });
      return;
    }

    const current = getInitialAuthState();
    set(current);

    // Nếu Access Token 15 phút đã hết hạn hoặc sắp hết hạn (< 30 giây), tự động gọi silent-refresh qua HttpOnly Cookie
    if (!isAccessTokenValid(storedToken, 30)) {
      void refreshAccessTokenSilently().catch(() => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        set({ user: null, token: null, isAuthenticated: false, role: null });
      });
    }
  },
}));

// Lắng nghe sự kiện đồng bộ từ axiosClient khi silent-refresh thành công hoặc hết hạn phiên
if (typeof window !== 'undefined') {
  window.addEventListener(AUTH_REFRESHED_EVENT, (event: Event) => {
    const authData = (event as CustomEvent<AuthResponse>).detail;
    if (!authData) return;

    const role = authData.role || extractRoleFromToken(authData.token);
    const user: User = {
      id: authData.id,
      name: authData.name,
      email: authData.email,
      role,
    };

    useAuthStore.setState({
      user,
      token: authData.token,
      isAuthenticated: true,
      role,
    });
  });

  window.addEventListener(AUTH_EXPIRED_EVENT, () => {
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      role: null,
    });
  });
}
