using System.ComponentModel.DataAnnotations;

namespace OrderManagement.API.DTOs;

public record CreateProductRequest(
    [Required, MaxLength(200)] string ProductName,
    [Required, MaxLength(50)]  string Code,
    [Required, Range(0.01, double.MaxValue)] decimal Price,
    string Description,
    string Unit
);

public record UpdateProductRequest(
    [Required, MaxLength(200)] string ProductName,
    [Required, MaxLength(50)]  string Code,
    [Required, Range(0.01, double.MaxValue)] decimal Price,
    string Description,
    string Unit,
    bool IsActive
);

public record ProductResponse(
    int Id,
    string ProductName,
    string Code,
    decimal Price,
    string Description,
    string Unit,
    bool IsActive,
    DateTime CreatedAt
);