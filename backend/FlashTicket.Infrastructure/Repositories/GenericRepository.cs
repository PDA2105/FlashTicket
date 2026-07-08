using System.Linq.Expressions;
using FlashTicket.Application.Repositories;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Infrastructure.Repositories;

/// <summary>
/// Hiện thực CRUD chung bằng EF Core.
/// Sử dụng DbSet<T> để thao tác với Database.
/// </summary>
public class GenericRepository<T> : IGenericRepository<T> where T : class
{
    // DbContext được inject vào qua constructor.
    // Đây là lý do duy nhất Infrastructure được biết đến FlashTicketDbContext.
    protected readonly FlashTicketDbContext _context;

    protected readonly DbSet<T> _dbSet;

    public GenericRepository(FlashTicketDbContext context)
    {
        _context = context;
        _dbSet = context.Set<T>(); // EF Core tự tìm DbSet khớp với kiểu T
    }

    public async Task<T?> GetByIdAsync(int id)
    {
        return await _dbSet.FindAsync(id);
    }

    public async Task<IEnumerable<T>> GetAllAsync()
    {
        return await _dbSet.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<T>> FindAsync(Expression<Func<T, bool>> expression)
    {
        // Where lọc theo điều kiện, AsNoTracking tăng hiệu năng vì chỉ đọc
        return await _dbSet.Where(expression).AsNoTracking().ToListAsync();
    }

    public async Task AddAsync(T entity)
    {
        await _dbSet.AddAsync(entity);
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