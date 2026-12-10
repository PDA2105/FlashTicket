using System;
using System.Linq;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.DTOs;
using FlashTicket.Application.Exceptions;
using FlashTicket.Application.Repositories;
using FlashTicket.Application.Security;
using FlashTicket.Domain.Entities;
using FluentValidation;

namespace FlashTicket.Application.Services;

public class AuthService : IAuthService
{
    private const int MaxOtpAttempts = 3;
    private static readonly TimeSpan OtpExpiry = TimeSpan.FromMinutes(3);
    private static readonly TimeSpan OtpCooldown = TimeSpan.FromSeconds(60);
    private static readonly TimeSpan ResetTokenExpiry = TimeSpan.FromMinutes(10);

    private readonly IUnitOfWork _unitOfWork;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;
    private readonly IEmailService _emailService;
    private readonly IGoogleAuthService _googleAuthService;
    private readonly IAuthSessionStore _authSessionStore;
    private readonly IValidator<RegisterRequest> _registerValidator;
    private readonly IValidator<ResetPasswordWithTokenRequest> _resetPasswordValidator;

    public AuthService(
        IUnitOfWork unitOfWork,
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator,
        IEmailService emailService,
        IGoogleAuthService googleAuthService,
        IAuthSessionStore authSessionStore,
        IValidator<RegisterRequest> registerValidator,
        IValidator<ResetPasswordWithTokenRequest> resetPasswordValidator)
    {
        _unitOfWork = unitOfWork;
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
        _emailService = emailService;
        _googleAuthService = googleAuthService;
        _authSessionStore = authSessionStore;
        _registerValidator = registerValidator;
        _resetPasswordValidator = resetPasswordValidator;
    }

    public async Task<MessageResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
    {
        var validationResult = await _registerValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new ValidationException(validationResult.Errors);
        }

        var existingUsers = await _unitOfWork.Users.FindAsync(u => u.Email == request.Email, cancellationToken);
        if (existingUsers.Any())
        {
            throw new BadRequestException("Email này đã được đăng ký sử dụng.");
        }

        var newUser = new User
        {
            Id = Guid.NewGuid(),
            Name = request.Name,
            Email = request.Email,
            PasswordHash = _passwordHasher.HashPassword(request.Password),
            Role = UserRoles.Customer,
            CreatedAt = DateTime.UtcNow
        };

        await _unitOfWork.Users.AddAsync(newUser, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new MessageResponse("Đăng ký tài khoản thành công!");
    }

    public async Task<AuthSessionResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var users = await _unitOfWork.Users.FindAsync(u => u.Email == request.Email, cancellationToken);
        var user = users.FirstOrDefault();

        if (user == null || !_passwordHasher.VerifyPassword(request.Password, user.PasswordHash))
        {
            throw new UnauthorizedException("Email hoặc mật khẩu không chính xác.");
        }

