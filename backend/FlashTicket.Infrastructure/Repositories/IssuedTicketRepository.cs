using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Infrastructure.Repositories;

public class IssuedTicketRepository : GenericRepository<IssuedTicket>, IIssuedTicketRepository
{
    public IssuedTicketRepository(FlashTicketDbContext context) : base(context)
    {
    }

    public async Task<List<IssuedTicket>> GetByOrderIdAsync(Guid orderId, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(it => it.TicketType)
                .ThenInclude(t => t.Event)
            .Where(it => it.OrderId == orderId)
            .ToListAsync(cancellationToken);
    }
}
