using FlashTicket.Application.Security;
using FlashTicket.Application.DTOs;
using FlashTicket.Domain.Entities;
using FlashTicket.Application.Repositories;
using FlashTicket.Application.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using FluentValidation;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;
    private readonly IEmailService _emailService;
    private readonly IMemoryCache _memoryCache;
    
    public AuthController(
        IUnitOfWork unitOfWork,
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator,
        IEmailService emailService,
        IMemoryCache memoryCache)
    {
        _unitOfWork = unitOfWork;
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
        _emailService = emailService;
        _memoryCache = memoryCache;
    }

    private class OtpCacheEntry
    {
        public string Code { get; set; } = string.Empty;
        public int Attempts { get; set; } = 0;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(
        [FromBody] RegisterRequest request,
        [FromServices] IValidator<RegisterRequest> validator,
        CancellationToken cancellationToken)
    {
        // 0. Kiểm tra dữ liệu đầu vào (Validation)
        var validationResult = await validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new ValidationException(validationResult.Errors);
        }

        // 1. Kiểm tra email trùng lặp trong DB
        var existingUsers = await _unitOfWork.Users.FindAsync(u => u.Email == request.Email, cancellationToken);
        if (existingUsers.Any())
        {
            return BadRequest(new { Message = "Email này đã được đăng ký sử dụng." });
        }

        // 2. Băm mật khẩu thô gửi từ client
        var hashedPassword = _passwordHasher.HashPassword(request.Password);

        // 3. Tạo đối tượng User và gán dữ liệu
        var newUser = new User
        {
            Id = Guid.NewGuid(),
            Name = request.Name,
            Email = request.Email,
            PasswordHash = hashedPassword,
            Role = UserRoles.Customer
        };

        // Lưu vào Database thông qua UnitOfWork
        await _unitOfWork.Users.AddAsync(newUser, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        // 4. Trả về thông báo thành công
        return Ok(new { Message = "Đăng ký tài khoản thành công!" });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        // 1. Tìm tài khoản người dùng theo email trong DB
        var users = await _unitOfWork.Users.FindAsync(u => u.Email == request.Email, cancellationToken);
        var user = users.FirstOrDefault();

        // 2. Kiểm tra tài khoản có tồn tại không
        if (user == null)
        {
            return Unauthorized(new { Message = "Email hoặc mật khẩu không chính xác." });
        }

        // 3. So khớp mật khẩu thô với chuỗi mã hoá (BCrypt) trong DB
        var isPasswordValid = _passwordHasher.VerifyPassword(request.Password, user.PasswordHash);
        if (!isPasswordValid)
        {
            return Unauthorized(new { Message = "Email hoặc mật khẩu không chính xác." });
        }

        // 4. Sinh JWT Token thông qua IJwtTokenGenerator
        var token = _jwtTokenGenerator.GenerateToken(user);

        // 5. Chuẩn hóa dữ liệu trả về theo AuthResponse DTO
        var response = new AuthResponse(
            user.Id,
            user.Name,
            user.Email,
            user.Role,
            token
        );

        return Ok(response);
    }

    [HttpPost("google-login")]
    public async Task<IActionResult> GoogleLogin([FromBody] GoogleLoginRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.IdToken))
        {
            return BadRequest(new { Message = "Mã xác thực Google (IdToken) không được để trống." });
        }

        try
        {
            // 1. Phân giải JWT từ Google Client ID Token
            var handler = new JwtSecurityTokenHandler();
            if (!handler.CanReadToken(request.IdToken))
            {
                return BadRequest(new { Message = "Mã xác thực Google không hợp lệ." });
            }

            var jwtToken = handler.ReadJwtToken(request.IdToken);

            var emailClaim = jwtToken.Claims.FirstOrDefault(c => c.Type == "email")?.Value;
            var nameClaim = jwtToken.Claims.FirstOrDefault(c => c.Type == "name")?.Value ?? "Google User";
            var emailVerifiedClaim = jwtToken.Claims.FirstOrDefault(c => c.Type == "email_verified")?.Value;

            if (string.IsNullOrEmpty(emailClaim))
            {
                return BadRequest(new { Message = "Không tìm thấy thông tin email từ tài khoản Google." });
            }

            if (emailVerifiedClaim != null && !bool.TryParse(emailVerifiedClaim, out var isVerified) && !isVerified)
            {
                return BadRequest(new { Message = "Email Google chưa được xác thực." });
            }

            // 2. Tìm hoặc tạo mới tài khoản User tương ứng
            var users = await _unitOfWork.Users.FindAsync(u => u.Email == emailClaim, cancellationToken);
            var user = users.FirstOrDefault();

            if (user == null)
            {
                // Người dùng lần đầu đăng nhập Google -> Tự động kích hoạt tài khoản Customer
                user = new User
                {
                    Id = Guid.NewGuid(),
                    Name = nameClaim,
                    Email = emailClaim,
                    PasswordHash = _passwordHasher.HashPassword(Guid.NewGuid().ToString("N")), // Mật khẩu ngẫu nhiên an toàn
                    Role = UserRoles.Customer
                };

                await _unitOfWork.Users.AddAsync(user, cancellationToken);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
            }

            // 3. Sinh token hệ thống FlashTicket cho người dùng
            var token = _jwtTokenGenerator.GenerateToken(user);

            var response = new AuthResponse(
                user.Id,
                user.Name,
                user.Email,
                user.Role,
                token
            );

            return Ok(response);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { Message = "Lỗi khi xử lý đăng nhập Google: " + ex.Message });
        }
    }

    // =========================================================================
    // HỆ THỐNG QUÊN MẬT KHẨU BẰNG MÃ OTP (GMAIL SMTP + IN-MEMORY CACHE)
    // =========================================================================

    // 1. Gửi mã OTP xác nhận đến hòm thư
    [HttpPost("forgot-password/send-otp")]
    public async Task<IActionResult> SendOtp([FromBody] SendOtpRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Email))
        {
            return BadRequest(new { Message = "Vui lòng nhập địa chỉ email của bạn." });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        // Kiểm tra xem tài khoản có tồn tại không
        var users = await _unitOfWork.Users.FindAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);
        var user = users.FirstOrDefault();

        if (user == null)
        {
            return NotFound(new { Message = "Không tìm thấy tài khoản tương ứng với địa chỉ email này." });
        }

        // Kiểm tra cooldown chống spam gửi lại liên tục (60 giây)
        var cooldownKey = $"otp_cooldown_{normalizedEmail}";
        if (_memoryCache.TryGetValue(cooldownKey, out _))
        {
            return StatusCode(429, new { Message = "Vui lòng đợi 60 giây trước khi yêu cầu gửi lại mã OTP mới." });
        }

        // Sinh mã OTP 6 chữ số ngẫu nhiên chuẩn an toàn mật mã học
        var otpCode = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();

        // Lưu mã OTP vào bộ nhớ Cache với thời hạn hiệu lực 3 phút
        var otpCacheKey = $"otp_{normalizedEmail}";
        _memoryCache.Set(otpCacheKey, new OtpCacheEntry
        {
            Code = otpCode,
            Attempts = 0,
            CreatedAt = DateTime.UtcNow
        }, TimeSpan.FromMinutes(3));

        // Thiết lập cooldown 60 giây
        _memoryCache.Set(cooldownKey, true, TimeSpan.FromSeconds(60));

        // Gửi email chứa mã OTP (thực tế qua Gmail SMTP hoặc log terminal)
        await _emailService.SendOtpEmailAsync(user.Email, user.Name, otpCode, cancellationToken);

        return Ok(new { Message = "Mã xác thực OTP đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư đến (hoặc hòm thư rác/spam)." });
    }

    // 2. Xác thực mã OTP người dùng nhập
    [HttpPost("forgot-password/verify-otp")]
    public IActionResult VerifyOtp([FromBody] VerifyOtpRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Otp))
        {
            return BadRequest(new { Message = "Email và mã OTP không được để trống." });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var otpCacheKey = $"otp_{normalizedEmail}";

        if (!_memoryCache.TryGetValue(otpCacheKey, out OtpCacheEntry? cacheEntry) || cacheEntry == null)
        {
            return BadRequest(new { Message = "Mã OTP đã hết hiệu lực hoặc không tồn tại. Vui lòng yêu cầu gửi lại mã mới." });
        }

        if (cacheEntry.Attempts >= 3)
        {
            _memoryCache.Remove(otpCacheKey);
            return BadRequest(new { Message = "Bạn đã nhập sai mã OTP quá 3 lần. Mã đã bị hủy để đảm bảo an toàn. Vui lòng gửi lại mã mới." });
        }

        if (cacheEntry.Code != request.Otp.Trim())
        {
            cacheEntry.Attempts++;
            var remaining = 3 - cacheEntry.Attempts;
            return BadRequest(new { Message = $"Mã xác nhận OTP không chính xác. Bạn còn {remaining} lần thử lại." });
        }

        // Mã OTP hợp lệ -> Xoá OTP khỏi cache và sinh ResetToken có thời hạn 10 phút
        _memoryCache.Remove(otpCacheKey);
        var resetToken = Guid.NewGuid().ToString("N");
        var resetTokenKey = $"reset_token_{normalizedEmail}";
        _memoryCache.Set(resetTokenKey, resetToken, TimeSpan.FromMinutes(10));

        return Ok(new VerifyOtpResponse(resetToken, "Xác thực mã OTP thành công! Vui lòng thiết lập mật khẩu mới."));
    }

    // 3. Đặt lại mật khẩu mới với ResetToken đã cấp
    [HttpPost("forgot-password/reset-password")]
    public async Task<IActionResult> ResetPasswordWithToken(
        [FromBody] ResetPasswordWithTokenRequest request,
        [FromServices] IValidator<ResetPasswordWithTokenRequest> validator,
        CancellationToken cancellationToken)
    {
        var validationResult = await validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new ValidationException(validationResult.Errors);
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var resetTokenKey = $"reset_token_{normalizedEmail}";

        if (!_memoryCache.TryGetValue(resetTokenKey, out string? cachedToken) || cachedToken != request.ResetToken)
        {
            return BadRequest(new { Message = "Phiên đổi mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng thực hiện lại từ đầu." });
        }

        var users = await _unitOfWork.Users.FindAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);
        var user = users.FirstOrDefault();

        if (user == null)
        {
            return NotFound(new { Message = "Không tìm thấy thông tin tài khoản." });
        }

        // Băm mật khẩu mới và cập nhật vào Database
        user.PasswordHash = _passwordHasher.HashPassword(request.NewPassword);
        _unitOfWork.Users.Update(user);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        // Huỷ ResetToken để chống tái sử dụng
        _memoryCache.Remove(resetTokenKey);

        return Ok(new { Message = "Mật khẩu đã được đặt lại thành công! Bạn có thể sử dụng mật khẩu mới để đăng nhập." });
    }

    // Tương thích ngược: API cũ
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        return await SendOtp(new SendOtpRequest(request.Email), cancellationToken);
    }
}
