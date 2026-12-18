using System.Text; // Cần thiết cho Encoding.UTF8
using Microsoft.AspNetCore.Authentication.JwtBearer; // Cần thiết cho JwtBearerDefaults
using Microsoft.IdentityModel.Tokens; // Cần thiết cho SymmetricSecurityKey và TokenValidationParameters
using Microsoft.EntityFrameworkCore;
using FlashTicket.Infrastructure;
using FlashTicket.Infrastructure.Caching;
using FlashTicket.Infrastructure.Data;
using Microsoft.Extensions.Caching.Distributed;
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
using FlashTicket.API.Hubs;
using FlashTicket.API.Converters;
using FlashTicket.API.Services;
using Scalar.AspNetCore;
using Microsoft.OpenApi;
using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);

// ==========================================
// 1. ĐĂNG KÝ CÁC DỊCH VỤ (DI CONTAINER)
// ==========================================

builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Info = new()
        {
            Title = "FlashTicket API - High-Concurrency Ticketing Platform",
            Version = "v1",
            Description = "Nền tảng săn vé sự kiện trực tuyến tốc độ cao với Redis Distributed Lock, SignalR Realtime và Cổng thanh toán VNPay Sandbox."
        };

        var bearerScheme = new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            Description = "Nhập JWT Token của bạn để xác thực API (ví dụ: Bearer {token})"
        };

        document.Components ??= new OpenApiComponents();
        document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes["Bearer"] = bearerScheme;

        var securityRequirement = new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecuritySchemeReference("Bearer"),
                new List<string>()
            }
        };

        document.Security ??= new List<OpenApiSecurityRequirement>();
        document.Security.Add(securityRequirement);

        return Task.CompletedTask;
    });
});
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new UtcDateTimeJsonConverter());
    });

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

// Cấu hình Redis IDistributedCache tập trung (OTP, ResetToken, RefreshToken) - thay thế hoàn toàn IMemoryCache
builder.Services.AddSingleton<IDistributedCache, RedisDistributedCache>();

// Đăng ký dịch vụ Distributed Lock
builder.Services.AddScoped<IDistributedLockService, RedisDistributedLockService>();

// Cấu hình SignalR Hub thời gian thực
builder.Services.AddSignalR();
builder.Services.AddScoped<ITicketNotificationService, TicketNotificationService>();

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
builder.Services.AddScoped<IPaymentService, PaymentService>();
builder.Services.AddScoped<IIssuedTicketRepository, IssuedTicketRepository>();

// Đăng ký Background Worker chạy ngầm định kỳ
builder.Services.AddHostedService<ExpiredOrderCleanupWorker>();

// Cấu hình Security & Auth Services 
builder.Services.AddScoped<IPasswordHasher, BCryptPasswordHasher>();
builder.Services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
builder.Services.AddScoped<IGoogleAuthService, GoogleAuthService>();
builder.Services.AddScoped<IAuthSessionStore, RedisAuthSessionStore>();
builder.Services.AddScoped<IAuthService, AuthService>();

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

// Cấu hình ForwardedHeaders để nhận đúng Client IP & Scheme HTTPS khi chạy sau Nginx Reverse Proxy
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

var app = builder.Build();

// ==========================================
// 2. CẤU HÌNH HTTP REQUEST PIPELINE (MIDDLEWARES)
// ==========================================

app.UseForwardedHeaders();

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

// BƯỚC 3: Cấu hình OpenAPI & Scalar Interactive API Documentation (Mặc định chỉ mở ở môi trường Development)
var enableApiDocs = builder.Configuration.GetValue<bool>("EnableApiDocs", false);
if (app.Environment.IsDevelopment() || enableApiDocs)
{
    app.MapOpenApi();
    app.MapScalarApiReference(options =>
    {
        options
            .WithTitle("FlashTicket API Reference")
            .WithTheme(ScalarTheme.Moon)
            .WithDefaultHttpClient(ScalarTarget.CSharp, ScalarClient.HttpClient);
    });
}

// BƯỚC 4: Kích hoạt CORS (Bắt buộc đứng TRƯỚC Authentication & Authorization để Preflight OPTIONS thành công!)
app.UseCors("AllowViteClient");

// BƯỚC 5: Xác thực danh tính & Phân quyền (Thứ tự Authentication trước Authorization là bắt buộc!)
app.UseAuthentication(); 
app.UseAuthorization();

// BƯỚC 6: Định tuyến đến các API Controller
app.MapControllers();

// BƯỚC 7: Định tuyến SignalR WebSocket Hubs
app.MapHub<TicketHub>("/hubs/tickets");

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
