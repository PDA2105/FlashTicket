using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace FlashTicket.Infrastructure;

/// <summary>
/// Factory giúp EF Core CLI (dotnet ef database update / migrations)
/// tự động khởi tạo DbContext ở Design Time mà không bị lỗi Dependency Injection.
/// </summary>
public class FlashTicketDbContextFactory : IDesignTimeDbContextFactory<FlashTicketDbContext>
{
    public FlashTicketDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<FlashTicketDbContext>();
        
        // Connection String mặc định đọc ở Design Time cho SQL Server Local
        var connectionString = "Server=localhost\\SQLEXPRESS;Database=FlashTicketDb;Trusted_Connection=True;TrustServerCertificate=True;";
        
        optionsBuilder.UseSqlServer(connectionString);

        return new FlashTicketDbContext(optionsBuilder.Options);
    }
}
