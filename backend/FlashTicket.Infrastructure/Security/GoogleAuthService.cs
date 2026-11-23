using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Security;
using Google.Apis.Auth;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace FlashTicket.Infrastructure.Security;

public class GoogleAuthService : IGoogleAuthService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<GoogleAuthService> _logger;

    public GoogleAuthService(IConfiguration configuration, ILogger<GoogleAuthService> logger)
    {
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<GoogleUserInfoDto> ValidateGoogleTokenAsync(string idToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(idToken))
        {
            throw new BadRequestException("Mã xác thực Google (IdToken) không được để trống.");
        }

        var clientId = _configuration["Google:ClientId"]
            ?? _configuration["VITE_GOOGLE_CLIENT_ID"]
            ?? _configuration["Authentication:Google:ClientId"];

        var validationSettings = new GoogleJsonWebSignature.ValidationSettings();
        if (!string.IsNullOrWhiteSpace(clientId))
        {
            validationSettings.Audience = new List<string> { clientId };
        }
        else
        {
            _logger.LogWarning("Chưa cấu hình Google ClientId trong hệ thống. Khuyến nghị cấu hình Google:ClientId để xác thực Audience.");
        }

        try
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(idToken, validationSettings);
            if (payload == null || string.IsNullOrWhiteSpace(payload.Email))
            {
                throw new BadRequestException("Không tìm thấy thông tin email hợp lệ từ tài khoản Google.");
            }

            if (!payload.EmailVerified)
            {
                throw new BadRequestException("Email Google này chưa được xác thực bởi Google.");
            }

            var name = !string.IsNullOrWhiteSpace(payload.Name)
                ? payload.Name
                : payload.Email.Split('@')[0];

            return new GoogleUserInfoDto(payload.Email, name, payload.EmailVerified);
        }
        catch (InvalidJwtException ex)
        {
            _logger.LogWarning(ex, "Chữ ký mã xác thực Google không hợp lệ hoặc token đã hết hạn: {Message}", ex.Message);
            throw new BadRequestException("Mã xác thực Google (IdToken) không hợp lệ hoặc đã hết hạn.");
        }
    }
}
