using System.ComponentModel.DataAnnotations;

namespace FactoryTrack.Api.Models;

public class Factory
{
    public int Id { get; set; }
    [MaxLength(200)] public string Name { get; set; } = "";
    [MaxLength(300)] public string? Location { get; set; }
    public ICollection<Product> Products { get; set; } = new List<Product>();
}

public class Product
{
    public int Id { get; set; }
    [MaxLength(200)] public string Name { get; set; } = "";
    // Link to factory that owns this product
    public int FactoryId { get; set; }
    public Factory? Factory { get; set; }

    public ICollection<ProductStage> Stages { get; set; } = new List<ProductStage>();
}

public class ProductStage
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    [MaxLength(200)] public string Name { get; set; } = "";
    public int Order { get; set; }
}

public class Batch
{
    public int Id { get; set; }
    [MaxLength(100)] public string Code { get; set; } = Guid.NewGuid().ToString("N")[..8].ToUpper();
    public int FactoryId { get; set; }
    public Factory? Factory { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public DateTimeOffset? StartTime { get; set; }
    public DateTimeOffset? EndTime { get; set; }
    [MaxLength(50)] public string Status { get; set; } = "Pending";
    [MaxLength(100)] public string? CreatedBy { get; set; }
}

public class StageMeasurement
{
    public int Id { get; set; }
    public int BatchId { get; set; }
    public Batch? Batch { get; set; }
    public int ProductStageId { get; set; }
    public ProductStage? ProductStage { get; set; }
    public DateTimeOffset Timestamp { get; set; } = DateTimeOffset.UtcNow;
    public double? Temp { get; set; }
    public double? FinalYield { get; set; }
    [MaxLength(500)] public string? Note { get; set; }
    public DateTimeOffset? StageStart { get; set; }
    public DateTimeOffset? StageEnd { get; set; }
    public int? OperatorUserId { get; set; }
    public AppUser? OperatorUser { get; set; }
}

public class AuditLog
{
    public int Id { get; set; }
    public DateTimeOffset Timestamp { get; set; } = DateTimeOffset.UtcNow;
    [MaxLength(100)] public string EventType { get; set; } = "";
    [MaxLength(1000)] public string Message { get; set; } = "";
    public int? UserId { get; set; }
    public AppUser? User { get; set; }
    public int? BatchId { get; set; }
    public Batch? Batch { get; set; }
}

public class AppUser
{
    public int Id { get; set; }
    [MaxLength(100)] public string Username { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    [MaxLength(50)] public string Role { get; set; } = "viewer";
    public bool IsActive { get; set; } = true;
}

public class ClientNode
{
    public int Id { get; set; }
    [MaxLength(200)] public string Name { get; set; } = "";
    [MaxLength(200)] public string MachineId { get; set; } = "";
    public DateTimeOffset LastSeen { get; set; } = DateTimeOffset.UtcNow;
    [MaxLength(50)] public string? Version { get; set; }
}
