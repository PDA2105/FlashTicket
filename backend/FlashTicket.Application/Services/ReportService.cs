using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.DTOs.Reports;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Application.Services;

public class ReportService : IReportService
{
    private readonly IUnitOfWork _unitOfWork;

    public ReportService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<FinanceReportResponse> GetFinanceReportAsync(
        decimal commissionRate = 0.05m, 
        CancellationToken cancellationToken = default)
    {
        // 1. Lấy danh sách tất cả sự kiện kèm các hạng vé
        var events = await _unitOfWork.Events.GetQueryable()
            .Include(e => e.Tickets)
            .OrderByDescending(e => e.StartTime)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        // 2. Lấy danh sách chi tiết các đơn hàng hợp lệ (Paid và Pending)
        var validOrders = await _unitOfWork.Orders.GetQueryable()
            .Where(o => o.Status == OrderStatus.Paid || o.Status == OrderStatus.Pending)
            .Include(o => o.OrderDetails)
                .ThenInclude(d => d.Ticket)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var eventFinances = new List<EventFinanceSummaryDto>();

        foreach (var ev in events)
        {
            var totalTickets = ev.Tickets.Sum(t => t.TotalQuantity);
            var availableTickets = ev.Tickets.Sum(t => t.AvailableQuantity);
            var soldTickets = Math.Max(0, totalTickets - availableTickets);

            // Tính doanh thu thực tế từ OrderDetails thuộc sự kiện này
            var eventTicketIds = ev.Tickets.Select(t => t.Id).ToHashSet();
            var eventOrderDetails = validOrders
                .SelectMany(o => o.OrderDetails)
                .Where(d => eventTicketIds.Contains(d.TicketId))
                .ToList();

            decimal grossRevenue = eventOrderDetails.Sum(d => d.Price * d.Quantity);

            // Nếu chưa có OrderDetail tương ứng nhưng tồn kho đã bị trừ (do mua vé), fallback theo giá vé snapshot
            if (grossRevenue == 0 && soldTickets > 0)
            {
                grossRevenue = ev.Tickets.Sum(t => (t.TotalQuantity - t.AvailableQuantity) * t.Price);
            }

            var platformFee = Math.Round(grossRevenue * commissionRate, 0);
            var netPayout = grossRevenue - platformFee;
            var occupancyRate = totalTickets > 0 ? Math.Round((double)soldTickets / totalTickets * 100, 1) : 0;

            eventFinances.Add(new EventFinanceSummaryDto
            {
                EventId = ev.Id,
                EventTitle = ev.Title,
                Location = ev.Location,
                StartTime = ev.StartTime,
                TotalTickets = totalTickets,
                SoldTickets = soldTickets,
                AvailableTickets = availableTickets,
                OccupancyRate = occupancyRate,
                GrossRevenue = grossRevenue,
                PlatformFee = platformFee,
                NetPayout = netPayout
            });
        }

        var totalGross = eventFinances.Sum(e => e.GrossRevenue);
        var totalFee = eventFinances.Sum(e => e.PlatformFee);
        var totalPayout = eventFinances.Sum(e => e.NetPayout);
        var totalSold = eventFinances.Sum(e => e.SoldTickets);

        return new FinanceReportResponse
        {
            TotalGrossRevenue = totalGross,
            CommissionRate = commissionRate,
            TotalPlatformFee = totalFee,
            TotalNetPayout = totalPayout,
            TotalTicketsSold = totalSold,
            TotalEventsCount = events.Count,
            Events = eventFinances
        };
    }

    public async Task<EventTicketOperationsResponse> GetEventTicketOperationsAsync(
        Guid eventId,
        EventTicketOperationsFilterRequest filter,
        CancellationToken cancellationToken = default)
    {
        // 1. Tìm thông tin sự kiện (Read-only với AsNoTracking)
        var ev = await _unitOfWork.Events.GetQueryable()
            .Include(e => e.Tickets)
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == eventId, cancellationToken);

        if (ev == null)
        {
            throw new NotFoundException("Event", eventId);
        }

        var eventTicketIds = ev.Tickets.Select(t => t.Id).ToHashSet();
        var ticketTypes = ev.Tickets.Select(t => t.TicketType).Distinct().ToList();
        var totalCapacity = ev.Tickets.Sum(t => t.TotalQuantity);

