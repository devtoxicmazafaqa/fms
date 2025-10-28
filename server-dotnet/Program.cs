using System.Text;
using FactoryTrack.Api.Data;
using FactoryTrack.Api.Hubs;
using FactoryTrack.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// -------------------------------
// 1️⃣ Database configuration
// -------------------------------
var conn = builder.Configuration.GetConnectionString("Default") 
           ?? builder.Configuration["ConnectionStrings:Default"];
builder.Services.AddDbContext<FactoryTrackContext>(opt =>
    opt.UseSqlServer(conn));
builder.Services.AddScoped<AuthService>();

// -------------------------------
// 2️⃣ JWT Authentication setup
// -------------------------------
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection("Jwt"));
var jwtOpts = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
  .AddJwtBearer(o =>
  {
      o.TokenValidationParameters = new()
      {
          ValidIssuer = jwtOpts.Issuer,
          ValidAudience = jwtOpts.Audience,
          IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOpts.Key)),
          ValidateIssuer = true,
          ValidateAudience = true,
          ValidateLifetime = true,
          ValidateIssuerSigningKey = true
      };
      o.Events = new JwtBearerEvents
      {
          OnMessageReceived = context =>
          {
              // Allow SignalR access token via query string
              var accessToken = context.Request.Query["access_token"];
              var path = context.HttpContext.Request.Path;
              if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs/updates"))
                  context.Token = accessToken;
              return Task.CompletedTask;
          }
      };
  });

builder.Services.AddAuthorization();
builder.Services.AddSignalR();
builder.Services.AddControllers();

// -------------------------------
// 3️⃣ CORS Configuration
// -------------------------------
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowLocalhost",
        policy =>
        {
            policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials();
        });
});

// -------------------------------
// 4️⃣ Swagger Setup
// -------------------------------
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "FactoryTrack API", Version = "v1" });
    var securityScheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Enter 'Bearer {token}'",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
    };
    c.AddSecurityDefinition("Bearer", securityScheme);
    c.AddSecurityRequirement(new OpenApiSecurityRequirement {{ securityScheme, new string[] {} }});
});

var app = builder.Build();

// -------------------------------
// 5️⃣ Apply Migrations & Seed Data
// -------------------------------
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<FactoryTrackContext>();
    await db.Database.MigrateAsync();
    await SeedData.SeedAsync(db);
}

// -------------------------------
// 6️⃣ Middleware Pipeline
// -------------------------------
app.UseSwagger();
app.UseSwaggerUI();

app.UseRouting();

// ✅ Enable CORS before Authentication
app.UseCors("AllowLocalhost");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<UpdatesHub>("/hubs/updates");

app.Run();
