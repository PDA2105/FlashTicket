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

    public async Task<EventResponse> UpdateEventAsync(Guid id, UpdateEventRequest request, CancellationToken cancellationToken = default)
    {
        // 1. Kiểm tra sự tồn tại (bao gồm cả Tickets để phục vụ logic nghiệp vụ)
        var existingEvent = await _unitOfWork.Events.GetByIdWithTicketsAsync(id, cancellationToken);
        if (existingEvent == null)
        {
            // Ném NotFoundException để Global Exception Middleware tự bóc tách thành HTTP 404
            throw new NotFoundException("Event", id);
        }

        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;

        // 2. RÀNG BUỘC NGHIỆP VỤ 1: Nếu sự kiện đã diễn ra -> Không cho cập nhật
        if (existingEvent.StartTime <= utcNow)
        {
            throw new BadRequestException("Không thể cập nhật sự kiện đã hoặc đang diễn ra.");
        }

        // 3. RÀNG BUỘC NGHIỆP VỤ 2: Nếu có thay đổi thời gian bắt đầu
        if (existingEvent.StartTime != request.StartTime)
        {
            // Kiểm tra xem đã có vé nào được bán ra chưa (AvailableQuantity < TotalQuantity)
            bool hasTicketsSold = existingEvent.Tickets.Any(t => t.AvailableQuantity < t.TotalQuantity);
            if (hasTicketsSold)
            {
                throw new BadRequestException("Không thể thay đổi thời gian diễn ra của sự kiện khi đã có vé được bán ra.");
            }
        }

        // 4. Tiến hành gán cập nhật thông tin
        existingEvent.Title = request.Title;
        existingEvent.Description = request.Description;
        existingEvent.Location = request.Location;
        existingEvent.StartTime = request.StartTime;
        existingEvent.EndTime = request.EndTime;

        _unitOfWork.Events.Update(existingEvent);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return _mapper.Map<EventResponse>(existingEvent);
    }

    public async Task DeleteEventAsync(Guid id, CancellationToken cancellationToken = default)
    {
        // 1. Kiểm tra tồn tại
        var existingEvent = await _unitOfWork.Events.GetByIdWithTicketsAsync(id, cancellationToken);
        if (existingEvent == null)
        {
            throw new NotFoundException("Event", id);
        }

        // 2. RÀNG BUỘC NGHIỆP VỤ: Không cho xóa sự kiện đã bán được vé hoặc đã diễn ra
        if (existingEvent.Tickets.Any(t => t.AvailableQuantity < t.TotalQuantity))
        {
            throw new BadRequestException("Không thể xóa sự kiện đã bán được vé. Hãy cân nhắc dời lịch hoặc hủy vé trước.");
        }

        // 3. Thực hiện Soft Delete
        existingEvent.IsDeleted = true;

        _unitOfWork.Events.Update(existingEvent);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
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
