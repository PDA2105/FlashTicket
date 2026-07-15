using System.Text; // Cần thiết cho Encoding.UTF8
using Microsoft.AspNetCore.Authentication.JwtBearer; // Cần thiết cho JwtBearerDefaults
using Microsoft.IdentityModel.Tokens; // Cần thiết cho SymmetricSecurityKey và TokenValidationParameters
using Microsoft.EntityFrameworkCore;
using FlashTicket.Infrastructure;
using FlashTicket.Application.Repositories; 
using FlashTicket.Infrastructure.Repositories;
using FlashTicket.API.Middlewares;
using FlashTicket.Application.Security;
using FlashTicket.Infrastructure.Security;  

var builder = WebApplication.CreateBuilder(args);

// ==========================================
// 1. ĐĂNG KÝ CÁC DỊCH VỤ (DI CONTAINER)
// ==========================================

builder.Services.AddOpenApi();
builder.Services.AddControllers();

// Cấu hình Database
builder.Services.AddDbContext<FlashTicketDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Cấu hình Data Access Pattern
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));

// Cấu hình Security Services 
builder.Services.AddScoped<IPasswordHasher, BCryptPasswordHasher>();
builder.Services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();

// Cấu hình Authentication & JWT Bearer 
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
        ClockSkew = TimeSpan.Zero // Token hết hạn chính xác từng giây
    };
});

var app = builder.Build();

// ==========================================
// 2. CẤU HÌNH HTTP REQUEST PIPELINE (MIDDLEWARES)
// ==========================================

// BƯỚC 1: Bắt lỗi toàn bộ hệ thống đầu tiên
app.UseMiddleware<ExceptionHandlingMiddleware>();

// BƯỚC 2: Chuyển hướng HTTPS ngay lập tức nếu client dùng HTTP thường
app.UseHttpsRedirection();

// BƯỚC 3: Cấu hình môi trường Development
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// BƯỚC 4: Xác thực danh tính & Phân quyền (Thứ tự Authentication trước Authorization là bắt buộc!)
app.UseAuthentication(); 
app.UseAuthorization();

// BƯỚC 5: Định tuyến đến các API Controller
app.MapControllers();

// ==========================================
// 3. CÁC ENDPOINT KHÁC (TESTING)
// ==========================================

var summaries = new[]
{
    "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
};

app.MapGet("/weatherforecast", () =>
{
    var forecast = Enumerable.Range(1, 5).Select(index =>
        new WeatherForecast
        (
            DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
            Random.Shared.Next(-20, 55),
            summaries[Random.Shared.Next(summaries.Length)]
        ))
        .ToArray();
    return forecast;
})
.WithName("GetWeatherForecast");

app.Run();

record WeatherForecast(DateOnly Date, int TemperatureC, string? Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}