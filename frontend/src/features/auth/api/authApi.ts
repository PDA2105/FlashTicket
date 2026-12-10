import { axiosClient } from '../../../api/axiosClient';
import type {
  LoginCredentials,
  RegisterCredentials,
  AuthResponse,
  GoogleLoginRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  SendOtpRequest,
  VerifyOtpRequest,
  VerifyOtpResponse,
  ResetPasswordWithTokenRequest,
} from '../types/auth.types';

export const authApi = {
  // POST /api/auth/login (nhận Access Token ngắn hạn + HttpOnly Refresh Token Cookie)
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    return await axiosClient.post<unknown, AuthResponse>('/auth/login', credentials);
  },

  // POST /api/auth/register
  register: async (credentials: RegisterCredentials): Promise<{ message: string }> => {
    return await axiosClient.post<unknown, { message: string }>('/auth/register', credentials);
  },

  // POST /api/auth/google-login
  googleLogin: async (idToken: string): Promise<AuthResponse> => {
    const payload: GoogleLoginRequest = { idToken };
    return await axiosClient.post<unknown, AuthResponse>('/auth/google-login', payload);
  },

  // POST /api/auth/refresh (làm mới cặp Access + Refresh Token qua HttpOnly Cookie)
  refreshSession: async (): Promise<AuthResponse> => {
    return await axiosClient.post<unknown, AuthResponse>('/auth/refresh', {});
  },

  // POST /api/auth/logout (thu hồi Refresh Token trên Redis & xóa HttpOnly Cookie)
  logout: async (): Promise<{ message: string }> => {
    return await axiosClient.post<unknown, { message: string }>('/auth/logout', {});
  },

  // POST /api/auth/revoke-all (thu hồi toàn bộ phiên đăng nhập trên mọi thiết bị)
  revokeAllSessions: async (): Promise<{ message: string }> => {
    return await axiosClient.post<unknown, { message: string }>('/auth/revoke-all', {});
  },

  // POST /api/auth/forgot-password/send-otp
  sendOtp: async (data: SendOtpRequest): Promise<{ message: string }> => {
    return await axiosClient.post<unknown, { message: string }>('/auth/forgot-password/send-otp', data);
  },

  // POST /api/auth/forgot-password/verify-otp
  verifyOtp: async (data: VerifyOtpRequest): Promise<VerifyOtpResponse> => {
    return await axiosClient.post<unknown, VerifyOtpResponse>('/auth/forgot-password/verify-otp', data);
  },

  // POST /api/auth/forgot-password/reset-password
  resetPasswordWithToken: async (data: ResetPasswordWithTokenRequest): Promise<{ message: string }> => {
    return await axiosClient.post<unknown, { message: string }>('/auth/forgot-password/reset-password', data);
  },

  // Tương thích ngược:
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const payload: ForgotPasswordRequest = { email };
    return await axiosClient.post<unknown, { message: string }>('/auth/forgot-password', payload);
  },

  resetPassword: async (data: ResetPasswordRequest): Promise<{ message: string }> => {
    return await axiosClient.post<unknown, { message: string }>('/auth/reset-password', data);
  },
};