        // 2. Lấy các TicketItems thuộc đơn hàng đang có hiệu lực (Paid hoặc đang giữ chỗ Pending),
        // loại bỏ đơn đã Hủy (Cancelled) hoặc Hết hạn giữ chỗ (Expired) vì tồn kho đã hoàn trả.
        var allTicketItems = await _unitOfWork.TicketItems.GetQueryable()
            .Where(ti => eventTicketIds.Contains(ti.TicketId) &&
                         ti.Order != null &&
                         (ti.Order.Status == OrderStatus.Paid || ti.Order.Status == OrderStatus.Pending))
            .Include(ti => ti.Ticket)
            .Include(ti => ti.User)
            .Include(ti => ti.Order)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        // 3. Lấy tất cả Resale Listings của sự kiện này
        var allResaleListings = await _unitOfWork.TicketResales.GetQueryable()
            .Where(rl => eventTicketIds.Contains(rl.TicketItem.TicketId))
            .Include(rl => rl.TicketItem)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var activeResaleMap = allResaleListings
            .GroupBy(rl => rl.TicketItemId)
            .ToDictionary(g => g.Key, g => g.OrderByDescending(x => x.CreatedAt).First());

        // 4. Tính toán Metrics tổng quan
        int totalSold = allTicketItems.Count(ti => ti.Order != null && ti.Order.Status == OrderStatus.Paid);
        int totalPending = allTicketItems.Count(ti => ti.Order != null && ti.Order.Status == OrderStatus.Pending);
        int totalCheckedIn = allTicketItems.Count(ti => ti.Order != null && ti.Order.Status == OrderStatus.Paid && ti.IsUsed);
        double checkInRate = totalSold > 0 ? Math.Round((double)totalCheckedIn / totalSold * 100, 1) : 0;
        int totalResaleListed = allResaleListings.Count;
        int totalResaleSold = allResaleListings.Count(rl => rl.Status == ResaleListingStatus.Sold);
        decimal totalOriginalRevenue = allTicketItems
            .Where(ti => ti.Order != null && ti.Order.Status == OrderStatus.Paid)
            .Sum(ti => ti.Ticket.Price);
        decimal totalResaleVolume = allResaleListings
            .Where(rl => rl.Status == ResaleListingStatus.Sold)
            .Sum(rl => rl.ResalePrice);

        // 5. Tính toán Daily Stats (Thống kê theo từng ngày)
        var dateSet = new HashSet<DateOnly>();
        foreach (var ti in allTicketItems)
        {
            dateSet.Add(DateOnly.FromDateTime(ti.CreatedAt));
            if (ti.UsedAt.HasValue)
            {
                dateSet.Add(DateOnly.FromDateTime(ti.UsedAt.Value));
            }
        }
        foreach (var rl in allResaleListings)
        {
            dateSet.Add(DateOnly.FromDateTime(rl.CreatedAt));
            if (rl.SoldAt.HasValue)
            {
                dateSet.Add(DateOnly.FromDateTime(rl.SoldAt.Value));
            }
        }

        var dailyStats = new List<DailyEventTicketStatDto>();
        foreach (var date in dateSet.OrderByDescending(d => d))
        {
            var purchasedOnDate = allTicketItems.Where(ti =>
                ti.Order != null && ti.Order.Status == OrderStatus.Paid &&
                DateOnly.FromDateTime(ti.CreatedAt) == date).ToList();

            var checkedInOnDate = allTicketItems.Where(ti =>
                ti.UsedAt.HasValue &&
                DateOnly.FromDateTime(ti.UsedAt.Value) == date).ToList();

            var resaleListedOnDate = allResaleListings.Where(rl =>
                DateOnly.FromDateTime(rl.CreatedAt) == date).ToList();

            var resaleSoldOnDate = allResaleListings.Where(rl =>
                rl.Status == ResaleListingStatus.Sold &&
                rl.SoldAt.HasValue &&
                DateOnly.FromDateTime(rl.SoldAt.Value) == date).ToList();

            dailyStats.Add(new DailyEventTicketStatDto
            {
                Date = date.ToString("yyyy-MM-dd"),
                PurchasedCount = purchasedOnDate.Count,
                PurchasedAmount = purchasedOnDate.Sum(ti => ti.Ticket.Price),
                CheckedInCount = checkedInOnDate.Count,
                ResaleListedCount = resaleListedOnDate.Count,
                ResaleSoldCount = resaleSoldOnDate.Count,
                ResaleSoldAmount = resaleSoldOnDate.Sum(rl => rl.ResalePrice)
            });
        }

        // 6. Lọc danh sách Ticket Items cho bảng chi tiết
        var filteredQuery = allTicketItems.AsEnumerable();

        if (filter.FromDate.HasValue)
        {
            var from = filter.FromDate.Value.Date;
            filteredQuery = filteredQuery.Where(ti => ti.CreatedAt.Date >= from || (ti.UsedAt.HasValue && ti.UsedAt.Value.Date >= from));
        }

        if (filter.ToDate.HasValue)
        {
            var to = filter.ToDate.Value.Date;
            filteredQuery = filteredQuery.Where(ti => ti.CreatedAt.Date <= to || (ti.UsedAt.HasValue && ti.UsedAt.Value.Date <= to));
        }

