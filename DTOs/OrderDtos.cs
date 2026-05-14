using System.ComponentModel.DataAnnotations;
using OrderManagement.API.Models;

namespace OrderManagement.API.DTOs;

// --- requests ---

public record CreateOrderRequest(
    [Required, MaxLength(200)] string CustomerName,
    [Required] List<CreateOrderItemRequest> Items
);

public record CreateOrderItemRequest(
    [Required] int ProductId,
    [Required, Range(1, int.MaxValue)] int Quantity,
    [Range(0, double.MaxValue)] decimal VAT
);

public record UpdateOrderRequest(
    [Required, MaxLength(200)] string CustomerName,
    OrderStatus Status,
    [Required] List<UpdateOrderItemRequest> Items
);

public record UpdateOrderItemRequest(
    int? Id,
    [Required] int ProductId,
    [Required, Range(1, int.MaxValue)] int Quantity,
    [Range(0, double.MaxValue)] decimal VAT
);

// --- responses ---

public record OrderResponse(
    int Id,
    string UserId,
    string UserEmail,
    string UserFullName,
    DateTime OrderDate,
    string OrderNumber,
    string CustomerName,
    decimal TotalAmount,
    string Status,
    DateTime CreatedAt,
    List<OrderItemResponse> Items
);

public record OrderItemResponse(
    int Id,
    int ProductId,
    string ProductName,
    string ProductCode,
    string ProductUnit,
    int Quantity,
    decimal UnitPrice,
    decimal Subtotal,
    decimal VAT,
    decimal Total
);

public record OrderSummary(
    int Id,
    string OrderNumber,
    string CustomerName,
    DateTime OrderDate,
    decimal TotalAmount,
    string Status,
    string UserEmail
);
