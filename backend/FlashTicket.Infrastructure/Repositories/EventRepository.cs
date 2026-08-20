using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.EntityFrameworkCore;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Application.Common.Extensions;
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

        // Áp dụng bộ lọc động và sắp xếp từ Extension Method
        query = query.BuildEventFilterQuery(parameters);

        // Phân trang và thực thi truy vấn
        return await query.ToPagedListAsync(parameters.PageIndex, parameters.PageSize, cancellationToken);
    }

    public async Task<PagedResult<EventSummaryResponse>> GetEventsPagedProjectedAsync(
        EventQueryParameters parameters, 
        IConfigurationProvider configuration, 
        CancellationToken cancellationToken = default)
    {
        var query = _dbSet.AsNoTracking().AsQueryable();

        // Áp dụng bộ lọc động và sắp xếp từ Extension Method
        query = query.BuildEventFilterQuery(parameters);

        // EF Core Projection (.ProjectTo) trực tiếp trên IQueryable trước khi phân trang
        return await query.ToPagedListProjectedAsync<Event, EventSummaryResponse>(
            configuration, 
            parameters.PageIndex, 
            parameters.PageSize, 
            cancellationToken);
    }
}
