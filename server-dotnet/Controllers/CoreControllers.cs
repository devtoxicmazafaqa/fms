using FactoryTrack.Api.Data;
using FactoryTrack.Api.Hubs;
using FactoryTrack.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace FactoryTrack.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FactoriesController : ControllerBase
{
    private readonly FactoryTrackContext _db;
    public FactoriesController(FactoryTrackContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> Get() =>
        Ok(await _db.Factories.OrderBy(f => f.Name).ToListAsync());
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProductsController : ControllerBase
{
    private readonly FactoryTrackContext _db;
    public ProductsController(FactoryTrackContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> Get() =>
        Ok(await _db.Products.Include(p => p.Stages.OrderBy(s => s.Order)).ToListAsync());
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BatchesController : ControllerBase
{
    private readonly FactoryTrackContext _db;
    private readonly IHubContext<UpdatesHub> _hub;
    public BatchesController(FactoryTrackContext db, IHubContext<UpdatesHub> hub)
    { _db = db; _hub = hub; }

    [HttpGet("factory/{factoryId}")]
    public async Task<IActionResult> GetByFactory(int factoryId) =>
        Ok(await _db.Batches.Where(b => b.FactoryId == factoryId)
            .OrderByDescending(b => b.Id).Take(100).ToListAsync());

    public record CreateBatchReq(int FactoryId, int ProductId, string? Code);

    [HttpPost]
    [Authorize(Roles = "admin,operator")]
    public async Task<IActionResult> Create([FromBody] CreateBatchReq req)
    {
        var b = new Batch
        {
            FactoryId = req.FactoryId,
            ProductId = req.ProductId,
            Code = string.IsNullOrWhiteSpace(req.Code) ? Guid.NewGuid().ToString("N")[..8].ToUpper() : req.Code!.Trim(),
            Status = "Pending",
            CreatedBy = User.Identity?.Name
        };
        _db.Batches.Add(b);
        await _db.SaveChangesAsync();
        await _hub.Clients.Group($"factory-{b.FactoryId}").SendAsync("batch_created", b);
        return Ok(b);
    }

    [HttpPost("{id}/start")]
    [Authorize(Roles = "admin,operator")]
    public async Task<IActionResult> Start(int id)
    {
        var b = await _db.Batches.FindAsync(id);
        if (b == null) return NotFound();
        b.StartTime = DateTimeOffset.UtcNow;
        b.Status = "InProgress";
        await _db.SaveChangesAsync();
        await _hub.Clients.Group($"factory-{b.FactoryId}").SendAsync("batch_updated", b);
        return Ok(b);
    }

    [HttpPost("{id}/complete")]
    [Authorize(Roles = "admin,operator")]
    public async Task<IActionResult> Complete(int id)
    {
        var b = await _db.Batches.FindAsync(id);
        if (b == null) return NotFound();
        b.EndTime = DateTimeOffset.UtcNow;
        b.Status = "Completed";
        await _db.SaveChangesAsync();
        await _hub.Clients.Group($"factory-{b.FactoryId}").SendAsync("batch_updated", b);
        return Ok(b);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> Get(int id) =>
        Ok(await _db.Batches.Include(x => x.Product).Include(x => x.Factory).FirstOrDefaultAsync(x => x.Id == id));
}

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin,operator")]
public class MeasurementsController : ControllerBase
{
    private readonly FactoryTrackContext _db;
    private readonly IHubContext<UpdatesHub> _hub;
    public MeasurementsController(FactoryTrackContext db, IHubContext<UpdatesHub> hub)
    { _db = db; _hub = hub; }

    public record AddMeasurementReq(int BatchId, int ProductStageId, double? Temp, double? FinalYield, string? Note, DateTimeOffset? StageStart, DateTimeOffset? StageEnd);

    [HttpPost]
    public async Task<IActionResult> Add([FromBody] AddMeasurementReq req)
    {
        var m = new StageMeasurement
        {
            BatchId = req.BatchId,
            ProductStageId = req.ProductStageId,
            Temp = req.Temp,
            FinalYield = req.FinalYield,
            Note = req.Note,
            StageStart = req.StageStart,
            StageEnd = req.StageEnd,
            OperatorUserId = int.TryParse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value, out var uid) ? uid : null
        };
        _db.StageMeasurements.Add(m);
        _db.AuditLogs.Add(new AuditLog { EventType = "MeasurementAdded", Message = $"Stage {req.ProductStageId}", BatchId = req.BatchId, UserId = m.OperatorUserId });
        await _db.SaveChangesAsync();

        var batch = await _db.Batches.FindAsync(req.BatchId);
        if (batch != null)
            await _hub.Clients.Group($"factory-{batch.FactoryId}").SendAsync("measurement_added", m);

        return Ok(m);
    }

    [HttpGet("batch/{batchId}")]
    public async Task<IActionResult> ByBatch(int batchId) =>
        Ok(await _db.StageMeasurements.Where(x => x.BatchId == batchId).OrderBy(x => x.Timestamp).ToListAsync());
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AuditController : ControllerBase
{
    private readonly FactoryTrackContext _db;
    public AuditController(FactoryTrackContext db) => _db = db;

    [HttpGet("batch/{batchId}")]
    public async Task<IActionResult> ByBatch(int batchId) =>
        Ok(await _db.AuditLogs.Where(a => a.BatchId == batchId).OrderByDescending(a => a.Timestamp).ToListAsync());
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ClientNodesController : ControllerBase
{
    private readonly FactoryTrackContext _db;
    public ClientNodesController(FactoryTrackContext db) => _db = db;

    public record HeartbeatReq(string Name, string MachineId, string? Version);

    [HttpPost("heartbeat")]
    public async Task<IActionResult> Heartbeat([FromBody] HeartbeatReq req)
    {
        var node = await _db.ClientNodes.FirstOrDefaultAsync(x => x.MachineId == req.MachineId);
        if (node == null)
        {
            node = new ClientNode { Name = req.Name, MachineId = req.MachineId, Version = req.Version };
            _db.ClientNodes.Add(node);
        }
        node.LastSeen = DateTimeOffset.UtcNow;
        node.Name = req.Name;
        node.Version = req.Version;
        await _db.SaveChangesAsync();
        return Ok(node);
    }
}
