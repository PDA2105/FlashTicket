using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Infrastructure.Extensions;

namespace FlashTicket.Infrastructure.Repositories;

/// <summary>
/// Hiện thực các phương thức CRUD cho Event.
/// </summary>
public class EventRepository : GenericRepository<Event>, IEventRepository
{
    public EventRepository(FlashTicketDbContext context) : base(context)
    {
    }

    public async Task<Event?> GetByIdWithTicketsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(e => e.Tickets)
            .FirstOrDefaultAsync(e => e.Id == id, cancellationToken);
    }

    public async Task<PagedResult<Event>> GetEventsPagedAsync(EventQueryParameters parameters, CancellationToken cancellationToken = default)
    {
        var query = _dbSet.AsNoTracking().AsQueryable();

        // 1. Lọc theo từ khóa (SearchTerm)
        if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
        {
            var term = parameters.SearchTerm.Trim().ToLower();
            query = query.Where(e => e.Title.ToLower().Contains(term) || 
                                     e.Description.ToLower().Contains(term) || 
                                     e.Location.ToLower().Contains(term));
        }

        // 2. Lọc theo khoảng thời gian (StartDate, EndDate)
        if (parameters.StartDate.HasValue)
        {
            query = query.Where(e => e.StartTime >= parameters.StartDate.Value);
        }
        if (parameters.EndDate.HasValue)
        {
            query = query.Where(e => e.StartTime <= parameters.EndDate.Value);
        }

        // 3. Sắp xếp (SortBy)
        if (!string.IsNullOrWhiteSpace(parameters.SortBy))
        {
            query = parameters.SortBy.ToLower() switch
            {
                "title" => parameters.IsDescending 
                    ? query.OrderByDescending(e => e.Title) 
                    : query.OrderBy(e => e.Title),
                "location" => parameters.IsDescending 
                    ? query.OrderByDescending(e => e.Location) 
                    : query.OrderBy(e => e.Location),
                "starttime" => parameters.IsDescending 
                    ? query.OrderByDescending(e => e.StartTime) 
                    : query.OrderBy(e => e.StartTime),
                "createdat" => parameters.IsDescending 
                    ? query.OrderByDescending(e => e.CreatedAt) 
                    : query.OrderBy(e => e.CreatedAt),
                _ => parameters.IsDescending 
                    ? query.OrderByDescending(e => e.StartTime) 
                    : query.OrderBy(e => e.StartTime)
            };
        }
        else
        {
            query = query.OrderBy(e => e.StartTime);
        }

        // 4. Phân trang
        return await query.ToPagedListAsync(parameters.PageIndex, parameters.PageSize, cancellationToken);
    }
}