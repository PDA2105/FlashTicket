using System;
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace FlashTicket.API.Converters;

/// <summary>
/// Chuẩn hóa JSON Serialization/Deserialization cho kiểu DateTime theo chuẩn ISO-8601 UTC (luôn kèm hậu tố 'Z').
/// Ngăn lỗi lệch múi giờ khi đọc từ SQL Server datetime2 (DateTimeKind.Unspecified) trả về cho trình duyệt.
/// </summary>
public sealed class UtcDateTimeJsonConverter : JsonConverter<DateTime>
{
    public override DateTime Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var raw = reader.GetString();
        if (string.IsNullOrWhiteSpace(raw))
        {
            return default;
        }

        var trimmed = raw.Trim();

        // Nếu chuỗi có hậu tố 'Z' hoặc offset (+07:00, -05:00...), chuyển chính xác về UTC bất kể múi giờ của Server
        if (HasExplicitTimezoneOffset(trimmed) &&
            DateTimeOffset.TryParse(trimmed, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var dto))
        {
            return dto.UtcDateTime;
        }

        if (DateTime.TryParse(trimmed, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var parsed))
        {
            return parsed.Kind == DateTimeKind.Local
                ? parsed.ToUniversalTime()
                : DateTime.SpecifyKind(parsed, DateTimeKind.Utc);
        }

        return reader.GetDateTime().ToUniversalTime();
    }

    public override void Write(Utf8JsonWriter writer, DateTime value, JsonSerializerOptions options)
    {
        var utcValue = value.Kind == DateTimeKind.Local
            ? value.ToUniversalTime()
            : DateTime.SpecifyKind(value, DateTimeKind.Utc);

        writer.WriteStringValue(utcValue);
    }

    private static bool HasExplicitTimezoneOffset(string input)
    {
        if (input.EndsWith("Z", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        var tIndex = input.IndexOf('T');
        if (tIndex < 0)
        {
            tIndex = input.IndexOf(' ');
        }

        if (tIndex < 0)
        {
            return false;
        }

        for (var i = tIndex + 1; i < input.Length; i++)
        {
            if (input[i] == '+' || input[i] == '-')
            {
                return true;
            }
        }

        return false;
    }
}
