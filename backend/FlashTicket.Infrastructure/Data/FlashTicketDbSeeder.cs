using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using FlashTicket.Application.Security;
using FlashTicket.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace FlashTicket.Infrastructure.Data;

/// <summary>
/// Khởi tạo dữ liệu hệ thống (Master Data) và dữ liệu mẫu (Demo Data) theo cơ chế Idempotent.
/// </summary>
public static class FlashTicketDbSeeder
{
    public static async Task SeedAsync(
        IServiceProvider serviceProvider,
        CancellationToken cancellationToken = default)
    {
        var dbContext = serviceProvider.GetRequiredService<FlashTicketDbContext>();
        var passwordHasher = serviceProvider.GetRequiredService<IPasswordHasher>();
        var configuration = serviceProvider.GetRequiredService<IConfiguration>();
        var logger = serviceProvider.GetRequiredService<ILoggerFactory>()
            .CreateLogger("FlashTicketDbSeeder");

        var enableSampleData = bool.TryParse(
            configuration["SeedSettings:EnableSampleData"],
            out var parsedEnableSampleData) && parsedEnableSampleData;

        await SeedUsersAsync(dbContext, passwordHasher, configuration, enableSampleData, logger, cancellationToken);

        if (enableSampleData)
        {
            await SeedSampleEventsAsync(dbContext, logger, cancellationToken);
        }
    }

    private static async Task SeedUsersAsync(
        FlashTicketDbContext dbContext,
        IPasswordHasher passwordHasher,
        IConfiguration configuration,
        bool enableSampleData,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        if (await dbContext.Users.AnyAsync(cancellationToken))
        {
            return;
        }

        var adminEmail = configuration["SeedSettings:AdminEmail"] ?? "admin@flashticket.com";
        var adminPassword = configuration["SeedSettings:AdminPassword"] ?? "Admin@123456";

        var usersToSeed = new List<User>
        {
            new()
            {
                Id = Guid.NewGuid(),
                Name = "System Administrator",
                Email = adminEmail,
                PasswordHash = passwordHasher.HashPassword(adminPassword),
                Role = UserRoles.Admin,
                CreatedAt = DateTime.UtcNow
            }
        };

        if (enableSampleData)
        {
            usersToSeed.Add(new User
            {
                Id = Guid.NewGuid(),
                Name = "Khách Hàng Mẫu",
                Email = "customer@flashticket.com",
                PasswordHash = passwordHasher.HashPassword("Customer@123456"),
                Role = UserRoles.Customer,
                CreatedAt = DateTime.UtcNow
            });

            usersToSeed.Add(new User
            {
                Id = Guid.NewGuid(),
                Name = "Nhân Viên Soát Vé",
                Email = "staff@flashticket.com",
                PasswordHash = passwordHasher.HashPassword("Staff@123456"),
                Role = UserRoles.Staff,
                CreatedAt = DateTime.UtcNow
            });
        }

        await dbContext.Users.AddRangeAsync(usersToSeed, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Đã khởi tạo {Count} tài khoản mặc định.", usersToSeed.Count);
    }

    private static async Task SeedSampleEventsAsync(
        FlashTicketDbContext dbContext,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        if (await dbContext.Events.IgnoreQueryFilters().AnyAsync(cancellationToken))
        {
            return;
        }

        var now = DateTime.UtcNow;

        var sampleEvents = new List<Event>
        {
            CreateEventWithTickets(
                title: "FlashTicket Music Fest 2026 - Đêm Nhạc Bùng Nổ",
                description: "Đại nhạc hội âm thanh ánh sáng quy tụ các nghệ sĩ hàng đầu Việt Nam với sân khấu 360 độ.",
                location: "Sân vận động Mỹ Đình, Hà Nội",
                startTime: now.AddDays(15),
                endTime: now.AddDays(15).AddHours(4),
                tickets:
                [
                    ("VIP", 1500000m, 50),
                    ("Standard", 650000m, 200)
                ]),
            CreateEventWithTickets(
                title: "Vietnam Tech & Architecture Summit 2026",
                description: "Hội thảo chuyên sâu về Clean Architecture, .NET, Microservices và Cloud Native dành cho kỹ sư phần mềm.",
                location: "Trung tâm Hội nghị SECC, Quận 7, TP.HCM",
                startTime: now.AddDays(22),
                endTime: now.AddDays(22).AddHours(7),
                tickets:
                [
                    ("VIP", 1200000m, 40),
                    ("Standard", 450000m, 150)
                ]),
            CreateEventWithTickets(
                title: "Đêm Giao Hưởng Mùa Thu - Symphony Night",
                description: "Chương trình hòa nhạc giao hưởng thính phòng kết hợp trình diễn thị giác đương đại.",
                location: "Nhà hát Lớn Hà Nội, Hoàn Kiếm, Hà Nội",
                startTime: now.AddDays(30),
                endTime: now.AddDays(30).AddHours(3),
                tickets:
                [
                    ("VIP", 2000000m, 30),
                    ("Standard", 800000m, 100)
                ]),
            CreateEventWithTickets(
                title: "Giải Bóng Rổ Giao Hữu FlashCup Finals",
                description: "Trận chung kết tranh cúp vô địch với không khí cuồng nhiệt và các màn biểu diễn giữa giờ.",
                location: "Nhà thi đấu Phú Thọ, Quận 11, TP.HCM",
                startTime: now.AddDays(10),
                endTime: now.AddDays(10).AddHours(3),
                tickets:
                [
                    ("VIP", 900000m, 60),
                    ("Standard", 350000m, 250)
                ])
        };

        await dbContext.Events.AddRangeAsync(sampleEvents, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Đã khởi tạo {Count} sự kiện mẫu kèm hạng vé.", sampleEvents.Count);
    }

    private static Event CreateEventWithTickets(
        string title,
        string description,
        string location,
        DateTime startTime,
        DateTime endTime,
        (string TicketType, decimal Price, int Quantity)[] tickets)
    {
        var eventId = Guid.NewGuid();
        var ev = new Event
        {
            Id = eventId,
            Title = title,
            Description = description,
            Location = location,
            StartTime = startTime,
            EndTime = endTime,
            CreatedAt = DateTime.UtcNow,
            IsDeleted = false
        };

        foreach (var (ticketType, price, quantity) in tickets)
        {
            ev.Tickets.Add(new Ticket
            {
                Id = Guid.NewGuid(),
                EventId = eventId,
                TicketType = ticketType,
                Price = price,
                TotalQuantity = quantity,
                AvailableQuantity = quantity
            });
        }

        return ev;
    }
}
