using FlashTicket.Domain.Entities;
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

                entity.Property(o => o.Quantity).IsRequired();
                entity.Property(o => o.TotalPrice).HasColumnType("decimal(18,2)").IsRequired();
                entity.Property(o => o.Status).IsRequired().HasMaxLength(30);
                entity.Property(o => o.CreatedAt).HasDefaultValueSql("GETUTCDATE()");

                // Cấu hình mối quan hệ Một - Nhiều: Một User có nhiều Order
                entity.HasOne(o => o.User)
                      .WithMany(u => u.Orders)
                      .HasForeignKey(o => o.UserId)
                      .OnDelete(DeleteBehavior.Restrict); // Không cho xóa User nếu đang có Order để tránh mất dữ liệu lịch sử

                // Cấu hình mối quan hệ Một - Nhiều: Một Ticket có nhiều Order
                entity.HasOne(o => o.Ticket)
                      .WithMany(t => t.Orders)
                      .HasForeignKey(o => o.TicketId)
                      .OnDelete(DeleteBehavior.Restrict); // Tránh xóa nhầm Ticket khi đã có người đặt
            });
        }
    }
}