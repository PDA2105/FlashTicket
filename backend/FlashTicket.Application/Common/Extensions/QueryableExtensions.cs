using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Application.Common.Extensions;

public static class QueryableExtensions
{
    /// <summary>
    /// Áp dụng Sắp xếp Động (Dynamic Sorting) dựa trên Whitelist Column Map an toàn
    /// </summary>
    /// <typeparam name="T">Kiểu dữ liệu Entity/DTO</typeparam>
    /// <param name="query">Cầu truy vấn IQueryable ban đầu</param>
    /// <param name="sortBy">Chuỗi sắp xếp</param>
    /// <param name="columnMap">Dictionary ánh xạ tên cột client truyền sang Expression an toàn</param>
    /// <param name="defaultSort">Biểu thức sắp xếp mặc định nếu sortBy rỗng hoặc không hợp lệ</param>
    /// <param name="defaultAscending">Chiều sắp xếp mặc định</param>
    public static IQueryable<T> ApplySorting<T>(
        this IQueryable<T> query,
        string? sortBy,
        Dictionary<string, Expression<Func<T, object>>> columnMap,
        Expression<Func<T, object>>? defaultSort = null,
        bool defaultAscending = true)
    {
        if (string.IsNullOrWhiteSpace(sortBy))
        {
            if (defaultSort != null)
            {
                return defaultAscending 
                    ? query.OrderBy(defaultSort) 
                    : query.OrderByDescending(defaultSort);
            }
            return query;
        }

        // Tách các tiêu chuẩn sắp xếp phân cách bởi dấu phẩy (Multi-sort)
        var sortClauses = sortBy.Split(',', StringSplitOptions.RemoveEmptyEntries);
        bool isFirstClause = true;
        IOrderedQueryable<T>? orderedQuery = null;

        foreach (var clause in sortClauses)
        {
            var trimmedClause = clause.Trim();
            bool isDescending = trimmedClause.EndsWith("_desc", StringComparison.OrdinalIgnoreCase);
            
            // Lấy tên cột bằng cách bỏ đuôi _desc hoặc _asc (nếu có)
            string columnName = isDescending 
                ? trimmedClause[..^5] 
                : (trimmedClause.EndsWith("_asc", StringComparison.OrdinalIgnoreCase) ? trimmedClause[..^4] : trimmedClause);

            // Kiểm tra tên cột trong Whitelist Map (Case-insensitive)
            if (!columnMap.TryGetValue(columnName.ToLowerInvariant(), out var expression))
            {
                // Bỏ qua cột không hợp lệ để bảo vệ SQL Injection & DB Schema
                continue;
            }

            if (isFirstClause)
            {
                orderedQuery = isDescending 
                    ? query.OrderByDescending(expression) 
                    : query.OrderBy(expression);
                isFirstClause = false;
            }
            else
            {
                orderedQuery = isDescending 
                    ? orderedQuery!.ThenByDescending(expression) 
                    : orderedQuery!.ThenBy(expression);
            }
        }

        // Nếu xây dựng được mệnh đề sắp xếp từ các cột hợp lệ
        if (orderedQuery != null)
        {
            return orderedQuery;
        }

        // Fallback về Default Sort nếu toàn bộ các cột client truyền vào đều không hợp lệ
        if (defaultSort != null)
        {
            return defaultAscending 
                ? query.OrderBy(defaultSort) 
                : query.OrderByDescending(defaultSort);
        }

        return query;
    }

    /// <summary>
    /// Thực hiện phân trang trực tiếp trên SQL Server via OFFSET ... FETCH NEXT
    /// </summary>
    public static async Task<PagedResult<T>> ToPagedListAsync<T>(
        this IQueryable<T> source,
        int pageIndex,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        pageIndex = pageIndex < 1 ? 1 : pageIndex;
        pageSize = pageSize < 1 ? 10 : pageSize;

        var count = await source.CountAsync(cancellationToken);
        
        var items = await source
            .Skip((pageIndex - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<T>(items, pageIndex, pageSize, count);
    }
}
