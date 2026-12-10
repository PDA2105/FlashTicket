using System;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.Security;
using Microsoft.Extensions.Caching.Distributed;
using StackExchange.Redis;

namespace FlashTicket.Infrastructure.Security;

public class RedisAuthSessionStore : IAuthSessionStore
{
    private const string OtpKeyPrefix = "auth:otp:";
    private const string OtpCooldownKeyPrefix = "auth:otp_cooldown:";
    private const string ResetTokenKeyPrefix = "auth:reset_token:";
    private const string RefreshTokenKeyPrefix = "auth:refresh_token:";
    private const string UserSessionSetPrefix = "flashticket:auth:user_sessions:";

    private readonly IDistributedCache _distributedCache;
    private readonly IConnectionMultiplexer _redis;

    public RedisAuthSessionStore(
        IDistributedCache distributedCache,
        IConnectionMultiplexer redis)
    {
        _distributedCache = distributedCache;
        _redis = redis;
    }

    public async Task<bool> IsInOtpCooldownAsync(string normalizedEmail, CancellationToken cancellationToken = default)
    {
        var value = await _distributedCache.GetStringAsync($"{OtpCooldownKeyPrefix}{normalizedEmail}", cancellationToken);
        return !string.IsNullOrEmpty(value);
    }

    public async Task SetOtpCooldownAsync(string normalizedEmail, TimeSpan ttl, CancellationToken cancellationToken = default)
    {
        await _distributedCache.SetStringAsync(
            $"{OtpCooldownKeyPrefix}{normalizedEmail}",
            "1",
            new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = ttl },
            cancellationToken);
    }

    public async Task<OtpSessionData?> GetOtpAsync(string normalizedEmail, CancellationToken cancellationToken = default)
    {
        var json = await _distributedCache.GetStringAsync($"{OtpKeyPrefix}{normalizedEmail}", cancellationToken);
        if (string.IsNullOrWhiteSpace(json))
        {
            return null;
        }

        return JsonSerializer.Deserialize<OtpSessionData>(json);
    }

    public async Task SetOtpAsync(string normalizedEmail, OtpSessionData data, CancellationToken cancellationToken = default)
    {
        var remainingTtl = data.ExpiresAtUtc - DateTime.UtcNow;
        if (remainingTtl <= TimeSpan.Zero)
        {
            await RemoveOtpAsync(normalizedEmail, cancellationToken);
            return;
        }

        var json = JsonSerializer.Serialize(data);
        await _distributedCache.SetStringAsync(
            $"{OtpKeyPrefix}{normalizedEmail}",
            json,
            new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = remainingTtl },
            cancellationToken);
    }

    public async Task RemoveOtpAsync(string normalizedEmail, CancellationToken cancellationToken = default)
    {
        await _distributedCache.RemoveAsync($"{OtpKeyPrefix}{normalizedEmail}", cancellationToken);
    }

    public async Task<string?> GetResetTokenAsync(string normalizedEmail, CancellationToken cancellationToken = default)
    {
        return await _distributedCache.GetStringAsync($"{ResetTokenKeyPrefix}{normalizedEmail}", cancellationToken);
    }

    public async Task SetResetTokenAsync(string normalizedEmail, string resetToken, TimeSpan ttl, CancellationToken cancellationToken = default)
    {
        await _distributedCache.SetStringAsync(
            $"{ResetTokenKeyPrefix}{normalizedEmail}",
            resetToken,
            new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = ttl },
            cancellationToken);
    }

    public async Task RemoveResetTokenAsync(string normalizedEmail, CancellationToken cancellationToken = default)
    {
        await _distributedCache.RemoveAsync($"{ResetTokenKeyPrefix}{normalizedEmail}", cancellationToken);
    }

    public async Task StoreRefreshTokenAsync(
        string rawRefreshToken,
        RefreshTokenSessionData session,
        CancellationToken cancellationToken = default)
    {
        var remainingTtl = session.ExpiresAtUtc - DateTime.UtcNow;
        if (remainingTtl <= TimeSpan.Zero)
        {
            return;
        }

        var tokenHash = HashToken(rawRefreshToken);
        var json = JsonSerializer.Serialize(session);

        await _distributedCache.SetStringAsync(
            $"{RefreshTokenKeyPrefix}{tokenHash}",
            json,
            new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = remainingTtl },
            cancellationToken);

        var db = _redis.GetDatabase();
        var userSetKey = BuildUserSessionSetKey(session.UserId);
        await db.SetAddAsync(userSetKey, tokenHash);
        await db.KeyExpireAsync(userSetKey, remainingTtl);
    }

    public async Task<RefreshTokenSessionData?> GetRefreshTokenAsync(
        string rawRefreshToken,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            return null;
        }

        var tokenHash = HashToken(rawRefreshToken);
        var json = await _distributedCache.GetStringAsync($"{RefreshTokenKeyPrefix}{tokenHash}", cancellationToken);
        if (string.IsNullOrWhiteSpace(json))
        {
            return null;
        }

        var session = JsonSerializer.Deserialize<RefreshTokenSessionData>(json);
        if (session == null || session.ExpiresAtUtc <= DateTime.UtcNow)
        {
            await RevokeRefreshTokenAsync(rawRefreshToken, cancellationToken);
            return null;
        }

        return session;
    }

    public async Task RevokeRefreshTokenAsync(string rawRefreshToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            return;
        }

        var tokenHash = HashToken(rawRefreshToken);
        var cacheKey = $"{RefreshTokenKeyPrefix}{tokenHash}";

        var existingJson = await _distributedCache.GetStringAsync(cacheKey, cancellationToken);
        await _distributedCache.RemoveAsync(cacheKey, cancellationToken);

        if (!string.IsNullOrWhiteSpace(existingJson))
        {
            var session = JsonSerializer.Deserialize<RefreshTokenSessionData>(existingJson);
            if (session != null)
            {
                await _redis.GetDatabase().SetRemoveAsync(BuildUserSessionSetKey(session.UserId), tokenHash);
            }
        }
    }

    public async Task RevokeAllUserRefreshTokensAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var db = _redis.GetDatabase();
        var userSetKey = BuildUserSessionSetKey(userId);
        var tokenHashes = await db.SetMembersAsync(userSetKey);

        foreach (var hashValue in tokenHashes)
        {
            if (hashValue.HasValue)
            {
                await _distributedCache.RemoveAsync($"{RefreshTokenKeyPrefix}{hashValue}", cancellationToken);
            }
        }

        await db.KeyDeleteAsync(userSetKey);
    }

    private static string BuildUserSessionSetKey(Guid userId) => $"{UserSessionSetPrefix}{userId}";

    private static string HashToken(string rawToken)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
