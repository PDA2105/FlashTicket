import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';
import { ENV } from '../config/env';
import type { ApiErrorResponse } from '../types/api';
import type { AuthResponse } from '../features/auth/types/auth.types';

interface RetryableAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const AUTH_REFRESHED_EVENT = 'flashticket:token-refreshed';
export const AUTH_EXPIRED_EVENT = 'flashticket:session-expired';

// Khởi tạo Axios Instance dùng chung toàn hệ thống (bật withCredentials để gửi/nhận HttpOnly Refresh Cookie)
export const axiosClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Single-flight lock: đảm bảo nhiều request gặp 401 đồng thời chỉ gọi /auth/refresh đúng 1 lần (an toàn với Refresh Token Rotation)
let refreshPromise: Promise<AuthResponse> | null = null;

export const refreshAccessTokenSilently = async (): Promise<AuthResponse> => {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<AuthResponse>(`${ENV.API_BASE_URL}/auth/refresh`, {}, { withCredentials: true, timeout: 10000 })
      .then((res) => {
        const authData = res.data;
        localStorage.setItem('accessToken', authData.token);
        localStorage.setItem(
          'user',
          JSON.stringify({
            id: authData.id,
            name: authData.name,
            email: authData.email,
            role: authData.role,
          })
        );
        window.dispatchEvent(new CustomEvent<AuthResponse>(AUTH_REFRESHED_EVENT, { detail: authData }));
        return authData;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

const isAuthBypassRefreshEndpoint = (url?: string): boolean => {
  if (!url) return false;
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/google-login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/logout') ||
    url.includes('/auth/forgot-password')
  );
};

// ==========================================
// 1. REQUEST INTERCEPTOR: Tự động gắn Access Token
// ==========================================
axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('accessToken');

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ==========================================
// 2. RESPONSE INTERCEPTOR: Silent Refresh & Bắt lỗi tập trung
// ==========================================
axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalConfig = error.config as RetryableAxiosRequestConfig | undefined;

    if (!error.response) {
      console.error('[API Network Error]:', error.message);
      toast.error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng của bạn!');
      return Promise.reject(error);
    }

    const { status, data } = error.response;
    const businessMessage = typeof data?.message === 'string' ? data.message.trim() : '';

    // Tự động làm mới Access Token ngầm bằng HttpOnly Refresh Token Cookie khi gặp 401
    if (
      status === 401 &&
      originalConfig &&
      !originalConfig._retry &&
      !isAuthBypassRefreshEndpoint(originalConfig.url)
    ) {
      originalConfig._retry = true;
      try {
        const refreshedAuth = await refreshAccessTokenSilently();
        if (originalConfig.headers) {
          originalConfig.headers.Authorization = `Bearer ${refreshedAuth.token}`;
        }
        return await axiosClient(originalConfig);
      } catch (refreshError) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
        toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');

        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          setTimeout(() => {
            window.location.href = '/login';
          }, 1000);
        }

        return Promise.reject(refreshError);
      }
    }

    console.error('[API Error Debug]:', {
      url: error.config?.url,
      method: error.config?.method?.toUpperCase(),
      status,
      data,
      message: error.message,
    });

    switch (status) {
      case 400:
        if (data?.errors && typeof data.errors === 'object') {
          const firstErrorKey = Object.keys(data.errors)[0];
          const firstErrorMessage = data.errors[firstErrorKey]?.[0];
          toast.error(firstErrorMessage || businessMessage || 'Thông tin cung cấp chưa hợp lệ. Vui lòng kiểm tra lại!');
        } else {
          toast.error(businessMessage || 'Yêu cầu không hợp lệ. Vui lòng thử lại!');
        }
        break;

      case 401:
        toast.error(businessMessage || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
        if (!isAuthBypassRefreshEndpoint(originalConfig?.url)) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user');
          window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
          if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
            setTimeout(() => {
              window.location.href = '/login';
            }, 1000);
          }
        }
        break;

      case 403:
        toast.error(businessMessage || 'Bạn không có quyền thực hiện thao tác này!');
        break;

      case 404:
        toast.error(businessMessage || 'Nội dung bạn tìm kiếm hiện không khả dụng hoặc đã bị thay đổi.');
        break;

      case 429:
        toast.error(businessMessage || 'Bạn thao tác quá nhanh. Vui lòng đợi trong giây lát rồi thử lại!');
        break;

      case 500:
        toast.error('Hệ thống đang gặp sự cố gián đoạn tạm thời. Vui lòng thử lại sau ít phút!');
        break;

      default:
        toast.error(businessMessage || 'Đã có lỗi xảy ra. Vui lòng thử lại!');
        break;
    }

    return Promise.reject(error);
  }
);
