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
    // 1. Ghi log kỹ thuật vào Console dành riêng cho Developer kiểm tra (F12)
    console.error('[API Error Debug]:', {
      url: error.config?.url,
      method: error.config?.method?.toUpperCase(),
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });

    // 2. Xử lý khi mất mạng hoặc không kết nối được đến máy chủ
    if (!error.response) {
      toast.error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng của bạn!');
      return Promise.reject(error);
    }

    const { status, data } = error.response;
    // Bóc tách thông điệp nghiệp vụ nếu có từ Backend
    const businessMessage = typeof data?.message === 'string' ? data.message.trim() : '';

    // 3. Phản hồi thông báo thân thiện 100% với người dùng cuối
    switch (status) {
      case 400:
        // Nếu có danh sách lỗi xác thực chi tiết từ form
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
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        // Điều hướng người dùng về trang đăng nhập nếu không đang ở trang auth
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          setTimeout(() => {
            window.location.href = '/login';
          }, 1000);
        }
        break;

      case 403:
        toast.error(businessMessage || 'Bạn không có quyền thực hiện thao tác này!');
        break;

      case 404:
        // Hiển thị thông báo nghiệp vụ (ví dụ: Không tìm thấy tài khoản, vé...) hoặc câu thông báo nhã nhặn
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
