# Buổi 5: Hệ thống Authentication - Triển khai bảo mật với JWT Token

## Chủ đề: Xác thực & Phân quyền với JSON Web Token (JWT)

---

## 🎯 Mục tiêu buổi học

Chào mừng bạn bước sang một trong những cột mốc quan trọng nhất của một Backend Developer thực thụ. Tối nay, chúng ta sẽ biến **FlashTicket** từ một hệ thống mở (ai cũng có thể gọi API) thành một hệ thống có chủ quyền bằng phương thức xác thực **JSON Web Token (JWT)**.

Học về bảo mật và Authentication rất dễ rơi vào bẫy "mì ăn liền" — tức là cài thư viện, copy code cấu hình rồi bấm chạy mà không hiểu bản chất của chữ ký (Signature) hay cơ chế mã hóa. Là một Mentor đi theo hướng Architect, tôi yêu cầu bạn phải nắm rõ luồng đi của dữ liệu trên RAM trước khi viết dòng code đầu tiên.

---

## 🔑 Luồng đi của Authentication (Bạn phải thuộc lòng)

```
[Đăng ký]
User gửi Password thô ──> BCrypt.HashPassword() ──> Hash String ──> Lưu DB (Tuyệt đối không lưu raw!)

[Đăng nhập]
User gửi Email + Password thô ──> Lấy User từ DB ──> BCrypt.Verify() ──> Đúng ──> Sinh JWT Token ──> Trả về Client

[Gọi API Bảo Vệ]
Client gửi Header [Authorization: Bearer <Token>] ──> JwtBearer Middleware ──> Giải mã & Xác thực ──> Cho phép truy cập
```

| Bước | Hành động chi tiết |
|---|---|
| **1. Đăng ký (Register)** | Người dùng gửi mật khẩu thô `123456` $\rightarrow$ Server dùng thuật toán băm (ví dụ: BCrypt) biến nó thành chuỗi Hash không thể dịch ngược $\rightarrow$ Lưu chuỗi Hash vào database. **Tuyệt đối không lưu mật khẩu thô!** |
| **2. Đăng nhập (Login)** | Người dùng gửi Email + Mật khẩu thô $\rightarrow$ Server lấy User từ DB lên, dùng thuật toán băm để so khớp mật khẩu $\rightarrow$ Nếu đúng, Server tạo ra 1 chuỗi JWT Token gồm 3 phần (Header, Payload, Signature) rồi ký số bằng một khóa bí mật (Secret Key) $\rightarrow$ Trả Token về cho Client. |
| **3. Gọi API được bảo vệ** | Frontend gửi kèm Token trong Header `Authorization: Bearer <Token>` $\rightarrow$ Middleware của .NET giải mã và xác thực chữ ký của Token $\rightarrow$ Cho phép truy cập tài nguyên. |

---

## 🛠️ Nhiệm vụ thực thi trong 3 tiếng

Tối nay chúng ta sẽ tác động lên cả 3 tầng: **Application** (Xử lý logic, tạo token), **Infrastructure** (Mã hóa/Băm mật khẩu) và **API** (Cấu hình bảo mật JWT Bearer).

---

## ⏱️ Chặng 1: Password Hashing & Interface Token (45 phút)

### Bước 1: Cài đặt thư viện băm mật khẩu
Cài đặt thư viện hỗ trợ băm mật khẩu `BCrypt.Net-Next` vào tầng **Infrastructure**.
Chạy lệnh sau tại thư mục dự án `FlashTicket.Infrastructure`:
```powershell
dotnet add package BCrypt.Net-Next
```

### Bước 2: Định nghĩa Interface mã hóa mật khẩu ở tầng Application
Để tuân thủ nguyên lý thiết kế **Dependency Inversion** (Liên kết lỏng - Loose Coupling), ta định nghĩa Interface ở tầng **Application** và sẽ triển khai (Implement) nó ở tầng **Infrastructure**.

Tạo file [IPasswordHasher.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Security/IPasswordHasher.cs) (hoặc đặt trong thư mục phù hợp ở Application):
```csharp
namespace FlashTicket.Application.Security;

public interface IPasswordHasher
{
    string HashPassword(string password);
    bool VerifyPassword(string password, string passwordHash);
}
```

### Bước 3: Hiện thực hóa IPasswordHasher ở tầng Infrastructure
Tạo file `BCryptPasswordHasher.cs` trong tầng **Infrastructure** để hiện thực hóa interface trên bằng thư viện BCrypt:
```csharp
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
```

### Bước 4: Định nghĩa Interface IJwtTokenGenerator tại tầng Application
Interface này chịu trách nhiệm định nghĩa phương thức sinh mã JWT Token từ thực thể `User`.

