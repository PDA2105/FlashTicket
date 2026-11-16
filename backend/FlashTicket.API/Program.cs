using System.Text; // Cần thiết cho Encoding.UTF8
using Microsoft.AspNetCore.Authentication.JwtBearer; // Cần thiết cho JwtBearerDefaults
using Microsoft.IdentityModel.Tokens; // Cần thiết cho SymmetricSecurityKey và TokenValidationParameters
using Microsoft.EntityFrameworkCore;
using FlashTicket.Infrastructure;
using FlashTicket.Infrastructure.Data;
using FlashTicket.Application.Repositories; 
using FlashTicket.Infrastructure.Repositories;
using FlashTicket.API.Middlewares;
using FlashTicket.Application.Security;
using FlashTicket.Infrastructure.Security; 
using FlashTicket.Infrastructure.Workers;
using FluentValidation; 
using FlashTicket.Application.Validators;
using FlashTicket.Application.Services;
using FlashTicket.Infrastructure.Services;
using FlashTicket.Application.Common.Mappings;
using StackExchange.Redis;

var builder = WebApplication.CreateBuilder(args);

// ==========================================
// 1. ĐĂNG KÝ CÁC DỊCH VỤ (DI CONTAINER)
// ==========================================

builder.Services.AddOpenApi();
builder.Services.AddControllers();

// Cấu hình CORS (Cross-Origin Resource Sharing) đọc từ IConfiguration (hỗ trợ cả dev :5173 và Docker Nginx :3000/:80)
var allowedOriginsConfig = builder.Configuration["Cors:AllowedOrigins"];
var allowedOrigins = !string.IsNullOrWhiteSpace(allowedOriginsConfig)
    ? allowedOriginsConfig.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
    : new[] { "http://localhost:5173", "https://localhost:5173", "http://localhost:3000", "http://localhost" };

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowViteClient", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// Cấu hình In-Memory Cache (hỗ trợ lưu OTP, Token khôi phục mật khẩu tạm thời)
builder.Services.AddMemoryCache();

// Cấu hình Redis ConnectionMultiplexer (Singleton cho toàn bộ ứng dụng)
var redisConnectionString = builder.Configuration.GetConnectionString("Redis") ?? "localhost:6379";
builder.Services.AddSingleton<IConnectionMultiplexer>(sp => 
    ConnectionMultiplexer.Connect(new ConfigurationOptions
    {
        EndPoints = { redisConnectionString },
        AbortOnConnectFail = false, // Cho phép ứng dụng retry kết nối nếu Redis khởi động chậm hơn
        ConnectTimeout = 5000,
        SyncTimeout = 5000
    }));

// Đăng ký dịch vụ Distributed Lock
builder.Services.AddScoped<IDistributedLockService, RedisDistributedLockService>();

// Cấu hình Database
builder.Services.AddDbContext<FlashTicketDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Cấu hình AutoMapper tự động quét Profiles từ Assembly của tầng Application
builder.Services.AddAutoMapper(typeof(EventMappingProfile).Assembly);

// Cấu hình TimeProvider (hỗ trợ test thời gian hệ thống)
builder.Services.AddSingleton(TimeProvider.System);

// Cấu hình Data Access Pattern
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddScoped<ITicketService, TicketService>();

// Đăng ký Business Services
builder.Services.AddScoped<IEventService, EventService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IResaleTicketService, ResaleTicketService>();

// Đăng ký Background Worker chạy ngầm định kỳ
builder.Services.AddHostedService<ExpiredOrderCleanupWorker>();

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

// Đăng ký tự động tất cả Validator nằm cùng Assembly với RegisterRequestValidator
builder.Services.AddValidatorsFromAssemblyContaining<RegisterRequestValidator>();

var app = builder.Build();

// ==========================================
// 2. CẤU HÌNH HTTP REQUEST PIPELINE (MIDDLEWARES)
// ==========================================

// BƯỚC 1: Bắt lỗi toàn bộ hệ thống đầu tiên
app.UseMiddleware<ExceptionHandlingMiddleware>();

// BƯỚC 2: Chuyển hướng HTTPS ngay lập tức nếu client dùng HTTP thường (bỏ qua khi chạy HTTP-only trong container)
var isRunningInContainer = string.Equals(
    Environment.GetEnvironmentVariable("DOTNET_RUNNING_IN_CONTAINER"),
    "true",
    StringComparison.OrdinalIgnoreCase);

if (!isRunningInContainer)
{
    app.UseHttpsRedirection();
}

// Kích hoạt phục vụ tập tin tĩnh (phục vụ ảnh upload trong wwwroot)
app.UseStaticFiles();

// BƯỚC 3: Cấu hình môi trường Development
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// BƯỚC 4: Kích hoạt CORS (Bắt buộc đứng TRƯỚC Authentication & Authorization để Preflight OPTIONS thành công!)
app.UseCors("AllowViteClient");

// BƯỚC 5: Xác thực danh tính & Phân quyền (Thứ tự Authentication trước Authorization là bắt buộc!)
app.UseAuthentication(); 
app.UseAuthorization();

// BƯỚC 6: Định tuyến đến các API Controller
app.MapControllers();

// ==========================================
// 3. TỰ ĐỘNG ÁP DỤNG MIGRATIONS & CHẠY ỨNG DỤNG
// ==========================================
using (var scope = app.Services.CreateScope())
{
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    try
    {
        var dbContext = scope.ServiceProvider.GetRequiredService<FlashTicketDbContext>();
        await dbContext.Database.MigrateAsync();
        logger.LogInformation("Đã áp dụng EF Core Migrations thành công.");

        await FlashTicketDbSeeder.SeedAsync(scope.ServiceProvider);
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Lỗi khi chạy EF Core Migrations lúc khởi động.");
        throw;
    }
}

await app.RunAsync();
