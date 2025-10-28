using FactoryTrack.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FactoryTrack.Api.Controllers;

[ApiController]
[Route("[controller]")]
public class WorkflowController : ControllerBase
{
    private readonly FactoryTrackDbContext _db;
    public WorkflowController(FactoryTrackDbContext db) => _db = db;

    [HttpGet("{factoryId:int}/{productId:int}")]
    public async Task<IActionResult> Get(int factoryId, int productId)
    {
        var product = await _db.Products
            .Where(p => p.Id == productId && p.FactoryId == factoryId)
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.FactoryId,
                Stages = p.Stages.OrderBy(s => s.Order).Select(s => new
                {
                    s.Id, s.Name, s.Order,
                    Parameters = s.Parameters.Select(sp => new { sp.Id, sp.Name, sp.DataType, sp.IsRequired })
                })
            })
            .FirstOrDefaultAsync();

        if (product == null) return NotFound();
        return Ok(product);
    }
}
