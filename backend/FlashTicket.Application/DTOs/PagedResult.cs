using System;
using System.Collections.Generic;

namespace FlashTicket.Application.DTOs;

public class PagedResult<T>
{
    public List<T> Items { get; set; } = new();
    public int PageIndex { get; set; }
    public int PageSize { get; set; }
    public int TotalCount { get; set; }
    public int TotalPages => PageSize > 0 ? (int)Math.Ceiling(TotalCount / (double)PageSize) : 0;

    /// <summary>
    /// Cho biết có trang trước đó hay không
    /// </summary>
    public bool HasPreviousPage => PageIndex > 1;

    /// <summary>
    /// Cho biết có trang tiếp theo hay không
    /// </summary>
    public bool HasNextPage => PageIndex < TotalPages;

    public PagedResult() { }

    public PagedResult(List<T> items, int pageIndex, int pageSize, int totalCount)
    {
        Items = items;
        PageIndex = pageIndex;
        PageSize = pageSize;
        TotalCount = totalCount;
    }
}