        if (!string.IsNullOrWhiteSpace(filter.TicketTypeName) && filter.TicketTypeName != "all")
        {
            filteredQuery = filteredQuery.Where(ti => ti.Ticket.TicketType.Equals(filter.TicketTypeName, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(filter.Status) && filter.Status != "all")
        {
            switch (filter.Status.ToLower())
            {
                case "pending":
                    filteredQuery = filteredQuery.Where(ti => ti.Order != null && ti.Order.Status == OrderStatus.Pending);
                    break;
                case "valid":
                    filteredQuery = filteredQuery.Where(ti =>
                        ti.Order != null &&
                        ti.Order.Status == OrderStatus.Paid &&
                        !ti.IsUsed &&
                        !ti.IsListedForResale);
                    break;
                case "used":
                    filteredQuery = filteredQuery.Where(ti => ti.Order != null && ti.Order.Status == OrderStatus.Paid && ti.IsUsed);
                    break;
                case "resale_available":
                    filteredQuery = filteredQuery.Where(ti => ti.Order != null && ti.Order.Status == OrderStatus.Paid && ti.IsListedForResale);
                    break;
                case "resale_sold":
                    filteredQuery = filteredQuery.Where(ti =>
                        ti.Order != null &&
                        ti.Order.Status == OrderStatus.Paid &&
                        activeResaleMap.TryGetValue(ti.Id, out var rl) &&
                        rl.Status == ResaleListingStatus.Sold);
                    break;
            }
        }

        if (!string.IsNullOrWhiteSpace(filter.SearchTerm))
        {
            var search = filter.SearchTerm.Trim().ToLower();
            filteredQuery = filteredQuery.Where(ti =>
                (ti.Order != null && ti.Order.Status == OrderStatus.Paid && ti.QrCodeToken != null && ti.QrCodeToken.ToLower().Contains(search)) ||
                (ti.User != null && ti.User.Name != null && ti.User.Name.ToLower().Contains(search)) ||
                (ti.User != null && ti.User.Email != null && ti.User.Email.ToLower().Contains(search)) ||
                (ti.Ticket != null && ti.Ticket.TicketType.ToLower().Contains(search)));
        }

        var totalItems = filteredQuery.Count();
        var pageIndex = filter.PageIndex <= 0 ? 1 : filter.PageIndex;
        var pageSize = filter.PageSize <= 0 ? 20 : filter.PageSize;

        var pagedItems = filteredQuery
            .OrderByDescending(ti => ti.CreatedAt)
            .Skip((pageIndex - 1) * pageSize)
            .Take(pageSize)
            .Select(ti =>
            {
                activeResaleMap.TryGetValue(ti.Id, out var resale);
                var orderStatus = ti.Order?.Status ?? OrderStatus.Pending;
                var isPaid = orderStatus == OrderStatus.Paid;

                return new EventTicketItemOperationDto
                {
                    Id = ti.Id,
                    OrderId = ti.OrderId,
                    OrderStatus = orderStatus,
                    TicketTypeName = ti.Ticket?.TicketType ?? "Vé",
                    OriginalPrice = ti.Ticket?.Price ?? 0,
                    OwnerName = ti.User?.Name ?? "Khách hàng",
                    OwnerEmail = ti.User?.Email ?? "",
                    QrCodeToken = isPaid ? ti.QrCodeToken : string.Empty,
                    IsUsed = ti.IsUsed,
                    UsedAt = ti.UsedAt,
                    IsListedForResale = ti.IsListedForResale,
                    ResaleStatus = resale?.Status,
                    ResalePrice = resale?.ResalePrice,
                    TransferCount = ti.TransferCount,
                    CreatedAt = ti.CreatedAt
                };
            })
            .ToList();

        var pagedResult = new PagedResult<EventTicketItemOperationDto>(pagedItems, pageIndex, pageSize, totalItems);

        return new EventTicketOperationsResponse
        {
            EventId = ev.Id,
            EventTitle = ev.Title,
            Location = ev.Location,
            StartTime = ev.StartTime,
            EndTime = ev.EndTime,
            TotalCapacity = totalCapacity,
            TotalSold = totalSold,
            TotalPending = totalPending,
            TotalCheckedIn = totalCheckedIn,
            CheckInRate = checkInRate,
            TotalResaleListed = totalResaleListed,
            TotalResaleSold = totalResaleSold,
            TotalOriginalRevenue = totalOriginalRevenue,
            TotalResaleVolume = totalResaleVolume,
            TicketTypes = ticketTypes,
            DailyStats = dailyStats,
            Tickets = pagedResult
        };
    }
}

