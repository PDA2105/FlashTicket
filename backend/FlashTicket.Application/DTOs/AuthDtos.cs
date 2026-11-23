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
