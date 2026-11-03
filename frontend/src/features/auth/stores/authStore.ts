import { create } from 'zustand';
import { jwtDecode } from 'jwt-decode';
import type { AuthState, AuthResponse, User, DecodedJwtToken } from '../types/auth.types';

// Hàm bóc tách Role thông minh hỗ trợ cả claim thông thường và Claim URI của .NET 8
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

// Khôi phục đồng bộ ngay khi load store vào RAM để chống race-condition làm mất phiên khi F5 reload
const getInitialAuthState = (): {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  role: string | null;
} => {
  try {
    const storedToken = localStorage.getItem('accessToken');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      // Kiểm tra xem token đã hết hạn hay chưa
      const decoded = jwtDecode<DecodedJwtToken>(storedToken);
      const currentTime = Date.now() / 1000;

      if (!decoded.exp || decoded.exp >= currentTime) {
        const parsedUser: User = JSON.parse(storedUser);
        const role = parsedUser.role || extractRoleFromToken(storedToken);

        return {
          user: parsedUser,
          token: storedToken,
          isAuthenticated: true,
          role,
        };
      } else {
        // Token đã hết hạn
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
      }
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

  // Hành động Đăng nhập: Lưu token, user vào state và localStorage
  login: (authData: AuthResponse) => {
    const role = authData.role || extractRoleFromToken(authData.token);
    const user: User = {
      id: authData.id,
      name: authData.name,
      email: authData.email,
      role: role,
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

  // Hành động Đăng xuất: Xóa sạch trạng thái phiên làm việc
  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      role: null,
    });
  },

  // Tự động phục hồi state khi người dùng F5 tải lại trang
  initializeAuth: () => {
    const current = getInitialAuthState();
    set(current);
  },
}));
