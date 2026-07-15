using System;
using System.Threading.Tasks;
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Repositories;

public interface IUserRepository : IGenericRepository<User>
{
    Task<User?> GetByIdAsync(Guid id);
}
