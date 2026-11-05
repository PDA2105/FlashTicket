using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Infrastructure.Repositories;

public class TicketResaleRepository : GenericRepository<TicketResaleListing>, ITicketResaleRepository
{
    public TicketResaleRepository(FlashTicketDbContext context) : base(context)
    {
    }

    public async Task<TicketResaleListing?> GetByIdWithDetailsAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(r => r.Seller)
            .Include(r => r.Buyer)
            .Include(r => r.TicketItem)
                .ThenInclude(ti => ti.Ticket)
                    .ThenInclude(tk => tk.Event)
            .FirstOrDefaultAsync(r => r.Id == id, cancellationToken);
    }

    public async Task<List<TicketResaleListing>> GetActiveListingsByEventIdAsync(Guid eventId, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(r => r.Seller)
            .Include(r => r.TicketItem)
                .ThenInclude(ti => ti.Ticket)
                    .ThenInclude(tk => tk.Event)
            .Where(r => r.Status == ResaleListingStatus.Available &&
                        r.TicketItem.Ticket.EventId == eventId &&
                        !r.TicketItem.IsUsed)
            .OrderBy(r => r.ResalePrice)
            .ToListAsync(cancellationToken);
    }

    public async Task<List<TicketResaleListing>> GetActiveListingsAsync(CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(r => r.Seller)
            .Include(r => r.TicketItem)
                .ThenInclude(ti => ti.Ticket)
                    .ThenInclude(tk => tk.Event)
            .Where(r => r.Status == ResaleListingStatus.Available && !r.TicketItem.IsUsed)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<List<TicketResaleListing>> GetListingsBySellerIdAsync(Guid sellerId, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(r => r.TicketItem)
                .ThenInclude(ti => ti.Ticket)
                    .ThenInclude(tk => tk.Event)
            .Where(r => r.SellerId == sellerId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync(cancellationToken);
    }
}

