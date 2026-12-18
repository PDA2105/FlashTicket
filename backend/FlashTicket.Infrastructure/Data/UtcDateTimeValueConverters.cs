using System;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace FlashTicket.Infrastructure.Data;

/// <summary>
/// Đảm bảo mọi giá trị DateTime đọc từ SQL Server datetime2 đều mang DateTimeKind.Utc,
/// và tự động chuẩn hóa về UTC khi lưu xuống Database.
/// </summary>
public sealed class UtcDateTimeValueConverter : ValueConverter<DateTime, DateTime>
{
    public UtcDateTimeValueConverter()
        : base(
            v => v.Kind == DateTimeKind.Local ? v.ToUniversalTime() : DateTime.SpecifyKind(v, DateTimeKind.Utc),
            v => DateTime.SpecifyKind(v, DateTimeKind.Utc))
    {
    }
}

public sealed class NullableUtcDateTimeValueConverter : ValueConverter<DateTime?, DateTime?>
{
    public NullableUtcDateTimeValueConverter()
        : base(
            v => !v.HasValue
                ? v
                : (v.Value.Kind == DateTimeKind.Local
                    ? v.Value.ToUniversalTime()
                    : DateTime.SpecifyKind(v.Value, DateTimeKind.Utc)),
            v => v.HasValue ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc) : v)
    {
    }
}
