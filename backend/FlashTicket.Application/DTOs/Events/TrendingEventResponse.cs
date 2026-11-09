using System;

namespace FlashTicket.Application.DTOs.Events;

public class TrendingEventResponse : EventSummaryResponse
{
    public int SoldCount { get; set; }
    public decimal DailyRevenue { get; set; }
    public int Rank { get; set; }
}

