using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Infrastructure.Repositories;

/// <summary>
/// Hiện thực các phương thức CRUD cho Ticket.
/// </summary>
public class TicketRepository : GenericRepository<Ticket>, ITicketRepository
{
    public TicketRepository(FlashTicketDbContext context) : base(context)
    {
    }

    public async Task<Ticket?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbSet.FindAsync(new object[] { id }, cancellationToken);
    }

    public async Task<Ticket?> GetByIdWithLockAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .FromSqlInterpolated($"SELECT * FROM Tickets WITH (UPDLOCK, ROWLOCK) WHERE Id = {id}")
            .FirstOrDefaultAsync(cancellationToken);
    }
}