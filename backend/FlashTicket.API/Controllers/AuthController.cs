using FlashTicket.Application.Security;
using FlashTicket.Application.DTOs;
using FlashTicket.Domain.Entities;
using FlashTicket.Application.Repositories; // Đảm bảo import namespace chứa IUnitOfWork
using Microsoft.AspNetCore.Mvc;
using FluentValidation;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/auth")] // Chuyển sang viết thường chuẩn RESTful API
public class AuthController : ControllerBase
{
    private readonly IUnitOfWork _unitOfWork; // Trọng tài quản lý DB giao dịch
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;
    
    public AuthController(
        IUnitOfWork unitOfWork,
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator)
    {
        _unitOfWork = unitOfWork;
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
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
            Id = Guid.NewGuid(), // Sinh ID Guid ngẫu nhiên chuẩn hệ phân tán
            Name = request.Name,
            Email = request.Email,
            PasswordHash = hashedPassword,
            Role = UserRoles.Customer // Sử dụng hằng số đã định nghĩa ở Domain
        };

        // Lưu vào Database thông qua UnitOfWork
        await _unitOfWork.Users.AddAsync(newUser, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken); // Chốt giao dịch xuống DB thực tế

        // 4. Trả về thông báo thành công
        return Ok(new { Message = "Đăng ký tài khoản thành công!" });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        // 1. Tìm User theo Email trong DB
        var users = await _unitOfWork.Users.FindAsync(u => u.Email == request.Email, cancellationToken);
        var user = users.FirstOrDefault();

        // Nếu không thấy user nào khớp email
        if (user == null)
        {
            return Unauthorized(new { Message = "Tài khoản hoặc mật khẩu không chính xác." });
        }

        // 2. Xác minh mật khẩu thô gửi lên với chuỗi Hash dưới DB
        var isPasswordValid = _passwordHasher.VerifyPassword(request.Password, user.PasswordHash);

        // 3. Nếu không trùng -> trả về Unauthorized
        if (!isPasswordValid)
        {
            return Unauthorized(new { Message = "Tài khoản hoặc mật khẩu không chính xác." });
        }

        // 4. Nếu đúng -> tiến hành sinh Token JWT chứa Claim định danh
        var token = _jwtTokenGenerator.GenerateToken(user);

        // 5. Trả về AuthResponse kèm JWT Token hoàn chỉnh
        var response = new AuthResponse(
            user.Id,
            user.Name,
            user.Email,
            user.Role,
            token
        );

        return Ok(response);
    }
}