using System;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using FlashTicket.Domain.Entities;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Events;

namespace FlashTicket.Application.Repositories;

public interface IEventRepository : IGenericRepository<Event>
{
    Task<Event?> GetByIdWithTicketsAsync(Guid id, CancellationToken cancellationToken = default);
    Task<PagedResult<Event>> GetEventsPagedAsync(EventQueryParameters parameters, CancellationToken cancellationToken = default);
    Task<PagedResult<EventSummaryResponse>> GetEventsPagedProjectedAsync(EventQueryParameters parameters, IConfigurationProvider configuration, CancellationToken cancellationToken = default);
}