Tạo file [IJwtTokenGenerator.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.Application/Security/IJwtTokenGenerator.cs):
```csharp
using FlashTicket.Domain.Entities;

namespace FlashTicket.Application.Security;

public interface IJwtTokenGenerator
{
    string GenerateToken(User user);
}
```

---

## ⏱️ Chặng 2: Hiện thực hóa Logic sinh JWT Token (75 phút)

### Bước 1: Cài đặt thư viện làm việc với JWT
Cài đặt các gói NuGet liên quan đến việc tạo và xử lý JWT Token vào tầng **Infrastructure**:
```powershell
dotnet add package System.IdentityModel.Tokens.Jwt
dotnet add package Microsoft.IdentityModel.Tokens
```

### Bước 2: Viết class JwtTokenGenerator tại tầng Infrastructure
Tạo file `JwtTokenGenerator.cs` kế thừa `IJwtTokenGenerator` tại tầng **Infrastructure**. Class này cần được inject `IConfiguration` để đọc `Secret Key` và các cấu hình JWT từ file cấu hình.

```csharp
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
        var expiryHours = double.Parse(_configuration["Jwt:ExpiryInHours"] ?? "1");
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
```

> **💡 Lưu ý cực kỳ quan trọng**:
> - Khóa bí mật (`SecretKey`) dùng để ký JWT phải có **độ dài tối thiểu là 32 ký tự** (256 bits) để đảm bảo an toàn cho thuật toán `HmacSha256`. Nếu khóa quá ngắn, ứng dụng sẽ ném ra lỗi Runtime ngay lập tức.
> - Cấu hình thời gian sống (`Expiry`) hợp lý để tránh rò rỉ Token gây mất an toàn dài hạn.

---

## ⏱️ Chặng 3: Đăng ký JWT Bearer Authentication tại API (60 phút)

### Bước 1: Cài đặt gói Authentication Bearer tại API
Cài đặt gói hỗ trợ middleware giải mã JWT Token vào tầng **API**:
```powershell
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
```

### Bước 2: Cấu hình appsettings.json
Mở file [appsettings.json](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/appsettings.json) và cấu hình khóa JWT:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.;Database=FlashTicketDb;Trusted_Connection=True;TrustServerCertificate=True"
  },
  "Jwt": {
    "Secret": "Mật_Khẩu_Siêu_Bảo_Mật_Và_Độ_Dài_Phải_Trên_32_Ky_Tu_FlashTicket_2026",
    "Issuer": "FlashTicketServer",
    "Audience": "FlashTicketClient",
    "ExpiryInHours": "1"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*"
}
```

### Bước 3: Đăng ký Dịch vụ & Middleware trong Program.cs
Mở file [Program.cs](file:///g:/fullstask_architecture/FlashTicket/backend/FlashTicket.API/Program.cs):
1. Đăng ký Dependency Injection cho `IPasswordHasher` và `IJwtTokenGenerator`.
2. Đăng ký dịch vụ Authentication sử dụng JwtBearer.
3. Kích hoạt Middleware Authentication.

```csharp
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using FlashTicket.Application.Security;
using FlashTicket.Infrastructure.Security;

// ... (Các cấu hình DbContext và Repository khác)

// 1. Đăng ký Dependency Injection cho Security Services
builder.Services.AddScoped<IPasswordHasher, BCryptPasswordHasher>();
builder.Services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();

// 2. Cấu hình JWT Authentication
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Secret"]!)),
        ValidateIssuer = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidateAudience = true,
        ValidAudience = builder.Configuration["Jwt:Audience"],
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero // Loại bỏ độ lệch thời gian mặc định (5 phút) để token hết hạn chính xác từng giây
    };
});

var app = builder.Build();

// ...

