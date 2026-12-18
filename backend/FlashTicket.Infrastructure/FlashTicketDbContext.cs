using System;
using FlashTicket.Domain.Entities;
using FlashTicket.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace FlashTicket.Infrastructure
{
    public class FlashTicketDbContext : DbContext
    {
        public FlashTicketDbContext(DbContextOptions<FlashTicketDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Event> Events { get; set; }
        public DbSet<Ticket> Tickets { get; set; }
        public DbSet<Order> Orders { get; set; }
        public DbSet<OrderDetail> OrderDetails { get; set; }
        public DbSet<TicketItem> TicketItems { get; set; }
        public DbSet<IssuedTicket> IssuedTickets { get; set; }
        public DbSet<TicketTransferHistory> TicketTransferHistories { get; set; }
        public DbSet<TicketResaleListing> TicketResaleListings { get; set; }

        protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
        {
            base.ConfigureConventions(configurationBuilder);

            // Đồng nhất toàn bộ cột DateTime/DateTime? đọc từ SQL Server datetime2 đều mang DateTimeKind.Utc
            configurationBuilder.Properties<DateTime>()
                .HaveConversion<UtcDateTimeValueConverter>();

            configurationBuilder.Properties<DateTime?>()
                .HaveConversion<NullableUtcDateTimeValueConverter>();
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // 1. Cấu hình thực thể User
            modelBuilder.Entity<User>(entity =>
            {
                entity.ToTable("Users");
                entity.HasKey(u => u.Id);
                
                entity.Property(u => u.Name).IsRequired().HasMaxLength(100);
                entity.Property(u => u.Email).IsRequired().HasMaxLength(150);
                entity.Property(u => u.PasswordHash).IsRequired();
                entity.Property(u => u.Role).IsRequired().HasMaxLength(20);
                entity.Property(u => u.CreatedAt).HasDefaultValueSql("GETUTCDATE()");

                // Chỉ mục (Index) để tìm kiếm Email nhanh hơn và không trùng lặp
                entity.HasIndex(u => u.Email).IsUnique();
            });

            // 2. Cấu hình thực thể Event
            modelBuilder.Entity<Event>(entity =>
            {
                entity.ToTable("Events");
                entity.HasKey(e => e.Id);

                entity.HasQueryFilter(e => !e.IsDeleted);
                entity.Property(e => e.Title).IsRequired().HasMaxLength(250); // Ràng buộc theo yêu cầu đề bài
                entity.Property(e => e.Description).HasMaxLength(1000);
                entity.Property(e => e.Location).IsRequired().HasMaxLength(500);
                entity.Property(e => e.StartTime).IsRequired();
                entity.Property(e => e.EndTime).IsRequired();
                entity.Property(e => e.CreatedAt).HasDefaultValueSql("GETUTCDATE()");
            });

            // 3. Cấu hình thực thể Ticket
            modelBuilder.Entity<Ticket>(entity =>
            {
                entity.ToTable("Tickets");
                entity.HasKey(t => t.Id);

                entity.Property(t => t.TicketType).IsRequired().HasMaxLength(50);
                entity.Property(t => t.Price).HasColumnType("decimal(18,2)").IsRequired();
                entity.Property(t => t.TotalQuantity).IsRequired();
                entity.Property(t => t.AvailableQuantity).IsRequired();
                entity.Property(t => t.RowVersion).IsRowVersion();

                // Cấu hình mối quan hệ Một - Nhiều: Một Event có nhiều Ticket
                entity.HasOne(t => t.Event)
                      .WithMany(e => e.Tickets)
                      .HasForeignKey(t => t.EventId)
                      .OnDelete(DeleteBehavior.Cascade); // Xóa Event thì tự động xóa các Vé liên quan
            });

            // 4. Cấu hình thực thể Order
            modelBuilder.Entity<Order>(entity =>
            {
                entity.ToTable("Orders");
                entity.HasKey(o => o.Id);

                entity.Property(o => o.TotalPrice).HasColumnType("decimal(18,2)").IsRequired();
                entity.Property(o => o.Status).IsRequired().HasMaxLength(30);
                entity.Property(o => o.PaymentTransactionId).HasMaxLength(100);
                entity.Property(o => o.CreatedAt).HasDefaultValueSql("GETUTCDATE()");

                // Cấu hình mối quan hệ Một - Nhiều: Một User có nhiều Order
                entity.HasOne(o => o.User)
                    .WithMany(u => u.Orders)
                    .HasForeignKey(o => o.UserId)
                    .OnDelete(DeleteBehavior.Restrict); // Không cho xóa User nếu đang có Order để bảo vệ lịch sử
            });

            // 5. Cấu hình thực thể OrderDetail
            modelBuilder.Entity<OrderDetail>(entity =>
            {
                entity.ToTable("OrderDetails");
                entity.HasKey(od => od.Id);

                entity.Property(od => od.Quantity).IsRequired();
                entity.Property(od => od.Price).HasPrecision(18, 2).IsRequired(); // Giá snapshot tại thời điểm mua

                entity.HasOne(od => od.Order)
                    .WithMany(o => o.OrderDetails)
                    .HasForeignKey(od => od.OrderId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(od => od.Ticket)
                    .WithMany(t => t.OrderDetails)
                    .HasForeignKey(od => od.TicketId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // 6. Cấu hình thực thể TicketItem
            modelBuilder.Entity<TicketItem>(entity =>
            {
                entity.ToTable("TicketItems");
                entity.HasKey(ti => ti.Id);

                entity.Property(ti => ti.QrCodeToken).IsRequired().HasMaxLength(100);
                entity.Property(ti => ti.TransferCount).IsRequired();
                entity.Property(ti => ti.MaxAllowedTransfers).IsRequired();
                entity.Property(ti => ti.IsUsed).IsRequired();
                entity.Property(ti => ti.UsedAt).IsRequired(false);
                entity.Property(ti => ti.CreatedAt).HasDefaultValueSql("GETUTCDATE()");

                entity.HasOne(ti => ti.Order)
                    .WithMany()
                    .HasForeignKey(ti => ti.OrderId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(ti => ti.Ticket)
                    .WithMany()
                    .HasForeignKey(ti => ti.TicketId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(ti => ti.User)
                    .WithMany()
                    .HasForeignKey(ti => ti.UserId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // 7. Cấu hình thực thể TicketTransferHistory
            modelBuilder.Entity<TicketTransferHistory>(entity =>
            {
                entity.ToTable("TicketTransferHistories");
                entity.HasKey(th => th.Id);

                entity.Property(th => th.OldQrCodeToken).IsRequired().HasMaxLength(100);
                entity.Property(th => th.NewQrCodeToken).IsRequired().HasMaxLength(100);
                entity.Property(th => th.TransferredAt).HasDefaultValueSql("GETUTCDATE()");

                entity.HasOne(th => th.TicketItem)
                    .WithMany()
                    .HasForeignKey(th => th.TicketItemId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(th => th.FromUser)
                    .WithMany()
                    .HasForeignKey(th => th.FromUserId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(th => th.ToUser)
                    .WithMany()
                    .HasForeignKey(th => th.ToUserId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // 8. Cấu hình thực thể TicketResaleListing
            modelBuilder.Entity<TicketResaleListing>(entity =>
            {
                entity.ToTable("TicketResaleListings");
                entity.HasKey(rl => rl.Id);

                entity.Property(rl => rl.OriginalPrice).HasColumnType("decimal(18,2)").IsRequired();
                entity.Property(rl => rl.ResalePrice).HasColumnType("decimal(18,2)").IsRequired();
                entity.Property(rl => rl.Status).IsRequired().HasMaxLength(20);
                entity.Property(rl => rl.Note).HasMaxLength(500);
                entity.Property(rl => rl.CreatedAt).HasDefaultValueSql("GETUTCDATE()");

                entity.HasOne(rl => rl.TicketItem)
                    .WithMany()
                    .HasForeignKey(rl => rl.TicketItemId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(rl => rl.Seller)
                    .WithMany()
                    .HasForeignKey(rl => rl.SellerId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(rl => rl.Buyer)
                    .WithMany()
                    .HasForeignKey(rl => rl.BuyerId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasIndex(rl => rl.Status);
            });

            // 9. Cấu hình thực thể IssuedTicket (Vé điện tử chính thức sau khi thanh toán thành công)
            modelBuilder.Entity<IssuedTicket>(entity =>
            {
                entity.ToTable("IssuedTickets");
                entity.HasKey(it => it.Id);

                entity.Property(it => it.TicketCode).IsRequired().HasMaxLength(50);
                entity.HasIndex(it => it.TicketCode).IsUnique();

                entity.HasOne(it => it.Order)
                    .WithMany(o => o.IssuedTickets)
                    .HasForeignKey(it => it.OrderId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(it => it.OrderDetail)
                    .WithMany()
                    .HasForeignKey(it => it.OrderDetailId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(it => it.TicketType)
                    .WithMany()
                    .HasForeignKey(it => it.TicketTypeId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(it => it.User)
                    .WithMany()
                    .HasForeignKey(it => it.UserId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

        }
    }
}