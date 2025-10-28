using System.ComponentModel.DataAnnotations;

namespace FactoryTrack.Api.Models;

public class Factory
{
    public int Id { get; set; }
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;
    public List<Product> Products { get; set; } = new();
}

public class Product
{
    public int Id { get; set; }
    public int FactoryId { get; set; }
    public Factory? Factory { get; set; }
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;
    public List<Stage> Stages { get; set; } = new();
}

public class Stage
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;
    public int Order { get; set; }
    public List<StageParameter> Parameters { get; set; } = new();
}

public class StageParameter
{
    public int Id { get; set; }
    public int StageId { get; set; }
    public Stage? Stage { get; set; }
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;
    [MaxLength(50)]
    public string DataType { get; set; } = "string";
    public bool IsRequired { get; set; } = false;
}

public class StageProgress
{
    public int Id { get; set; }
    public int FactoryId { get; set; }
    public int ProductId { get; set; }
    public int StageId { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;

    // Store parameter values as JSON
    public string ParameterValuesJson { get; set; } = "{}";
}
