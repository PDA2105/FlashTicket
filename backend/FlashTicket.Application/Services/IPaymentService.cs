using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs.Payments;

namespace FlashTicket.Application.Services;

public record VnPayIpnResponse(string RspCode, string Message);

public interface IPaymentService
{
    Task<string> CreatePaymentUrlAsync(Guid orderId, Guid userId, string clientIpAddress, CancellationToken cancellationToken = default);
    Task<VnPayIpnResponse> ProcessVnPayIpnAsync(IDictionary<string, string> queryParams, CancellationToken cancellationToken = default);
    Task<List<IssuedTicketResponse>> GetIssuedTicketsByOrderIdAsync(Guid orderId, Guid userId, bool isAdmin, CancellationToken cancellationToken = default);
}
