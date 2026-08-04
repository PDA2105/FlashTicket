using AutoMapper;
using FlashTicket.Application.DTOs.Orders;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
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

        // Bắt đầu Explicit Database Transaction qua Unit of Work
        await _unitOfWork.BeginTransactionAsync(cancellationToken);

        try
        {
            decimal totalOrderPrice = 0;
            var orderDetails = new List<OrderDetail>();
            var order = new Order
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Status = "Pending",
                CreatedAt = DateTime.UtcNow
            };

            foreach (var item in request.Items)
            {
                if (item.Quantity <= 0)
                {
                    throw new BadRequestException("Số lượng đặt mua phải lớn hơn 0.");
                }

                // 1. Fetch dữ liệu thực tế từ DB để lấy Giá và Tồn kho (Không tin client!)
                var ticket = await _unitOfWork.Tickets.GetByIdAsync(item.TicketTypeId, cancellationToken);
                if (ticket == null)
                {
                    throw new NotFoundException("TicketType", item.TicketTypeId);
                }

                // 2. Kiểm tra số lượng tồn kho (AvailableQuantity)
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
                    Quantity = item.Quantity,
                    Price = ticket.Price // Lấy giá từ DB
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
            return response;
        }
        catch (Exception)
        {
            // Bất kỳ lỗi gì xảy ra, lập tức Rollback toàn bộ
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            throw; // Re-throw Exception để Middleware bắt và bóc tách lỗi
        }
    }
}