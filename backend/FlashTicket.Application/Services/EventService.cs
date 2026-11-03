using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Events;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;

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
        // 1. Kiểm tra sự tồn tại (sử dụng tracking để update an toàn)
        var existingEvent = await _unitOfWork.Events.GetQueryable()
            .AsTracking()
            .Include(e => e.Tickets)
            .FirstOrDefaultAsync(e => e.Id == id, cancellationToken);

        if (existingEvent == null)
        {
            throw new NotFoundException("Event", id);
        }

        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;

        // 2. Ràng buộc: Nếu sự kiện đã kết thúc trong quá khứ -> Không cho cập nhật
        if (existingEvent.EndTime <= utcNow)
        {
            throw new BadRequestException("Không thể cập nhật sự kiện đã kết thúc trong quá khứ.");
        }

        // 3. Nghiệp vụ: Chỉ cho phép chỉnh sửa giá tiền trong vòng 5 ngày trước khi sự kiện bắt đầu
        if (request.Tickets != null && request.Tickets.Any())
        {
            var daysUntilStart = (existingEvent.StartTime - utcNow).TotalDays;
            bool isPriceEditable = daysUntilStart > 0 && daysUntilStart <= 5;

            foreach (var ticketReq in request.Tickets)
            {
                var ticket = existingEvent.Tickets.FirstOrDefault(t => t.Id == ticketReq.Id);
                if (ticket != null && ticket.Price != ticketReq.Price)
                {
                    if (!isPriceEditable)
                    {
                        throw new BadRequestException(
                            $"Không thể thay đổi giá vé lúc này. Chỉ cho phép chỉnh sửa giá vé trong vòng 5 ngày trước khi sự kiện bắt đầu (Thời gian còn lại: {Math.Max(0, Math.Ceiling(daysUntilStart))} ngày).");
                    }
                    ticket.Price = ticketReq.Price;
                }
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
        // 1. Kiểm tra tồn tại (sử dụng tracking)
        var existingEvent = await _unitOfWork.Events.GetQueryable()
            .AsTracking()
            .Include(e => e.Tickets)
            .FirstOrDefaultAsync(e => e.Id == id, cancellationToken);

        if (existingEvent == null)
        {
            throw new NotFoundException("Event", id);
        }

        // 2. Thực hiện Soft Delete cho Sự kiện
        existingEvent.IsDeleted = true;
        _unitOfWork.Events.Update(existingEvent);

        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task<PagedResult<EventSummaryResponse>> GetEventsAsync(EventQueryParameters parameters, CancellationToken cancellationToken = default)
    {
        // Sử dụng EF Core Projection (.ProjectTo) trực tiếp dưới Database
        return await _unitOfWork.Events.GetEventsPagedProjectedAsync(
            parameters, 
            _mapper.ConfigurationProvider, 
            cancellationToken);
    }
}
