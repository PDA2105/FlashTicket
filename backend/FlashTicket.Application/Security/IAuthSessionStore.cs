using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;

namespace FlashTicket.Application.Security;

public interface IAuthSessionStore
{
    Task<bool> IsInOtpCooldownAsync(string normalizedEmail, CancellationToken cancellationToken = default);
    Task SetOtpCooldownAsync(string normalizedEmail, TimeSpan ttl, CancellationToken cancellationToken = default);

    Task<OtpSessionData?> GetOtpAsync(string normalizedEmail, CancellationToken cancellationToken = default);
    Task SetOtpAsync(string normalizedEmail, OtpSessionData data, CancellationToken cancellationToken = default);
    Task RemoveOtpAsync(string normalizedEmail, CancellationToken cancellationToken = default);

    Task<string?> GetResetTokenAsync(string normalizedEmail, CancellationToken cancellationToken = default);
    Task SetResetTokenAsync(string normalizedEmail, string resetToken, TimeSpan ttl, CancellationToken cancellationToken = default);
    Task RemoveResetTokenAsync(string normalizedEmail, CancellationToken cancellationToken = default);

    Task StoreRefreshTokenAsync(string rawRefreshToken, RefreshTokenSessionData session, CancellationToken cancellationToken = default);
    Task<RefreshTokenSessionData?> GetRefreshTokenAsync(string rawRefreshToken, CancellationToken cancellationToken = default);
    Task RevokeRefreshTokenAsync(string rawRefreshToken, CancellationToken cancellationToken = default);
    Task RevokeAllUserRefreshTokensAsync(Guid userId, CancellationToken cancellationToken = default);
}
