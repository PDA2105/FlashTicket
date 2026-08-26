using System;

namespace FlashTicket.Application.Common.Models;

/// <summary>
/// Model chứa tham số phân trang chuẩn hóa cho mọi Query API
/// </summary>
public record PaginationParams(int PageIndex = 1, int PageSize = 10)
{
    private const int MaxPageSize = 50;

    /// <summary>
    /// Trang hiện tại (Tối thiểu là 1)
    /// </summary>
    public int PageIndex { get; init; } = PageIndex < 1 ? 1 : PageIndex;

    /// <summary>
    /// Kích thước trang (Khống chế từ 1 đến 50)
    /// </summary>
    public int PageSize { get; init; } = Math.Clamp(PageSize, 1, MaxPageSize);
}
