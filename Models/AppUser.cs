using Microsoft.AspNetCore.Identity;

namespace OrderManagement.API.Models;

public class AppUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
    public ICollection<Order> Orders { get; set; } = [];
}
