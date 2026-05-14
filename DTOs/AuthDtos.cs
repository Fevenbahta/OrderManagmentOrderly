using System.ComponentModel.DataAnnotations;

namespace OrderManagement.API.DTOs;

public record RegisterRequest(
    [Required] string FullName,
    [Required, EmailAddress] string Email,
    [Required, MinLength(6)] string Password
);

public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password
);

public record AuthResponse(
    string Token,
    string UserId,
    string Email,
    string FullName,
    IList<string> Roles,
    DateTime Expiry
);
