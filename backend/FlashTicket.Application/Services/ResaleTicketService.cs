using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Resale;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.Extensions.Logging;

namespace FlashTicket.Application.Services;

public class ResaleTicketService : IResaleTicketService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDistributedLockService _distributedLockService;
    private readonly ILogger<ResaleTicketService> _logger;

    public ResaleTicketService(
        IUnitOfWork unitOfWork,
        IDistributedLockService distributedLockService,
        ILogger<ResaleTicketService> logger)
    {
        _unitOfWork = unitOfWork;
        _distributedLockService = distributedLockService;
        _logger = logger;
    }

    public async Task<List<ResaleEventSummaryResponse>> GetResaleEventsAsync(CancellationToken cancellationToken = default)
    {
        var activeListings = await _unitOfWork.TicketResales.GetActiveListingsAsync(cancellationToken);

        var groupedEvents = activeListings
            .Where(l => l.TicketItem?.Ticket?.Event != null)
            .GroupBy(l => l.TicketItem.Ticket.EventId)
            .Select(group =>
            {
                var firstItem = group.First();
                var eventItem = firstItem.TicketItem.Ticket.Event;

                return new ResaleEventSummaryResponse
                {
                    EventId = eventItem.Id,
                    EventTitle = eventItem.Title,
                    EventDescription = eventItem.Description,
                    Location = eventItem.Location,
                    StartTime = eventItem.StartTime,
                    EndTime = eventItem.EndTime,
                    AvailableResaleTicketsCount = group.Count(),
                    MinResalePrice = group.Min(x => x.ResalePrice),
                    MaxResalePrice = group.Max(x => x.ResalePrice)
                };
            })
            .OrderBy(e => e.StartTime)
            .ToList();

        return groupedEvents;
    }

    public async Task<List<ResaleListingResponse>> GetListingsByEventIdAsync(Guid eventId, CancellationToken cancellationToken = default)
    {
        var listings = await _unitOfWork.TicketResales.GetActiveListingsByEventIdAsync(eventId, cancellationToken);

        return listings.Select(l =>
        {
            var origPrice = l.OriginalPrice;
            var resalePrice = l.ResalePrice;
            var discountAmount = origPrice > resalePrice ? origPrice - resalePrice : 0;
            var discountPercent = origPrice > 0 && origPrice > resalePrice
                ? (int)Math.Round((discountAmount / origPrice) * 100)
                : 0;

            var ticket = l.TicketItem.Ticket;
            var eventItem = ticket?.Event;

            return new ResaleListingResponse
            {
                Id = l.Id,
                TicketItemId = l.TicketItemId,
                EventId = eventId,
                EventTitle = eventItem?.Title ?? string.Empty,
                EventLocation = eventItem?.Location ?? string.Empty,
                EventStartTime = eventItem?.StartTime ?? DateTime.MinValue,
                EventEndTime = eventItem?.EndTime ?? DateTime.MinValue,
                TicketTypeName = ticket?.TicketType ?? "Vé sự kiện",
                OriginalPrice = origPrice,
                ResalePrice = resalePrice,
                DiscountAmount = discountAmount,
                DiscountPercent = discountPercent,
                SellerId = l.SellerId,
                SellerName = MaskName(l.Seller?.Name),
                Status = l.Status,
                Note = l.Note,
                CreatedAt = l.CreatedAt
            };
        }).ToList();
    }

    public async Task<ResaleListingResponse> CreateListingAsync(
        Guid sellerId,
        CreateResaleListingRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.ResalePrice <= 0)
        {
            throw new BadRequestException("Giá bán lại phải lớn hơn 0 ₫.");
        }

        var ticketItem = await _unitOfWork.TicketItems.GetByIdWithDetailsAsync(request.TicketItemId, cancellationToken);
        if (ticketItem == null)
        {
            throw new NotFoundException("TicketItem", request.TicketItemId);
        }

        if (ticketItem.UserId != sellerId)
        {
            throw new ForbiddenException("Bạn không phải là chủ sở hữu hợp pháp của chiếc vé này.");
        }

        if (ticketItem.IsUsed)
        {
            throw new BadRequestException("Vé này đã được check-in hoặc đổi vé cứng, không thể đăng bán lại.");
        }

        if (ticketItem.IsListedForResale)
        {
            throw new BadRequestException("Chiếc vé này hiện đang được đăng bán trên sàn Resale.");
        }

        if (ticketItem.TransferCount >= ticketItem.MaxAllowedTransfers)
        {
            throw new BadRequestException($"Vé này đã đạt giới hạn chuyển nhượng tối đa ({ticketItem.MaxAllowedTransfers} lần) để phòng chống phe vé.");
        }

        var originalPrice = ticketItem.Ticket?.Price ?? 0;
        if (request.ResalePrice > originalPrice * 1.2m)
        {
            throw new BadRequestException("Để chống tình trạng phe vé đầu cơ, giá bán lại không được vượt quá 120% giá vé gốc.");
        }

        ticketItem.MarkAsListedForResale();

        var listing = new TicketResaleListing(
            ticketItemId: ticketItem.Id,
            sellerId: sellerId,
            originalPrice: originalPrice,
            resalePrice: request.ResalePrice,
            note: request.Note?.Trim()
        );

        await _unitOfWork.TicketResales.AddAsync(listing, cancellationToken);
        _unitOfWork.TicketItems.Update(ticketItem);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Người dùng #{SellerId} đã đăng bán vé #{TicketItemId} với giá {Price:N0} ₫.",
            sellerId, ticketItem.Id, request.ResalePrice);

        var eventItem = ticketItem.Ticket?.Event;

        return new ResaleListingResponse
        {
            Id = listing.Id,
            TicketItemId = ticketItem.Id,
            EventId = eventItem?.Id ?? Guid.Empty,
            EventTitle = eventItem?.Title ?? string.Empty,
            EventLocation = eventItem?.Location ?? string.Empty,
            EventStartTime = eventItem?.StartTime ?? DateTime.MinValue,
            EventEndTime = eventItem?.EndTime ?? DateTime.MinValue,
            TicketTypeName = ticketItem.Ticket?.TicketType ?? "Vé sự kiện",
            OriginalPrice = originalPrice,
            ResalePrice = listing.ResalePrice,
            DiscountAmount = originalPrice > listing.ResalePrice ? originalPrice - listing.ResalePrice : 0,
            DiscountPercent = originalPrice > 0 && originalPrice > listing.ResalePrice ? (int)Math.Round((originalPrice - listing.ResalePrice) / originalPrice * 100) : 0,
            SellerId = sellerId,
            SellerName = "Bạn",
            Status = listing.Status,
            Note = listing.Note,
            CreatedAt = listing.CreatedAt
        };
    }

    public async Task<bool> CancelListingAsync(
        Guid sellerId,
        Guid listingId,
        CancellationToken cancellationToken = default)
    {
        var listing = await _unitOfWork.TicketResales.GetByIdWithDetailsAsync(listingId, cancellationToken);
        if (listing == null)
        {
            throw new NotFoundException("TicketResaleListing", listingId);
        }

        if (listing.SellerId != sellerId)
        {
            throw new ForbiddenException("Bạn không có quyền hủy tin đăng bán vé này.");
        }

        listing.Cancel(sellerId);
        listing.TicketItem.CancelResaleListing();

        _unitOfWork.TicketResales.Update(listing);
        _unitOfWork.TicketItems.Update(listing.TicketItem);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Người dùng #{SellerId} đã hủy đăng bán vé #{ListingId}.", sellerId, listingId);
        return true;
    }

    public async Task<bool> CancelListingByTicketItemIdAsync(
        Guid sellerId,
        Guid ticketItemId,
        CancellationToken cancellationToken = default)
    {
        var listings = await _unitOfWork.TicketResales.GetListingsBySellerIdAsync(sellerId, cancellationToken);
        var activeListing = listings.FirstOrDefault(l => l.TicketItemId == ticketItemId && l.Status == ResaleListingStatus.Available);

        if (activeListing == null)
        {
            // Fallback: nếu vé bị cờ IsListedForResale nhưng không tìm thấy listing active, mở khóa cờ vé
            var ticketItem = await _unitOfWork.TicketItems.GetByIdAsync(ticketItemId, cancellationToken);
            if (ticketItem != null && ticketItem.IsListedForResale && ticketItem.UserId == sellerId)
            {
                ticketItem.CancelResaleListing();
                _unitOfWork.TicketItems.Update(ticketItem);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
                return true;
            }
            throw new NotFoundException("Không tìm thấy tin đăng bán lại đang hoạt động của chiếc vé này.");
        }

        return await CancelListingAsync(sellerId, activeListing.Id, cancellationToken);
    }

    public async Task<PurchaseResaleTicketResponse> PurchaseResaleTicketAsync(
        Guid buyerId,
        Guid listingId,
        CancellationToken cancellationToken = default)
    {
        string lockKey = $"lock:resale:{listingId}";

        // 1. Xin cấp khóa phân tán Redis chống Race Condition khi nhiều người cùng bấm mua 1 vé
        var lockValue = await _distributedLockService.AcquireLockAsync(
            key: lockKey,
            expiry: TimeSpan.FromSeconds(7),
            waitTime: TimeSpan.FromSeconds(3),
            retryDelay: TimeSpan.FromMilliseconds(50),
            cancellationToken: cancellationToken);

        if (lockValue == null)
        {
            _logger.LogWarning("Tranh chấp cao độ: Không thể lấy được Lock cho vé Resale {ListingId} của Buyer {BuyerId}", listingId, buyerId);
            throw new BadRequestException("Vé này đang có người khác thao tác đặt mua. Vui lòng thử lại sau vài giây!");
        }

        try
        {
            await _unitOfWork.BeginTransactionAsync(cancellationToken);

            try
            {
                var listing = await _unitOfWork.TicketResales.GetByIdWithDetailsAsync(listingId, cancellationToken);
                if (listing == null)
                {
                    throw new NotFoundException("TicketResaleListing", listingId);
                }

                if (listing.Status != ResaleListingStatus.Available || listing.TicketItem.IsUsed)
                {
                    throw new BadRequestException("Vé này đã được mua hoặc không còn mở bán trên sàn Resale.");
                }

                if (listing.SellerId == buyerId)
                {
                    throw new BadRequestException("Bạn không thể tự mua lại chiếc vé do chính bạn đăng bán.");
                }

                var buyer = await _unitOfWork.Users.GetByIdAsync(buyerId, cancellationToken);
                if (buyer == null)
                {
                    throw new NotFoundException("User", buyerId);
                }

                var ticketItem = listing.TicketItem;
                var oldQr = ticketItem.QrCodeToken;
                var sellerId = listing.SellerId;

                // 1. Chốt trạng thái mua trên Listing
                listing.CompletePurchase(buyerId);

                // 2. Chuyển quyền sở hữu vé sang người mua, hủy mã QR cũ, sinh mã QR mới
                ticketItem.TransferTo(buyerId);

                // 3. Ghi log kiểm toán chuyển nhượng
                var transferHistory = new TicketTransferHistory
                {
                    Id = Guid.NewGuid(),
                    TicketItemId = ticketItem.Id,
                    FromUserId = sellerId,
                    ToUserId = buyerId,
                    OldQrCodeToken = oldQr,
                    NewQrCodeToken = ticketItem.QrCodeToken,
                    TransferredAt = DateTime.UtcNow
                };

                await _unitOfWork.TicketTransferHistories.AddAsync(transferHistory, cancellationToken);
                _unitOfWork.TicketResales.Update(listing);
                _unitOfWork.TicketItems.Update(ticketItem);

                await _unitOfWork.SaveChangesAsync(cancellationToken);
                await _unitOfWork.CommitTransactionAsync(cancellationToken);

                _logger.LogInformation("Giao dịch mua vé Resale thành công! Vé #{TicketId} chuyển từ #{SellerId} sang #{BuyerId}.",
                    ticketItem.Id, sellerId, buyerId);

                var eventItem = ticketItem.Ticket?.Event;

                return new PurchaseResaleTicketResponse(
                    Success: true,
                    Message: "Giao dịch mua vé chuyển nhượng thành công! Vé đã được bảo đảm và chuyển thẳng vào ví vé của bạn.",
                    NewTicketItemId: ticketItem.Id,
                    NewQrCodeToken: ticketItem.QrCodeToken,
                    EventId: eventItem?.Id ?? Guid.Empty,
                    EventTitle: eventItem?.Title ?? "Sự kiện",
                    TicketTypeName: ticketItem.Ticket?.TicketType ?? "Vé sự kiện",
                    PricePaid: listing.ResalePrice,
                    PurchasedAt: DateTime.UtcNow
                );
            }
            catch (Exception ex)
            {
                await _unitOfWork.RollbackTransactionAsync(cancellationToken);
                _logger.LogError(ex, "Lỗi khi xử lý mua vé Resale #{ListingId}.", listingId);
                throw;
            }
        }
        finally
        {
            await _distributedLockService.ReleaseLockAsync(lockKey, lockValue);
        }
    }

    /// <summary>
    /// Hàm ẩn danh tên người bán bảo vệ quyền riêng tư theo chuẩn Ticketbox (ví dụ: "Nguyễn Văn A" -> "Nguyễn V.***")
    /// </summary>
    private static string MaskName(string? fullName)
    {
        if (string.IsNullOrWhiteSpace(fullName)) return "Người bán ẩn danh";

        var parts = fullName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length <= 1) return parts[0].Length > 2 ? parts[0][..2] + "***" : parts[0] + "***";

        var firstName = parts[0];
        var middleOrLast = parts[1][0] + ".***";
        return $"{firstName} {middleOrLast}";
    }
}