        return await IssueAuthSessionAsync(user, cancellationToken);
    }

    public async Task<AuthSessionResult> GoogleLoginAsync(GoogleLoginRequest request, CancellationToken cancellationToken = default)
    {
        var googleUser = await _googleAuthService.ValidateGoogleTokenAsync(request.IdToken, cancellationToken);
        var normalizedEmail = NormalizeEmail(googleUser.Email);

        var users = await _unitOfWork.Users.FindAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);
        var user = users.FirstOrDefault();

        if (user == null)
        {
            user = new User
            {
                Id = Guid.NewGuid(),
                Name = googleUser.Name,
                Email = normalizedEmail,
                PasswordHash = _passwordHasher.HashPassword(Guid.NewGuid().ToString("N")),
                Role = UserRoles.Customer,
                CreatedAt = DateTime.UtcNow
            };

            await _unitOfWork.Users.AddAsync(user, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        return await IssueAuthSessionAsync(user, cancellationToken);
    }

    public async Task<AuthSessionResult> RefreshTokenAsync(string? rawRefreshToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            throw new UnauthorizedException("Không tìm thấy Refresh Token hợp lệ. Vui lòng đăng nhập lại.");
        }

        var session = await _authSessionStore.GetRefreshTokenAsync(rawRefreshToken, cancellationToken);
        if (session == null)
        {
            throw new UnauthorizedException("Phiên đăng nhập đã hết hạn hoặc bị thu hồi. Vui lòng đăng nhập lại.");
        }

        // Refresh Token Rotation: Thu hồi ngay token cũ để chống tấn công Replay
        await _authSessionStore.RevokeRefreshTokenAsync(rawRefreshToken, cancellationToken);

        var user = await _unitOfWork.Users.GetByIdAsync(session.UserId, cancellationToken);
        if (user == null)
        {
            throw new UnauthorizedException("Tài khoản người dùng không còn tồn tại.");
        }

        return await IssueAuthSessionAsync(user, cancellationToken);
    }

    public async Task RevokeRefreshTokenAsync(string? rawRefreshToken, CancellationToken cancellationToken = default)
    {
        if (!string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            await _authSessionStore.RevokeRefreshTokenAsync(rawRefreshToken, cancellationToken);
        }
    }

    public async Task RevokeAllUserSessionsAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        await _authSessionStore.RevokeAllUserRefreshTokensAsync(userId, cancellationToken);
    }

    public async Task<MessageResponse> SendOtpAsync(SendOtpRequest request, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Email))
        {
            throw new BadRequestException("Vui lòng nhập địa chỉ email của bạn.");
        }

        var normalizedEmail = NormalizeEmail(request.Email);
        var users = await _unitOfWork.Users.FindAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);
        var user = users.FirstOrDefault();

        if (user == null)
        {
            throw new NotFoundException("Không tìm thấy tài khoản tương ứng với địa chỉ email này.");
        }

        if (await _authSessionStore.IsInOtpCooldownAsync(normalizedEmail, cancellationToken))
        {
            throw new TooManyRequestsException("Vui lòng đợi 60 giây trước khi yêu cầu gửi lại mã OTP mới.");
        }

        var otpCode = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
        var otpSession = new OtpSessionData(
            Code: otpCode,
            Attempts: 0,
            ExpiresAtUtc: DateTime.UtcNow.Add(OtpExpiry));

        await _authSessionStore.SetOtpAsync(normalizedEmail, otpSession, cancellationToken);
        await _authSessionStore.SetOtpCooldownAsync(normalizedEmail, OtpCooldown, cancellationToken);
        await _emailService.SendOtpEmailAsync(user.Email, user.Name, otpCode, cancellationToken);

        return new MessageResponse(
            "Mã xác thực OTP đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư đến (hoặc hòm thư rác/spam).");
    }

    public async Task<VerifyOtpResponse> VerifyOtpAsync(VerifyOtpRequest request, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Otp))
        {
            throw new BadRequestException("Email và mã OTP không được để trống.");
        }

        var normalizedEmail = NormalizeEmail(request.Email);
        var cacheEntry = await _authSessionStore.GetOtpAsync(normalizedEmail, cancellationToken);

        if (cacheEntry == null || cacheEntry.ExpiresAtUtc <= DateTime.UtcNow)
        {
            await _authSessionStore.RemoveOtpAsync(normalizedEmail, cancellationToken);
            throw new BadRequestException("Mã OTP đã hết hiệu lực hoặc không tồn tại. Vui lòng yêu cầu gửi lại mã mới.");
        }

        if (cacheEntry.Attempts >= MaxOtpAttempts)
        {
            await _authSessionStore.RemoveOtpAsync(normalizedEmail, cancellationToken);
            throw new BadRequestException(
                "Bạn đã nhập sai mã OTP quá 3 lần. Mã đã bị hủy để đảm bảo an toàn. Vui lòng gửi lại mã mới.");
        }

        if (!string.Equals(cacheEntry.Code, request.Otp.Trim(), StringComparison.Ordinal))
        {
            var newAttempts = cacheEntry.Attempts + 1;
            if (newAttempts >= MaxOtpAttempts)
            {
                await _authSessionStore.RemoveOtpAsync(normalizedEmail, cancellationToken);
                throw new BadRequestException(
                    "Bạn đã nhập sai mã OTP quá 3 lần. Mã đã bị hủy để đảm bảo an toàn. Vui lòng gửi lại mã mới.");
            }

            var updatedEntry = cacheEntry with { Attempts = newAttempts };
            await _authSessionStore.SetOtpAsync(normalizedEmail, updatedEntry, cancellationToken);

            var remaining = MaxOtpAttempts - newAttempts;
            throw new BadRequestException($"Mã xác nhận OTP không chính xác. Bạn còn {remaining} lần thử lại.");
        }

        await _authSessionStore.RemoveOtpAsync(normalizedEmail, cancellationToken);

        var resetToken = Guid.NewGuid().ToString("N");
        await _authSessionStore.SetResetTokenAsync(normalizedEmail, resetToken, ResetTokenExpiry, cancellationToken);

        return new VerifyOtpResponse(resetToken, "Xác thực mã OTP thành công! Vui lòng thiết lập mật khẩu mới.");
    }

    public async Task<MessageResponse> ResetPasswordWithTokenAsync(
        ResetPasswordWithTokenRequest request,
        CancellationToken cancellationToken = default)
    {
        var validationResult = await _resetPasswordValidator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new ValidationException(validationResult.Errors);
        }

        var normalizedEmail = NormalizeEmail(request.Email);
        var cachedToken = await _authSessionStore.GetResetTokenAsync(normalizedEmail, cancellationToken);

        if (string.IsNullOrWhiteSpace(cachedToken) || !string.Equals(cachedToken, request.ResetToken, StringComparison.Ordinal))
        {
            throw new BadRequestException("Phiên đổi mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng thực hiện lại từ đầu.");
        }

        var users = await _unitOfWork.Users.FindAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);
        var user = users.FirstOrDefault();

        if (user == null)
        {
            throw new NotFoundException("Không tìm thấy thông tin tài khoản.");
        }

        user.PasswordHash = _passwordHasher.HashPassword(request.NewPassword);
        _unitOfWork.Users.Update(user);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        await _authSessionStore.RemoveResetTokenAsync(normalizedEmail, cancellationToken);

        // Thu hồi tức thì toàn bộ Refresh Token đang hoạt động của tài khoản khi đổi mật khẩu
        await _authSessionStore.RevokeAllUserRefreshTokensAsync(user.Id, cancellationToken);

        return new MessageResponse(
            "Mật khẩu đã được đặt lại thành công! Bạn có thể sử dụng mật khẩu mới để đăng nhập.");
    }

    private async Task<AuthSessionResult> IssueAuthSessionAsync(User user, CancellationToken cancellationToken)
    {
        var accessToken = _jwtTokenGenerator.GenerateToken(user);
        var refreshToken = _jwtTokenGenerator.GenerateRefreshToken();
        var nowUtc = DateTime.UtcNow;
        var expiresAtUtc = nowUtc.AddDays(_jwtTokenGenerator.GetRefreshTokenExpiryDays());

        var refreshSession = new RefreshTokenSessionData(
            UserId: user.Id,
            CreatedAtUtc: nowUtc,
            ExpiresAtUtc: expiresAtUtc);

        await _authSessionStore.StoreRefreshTokenAsync(refreshToken, refreshSession, cancellationToken);

        var response = new AuthResponse(
            user.Id,
            user.Name,
            user.Email,
            user.Role,
            accessToken);

        return new AuthSessionResult(response, refreshToken, expiresAtUtc);
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}
