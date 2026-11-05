using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Infrastructure.Repositories;

public class TicketItemRepository : GenericRepository<TicketItem>, ITicketItemRepository
{
    public TicketItemRepository(FlashTicketDbContext context) : base(context)
    {
    }

    public async Task<TicketItem?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbSet.FindAsync(new object[] { id }, cancellationToken);
    }

    public async Task<TicketItem?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(t => t.User)
            .Include(t => t.Order)
            .Include(t => t.Ticket)
                .ThenInclude(tk => tk.Event)
            .FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
    }

    public async Task<List<TicketItem>> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(t => t.User)
            .Include(t => t.Order)
            .Include(t => t.Ticket)
                .ThenInclude(tk => tk.Event)
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<List<TicketItem>> GetByOrderIdAsync(Guid orderId, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(t => t.User)
            .Include(t => t.Order)
            .Include(t => t.Ticket)
                .ThenInclude(tk => tk.Event)
            .Where(t => t.OrderId == orderId)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<TicketItem?> GetByQrCodeTokenAsync(string qrCodeToken, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(t => t.User)
            .Include(t => t.Order)
            .Include(t => t.Ticket)
                .ThenInclude(tk => tk.Event)
            .FirstOrDefaultAsync(t => t.QrCodeToken == qrCodeToken, cancellationToken);
    }
}
