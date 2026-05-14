namespace OrderManagement.API.Services;

public interface IOrderNumberGenerator
{
    string Next();
}

public class OrderNumberGenerator : IOrderNumberGenerator
{
    public string Next()
        => $"ORD-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpper()}";
}
