using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using OrderManagement.API.DTOs;
using OrderManagement.API.Models;
using OrderManagement.API.Services;

namespace OrderManagement.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    UserManager<AppUser> users,
    SignInManager<AppUser> signIn,
    ITokenService tokens) : ControllerBase
{
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest req)
    {
        var user = new AppUser
        {
            UserName = req.Email,
            Email    = req.Email,
            FullName = req.FullName,
            EmailConfirmed = true
        };

        var result = await users.CreateAsync(user, req.Password);
        if (!result.Succeeded)
            return BadRequest(result.Errors.Select(e => e.Description));

        await users.AddToRoleAsync(user, "User");

        var roles = await users.GetRolesAsync(user);
        var (token, expiry) = tokens.Issue(user, roles);

        return Ok(new AuthResponse(token, user.Id, user.Email!, user.FullName, roles, expiry));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest req)
    {
        var user = await users.FindByEmailAsync(req.Email);
        if (user is null) return Unauthorized("Invalid credentials.");

        var ok = await signIn.CheckPasswordSignInAsync(user, req.Password, lockoutOnFailure: false);
        if (!ok.Succeeded) return Unauthorized("Invalid credentials.");

        var roles = await users.GetRolesAsync(user);
        var (token, expiry) = tokens.Issue(user, roles);

        return Ok(new AuthResponse(token, user.Id, user.Email!, user.FullName, roles, expiry));
    }
}
