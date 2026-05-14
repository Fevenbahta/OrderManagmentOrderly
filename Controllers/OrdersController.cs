using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OrderManagement.API.Data;
using OrderManagement.API.DTOs;
using OrderManagement.API.Models;
using OrderManagement.API.Services;

namespace OrderManagement.API.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController(AppDbContext db, IOrderNumberGenerator orderNumbers) : ControllerBase
{
    private string CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    private bool IsAdmin => User.IsInRole("Admin");

    [HttpGet]
    public async Task<ActionResult<List<OrderSummary>>> List()
    {
        var query = db.Orders.Include(o => o.User).AsQueryable();

        if (!IsAdmin)
            query = query.Where(o => o.UserId == CurrentUserId);

        var orders = await query
            .OrderByDescending(o => o.OrderDate)
            .Select(o => new OrderSummary(
                o.Id,
                o.OrderNumber,
                o.CustomerName,
                o.OrderDate,
                o.TotalAmount,
                o.Status.ToString(),
                o.User!.Email!))
            .ToListAsync();

        return Ok(orders);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderResponse>> Get(int id)
    {
        var order = await db.Orders
            .Include(o => o.User)
            .Include(o => o.OrderItems)
                .ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null) return NotFound();
        if (!IsAdmin && order.UserId != CurrentUserId) return Forbid();

        return Ok(ToResponse(order));
    }

    [HttpPost]
    public async Task<ActionResult<OrderResponse>> Create(CreateOrderRequest req)
    {
        var products = await LoadProducts(req.Items.Select(i => i.ProductId));
        if (products is null) return BadRequest("One or more products not found or inactive.");

        var order = new Order
        {
            UserId       = CurrentUserId,
            OrderDate    = DateTime.UtcNow,
            OrderNumber  = orderNumbers.Next(),
            CustomerName = req.CustomerName
        };

        foreach (var item in req.Items)
        {
            var product  = products[item.ProductId];
            var subtotal = product.Price * item.Quantity;

            order.OrderItems.Add(new OrderItem
            {
                ProductId = item.ProductId,
                Quantity  = item.Quantity,
                UnitPrice = product.Price,
                Subtotal  = subtotal,
                VAT       = item.VAT,
                Total     = subtotal + item.VAT
            });
        }

        order.TotalAmount = order.OrderItems.Sum(i => i.Total);

        db.Orders.Add(order);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id = order.Id },
            ToResponse(await ReloadOrder(order.Id)));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<OrderResponse>> Update(int id, UpdateOrderRequest req)
    {
        var order = await db.Orders
            .Include(o => o.OrderItems)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null) return NotFound();
        if (!IsAdmin && order.UserId != CurrentUserId) return Forbid();

        var products = await LoadProducts(req.Items.Select(i => i.ProductId));
        if (products is null) return BadRequest("One or more products not found or inactive.");

        order.CustomerName = req.CustomerName;
        order.Status       = req.Status;

        // Remove items the client dropped
        var keepIds = req.Items.Where(i => i.Id.HasValue).Select(i => i.Id!.Value).ToHashSet();
        db.OrderItems.RemoveRange(order.OrderItems.Where(i => !keepIds.Contains(i.Id)));

        foreach (var item in req.Items)
        {
            var product  = products[item.ProductId];
            var subtotal = product.Price * item.Quantity;
            var total    = subtotal + item.VAT;

            if (item.Id.HasValue)
            {
                var existing    = order.OrderItems.First(i => i.Id == item.Id.Value);
                existing.ProductId = item.ProductId;
                existing.Quantity  = item.Quantity;
                existing.UnitPrice = product.Price;
                existing.Subtotal  = subtotal;
                existing.VAT       = item.VAT;
                existing.Total     = total;
            }
            else
            {
                order.OrderItems.Add(new OrderItem
                {
                    ProductId = item.ProductId,
                    Quantity  = item.Quantity,
                    UnitPrice = product.Price,
                    Subtotal  = subtotal,
                    VAT       = item.VAT,
                    Total     = total
                });
            }
        }

        order.TotalAmount = order.OrderItems.Sum(i => i.Total);
        await db.SaveChangesAsync();

        return Ok(ToResponse(await ReloadOrder(id)));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var order = await db.Orders.FindAsync(id);
        if (order is null) return NotFound();
        db.Orders.Remove(order);
        await db.SaveChangesAsync();
        return NoContent();
    }

    // -------------------------------------------------------------------------

    private async Task<Dictionary<int, Product>?> LoadProducts(IEnumerable<int> ids)
    {
        var distinctIds = ids.Distinct().ToList();
        var products = await db.Products
            .Where(p => distinctIds.Contains(p.Id) && p.IsActive)
            .ToDictionaryAsync(p => p.Id);

        return products.Count == distinctIds.Count ? products : null;
    }

    private async Task<Order> ReloadOrder(int id) =>
        await db.Orders
            .Include(o => o.User)
            .Include(o => o.OrderItems).ThenInclude(i => i.Product)
            .FirstAsync(o => o.Id == id);

    private static OrderResponse ToResponse(Order o) => new(
        o.Id,
        o.UserId,
        o.User?.Email ?? string.Empty,
        o.User?.FullName ?? string.Empty,
        o.OrderDate,
        o.OrderNumber,
        o.CustomerName,
        o.TotalAmount,
        o.Status.ToString(),
        o.CreatedAt,
        o.OrderItems.Select(i => new OrderItemResponse(
            i.Id, i.ProductId,
            i.Product?.ProductName ?? string.Empty,
            i.Product?.Code ?? string.Empty,
           i.Product?.Unit ?? string.Empty,
            i.Quantity, i.UnitPrice, i.Subtotal, i.VAT, i.Total
        )).ToList());
}
