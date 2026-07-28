using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Services;

public class EventService : IEventService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;
    private readonly TimeProvider _timeProvider;

    public EventService(IUnitOfWork unitOfWork, IMapper mapper, TimeProvider timeProvider)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
        _timeProvider = timeProvider;
    }

    public async Task<EventResponse> CreateEventAsync(CreateEventRequest request, CancellationToken cancellationToken = default)
    {
        // Chuyển đổi dữ liệu từ DTO sang Entity
        var eventEntity = _mapper.Map<Event>(request);
        
        // Đảm bảo Id của Event và các vé được khởi tạo đúng và AvailableQuantity = TotalQuantity
        eventEntity.Id = Guid.NewGuid();
        eventEntity.CreatedAt = _timeProvider.GetUtcNow().UtcDateTime;

        foreach (var ticket in eventEntity.Tickets)
        {
            ticket.Id = Guid.NewGuid();
            ticket.EventId = eventEntity.Id;
            ticket.AvailableQuantity = ticket.TotalQuantity; // AvailableQuantity ban đầu bằng TotalQuantity
        }

        // Thêm vào DB và lưu thông qua Unit of Work
        await _unitOfWork.Events.AddAsync(eventEntity, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        // Map ngược lại kết quả để trả về cho Client
        return _mapper.Map<EventResponse>(eventEntity);
    }

    public async Task<EventResponse> GetEventByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        // Lấy Event kèm Tickets qua Eager Loading
        var eventEntity = await _unitOfWork.Events.GetByIdWithTicketsAsync(id, cancellationToken);
        if (eventEntity == null)
        {
            throw new NotFoundException("Event", id);
        }

        return _mapper.Map<EventResponse>(eventEntity);
    }

    public async Task<PagedResult<EventSummaryResponse>> GetEventsAsync(EventQueryParameters parameters, CancellationToken cancellationToken = default)
    {
        // Truy vấn phân trang & lọc dữ liệu dưới Database ở tầng Repository
        var pagedEvents = await _unitOfWork.Events.GetEventsPagedAsync(parameters, cancellationToken);

        // Chuyển đổi danh sách kết quả sang DTO rút gọn
        var itemsMapped = _mapper.Map<List<EventSummaryResponse>>(pagedEvents.Items);

        return new PagedResult<EventSummaryResponse>
        {
            Items = itemsMapped,
            PageIndex = pagedEvents.PageIndex,
            PageSize = pagedEvents.PageSize,
            TotalCount = pagedEvents.TotalCount
        };
    }
}
