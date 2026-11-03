using System;
using System.Linq;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Infrastructure.Extensions;

public static class EventQueryExtensions
{
    public static IQueryable<Event> BuildEventFilterQuery(
        this IQueryable<Event> query, 
        EventQueryParameters parameters)
    {
        // 1. Tìm kiếm theo từ khóa (SearchTerm)
        if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
        {
            var term = parameters.SearchTerm.Trim().ToLower();
            query = query.Where(e => e.Title.ToLower().Contains(term) || 
                                     e.Description.ToLower().Contains(term) || 
                                     e.Location.ToLower().Contains(term));
        }

        // 2. Lọc theo khoảng thời gian diễn ra (FromDate & ToDate)
        if (parameters.FromDate.HasValue)
        {
            query = query.Where(e => e.StartTime >= parameters.FromDate.Value);
        }
        if (parameters.ToDate.HasValue)
        {
            query = query.Where(e => e.StartTime <= parameters.ToDate.Value);
        }

        // 3. Lọc theo khoảng giá vé (MinPrice & MaxPrice)
        if (parameters.MinPrice.HasValue)
        {
            query = query.Where(e => e.Tickets.Any(t => t.Price >= parameters.MinPrice.Value));
        }
        if (parameters.MaxPrice.HasValue)
        {
            query = query.Where(e => e.Tickets.Any(t => t.Price <= parameters.MaxPrice.Value));
        }

        // 4. Thuật toán sắp xếp thông minh chuẩn sàn thương mại vé (Ticketing Platform Sorting):
        // Quy tắc 1: Sự kiện còn hiệu lực/chưa kết thúc (EndTime >= utcNow) LUÔN được ưu tiên lên trước (0),
        //            sự kiện đã kết thúc (EndTime < utcNow) bị đẩy xuống sau cùng (1).
        // Quy tắc 2: Sắp xếp theo tiêu chí người dùng; mặc định là sự kiện mới đăng gần nhất (CreatedAt DESC).
        var utcNow = DateTime.UtcNow;
        var sortBy = parameters.SortBy?.Trim().ToLowerInvariant();

        var orderedQuery = query.OrderBy(e => e.EndTime < utcNow ? 1 : 0);

        switch (sortBy)
        {
            case "startdate_asc":
            case "starttime_asc":
                query = orderedQuery.ThenBy(e => e.StartTime);
                break;

            case "startdate_desc":
            case "starttime_desc":
                query = orderedQuery.ThenByDescending(e => e.StartTime);
                break;

            case "createdat_asc":
                query = orderedQuery.ThenBy(e => e.CreatedAt);
                break;

            case "price_asc":
                query = orderedQuery.ThenBy(e => e.Tickets.Any() ? e.Tickets.Min(t => (decimal?)t.Price) : 0);
                break;

            case "price_desc":
                query = orderedQuery.ThenByDescending(e => e.Tickets.Any() ? e.Tickets.Min(t => (decimal?)t.Price) : 0);
                break;

            case "title_asc":
                query = orderedQuery.ThenBy(e => e.Title);
                break;

            case "title_desc":
                query = orderedQuery.ThenByDescending(e => e.Title);
                break;

            case "createdat_desc":
            default:
                // Mặc định: Sự kiện mới tạo sẽ xuất hiện ngay đầu Trang 1
                query = orderedQuery.ThenByDescending(e => e.CreatedAt);
                break;
        }

        return query;
    }
}
