using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

// Only import the correct Product class from this assembly's Models namespace
// Use the global:: qualifier to ensure we reference the types defined in this project
using Models = global::FactoryTrack.Api.Models;

namespace FactoryTrack.Api.Data
{
    public static class SeedData
    {
        public static async Task SeedAsync(FactoryTrackContext db)
        {
            await db.Database.EnsureCreatedAsync();

            // --- FACTORY SEEDING ---
            var factoriesList = await db.Factories.ToListAsync();
            if (!factoriesList.Any())
            {
                factoriesList = new List<Models.Factory>
                {
                    new Models.Factory { Name = "Factory 1" },
                    new Models.Factory { Name = "Factory 2" },
                    // Add more factories as needed
                };
                db.Factories.AddRange(factoriesList);
                await db.SaveChangesAsync();
            }

            // --- PRODUCTS + STAGES ---
            if (!await db.Products.AnyAsync())
            {
                var products = new Dictionary<string, (string[] stages, int factoryIndex)>
                {
                    ["Garden Peas"] = ("Deppoding,Inspection,Weighing,Washing,Blanching,Cooling,Store in crates,Blast freezing,Bagging & Weighing,Sorting & Packing,Storage".Split(','), 0),
                    ["French Beans"] = ("Snipping,Inspection,Weighing,Washing,Blanching,Cooling,Store in crates,Blast freezing,Bagging & Weighing,Sorting & Packing,Storage".Split(','), 0),
                    ["Sweet Corn"] = ("Dehusking,1st Blanching,Decobing,Washing,2nd Blanching,Cooling,Store in crates,Blast freezing,Bagging & Weighing,Sorting & Packing,Storage".Split(','), 1),
                    ["Carrot"] = ("Peeling & Washing,Inspection,Washing,Dicing,Blanching,Cooling,Store in crates,Weighing,Blast freezing,Bagging & Weighing,Sorting & Packing,Storage".Split(','), 1),
                    ["Chips"] = ("Peeling,1st washing,Inspection,2nd washing,Dicing,1st Blanching,2nd Blanching,Sliver remover,Small pieces remover/ Draining,Fryer,Cooling,Iqf,Bagging & Weighing,Sorting & Packing,Storage".Split(','), 0),
                    ["Potatoes"] = ("Peeling,1st washing,Inspection,2nd washing,Dicing,1st Blanching,2nd Blanching,Sliver remover,Small pieces remover/ Draining,Fryer,Cooling,Iqf,Bagging & Weighing,Sorting & Packing,Storage".Split(','), 0),
                    ["Potato Cubes"] = ("Peeling & Washing,Inspection,Washing,Dicing,Blanching,Cooling,Store in crates,Weighing,Blast freezing,Bagging & Weighing,Sorting & Packing,Storage".Split(','), 1),
                    ["Cauliflower"] = ("Inspection,Weighing,Washing,Blanching,Cooling,Store in crates,Blast freezing,Bagging & Weighing,Sorting & Packing,Storage".Split(','), 1),
                    ["Okra"] = ("Inspection,Weighing,Washing,Blanching,Cooling,Store in crates,Blast freezing,Bagging & Weighing,Sorting & Packing,Storage".Split(','), 1),

                    // --- New products for factory 2 (index 1) with detailed stages ---
                    ["Tomato paste"] = ("Washing,Sorting,Inspection,Cutting,Pre- heating,1st Pulping,2nd Pulping,Concentration,Can Filling,Seamer,Retort,Final yield".Split(','), 1),
                    ["Pulp"] = ("Washing,Sorting,Inspection,Pre- heating,Pulping,Boiling,Bulky packing,Storage,Final yield".Split(','), 1),
                    ["Jam"] = ("Washing,Sorting,Inspection,Pre- heating,Pulping,Boiling,Mixing,Packing,Seamer,Capping and Sealing,Final yield".Split(','), 1),
                    ["Tomato Sauce Bulk"] = ("Mixing,Heating,Cooling,Packing,Capping and Sealing,Final yield".Split(','), 1),
                    ["Tomato puree"] = ("Washing,Sorting,Inspection,Cutting,Pre- heating,1st Pulping,2nd Pulping,Concentration,Can Filling,Seamer,Retort,Final yield".Split(','), 1),
                    ["Peeled Tomatoes"] = ("Washing,Sorting,Inspection,Cutting,Pre- heating,1st Pulping,2nd Pulping,Concentration,Can Filling,Seamer,Retort,Final yield".Split(','), 1),
                    ["Sun Dried tomatoes"] = ("Washing,Sorting,Inspection,Cutting,Pre- heating,1st Pulping,2nd Pulping,Concentration,Can Filling,Seamer,Retort,Final yield".Split(','), 1),
                    ["Gherkins In Brine"] = ("Sorting,Washing,Weighing,Packing,Filling Brine,Capping,Pasteurisation,Final yield".Split(','), 1)
                };

                foreach (var kv in products)
                {
                    var productKey = kv.Key;
                    var (stageNames, factoryIdx) = kv.Value;
                    var factoryObj = factoriesList[factoryIdx];

                    // No cast, just use prod.Name and prod.FactoryId
                    if (await db.Products.AnyAsync(prod => prod.Name == productKey && prod.FactoryId == factoryObj.Id))
                        continue;

                    var productEntity = new Models.Product
                    {
                        Name = productKey,
                        FactoryId = factoryObj.Id
                    };
                    db.Products.Add(productEntity);
                    await db.SaveChangesAsync();

                    var stages = stageNames.Select((stageName, idx) => new Models.Stage
                    {
                        ProductId = productEntity.Id,
                        StageOrder = idx + 1,
                        Name = stageName.Trim()
                    }).ToList();

                    await db.Stages.AddRangeAsync(stages);
                    await db.SaveChangesAsync();

                    // Add a default parameter to each stage
                    foreach (var stage in stages)
                    {
                        db.StageParameters.Add(new Models.StageParameter
                        {
                            StageId = stage.Id,
                            Name = "Timestamp",
                            DataType = "datetime",
                            IsRequired = true
                        });
                    }
                    await db.SaveChangesAsync();
                }
            }

            // --- USERS SEEDING ---
            if (!await db.Users.AnyAsync())
            {
                var hasher = new PasswordHasher<Models.AppUser>();

                var users = new[]
                {
                    new Models.AppUser { Username = "admin", Role = "admin", IsActive = true },
                    new Models.AppUser { Username = "operator", Role = "operator", IsActive = true },
                    new Models.AppUser { Username = "viewer", Role = "viewer", IsActive = true }
                };

                foreach (var user in users)
                {
                    user.PasswordHash = hasher.HashPassword(user, "Password123!");
                    db.Users.Add(user);
                }

                await db.SaveChangesAsync();
            }
        }
    }
}
