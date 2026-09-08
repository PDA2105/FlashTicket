import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';
import { ENV } from '../config/env';
import type { ApiErrorResponse } from '../types/api';

// Khởi tạo Axios Instance dùng chung toàn hệ thống
export const axiosClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000, // Timeout 15 giây
});

// ==========================================
// 1. REQUEST INTERCEPTOR: Tự động gắn Token
// ==========================================
axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Đọc token từ localStorage
    const token = localStorage.getItem('accessToken');

    if (token && config.headers) {
      // Gắn Bearer Token vào Header của mọi request gửi đi
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ==========================================
// 2. RESPONSE INTERCEPTOR: Bắt lỗi tập trung
// ==========================================
axiosClient.interceptors.response.use(
  (response) => {
    // Trả về dữ liệu body trực tiếp giúp caller không phải gọi .data
    return response.data;
  },
  (error: AxiosError<ApiErrorResponse>) => {
    // Xử lý khi mất mạng hoặc không kết nối được đến Backend
    if (!error.response) {
      toast.error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại đường truyền!');
      return Promise.reject(error);
    }

    const { status, data } = error.response;
    const errorMessage = data?.message || 'Đã xảy ra lỗi không xác định.';

    switch (status) {
      case 400:
        // Nếu có danh sách lỗi chi tiết từ FluentValidation
        if (data?.errors && typeof data.errors === 'object') {
          const firstErrorKey = Object.keys(data.errors)[0];
          const firstErrorMessage = data.errors[firstErrorKey]?.[0];
          toast.error(firstErrorMessage || errorMessage);
        } else {
          toast.error(errorMessage);
        }
        break;

      case 401:
        toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        // Điều hướng người dùng về trang đăng nhập nếu không đang ở /login
        if (window.location.pathname !== '/login') {
          setTimeout(() => {
            window.location.href = '/login';
          }, 1000);
        }
        break;

      case 403:
        toast.error('Bạn không có quyền thực hiện hành động này!');
        break;

      case 404:
        toast.error(errorMessage || 'Không tìm thấy tài nguyên yêu cầu.');
        break;

      case 500:
        toast.error('Hệ thống gặp sự cố. Đội ngũ kỹ thuật đang xử lý!');
        break;

      default:
        toast.error(errorMessage);
        break;
    }

    return Promise.reject(error);
  }
);
