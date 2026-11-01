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
  // Gửi request POST /api/auth/login
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await axiosClient.post<unknown, AuthResponse>('/auth/login', credentials);
    return response;
  },

  // Gửi request POST /api/auth/register
  register: async (credentials: RegisterCredentials): Promise<{ message: string }> => {
    const response = await axiosClient.post<unknown, { message: string }>('/auth/register', credentials);
    return response;
  },

  // Gửi request POST /api/auth/google-login
  googleLogin: async (idToken: string): Promise<AuthResponse> => {
    const payload: GoogleLoginRequest = { idToken };
    const response = await axiosClient.post<unknown, AuthResponse>('/auth/google-login', payload);
    return response;
  },

  // Gửi request POST /api/auth/forgot-password/send-otp
  sendOtp: async (data: SendOtpRequest): Promise<{ message: string }> => {
    const response = await axiosClient.post<unknown, { message: string }>('/auth/forgot-password/send-otp', data);
    return response;
  },

  // Gửi request POST /api/auth/forgot-password/verify-otp
  verifyOtp: async (data: VerifyOtpRequest): Promise<VerifyOtpResponse> => {
    const response = await axiosClient.post<unknown, VerifyOtpResponse>('/auth/forgot-password/verify-otp', data);
    return response;
  },

  // Gửi request POST /api/auth/forgot-password/reset-password
  resetPasswordWithToken: async (data: ResetPasswordWithTokenRequest): Promise<{ message: string }> => {
    const response = await axiosClient.post<unknown, { message: string }>('/auth/forgot-password/reset-password', data);
    return response;
  },

  // Tương thích ngược:
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const payload: ForgotPasswordRequest = { email };
    const response = await axiosClient.post<unknown, { message: string }>('/auth/forgot-password', payload);
    return response;
  },

  resetPassword: async (data: ResetPasswordRequest): Promise<{ message: string }> => {
    const response = await axiosClient.post<unknown, { message: string }>('/auth/reset-password', data);
    return response;
  },
};
