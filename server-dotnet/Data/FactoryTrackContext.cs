using FactoryTrack.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FactoryTrack.Api.Data
{
    public class FactoryTrackContext : DbContext
    {
        public FactoryTrackContext(DbContextOptions<FactoryTrackContext> options) : base(options) { }

        public DbSet<Factory> Factories => Set<Factory>();
        public DbSet<Product> Products => Set<Product>();
        public DbSet<ProductStage> ProductStages => Set<ProductStage>();
        public DbSet<Batch> Batches => Set<Batch>();
        public DbSet<StageMeasurement> StageMeasurements => Set<StageMeasurement>();
        public DbSet<AppUser> Users => Set<AppUser>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
        public DbSet<ClientNode> ClientNodes => Set<ClientNode>();
        public DbSet<Stage> Stages => Set<Stage>();
        public DbSet<StageParameter> StageParameters => Set<StageParameter>();
        public DbSet<RawMaterial> RawMaterials => Set<RawMaterial>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // --- StageMeasurement relationships ---
            modelBuilder.Entity<StageMeasurement>()
                .HasOne(sm => sm.Batch)
                .WithMany() // Cascade delete when a Batch is deleted
                .HasForeignKey(sm => sm.BatchId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<StageMeasurement>()
                .HasOne(sm => sm.ProductStage)
                .WithMany()
                .HasForeignKey(sm => sm.ProductStageId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<StageMeasurement>()
                .HasOne(sm => sm.OperatorUser)
                .WithMany()
                .HasForeignKey(sm => sm.OperatorUserId)
                .OnDelete(DeleteBehavior.Restrict);

            // --- AuditLog relationships ---
            modelBuilder.Entity<AuditLog>(entity =>
            {
                entity.Property(e => e.EventType)
                    .IsRequired()
                    .HasMaxLength(100);

                entity.Property(e => e.Message)
                    .IsRequired()
                    .HasMaxLength(1000);

                entity.HasOne(a => a.Batch)
                    .WithMany()
                    .HasForeignKey(a => a.BatchId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(a => a.User)
                    .WithMany()
                    .HasForeignKey(a => a.UserId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // --- ClientNode configuration ---
            modelBuilder.Entity<ClientNode>(entity =>
            {
                entity.Property(e => e.Name)
                    .IsRequired()
                    .HasMaxLength(200);

                entity.Property(e => e.MachineId)
                    .IsRequired()
                    .HasMaxLength(200);
            });

            // Add this for Product-Factory relationship
            modelBuilder.Entity<Product>()
                .HasOne(p => p.Factory)
                .WithMany(f => f.Products)
                .HasForeignKey(p => p.FactoryId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
