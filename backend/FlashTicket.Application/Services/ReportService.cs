using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Reports;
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
}

