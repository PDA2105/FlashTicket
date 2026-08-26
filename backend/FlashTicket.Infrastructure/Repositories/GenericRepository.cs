using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Repositories;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Infrastructure.Repositories;

/// <summary>
/// Hiện thực CRUD chung bằng EF Core.
/// Sử dụng DbSet<T> để thao tác với Database.
/// </summary>
public class GenericRepository<T> : IGenericRepository<T> where T : class
{
    protected readonly FlashTicketDbContext _context;
    protected readonly DbSet<T> _dbSet;

    public GenericRepository(FlashTicketDbContext context)
    {
        _context = context;
        _dbSet = context.Set<T>();
    }

    public IQueryable<T> GetQueryable()
    {
        return _dbSet.AsNoTracking().AsQueryable();
    }

    public async Task<T?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _dbSet.FindAsync(new object[] { id }, cancellationToken);
    }

    public async Task<IReadOnlyList<T>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _dbSet.AsNoTracking().ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<T>> FindAsync(Expression<Func<T, bool>> expression, CancellationToken cancellationToken = default)
    {
        return await _dbSet.Where(expression).AsNoTracking().ToListAsync(cancellationToken);
    }

    public async Task AddAsync(T entity, CancellationToken cancellationToken = default)
    {
        await _dbSet.AddAsync(entity, cancellationToken);
    }

    public void Update(T entity)
    {
        _dbSet.Update(entity);
    }

    public void Delete(T entity)
    {
        _dbSet.Remove(entity);
    }
}