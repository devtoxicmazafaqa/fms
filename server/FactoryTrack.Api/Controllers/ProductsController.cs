using FactoryTrack.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FactoryTrack.Api.Controllers;

[ApiController]
[Route("[controller]")]
public class ProductsController : ControllerBase
{
    private readonly FactoryTrackDbContext _db;
    public ProductsController(FactoryTrackDbContext db) => _db = db;

    [HttpGet("{id:int}/stages")]
    public async Task<IActionResult> GetStages(int id)
    {
      var stages = await _db.Stages
        .Where(s => s.ProductId == id)
        .OrderBy(s => s.Order)
        .Select(s => new {
          s.Id, s.Name, s.Order,
          Parameters = s.Parameters.OrderBy(p => p.Id).Select(p => new {
            p.Id, p.Name, p.DataType, p.IsRequired
          })
        })
        .ToListAsync();

      if (stages.Count == 0) return NotFound();
      return Ok(stages);
    }
}
