using System;
using System.Collections.Generic;

namespace FlashTicket.Domain.Entities
{
    public static class UserRoles
    {
        public const string Admin = "Admin";
        public const string Staff = "Staff";
        public const string Customer = "Customer";
    }
    public class User
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public string Role { get; set; } = UserRoles.Customer;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Mối quan hệ: Một User có nhiều Order
        public virtual ICollection<Order> Orders { get; set; } = new List<Order>();
    }
}