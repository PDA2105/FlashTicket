using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using FlashTicket.Application.Common.Extensions;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Infrastructure.Extensions;

public static class EventQueryExtensions
{
    private static readonly Dictionary<string, Expression<Func<Event, object>>> EventColumnMap = new(StringComparer.OrdinalIgnoreCase)
    {
        { "title", e => e.Title },
        { "starttime", e => e.StartTime },
        { "startdate", e => e.StartTime },
        { "location", e => e.Location },
        { "createdat", e => e.CreatedAt },
        { "price", e => e.Tickets.Min(t => t.Price) }
    };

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

        // 4. Sắp xếp động (SortBy) dùng ApplySorting với Whitelist Column Map an toàn
        query = query.ApplySorting(
            sortBy: parameters.SortBy,
            columnMap: EventColumnMap,
            defaultSort: e => e.StartTime,
            defaultAscending: true);

        return query;
    }
}