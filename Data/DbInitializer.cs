using Microsoft.AspNetCore.Identity;
using OrderManagement.API.Models;

namespace OrderManagement.API.Data;

public static class Seeder
{
    public static async Task RunAsync(IServiceProvider sp)
    {
        var roles = sp.GetRequiredService<RoleManager<IdentityRole>>();
        var users = sp.GetRequiredService<UserManager<AppUser>>();

        foreach (var role in new[] { "Admin", "User" })
            if (!await roles.RoleExistsAsync(role))
                await roles.CreateAsync(new IdentityRole(role));

        const string adminEmail = "admin@orderflow.com";
        if (await users.FindByEmailAsync(adminEmail) is null)
        {
            var admin = new AppUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                FullName = "System Admin",
                EmailConfirmed = true
            };
            var result = await users.CreateAsync(admin, "Admin@123456");
            if (result.Succeeded)
                await users.AddToRoleAsync(admin, "Admin");
        }
    }
}
