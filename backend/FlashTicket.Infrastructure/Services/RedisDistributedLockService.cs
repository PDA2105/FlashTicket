using System;
using System.Diagnostics;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Services;
using Microsoft.Extensions.Logging;
using StackExchange.Redis;

namespace FlashTicket.Infrastructure.Services;

public class RedisDistributedLockService : IDistributedLockService
{
    private readonly IConnectionMultiplexer _redis;
    private readonly ILogger<RedisDistributedLockService> _logger;

    // Lua Script đảm bảo thao tác kiểm tra giá trị và xóa khóa là NGUYÊN TỬ (ATOMIC)
    // Tránh tình trạng Request A hết hạn lock, Request B chiếm lock mới, nhưng Request A tỉnh dậy xóa nhầm lock của B
    private const string ReleaseLockLuaScript = @"
        if redis.call('get', KEYS[1]) == ARGV[1] then
            return redis.call('del', KEYS[1])
        else
            return 0
        end";

    public RedisDistributedLockService(
        IConnectionMultiplexer redis, 
        ILogger<RedisDistributedLockService> logger)
    {
        _redis = redis;
        _logger = logger;
    }

    public async Task<string?> AcquireLockAsync(
        string key, 
        TimeSpan expiry, 
        TimeSpan waitTime, 
        TimeSpan retryDelay, 
        CancellationToken cancellationToken = default)
    {
        var db = _redis.GetDatabase();
        // Sinh một mã ngẫu nhiên duy nhất đại diện cho lượt sở hữu của Request này
        string lockValue = Guid.NewGuid().ToString("N");
        var stopwatch = Stopwatch.StartNew();

        while (!cancellationToken.IsCancellationRequested)
        {
            // Thực thi lệnh SET key lockValue NX PX expiry (Atomic)
            bool isAcquired = await db.StringSetAsync(
                key: key, 
                value: lockValue, 
                expiry: expiry, 
                when: When.NotExists);

            if (isAcquired)
            {
                _logger.LogDebug("Đã giành được Distributed Lock thành công cho key: {Key} với Token: {Token}", key, lockValue);
                return lockValue;
            }

            // Nếu đã vượt quá thời gian tối đa cho phép chờ đợi
            if (stopwatch.Elapsed >= waitTime)
            {
                _logger.LogWarning("Timeout khi chờ đợi lấy Distributed Lock cho key: {Key} sau {ElapsedMs}ms", key, stopwatch.ElapsedMilliseconds);
                break;
            }

            try
            {
                // Thêm một chút độ trễ ngẫu nhiên (Jitter) để tránh các luồng thức dậy cùng lúc (Thundering Herd Problem)
                int jitter = Random.Shared.Next(10, 50);
                await Task.Delay(retryDelay + TimeSpan.FromMilliseconds(jitter), cancellationToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }

        return null;
    }

    public async Task ReleaseLockAsync(string key, string lockValue)
    {
        if (string.IsNullOrEmpty(lockValue))
        {
            return;
        }

        try
        {
            var db = _redis.GetDatabase();

            // Chạy Lua script trực tiếp trên Redis engine
            var result = await db.ScriptEvaluateAsync(
                script: ReleaseLockLuaScript,
                keys: new RedisKey[] { key },
                values: new RedisValue[] { lockValue });

            int released = (int)result;
            if (released == 1)
            {
                _logger.LogDebug("Đã giải phóng an toàn Distributed Lock cho key: {Key}", key);
            }
            else
            {
                _logger.LogWarning("Không thể giải phóng Lock cho key: {Key}. Khóa có thể đã tự hết hạn (Expired) hoặc bị chiếm bởi tiến trình khác.", key);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Lỗi xảy ra trong quá trình giải phóng Distributed Lock cho key: {Key}", key);
        }
    }
}
