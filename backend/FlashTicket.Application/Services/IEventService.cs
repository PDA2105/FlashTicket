using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Events;

namespace FlashTicket.Application.Services;

public interface IEventService
{
    Task<EventResponse> CreateEventAsync(CreateEventRequest request, CancellationToken cancellationToken = default);
    Task<EventResponse> GetEventByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<EventResponse> UpdateEventAsync(Guid id, UpdateEventRequest request, CancellationToken cancellationToken = default);
    Task DeleteEventAsync(Guid id, CancellationToken cancellationToken = default);
    Task<PagedResult<EventSummaryResponse>> GetEventsAsync(EventQueryParameters parameters, CancellationToken cancellationToken = default);
    Task<List<TrendingEventResponse>> GetTrendingEventsAsync(int limit = 5, CancellationToken cancellationToken = default);
}
