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
        
        // Đảm bảo Id của Event, chuẩn hóa thời gian về UTC và AvailableQuantity = TotalQuantity
        eventEntity.Id = Guid.NewGuid();
        eventEntity.StartTime = NormalizeToUtc(request.StartTime);
        eventEntity.EndTime = NormalizeToUtc(request.EndTime);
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

        // 3. Nghiệp vụ: Tuyệt đối không cho phép thay đổi đơn giá vé sau khi sự kiện đã tạo và mở bán
        if (request.Tickets != null && request.Tickets.Any())
        {
            foreach (var ticketReq in request.Tickets)
            {
                var ticket = existingEvent.Tickets.FirstOrDefault(t => t.Id == ticketReq.Id);
                if (ticket != null && ticket.Price != ticketReq.Price)
                {
                    throw new BadRequestException("Không được phép thay đổi đơn giá vé của sự kiện sau khi đã phát hành nhằm bảo vệ quyền lợi công bằng cho những khách hàng đã mua trước đó.");
                }
            }
        }

        // 4. Tiến hành gán cập nhật thông tin (chuẩn hóa StartTime/EndTime về UTC)
        existingEvent.Title = request.Title;
        existingEvent.Description = request.Description;
        existingEvent.Location = request.Location;
        existingEvent.StartTime = NormalizeToUtc(request.StartTime);
        existingEvent.EndTime = NormalizeToUtc(request.EndTime);

        _unitOfWork.Events.Update(existingEvent);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return _mapper.Map<EventResponse>(existingEvent);
    }

    private static DateTime NormalizeToUtc(DateTime value) =>
        value.Kind == DateTimeKind.Local
            ? value.ToUniversalTime()
            : DateTime.SpecifyKind(value, DateTimeKind.Utc);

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

    public async Task<List<TrendingEventResponse>> GetTrendingEventsAsync(int limit = 5, CancellationToken cancellationToken = default)
    {
        if (limit <= 0) limit = 5;

        var utcNow = _timeProvider.GetUtcNow().UtcDateTime;
        var todayStart = utcNow.Date;
        var todayEnd = todayStart.AddDays(1);

        // 1. Thống kê số vé và doanh thu từ các đơn hàng thành công (Paid) trong ngày hôm nay
        var todayPaidOrders = await _unitOfWork.Orders.GetQueryable()
            .AsNoTracking()
            .Where(o => o.Status == OrderStatus.Paid && o.CreatedAt >= todayStart && o.CreatedAt < todayEnd)
            .Include(o => o.OrderDetails)
                .ThenInclude(d => d.Ticket)
            .ToListAsync(cancellationToken);

        var todayStats = todayPaidOrders
            .SelectMany(o => o.OrderDetails)
            .Where(d => d.Ticket != null)
            .GroupBy(d => d.Ticket.EventId)
            .Select(g => new
            {
                EventId = g.Key,
                DailyQuantity = g.Sum(d => d.Quantity),
                DailyRevenue = g.Sum(d => d.Price * d.Quantity)
            })
            .ToDictionary(s => s.EventId);

        // 2. Lấy danh sách sự kiện chưa bị xóa và còn hiệu lực
        var events = await _unitOfWork.Events.GetQueryable()
            .AsNoTracking()
            .Include(e => e.Tickets)
            .Where(e => !e.IsDeleted && e.EndTime >= utcNow)
            .ToListAsync(cancellationToken);

        // Nếu ít hơn limit sự kiện chưa kết thúc, lấy thêm sự kiện gần đây
        if (events.Count < limit)
        {
            var endedEvents = await _unitOfWork.Events.GetQueryable()
                .AsNoTracking()
                .Include(e => e.Tickets)
                .Where(e => !e.IsDeleted && e.EndTime < utcNow)
                .OrderByDescending(e => e.EndTime)
                .Take(limit - events.Count)
                .ToListAsync(cancellationToken);

            events.AddRange(endedEvents);
        }

        // 3. Xếp hạng độ HOT / Xu hướng:
        // - Ưu tiên doanh thu ngày (DailyRevenue) & số vé bán trong ngày (DailyQuantity)
        // - Tiếp theo là tổng số vé đã bán trong lịch sử (AllTimeSold = TotalQuantity - AvailableQuantity)
        // - Tiếp theo là ngày tạo mới nhất
        var rankedList = events.Select(e =>
        {
            var totalTickets = e.Tickets.Sum(t => t.TotalQuantity);
            var availableTickets = e.Tickets.Sum(t => t.AvailableQuantity);
            var allTimeSold = Math.Max(0, totalTickets - availableTickets);
            var minPrice = e.Tickets.Any() ? e.Tickets.Min(t => (decimal?)t.Price) : 0;

            todayStats.TryGetValue(e.Id, out var stat);
            var dailyQty = stat?.DailyQuantity ?? 0;
            var dailyRev = stat?.DailyRevenue ?? 0m;

            return new
            {
                Event = e,
                DailyQuantity = dailyQty,
                DailyRevenue = dailyRev,
                AllTimeSold = allTimeSold,
                TotalTickets = totalTickets,
                AvailableTickets = availableTickets,
                MinPrice = minPrice
            };
        })
        .OrderByDescending(x => x.DailyRevenue)
        .ThenByDescending(x => x.DailyQuantity)
        .ThenByDescending(x => x.AllTimeSold)
        .ThenByDescending(x => x.Event.CreatedAt)
        .Take(limit)
        .ToList();

        var result = new List<TrendingEventResponse>();
        for (int i = 0; i < rankedList.Count; i++)
        {
            var item = rankedList[i];
            result.Add(new TrendingEventResponse
            {
                Id = item.Event.Id,
                Title = item.Event.Title,
                Description = item.Event.Description,
                Location = item.Event.Location,
                StartTime = item.Event.StartTime,
                EndTime = item.Event.EndTime,
                CreatedAt = item.Event.CreatedAt,
                MinPrice = item.MinPrice,
                TotalAvailableTickets = item.AvailableTickets,
                TotalTickets = item.TotalTickets,
                SoldCount = item.DailyQuantity > 0 ? item.DailyQuantity : item.AllTimeSold,
                DailyRevenue = item.DailyRevenue,
                Rank = i + 1
            });
        }

        return result;
    }
}
