using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Caching.Distributed;
using StackExchange.Redis;

namespace FlashTicket.Infrastructure.Caching;

public class RedisDistributedCache : IDistributedCache
{
    private const string KeyPrefix = "flashticket:cache:";
    private readonly IConnectionMultiplexer _redis;

    public RedisDistributedCache(IConnectionMultiplexer redis)
    {
        _redis = redis;
    }

    public byte[]? Get(string key)
    {
        ArgumentNullException.ThrowIfNull(key);
        var value = _redis.GetDatabase().StringGet(BuildKey(key));
        return value.HasValue ? (byte[]?)value : null;
    }

    public async Task<byte[]?> GetAsync(string key, CancellationToken token = default)
    {
        ArgumentNullException.ThrowIfNull(key);
        token.ThrowIfCancellationRequested();
        var value = await _redis.GetDatabase().StringGetAsync(BuildKey(key));
        return value.HasValue ? (byte[]?)value : null;
    }

    public void Set(string key, byte[] value, DistributedCacheEntryOptions options)
    {
        ArgumentNullException.ThrowIfNull(key);
        ArgumentNullException.ThrowIfNull(value);
        ArgumentNullException.ThrowIfNull(options);

        var expiry = ResolveExpiry(options);
        _redis.GetDatabase().StringSet(BuildKey(key), value, expiry);
    }

    public async Task SetAsync(
        string key,
        byte[] value,
        DistributedCacheEntryOptions options,
        CancellationToken token = default)
    {
        ArgumentNullException.ThrowIfNull(key);
        ArgumentNullException.ThrowIfNull(value);
        ArgumentNullException.ThrowIfNull(options);
        token.ThrowIfCancellationRequested();

        var expiry = ResolveExpiry(options);
        await _redis.GetDatabase().StringSetAsync(BuildKey(key), value, expiry);
    }

    public void Refresh(string key)
    {
        ArgumentNullException.ThrowIfNull(key);
        _ = _redis.GetDatabase().KeyTimeToLive(BuildKey(key));
    }

    public async Task RefreshAsync(string key, CancellationToken token = default)
    {
        ArgumentNullException.ThrowIfNull(key);
        token.ThrowIfCancellationRequested();
        _ = await _redis.GetDatabase().KeyTimeToLiveAsync(BuildKey(key));
    }

    public void Remove(string key)
    {
        ArgumentNullException.ThrowIfNull(key);
        _redis.GetDatabase().KeyDelete(BuildKey(key));
    }

    public async Task RemoveAsync(string key, CancellationToken token = default)
    {
        ArgumentNullException.ThrowIfNull(key);
        token.ThrowIfCancellationRequested();
        await _redis.GetDatabase().KeyDeleteAsync(BuildKey(key));
    }

    private static string BuildKey(string key) => $"{KeyPrefix}{key}";

    private static Expiration ResolveExpiry(DistributedCacheEntryOptions options)
    {
        if (options.AbsoluteExpirationRelativeToNow.HasValue)
        {
            return ClampPositive(options.AbsoluteExpirationRelativeToNow.Value);
        }

        if (options.AbsoluteExpiration.HasValue)
        {
            return ClampPositive(options.AbsoluteExpiration.Value - DateTimeOffset.UtcNow);
        }

        if (options.SlidingExpiration.HasValue)
        {
            return ClampPositive(options.SlidingExpiration.Value);
        }

        return Expiration.Default;
    }

    private static TimeSpan ClampPositive(TimeSpan ttl)
    {
        return ttl <= TimeSpan.Zero ? TimeSpan.FromMilliseconds(1) : ttl;
    }
}