// 3. Kích hoạt Middleware Xác thực (Authentication) & Phân quyền (Authorization)
// LƯU Ý THỨ TỰ: UseAuthentication phải đứng TRƯỚC UseAuthorization
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.Run();
```

---

### Bước 4: Viết API Đăng ký và Đăng nhập trong AuthController
Tạo một Controller mới tên là `AuthController.cs` tại tầng API để tiếp nhận các request đăng ký/đăng nhập từ Client.

Bạn cần viết các DTOs (Data Transfer Objects) phù hợp để nhận request body.

*Ví dụ DTOs (có thể đặt tại Application Layer):*
```csharp
public record RegisterRequest(string Name, string Email, string Password);
public record LoginRequest(string Email, string Password);
public record AuthResponse(Guid Id, string Name, string Email, string Role, string Token);
```

*Code cấu trúc của AuthController:*
```csharp
using FlashTicket.Application.Security;
using FlashTicket.Domain.Entities;
using Microsoft.AspNetCore.Mvc;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;
    // Bạn cần inject thêm DbContext hoặc UserRepository / UnitOfWork để lưu và truy vấn User
    
    public AuthController(
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator)
    {
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        // 1. Kiểm tra email trùng lặp trong DB
        // 2. Băm mật khẩu: _passwordHasher.HashPassword(request.Password)
        // 3. Tạo đối tượng User và lưu vào Database thông qua DbContext/UnitOfWork
        // 4. Trả về thông báo thành công hoặc thông tin User đã tạo
        return Ok("Đăng ký thành công!");
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        // 1. Tìm User theo Email trong DB. Nếu không thấy -> trả về Unauthorized/BadRequest
        // 2. Xác minh mật khẩu: _passwordHasher.VerifyPassword(request.Password, user.PasswordHash)
        // 3. Nếu không trùng -> trả về Unauthorized ("Email hoặc mật khẩu không chính xác")
        // 4. Nếu đúng -> sinh Token: _jwtTokenGenerator.GenerateToken(user)
        // 5. Trả về AuthResponse kèm JWT Token
        return Ok(new { Token = "token_vi_du" });
    }
}
```

### Bước 5: Kiểm thử bằng Postman
1. **Đăng ký tài khoản mới**: Gọi endpoint `POST /api/auth/register` với body chứa Name, Email, Password thô.
2. **Đăng nhập**: Gọi endpoint `POST /api/auth/login` với Email và Password thô $\rightarrow$ Nhận về chuỗi JWT Token hoàn chỉnh.
3. **Gọi API bảo vệ**:
   - Gán thuộc tính `[Authorize]` lên một endpoint bất kỳ (ví dụ trong `CheckController` hoặc API Event).
   - Dùng Postman gửi request đến endpoint đó.
   - Ban đầu khi không gửi kèm Token: Nhận mã lỗi **401 Unauthorized**.
   - Thêm Header: `Authorization: Bearer <chuỗi_token_nhận_được_khi_login>` $\rightarrow$ Nhận kết quả thành công **200 OK**.

---

## 🚨 Lời khuyên của Mentor (Để không bị hack)

> [!WARNING]
> **Bẫy lộ Secret Key**: Tuyệt đối không hardcode chuỗi Secret Key trực tiếp trong mã nguồn C#. Hãy đưa nó vào file `appsettings.json` và dùng Configuration để đọc ra. Khi đưa dự án lên GitHub, hãy cấu hình loại bỏ appsettings chứa các credentials quan trọng hoặc sử dụng **User Secrets** khi phát triển local.

> [!TIP]
> **Phân quyền dựa trên Role**: Khi gán `[Authorize(Roles = "Admin")]`, middleware sẽ tự động đọc claim `ClaimTypes.Role` trong token để kiểm tra quyền truy cập. Hãy tận dụng cơ chế phân quyền mạnh mẽ này của ASP.NET Core thay vì viết code check tay thủ công trong Controller.

---

## 🎯 Checklist hoàn thành buổi học

- [ ] Cài đặt gói `BCrypt.Net-Next` vào dự án Infrastructure.
- [ ] Định nghĩa `IPasswordHasher` ở Application và triển khai `BCryptPasswordHasher` ở Infrastructure.
- [ ] Định nghĩa `IJwtTokenGenerator` ở Application.
- [ ] Cài đặt gói `System.IdentityModel.Tokens.Jwt` và `Microsoft.IdentityModel.Tokens` ở Infrastructure.
- [ ] Triển khai class `JwtTokenGenerator` kế thừa `IJwtTokenGenerator` (đọc Key từ config, thêm Claims Id, Email, Role, tạo Signature và Expiry).
- [ ] Cài đặt gói `Microsoft.AspNetCore.Authentication.JwtBearer` vào API.
- [ ] Đăng ký dịch vụ Authentication sử dụng JwtBearer trong `Program.cs` với cấu hình bảo mật đúng chuẩn.
- [ ] Đăng ký Middleware xác thực và phân quyền: `app.UseAuthentication()` đứng trước `app.UseAuthorization()`.
- [ ] Tạo `AuthController` với hai endpoint `register` (lưu hash password) và `login` (so sánh hash và sinh JWT Token).
- [ ] Sử dụng Postman để kiểm thử luồng đăng ký, đăng nhập và gọi API được bảo vệ (Authorize) thành công.

---

**Chúc các bạn hoàn thành xuất sắc buổi học số 5 về Authentication & JWT Token!**
