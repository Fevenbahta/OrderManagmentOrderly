using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OrderManagement.API.Data;
using OrderManagement.API.DTOs;
using OrderManagement.API.Models;

namespace OrderManagement.API.Controllers;

[ApiController]
[Route("api/products")]
[Authorize]
public class ProductsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ProductResponse>>> List()
    {
        var products = await db.Products
            .Where(p => p.IsActive)
            .OrderBy(p => p.ProductName)
            .Select(p => Map(p))
            .ToListAsync();

        return Ok(products);
    }

    [HttpGet("all")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<ProductResponse>>> ListAll()
    {
        var products = await db.Products
            .OrderBy(p => p.ProductName)
            .Select(p => Map(p))
            .ToListAsync();

        return Ok(products);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductResponse>> Get(int id)
    {
        var p = await db.Products.FindAsync(id);
        return p is null ? NotFound() : Ok(Map(p));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ProductResponse>> Create(CreateProductRequest req)
    {
        if (await db.Products.AnyAsync(p => p.Code == req.Code))
            return Conflict($"Code '{req.Code}' is already taken.");

        var product = new Product
        {
            ProductName = req.ProductName,
            Code        = req.Code,
            Price       = req.Price,
            Description = req.Description ?? string.Empty,
            Unit        = req.Unit ?? string.Empty
        };

        db.Products.Add(product);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(Get), new { id = product.Id }, Map(product));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ProductResponse>> Update(int id, UpdateProductRequest req)
    {
        var product = await db.Products.FindAsync(id);
        if (product is null) return NotFound();

        if (await db.Products.AnyAsync(p => p.Code == req.Code && p.Id != id))
            return Conflict($"Code '{req.Code}' is already taken.");

        product.ProductName = req.ProductName;
        product.Code        = req.Code;
        product.Price       = req.Price;
        product.Description = req.Description ?? string.Empty;
        product.Unit        = req.Unit ?? string.Empty;
        product.IsActive    = req.IsActive;

        await db.SaveChangesAsync();
        return Ok(Map(product));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await db.Products.FindAsync(id);
        if (product is null) return NotFound();

        product.IsActive = false;
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static ProductResponse Map(Product p) =>
        new(p.Id, p.ProductName, p.Code, p.Price, p.Description, p.Unit, p.IsActive, p.CreatedAt);
}
