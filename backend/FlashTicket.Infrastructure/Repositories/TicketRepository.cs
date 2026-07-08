using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Infrastructure.Repositories;

/// <summary>
/// Hiện thực các phương thức CRUD cho Ticket.
/// </summary>
public class TicketRepository : GenericRepository<Ticket>, ITicketRepository
{
    public TicketRepository(FlashTicketDbContext context) : base(context)
    {
    }
}