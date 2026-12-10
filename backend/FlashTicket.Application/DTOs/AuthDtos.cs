using System;

namespace FlashTicket.Application.DTOs;

public record RegisterRequest(string Name, string Email, string Password);
public record LoginRequest(string Email, string Password);
public record GoogleLoginRequest(string IdToken);
public record GoogleUserInfoDto(string Email, string Name, bool EmailVerified);
public record ForgotPasswordRequest(string Email);
public record ResetPasswordRequest(string Email, string NewPassword);

// DTOs phục vụ xác thực bảo mật OTP qua Email
public record SendOtpRequest(string Email);
public record VerifyOtpRequest(string Email, string Otp);
public record VerifyOtpResponse(string ResetToken, string Message);
public record ResetPasswordWithTokenRequest(string Email, string ResetToken, string NewPassword);

public record AuthResponse(Guid Id, string Name, string Email, string Role, string Token);
public record UserDto(Guid Id, string Name, string Email, string Role);
public record MessageResponse(string Message);

// DTOs bất biến phục vụ lưu trữ phiên OTP & Refresh Token trên Redis
public record OtpSessionData(string Code, int Attempts, DateTime ExpiresAtUtc);
public record RefreshTokenSessionData(Guid UserId, DateTime CreatedAtUtc, DateTime ExpiresAtUtc);
public record AuthSessionResult(AuthResponse Response, string RefreshToken, DateTime RefreshTokenExpiresAtUtc);
