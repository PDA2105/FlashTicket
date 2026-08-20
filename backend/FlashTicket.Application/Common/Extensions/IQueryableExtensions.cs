using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using AutoMapper.QueryableExtensions;
using FlashTicket.Application.DTOs;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Application.Common.Extensions;

public static class IQueryableExtensions
{
    /// <summary>
    /// Thực hiện SQL Projection (.ProjectTo) trực tiếp trên IQueryable và trả về PagedResult
    /// </summary>
    public static async Task<PagedResult<TDestination>> ToPagedListProjectedAsync<TSource, TDestination>(
        this IQueryable<TSource> query,
        IConfigurationProvider configuration,
        int pageIndex,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        pageIndex = pageIndex < 1 ? 1 : pageIndex;
        pageSize = pageSize < 1 ? 10 : pageSize;

        var count = await query.CountAsync(cancellationToken);

        var items = await query
            .ProjectTo<TDestination>(configuration)
            .Skip((pageIndex - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<TDestination>
        {
            Items = items,
            PageIndex = pageIndex,
            PageSize = pageSize,
            TotalCount = count
        };
    }
}
