using System;
using System.Collections.Generic;

namespace FlashTicket.Domain.Entities;

public class Order
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }   // Khóa ngoại hướng về User
    public decimal TotalPrice { get; set; }
    public string Status { get; private set; } = OrderStatus.Pending; // Pending, Paid, Cancelled, Expired
    public string? CancelReason { get; private set; }
    public DateTime? CancelledAt { get; private set; }
    public string? PaymentTransactionId { get; private set; }
    public DateTime? PaidAt { get; private set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation Properties
    public virtual User User { get; set; } = null!;
    public virtual ICollection<OrderDetail> OrderDetails { get; set; } = new List<OrderDetail>();
    public virtual ICollection<IssuedTicket> IssuedTickets { get; set; } = new List<IssuedTicket>();

    /// <summary>
    /// Domain Method: Chuyển trạng thái đơn hàng sang Cancelled
    /// </summary>
    public void Cancel(string reason)
    {
        if (Status == OrderStatus.Cancelled)
        {
            throw new InvalidOperationException("Đơn hàng này đã được hủy trước đó.");
        }

        if (Status == OrderStatus.Expired)
        {
            throw new InvalidOperationException("Không thể hủy đơn hàng đã quá hạn thanh toán.");
        }

        if (string.IsNullOrWhiteSpace(reason))
        {
            throw new InvalidOperationException("Vui lòng cung cấp lý do hủy đơn hàng.");
        }

        Status = OrderStatus.Cancelled;
        CancelReason = reason;
        CancelledAt = DateTime.UtcNow;
    }

    /// <summary>
    /// Domain Method: Chuyển trạng thái đơn hàng sang Paid (Đã thanh toán thành công)
    /// </summary>
    public void CompletePayment(string? transactionId = null)
    {
        if (Status == OrderStatus.Paid)
        {
            throw new InvalidOperationException("Đơn hàng này đã được thanh toán thành công trước đó.");
        }

        if (Status == OrderStatus.Cancelled)
        {
            throw new InvalidOperationException("Không thể thanh toán đơn hàng đã bị hủy.");
        }

        if (Status == OrderStatus.Expired)
        {
            throw new InvalidOperationException("Đơn hàng đã quá thời hạn giữ chỗ 15 phút.");
        }

        if (Status != OrderStatus.Pending)
        {
            throw new InvalidOperationException($"Chỉ đơn hàng ở trạng thái Chờ thanh toán (Pending) mới có thể xác nhận thanh toán. Trạng thái hiện tại: {Status}.");
        }

        Status = OrderStatus.Paid;
        PaidAt = DateTime.UtcNow;
        PaymentTransactionId = transactionId;
    }

    /// <summary>
    /// Domain Method: Chuyển trạng thái đơn hàng sang Expired (Quá hạn thanh toán)
    /// </summary>
    public void MarkAsExpired()
    {
        if (Status != OrderStatus.Pending)
        {
            throw new InvalidOperationException("Chỉ đơn hàng ở trạng thái Chờ thanh toán (Pending) mới có thể chuyển sang Quá hạn.");
        }

        Status = OrderStatus.Expired;
    }
}