using System.Text;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using OrderManagement.API.Data;
using OrderManagement.API.Models;
using OrderManagement.API.Services;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;

// Add services to the container.
builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseSqlite(config.GetConnectionString("Default") ?? "Data Source=orders.db"));

builder.Services
    .AddIdentity<AppUser, IdentityRole>(o =>
    {
        o.Password.RequireDigit = true;
        o.Password.RequireLowercase = true;
        o.Password.RequireUppercase = true;
        o.Password.RequireNonAlphanumeric = false;
        o.Password.RequiredLength = 6;
        o.User.RequireUniqueEmail = true;
    })
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

// Configure cookie to return 401/403 instead of redirecting to login
builder.Services.ConfigureApplicationCookie(options =>
{
    options.LoginPath = null;
    options.AccessDeniedPath = null;
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});

var jwtKey = config["Jwt:Key"] ?? throw new InvalidOperationException("Jwt:Key is not configured.");

// Configure JWT as the default authentication scheme
builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(o =>
    {
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidIssuer = config["Jwt:Issuer"],
            ValidAudience = config["Jwt:Audience"],
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
        
        o.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var authHeader = context.Request.Headers["Authorization"].FirstOrDefault();
                Console.WriteLine($"📨 [1] Authorization Header: {(authHeader?.Length > 50 ? authHeader.Substring(0, 50) + "..." : authHeader)}");
                return Task.CompletedTask;
            },
            OnTokenValidated = context =>
            {
                Console.WriteLine($"✅ [2] TOKEN VALIDATED SUCCESSFULLY!");
                var identity = context.Principal?.Identity as ClaimsIdentity;
                if (identity != null)
                {
                    Console.WriteLine($"   Name: {identity.Name}");
                    Console.WriteLine($"   Roles: {string.Join(", ", identity.Claims.Where(c => c.Type == ClaimTypes.Role).Select(c => c.Value))}");
                }
                return Task.CompletedTask;
            },
            OnAuthenticationFailed = context =>
            {
                Console.WriteLine($"❌ [3] AUTHENTICATION FAILED: {context.Exception.Message}");
                
                if (context.Exception is SecurityTokenInvalidSignatureException)
                    Console.WriteLine($"   → INVALID SIGNATURE: The token signature doesn't match the key");
                else if (context.Exception is SecurityTokenExpiredException)
                    Console.WriteLine($"   → TOKEN EXPIRED: The token has expired");
                else if (context.Exception is SecurityTokenInvalidIssuerException)
                    Console.WriteLine($"   → INVALID ISSUER: Expected '{config["Jwt:Issuer"]}'");
                else if (context.Exception is SecurityTokenInvalidAudienceException)
                    Console.WriteLine($"   → INVALID AUDIENCE: Expected '{config["Jwt:Audience"]}'");
                else if (context.Exception is SecurityTokenValidationException)
                    Console.WriteLine($"   → VALIDATION FAILED: Check token format");
                
                return Task.CompletedTask;
            },
            OnChallenge = context =>
            {
                Console.WriteLine($"⚠️ [4] CHALLENGE: {context.Error}, StatusCode: {context.Response.StatusCode}");
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddControllers();

// ADD SWAGGER SERVICES
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo 
    { 
        Title = "Order Management API", 
        Version = "v1",
        Description = "API for managing orders and products"
    });
    
    // Add JWT Authentication to Swagger
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter 'Bearer' followed by your token"
    });
    
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddSingleton<IOrderNumberGenerator, OrderNumberGenerator>();

builder.Services.AddCors(o =>
    o.AddDefaultPolicy(p =>
        p.WithOrigins("http://localhost:3000", "http://localhost:8080")
         .AllowAnyHeader()
         .AllowAnyMethod()));

var app = builder.Build();

// Request logging middleware
app.Use(async (context, next) =>
{
    Console.WriteLine($"\n🔴 ========== REQUEST ==========");
    Console.WriteLine($"🔴 {context.Request.Method} {context.Request.Path}");
    var authHeader = context.Request.Headers["Authorization"].FirstOrDefault();
    Console.WriteLine($"🔴 Auth Header: {(string.IsNullOrEmpty(authHeader) ? "MISSING" : "PRESENT")}");
    await next();
});

// USE SWAGGER
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Order Management API v1");
    c.RoutePrefix = "swagger";
});

// Run migrations and seed data
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
    await Seeder.RunAsync(scope.ServiceProvider);
}

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();