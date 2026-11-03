using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs.Reports;

public class EventFinanceSummaryDto
{
    public Guid EventId { get; set; }
    public string EventTitle { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public int TotalTickets { get; set; }
    public int SoldTickets { get; set; }
    public int AvailableTickets { get; set; }
    public double OccupancyRate { get; set; } // % vé đã bán
    public decimal GrossRevenue { get; set; }  // Tổng doanh thu gộp (VND)
    public decimal PlatformFee { get; set; }  // Chiết khấu sàn FlashTicket thu
    public decimal NetPayout { get; set; }     // Thực nhận của Ban Tổ Chức sự kiện
}

public class FinanceReportResponse
{
    public decimal TotalGrossRevenue { get; set; }
    public decimal CommissionRate { get; set; } // Tỷ lệ chiết khấu (mặc định 0.05m = 5%)
    public decimal TotalPlatformFee { get; set; }
    public decimal TotalNetPayout { get; set; }
    public int TotalTicketsSold { get; set; }
    public int TotalEventsCount { get; set; }
    public List<EventFinanceSummaryDto> Events { get; set; } = new();
}

