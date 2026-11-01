export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface DecodedJwtToken {
  sub?: string;
  name?: string;
  email?: string;
  role?: string;
  // Claim URI chuẩn của Microsoft .NET 8 khi serialize ClaimTypes.Role
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: string;
  exp?: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
}

export interface GoogleLoginRequest {
  idToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  newPassword: string;
}

// Giao thức bảo mật OTP xác thực qua Email
export interface SendOtpRequest {
  email: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
}

export interface VerifyOtpResponse {
  resetToken: string;
  message: string;
}

export interface ResetPasswordWithTokenRequest {
  email: string;
  resetToken: string;
  newPassword: string;
}

export interface AuthResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  token: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  role: string | null;
  login: (authData: AuthResponse) => void;
  logout: () => void;
  initializeAuth: () => void;
}
