using AutoMapper;
using FlashTicket.Application.DTOs.Orders;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Services;

public class OrderService : IOrderService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;

    public OrderService(IUnitOfWork unitOfWork, IMapper mapper)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
    }

    public async Task<OrderResponse> CreateOrderAsync(Guid userId, CreateOrderRequest request, CancellationToken cancellationToken = default)
    {
        if (request.Items == null || !request.Items.Any())
        {
            throw new BadRequestException("Đơn hàng phải chứa ít nhất 1 mặt hàng.");
        }

        // Sắp xếp các item theo TicketTypeId tăng dần để ngăn ngừa Deadlock khi khóa tài nguyên
        var sortedItems = request.Items.OrderBy(i => i.TicketTypeId).ToList();

        // Bắt đầu Explicit Database Transaction qua Unit of Work
        await _unitOfWork.BeginTransactionAsync(cancellationToken);

        try
        {
            // Kiểm tra sự tồn tại của User
            var users = await _unitOfWork.Users.FindAsync(u => u.Id == userId, cancellationToken);
            var user = users.FirstOrDefault();
            if (user == null)
            {
                throw new NotFoundException("User", userId);
            }

            decimal totalOrderPrice = 0;
            var orderDetails = new List<OrderDetail>();
            var order = new Order
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Status = "Pending",
                CreatedAt = DateTime.UtcNow
            };

            foreach (var item in sortedItems)
            {
                if (item.Quantity <= 0)
                {
                    throw new BadRequestException("Số lượng đặt mua phải lớn hơn 0.");
                }

                // 1. Fetch dữ liệu thực tế từ DB và áp dụng Pessimistic Lock (UPDLOCK, ROWLOCK)
                var ticket = await _unitOfWork.Tickets.GetByIdWithLockAsync(item.TicketTypeId, cancellationToken);
                if (ticket == null)
                {
                    throw new NotFoundException("TicketType", item.TicketTypeId);
                }

                // 2. Kiểm tra số lượng tồn kho (AvailableQuantity) sau khi đã sở hữu Lock
                if (ticket.AvailableQuantity < item.Quantity)
                {
                    throw new BadRequestException($"Loại vé '{ticket.TicketType}' không đủ số lượng tồn kho. Hiện còn: {ticket.AvailableQuantity} vé.");
                }

                // 3. Trừ số lượng tồn kho thực tế của Vé
                ticket.AvailableQuantity -= item.Quantity;
                _unitOfWork.Tickets.Update(ticket);

                // 4. Tạo chi tiết đơn hàng lưu thông tin snapshot tại thời điểm mua
                var detail = new OrderDetail
                {
                    Id = Guid.NewGuid(),
                    OrderId = order.Id,
                    TicketId = ticket.Id,
                    Price = ticket.Price, // Lấy giá từ DB
                    Quantity = item.Quantity,
                    Ticket = ticket
                };

                // Cộng dồn tổng giá trị đơn hàng
                totalOrderPrice += detail.Price * detail.Quantity;
                orderDetails.Add(detail);
            }

            // 5. Gán tổng tiền và danh sách chi tiết vào Order
            order.TotalPrice = totalOrderPrice;
            order.OrderDetails = orderDetails;

            // 6. Lưu thông tin Order vào Database
            await _unitOfWork.Orders.AddAsync(order, cancellationToken);
            
            // Lưu và Commit Transaction
            await _unitOfWork.CommitTransactionAsync(cancellationToken);

            // Mapper trả về Response
            var response = _mapper.Map<OrderResponse>(order);
            response.UserName = user.Name;
            return response;
        }
        catch (DbUpdateConcurrencyException)
        {
            // Bắt ngoại lệ xung đột Optimistic Concurrency nếu có request khác can thiệp trước khi commit
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            throw new BadRequestException("Vé đang có người khác thao tác thanh toán hoặc đã hết số lượng. Vui lòng thử lại!");
        }
        catch (Exception)
        {
            // Bất kỳ lỗi gì khác xảy ra, lập tức Rollback toàn bộ
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            throw; // Re-throw Exception để Middleware bắt và bóc tách lỗi
        }
    }
}