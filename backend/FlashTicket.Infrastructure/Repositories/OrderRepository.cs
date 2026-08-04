using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;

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
}
