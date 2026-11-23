using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Infrastructure.Repositories;

public class OrderRepository : GenericRepository<Order>, IOrderRepository
{
    public OrderRepository(FlashTicketDbContext context) : base(context)
    {
    }

    public async Task<Order?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbSet.FindAsync(new object[] { id }, cancellationToken);
    }

    public async Task<Order?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(o => o.User)
            .Include(o => o.OrderDetails)
                .ThenInclude(od => od.Ticket)
                    .ThenInclude(t => t.Event)
            .Include(o => o.IssuedTickets)
                .ThenInclude(it => it.TicketType)
                    .ThenInclude(t => t.Event)
            .FirstOrDefaultAsync(o => o.Id == id, cancellationToken);
    }

    public async Task<List<Order>> GetExpiredPendingOrdersAsync(DateTime expireThreshold, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(o => o.OrderDetails)
                .ThenInclude(od => od.Ticket)
            .Where(o => o.Status == OrderStatus.Pending && o.CreatedAt <= expireThreshold)
            .ToListAsync(cancellationToken);
    }
}
