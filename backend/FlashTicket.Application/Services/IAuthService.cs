using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;

namespace FlashTicket.Application.Services;

public interface IAuthService
{
    Task<MessageResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default);
    Task<AuthSessionResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default);
    Task<AuthSessionResult> GoogleLoginAsync(GoogleLoginRequest request, CancellationToken cancellationToken = default);
    Task<AuthSessionResult> RefreshTokenAsync(string? rawRefreshToken, CancellationToken cancellationToken = default);
    Task RevokeRefreshTokenAsync(string? rawRefreshToken, CancellationToken cancellationToken = default);
    Task RevokeAllUserSessionsAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<MessageResponse> SendOtpAsync(SendOtpRequest request, CancellationToken cancellationToken = default);
    Task<VerifyOtpResponse> VerifyOtpAsync(VerifyOtpRequest request, CancellationToken cancellationToken = default);
    Task<MessageResponse> ResetPasswordWithTokenAsync(ResetPasswordWithTokenRequest request, CancellationToken cancellationToken = default);
}
