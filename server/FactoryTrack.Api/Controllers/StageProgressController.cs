using System.Text.Json;
using FactoryTrack.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FactoryTrack.Api.Controllers;

public record StageProgressDto(int FactoryId, int ProductId, int StageId, DateTime Timestamp, Dictionary<string, object?> ParameterValues);

[ApiController]
[Route("[controller]")]
public class StageProgressController : ControllerBase
{
    private readonly FactoryTrackDbContext _db;
    public StageProgressController(FactoryTrackDbContext db) => _db = db;

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] StageProgressDto dto)
    {
        var exists = await _db.Stages.AnyAsync(s => s.Id == dto.StageId && s.ProductId == dto.ProductId);
        if (!exists) return BadRequest("Invalid stage/product");

        var ent = new Models.StageProgress
        {
            FactoryId = dto.FactoryId,
            ProductId = dto.ProductId,
            StageId = dto.StageId,
            Timestamp = dto.Timestamp == default ? DateTime.UtcNow : dto.Timestamp.ToUniversalTime(),
            ParameterValuesJson = JsonSerializer.Serialize(dto.ParameterValues ?? new()),
        };
        _db.StageProgress.Add(ent);
        await _db.SaveChangesAsync();
        return Created($"/stage-progress/{ent.Id}", new { ent.Id });
    }
}
