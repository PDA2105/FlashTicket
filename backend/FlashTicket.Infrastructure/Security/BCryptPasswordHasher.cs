using FlashTicket.Application.Security;

namespace FlashTicket.Infrastructure.Security;

public class BCryptPasswordHasher : IPasswordHasher
{
    public string HashPassword(string password)
    {
        // Sinh muối (salt) tự động và băm mật khẩu
        return BCrypt.Net.BCrypt.HashPassword(password);
    }

    public bool VerifyPassword(string password, string passwordHash)
    {
        // Xác minh mật khẩu thô trùng khớp với chuỗi Hash từ DB
        return BCrypt.Net.BCrypt.Verify(password, passwordHash);
    }
}