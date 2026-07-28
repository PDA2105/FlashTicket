using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FlashTicket.Application.Security;
using FlashTicket.Domain.Entities;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace FlashTicket.Infrastructure.Security;

public class JwtTokenGenerator : IJwtTokenGenerator
{
    private readonly IConfiguration _configuration;

    public JwtTokenGenerator(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public string GenerateToken(User user)
    {
        // 1. Định nghĩa các Claims (Payload)
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(ClaimTypes.Name, user.Name),
            new Claim(ClaimTypes.Role, user.Role) // Dùng để phân quyền Admin/Customer
        };

        // 2. Lấy SecretKey từ cấu hình và tạo Khóa đối xứng
        var secretKey = _configuration["Jwt:Secret"] 
            ?? throw new InvalidOperationException("JWT Secret Key chưa được cấu hình.");
        
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));

        // 3. Sử dụng thuật toán HmacSha256 để ký số
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        // 4. Thiết lập thời gian hết hạn (Expiration) - ví dụ: 1 giờ hoặc lấy từ cấu hình
        if (!double.TryParse(
            _configuration["Jwt:ExpiryInHours"],
            System.Globalization.NumberStyles.Any,
            System.Globalization.CultureInfo.InvariantCulture,
            out var expiryHours))
        {
            expiryHours = 1.0; // Giá trị mặc định an toàn
        }
        var expires = DateTime.UtcNow.AddHours(expiryHours);

        // 5. Khởi tạo Token Object
        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: expires,
            signingCredentials: creds
        );

        // 6. Viết Token ra chuỗi JWT hoàn chỉnh
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}