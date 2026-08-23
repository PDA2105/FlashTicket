using AutoMapper;
using FlashTicket.Application.DTOs.Tickets;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Domain.Entities;
using Microsoft.Extensions.Logging;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace FlashTicket.Application.Services;

public class TicketService : ITicketService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;
    private readonly ILogger<TicketService> _logger;

    public TicketService(IUnitOfWork unitOfWork, IMapper mapper, ILogger<TicketService> logger)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
        _logger = logger;
    }

    public async Task<TicketItemResponse> TransferTicketAsync(
        Guid currentUserId, 
        TransferTicketRequest request, 
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.ReceiverEmail))
        {
            throw new BadRequestException("Vui lòng cung cấp Email của người nhận vé.");
        }

        // 1. Tìm thông tin Người nhận theo Email
        var receiver = await _unitOfWork.Users.GetByEmailAsync(request.ReceiverEmail, cancellationToken);
        if (receiver == null)
        {
            throw new NotFoundException($"Không tìm thấy tài khoản người dùng với Email: '{request.ReceiverEmail}'.");
        }

        // 2. Lấy thông tin Vé (TicketItem) kèm theo chi tiết Ticket và Event
        var ticketItem = await _unitOfWork.TicketItems.GetByIdWithDetailsAsync(request.TicketItemId, cancellationToken);
        if (ticketItem == null)
        {
            throw new NotFoundException("TicketItem", request.TicketItemId);
        }

        // 3. Kiểm tra quyền sở hữu vé hiện tại
        if (ticketItem.UserId != currentUserId)
        {
            throw new ForbiddenException("Bạn không phải là chủ sở hữu hợp pháp của chiếc vé này.");
        }

        // 4. Mở Explicit Transaction để đảm bảo tính Atomic khi thực hiện Chuyển nhượng
        await _unitOfWork.BeginTransactionAsync(cancellationToken);

        try
        {
            var oldQrToken = ticketItem.QrCodeToken;

            // 5. Gọi Domain Method thực hiện chuyển chủ sở hữu, sinh QR mới và kiểm tra quy tắc khống chế tối đa 2 lần
            ticketItem.TransferTo(receiver.Id);

            // 6. Ghi log Nhật ký Chuyển nhượng Audit Trail
            var transferHistory = new TicketTransferHistory
            {
                Id = Guid.NewGuid(),
                TicketItemId = ticketItem.Id,
                FromUserId = currentUserId,
                ToUserId = receiver.Id,
                OldQrCodeToken = oldQrToken,
                NewQrCodeToken = ticketItem.QrCodeToken,
                TransferredAt = DateTime.UtcNow
            };

            await _unitOfWork.TicketTransferHistories.AddAsync(transferHistory, cancellationToken);
            _unitOfWork.TicketItems.Update(ticketItem);

            // 7. Lưu thay đổi và Commit Transaction
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _unitOfWork.CommitTransactionAsync(cancellationToken);

            _logger.LogInformation("Vé ID {TicketItemId} đã được chuyển nhượng thành công từ User {FromUser} sang User {ToUser}.",
                ticketItem.Id, currentUserId, receiver.Id);

            // 8. Trả về DTO kết quả
            var response = _mapper.Map<TicketItemResponse>(ticketItem);
            response.OwnerId = receiver.Id;
            response.OwnerName = receiver.Name;
            if (ticketItem.Ticket != null)
            {
                response.TicketTypeName = ticketItem.Ticket.TicketType;
                if (ticketItem.Ticket.Event != null)
                {
                    response.EventTitle = ticketItem.Ticket.Event.Title;
                }
            }
            return response;
        }
        catch (Exception ex)
        {
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            _logger.LogError(ex, "Lỗi xảy ra khi chuyển nhượng vé ID: {TicketItemId}. Đã Rollback Transaction.", request.TicketItemId);
            throw;
        }
    }
}
