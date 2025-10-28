using FactoryTrack.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FactoryTrack.Api.Controllers;

[ApiController]
[Route("[controller]")]
public class FactoriesController : ControllerBase
{
    private readonly FactoryTrackDbContext _db;
    public FactoriesController(FactoryTrackDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetFactories() =>
        Ok(await _db.Factories.OrderBy(f => f.Id).Select(f => new { f.Id, f.Name }).ToListAsync());

    [HttpGet("{id:int}/products")]
    public async Task<IActionResult> GetFactoryProducts(int id)
    {
        var exists = await _db.Factories.AnyAsync(f => f.Id == id);
        if (!exists) return NotFound();
        var products = await _db.Products.Where(p => p.FactoryId == id)
            .OrderBy(p => p.Id)
            .Select(p => new { p.Id, p.Name, p.FactoryId })
            .ToListAsync();
        return Ok(products);
    }
}
