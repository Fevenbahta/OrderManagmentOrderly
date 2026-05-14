using System.ComponentModel.DataAnnotations.Schema;

namespace OrderManagement.API.Models;


public class OrderItem
{
    public int Id { get; set; }

    public int OrderId { get; set; }
    public Order? Order { get; set; }

    public int ProductId { get; set; }
    public Product? Product { get; set; }

    public int Quantity { get; set; }

    // Snapshot of price at time of order — intentionally not a FK-driven calc
    [Column(TypeName = "decimal(18,2)")] public decimal UnitPrice { get; set; }
    [Column(TypeName = "decimal(18,2)")] public decimal Subtotal { get; set; }
    [Column(TypeName = "decimal(18,2)")] public decimal VAT      { get; set; }
    [Column(TypeName = "decimal(18,2)")] public decimal Total    { get; set; }
}
