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
        // Tìm các sự kiện có ít nhất một loại vé thoả mãn khoảng giá
        if (parameters.MinPrice.HasValue)
        {
            query = query.Where(e => e.Tickets.Any(t => t.Price >= parameters.MinPrice.Value));
        }
        if (parameters.MaxPrice.HasValue)
        {
            query = query.Where(e => e.Tickets.Any(t => t.Price <= parameters.MaxPrice.Value));
        }

        // 4. Sắp xếp động (SortBy)
        if (!string.IsNullOrWhiteSpace(parameters.SortBy))
        {
            query = parameters.SortBy.ToLower().Trim() switch
            {
                "createdat_desc" => query.OrderByDescending(e => e.CreatedAt),
                "createdat_asc"  => query.OrderBy(e => e.CreatedAt),
                "startdate_desc" => query.OrderByDescending(e => e.StartTime),
                "startdate_asc"  => query.OrderBy(e => e.StartTime),
                // Sắp xếp theo giá vé rẻ nhất của sự kiện
                "price_asc"      => query.OrderBy(e => e.Tickets.Min(t => t.Price)),
                "price_desc"     => query.OrderByDescending(e => e.Tickets.Min(t => t.Price)),
                _                => query.OrderBy(e => e.StartTime) // Default
            };
        }
        else
        {
            query = query.OrderBy(e => e.StartTime);
        }

        return query;
    }
}