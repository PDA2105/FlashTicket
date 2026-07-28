using System;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Infrastructure.Repositories;

public class UserRepository : GenericRepository<User>, IUserRepository
{
    public UserRepository(FlashTicketDbContext context) : base(context)
    {
    }

    public async Task<User?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        return await _dbSet.FindAsync(new object[] { id }, cancellationToken);
    }
}

