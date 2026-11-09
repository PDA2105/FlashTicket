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

        // 2. Lọc theo Danh mục (Category): âm nhạc, thể thao, sân khấu và nghệ thuật, hội thảo và workshop
        if (!string.IsNullOrWhiteSpace(parameters.Category) && 
            !parameters.Category.Trim().Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            var cat = parameters.Category.Trim().ToLowerInvariant();
            switch (cat)
            {
                case "music":
                case "am-nhac":
                case "am nhac":
                case "âm nhạc":
                    query = query.Where(e =>
                        e.Description.Contains("[CATEGORY:music]") ||
                        e.Title.ToLower().Contains("nhạc") ||
                        e.Title.ToLower().Contains("music") ||
                        e.Title.ToLower().Contains("concert") ||
                        e.Title.ToLower().Contains("ca sĩ") ||
                        e.Title.ToLower().Contains("live show") ||
                        e.Title.ToLower().Contains("liveshow") ||
                        e.Title.ToLower().Contains("tour") ||
                        e.Description.ToLower().Contains("âm nhạc") ||
                        e.Description.ToLower().Contains("concert"));
                    break;

                case "sports":
                case "the-thao":
                case "the thao":
                case "thể thao":
                    query = query.Where(e =>
                        e.Description.Contains("[CATEGORY:sports]") ||
                        e.Title.ToLower().Contains("thể thao") ||
                        e.Title.ToLower().Contains("sports") ||
                        e.Title.ToLower().Contains("bóng đá") ||
                        e.Title.ToLower().Contains("marathon") ||
                        e.Title.ToLower().Contains("running") ||
                        e.Title.ToLower().Contains("giải đấu") ||
                        e.Title.ToLower().Contains("football") ||
                        e.Description.ToLower().Contains("thể thao") ||
                        e.Description.ToLower().Contains("marathon"));
                    break;

                case "theater":
                case "san-khau":
                case "san khau":
                case "sân khấu":
                case "sân khấu và nghệ thuật":
                    query = query.Where(e =>
                        e.Description.Contains("[CATEGORY:theater]") ||
                        e.Title.ToLower().Contains("kịch") ||
                        e.Title.ToLower().Contains("sân khấu") ||
                        e.Title.ToLower().Contains("nghệ thuật") ||
                        e.Title.ToLower().Contains("hài kịch") ||
                        e.Title.ToLower().Contains("opera") ||
                        e.Title.ToLower().Contains("múa") ||
                        e.Title.ToLower().Contains("xiếc") ||
                        e.Description.ToLower().Contains("sân khấu") ||
                        e.Description.ToLower().Contains("nghệ thuật") ||
                        e.Description.ToLower().Contains("hài kịch"));
                    break;

                case "workshop":
                case "hoi-thao":
                case "hoi thao":
                case "hội thảo":
                case "hội thảo và workshop":
                    query = query.Where(e =>
                        e.Description.Contains("[CATEGORY:workshop]") ||
                        e.Title.ToLower().Contains("hội thảo") ||
                        e.Title.ToLower().Contains("workshop") ||
                        e.Title.ToLower().Contains("seminar") ||
                        e.Title.ToLower().Contains("khóa học") ||
                        e.Title.ToLower().Contains("diễn đàn") ||
                        e.Title.ToLower().Contains("conference") ||
                        e.Description.ToLower().Contains("hội thảo") ||
                        e.Description.ToLower().Contains("workshop"));
                    break;

                default:
                    query = query.Where(e =>
                        e.Title.ToLower().Contains(cat) ||
                        e.Description.ToLower().Contains(cat));
                    break;
            }
        }

        // 3. Lọc theo khoảng thời gian diễn ra (FromDate & ToDate)
        if (parameters.FromDate.HasValue)
        {
            query = query.Where(e => e.StartTime >= parameters.FromDate.Value);
        }
        if (parameters.ToDate.HasValue)
        {
            query = query.Where(e => e.StartTime <= parameters.ToDate.Value);
        }

        // 4. Lọc theo khoảng giá vé (MinPrice & MaxPrice)
        if (parameters.MinPrice.HasValue)
        {
            query = query.Where(e => e.Tickets.Any(t => t.Price >= parameters.MinPrice.Value));
        }
        if (parameters.MaxPrice.HasValue)
        {
            query = query.Where(e => e.Tickets.Any(t => t.Price <= parameters.MaxPrice.Value));
        }

        // 5. Thuật toán sắp xếp thông minh chuẩn sàn thương mại vé (Ticketing Platform Sorting):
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
