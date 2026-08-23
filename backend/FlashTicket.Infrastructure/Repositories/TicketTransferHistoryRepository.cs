using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Infrastructure.Repositories;

public class TicketTransferHistoryRepository : GenericRepository<TicketTransferHistory>, ITicketTransferHistoryRepository
{
    public TicketTransferHistoryRepository(FlashTicketDbContext context) : base(context)
    {
    }
}
