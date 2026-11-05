using System;

namespace FlashTicket.Domain.Entities;

public static class ResaleListingStatus
{
    public const string Available = "Available";
    public const string Sold = "Sold";
    public const string Cancelled = "Cancelled";
}

public class TicketResaleListing
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TicketItemId { get; set; }
    public Guid SellerId { get; set; }
    public Guid? BuyerId { get; private set; }
    public decimal OriginalPrice { get; set; }
    public decimal ResalePrice { get; set; }
    public string Status { get; private set; } = ResaleListingStatus.Available;
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? SoldAt { get; private set; }

    // Navigation Properties
    public virtual TicketItem TicketItem { get; set; } = null!;
    public virtual User Seller { get; set; } = null!;
    public virtual User? Buyer { get; set; }

    public TicketResaleListing()
    {
    }

    public TicketResaleListing(
        Guid ticketItemId,
        Guid sellerId,
        decimal originalPrice,
        decimal resalePrice,
        string? note = null)
    {
        if (resalePrice <= 0)
        {
            throw new InvalidOperationException("Giá bán lại phải lớn hơn 0 ₫.");
        }

        // Quy tắc bảo vệ người mua chống phe vé: Giá bán lại không được vượt quá 120% giá gốc
        if (resalePrice > originalPrice * 1.2m)
        {
            throw new InvalidOperationException("Để chống tình trạng phe vé đầu cơ, giá bán lại không được vượt quá 120% giá vé gốc.");
        }

        Id = Guid.NewGuid();
        TicketItemId = ticketItemId;
        SellerId = sellerId;
        OriginalPrice = originalPrice;
        ResalePrice = resalePrice;
        Note = note;
        Status = ResaleListingStatus.Available;
        CreatedAt = DateTime.UtcNow;
    }

    public void Cancel(Guid currentUserId)
    {
        if (SellerId != currentUserId)
        {
            throw new InvalidOperationException("Chỉ người bán mới có quyền hủy niêm yết bán vé này.");
        }

        if (Status != ResaleListingStatus.Available)
        {
            throw new InvalidOperationException($"Không thể hủy niêm yết vé ở trạng thái '{Status}'.");
        }

        Status = ResaleListingStatus.Cancelled;
    }

    public void CompletePurchase(Guid buyerId)
    {
        if (Status != ResaleListingStatus.Available)
        {
            throw new InvalidOperationException("Vé này không còn sẵn sàng để mua (đã có người mua hoặc đã bị hủy).");
        }

        if (SellerId == buyerId)
        {
            throw new InvalidOperationException("Bạn không thể tự mua lại chiếc vé do chính bạn đăng bán.");
        }

        BuyerId = buyerId;
        Status = ResaleListingStatus.Sold;
        SoldAt = DateTime.UtcNow;
    }
}

