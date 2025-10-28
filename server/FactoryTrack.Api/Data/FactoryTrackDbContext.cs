using FactoryTrack.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FactoryTrack.Api.Data;

public class FactoryTrackDbContext : DbContext
{
    public FactoryTrackDbContext(DbContextOptions<FactoryTrackDbContext> options) : base(options) { }

    public DbSet<Factory> Factories => Set<Factory>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Stage> Stages => Set<Stage>();
    public DbSet<StageParameter> StageParameters => Set<StageParameter>();
    public DbSet<StageProgress> StageProgress => Set<StageProgress>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Factory>().HasMany(f => f.Products).WithOne(p => p.Factory!).HasForeignKey(p => p.FactoryId);
        b.Entity<Product>().HasMany(p => p.Stages).WithOne(s => s.Product!).HasForeignKey(s => s.ProductId);
        b.Entity<Stage>().HasMany(s => s.Parameters).WithOne(p => p.Stage!).HasForeignKey(p => p.StageId);

        b.Entity<Factory>().Property(f => f.Name).HasMaxLength(200).IsRequired();
        b.Entity<Product>().Property(p => p.Name).HasMaxLength(200).IsRequired();
        b.Entity<Stage>().Property(s => s.Name).HasMaxLength(200).IsRequired();
        b.Entity<StageParameter>().Property(p => p.Name).HasMaxLength(200).IsRequired();
        b.Entity<StageParameter>().Property(p => p.DataType).HasMaxLength(50).IsRequired();

        base.OnModelCreating(b);
    }

    public static async Task SeedAsync(FactoryTrackDbContext db)
    {
        if (await db.Factories.AnyAsync()) return;

        // Seed 9 factories
        var factories = Enumerable.Range(1, 9).Select(i => new Factory { Name = $"Factory {i}" }).ToList();
        db.Factories.AddRange(factories);
        await db.SaveChangesAsync();

        // Factory 3 products and workflows
        var f3 = factories[2];
        var peas = new Product { Name = "Garden Peas", FactoryId = f3.Id };
        var beans = new Product { Name = "French Beans", FactoryId = f3.Id };
        var corn = new Product { Name = "Sweet Corn", FactoryId = f3.Id };
        db.Products.AddRange(peas, beans, corn);
        await db.SaveChangesAsync();

        void AddWeighBridge(Product p, int orderStart, List<Stage> list)
        {
            var wb = new Stage { ProductId = p.Id, Name = "Weigh Bridge", Order = orderStart };
            list.Add(wb);
            db.Stages.Add(wb);
            db.SaveChanges();

            var paramNames = new (string Name, string Type, bool Req)[]
            {
                ("TimeStamp", "datetime", true),
                ("ReceivedDate", "date", true),
                ("ProductName", "string", true),
                ("RawMaterial", "string", true),
                ("LotNumber", "string", true),
                ("Variety", "string", false),
                ("WeightBeforeOffloading", "decimal", true),
                ("WeightAfterOffloading", "decimal", true),
                ("ProductionQty", "decimal", true),
                ("SupplierName", "string", false),
            };
            foreach (var pn in paramNames)
                db.StageParameters.Add(new StageParameter { StageId = wb.Id, Name = pn.Name, DataType = pn.Type, IsRequired = pn.Req });
        }

        List<Stage> peaStages = new();
        AddWeighBridge(peas, 1, peaStages);
        peaStages.AddRange(new[]
        {
            new Stage { ProductId = peas.Id, Name = "De-podding", Order = 2 },
            new Stage { ProductId = peas.Id, Name = "Inspection", Order = 3 },
            new Stage { ProductId = peas.Id, Name = "Weighing", Order = 4 },
            new Stage { ProductId = peas.Id, Name = "Washing", Order = 5 },
            new Stage { ProductId = peas.Id, Name = "Blanching", Order = 6 },
            new Stage { ProductId = peas.Id, Name = "Cooling", Order = 7 },
            new Stage { ProductId = peas.Id, Name = "Store in crates", Order = 8 },
            new Stage { ProductId = peas.Id, Name = "Blast Freezing", Order = 9 },
            new Stage { ProductId = peas.Id, Name = "Bagging & Weighing", Order = 10 },
            new Stage { ProductId = peas.Id, Name = "Sorting & Packing", Order = 11 },
            new Stage { ProductId = peas.Id, Name = "Storage", Order = 12 },
        });
        db.Stages.AddRange(peaStages.Where(s => s.Id == 0));

        List<Stage> beanStages = new();
        AddWeighBridge(beans, 1, beanStages);
        beanStages.AddRange(new[]
        {
            new Stage { ProductId = beans.Id, Name = "Snipping", Order = 2 },
            new Stage { ProductId = beans.Id, Name = "Inspection", Order = 3 },
            new Stage { ProductId = beans.Id, Name = "Weighing", Order = 4 },
            new Stage { ProductId = beans.Id, Name = "Washing", Order = 5 },
            new Stage { ProductId = beans.Id, Name = "Blanching", Order = 6 },
            new Stage { ProductId = beans.Id, Name = "Cooling", Order = 7 },
            new Stage { ProductId = beans.Id, Name = "Store in crates", Order = 8 },
            new Stage { ProductId = beans.Id, Name = "Blast Freezing", Order = 9 },
            new Stage { ProductId = beans.Id, Name = "Bagging & Weighing", Order = 10 },
            new Stage { ProductId = beans.Id, Name = "Sorting & Packing", Order = 11 },
            new Stage { ProductId = beans.Id, Name = "Storage", Order = 12 },
        });
        db.Stages.AddRange(beanStages.Where(s => s.Id == 0));

        List<Stage> cornStages = new();
        AddWeighBridge(corn, 1, cornStages);
        cornStages.AddRange(new[]
        {
            new Stage { ProductId = corn.Id, Name = "Dehusking", Order = 2 },
            new Stage { ProductId = corn.Id, Name = "1st Blanching", Order = 3 },
            new Stage { ProductId = corn.Id, Name = "Decobing", Order = 4 },
            new Stage { ProductId = corn.Id, Name = "Washing", Order = 5 },
            new Stage { ProductId = corn.Id, Name = "2nd Blanching", Order = 6 },
            new Stage { ProductId = corn.Id, Name = "Cooling", Order = 7 },
            new Stage { ProductId = corn.Id, Name = "Store in crates", Order = 8 },
            new Stage { ProductId = corn.Id, Name = "Blast Freezing", Order = 9 },
            new Stage { ProductId = corn.Id, Name = "Bagging & Weighing", Order = 10 },
            new Stage { ProductId = corn.Id, Name = "Sorting & Packing", Order = 11 },
            new Stage { ProductId = corn.Id, Name = "Storage", Order = 12 },
        });
        db.Stages.AddRange(cornStages.Where(s => s.Id == 0));

        await db.SaveChangesAsync();
    }
}
