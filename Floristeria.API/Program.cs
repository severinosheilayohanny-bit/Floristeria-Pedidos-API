using Floristeria.Domain.Interfaces;
using Floristeria.Infrastructure.Repositories;
using Floristeria.Infrastructure.Context;
using Microsoft.EntityFrameworkCore;
using Floristeria.Infrastructure.Interfaces;
using Floristeria.Application.Contract;
using Floristeria.Application.Service;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler =
            System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddCors(options =>
{
    options.AddPolicy("FloraliaPolicy", policy =>
    {
        policy.WithOrigins("https://localhost:7203")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        sqlOptions => sqlOptions.MigrationsAssembly("Floristeria.API")
    ));

builder.Services.AddScoped<IProductRepository, ProductRepository>();
builder.Services.AddScoped<IProductService, ProductService>();

builder.Services.AddScoped<ICustomerRepository, CustomerRepository>();
builder.Services.AddScoped<ICustomerService, CustomerService>();

builder.Services.AddScoped<IOrderRepository, OrderRepository>();
builder.Services.AddScoped<IOrderService, OrderService>();

builder.Services.AddScoped<IDeliveryRepository, DeliveryRepository>();
builder.Services.AddScoped<IDeliveryService, DeliveryService>();

builder.Services.AddScoped<IOrderSummaryRepository, OrderRepository>();

var app = builder.Build();

app.UseHttpsRedirection();

app.UseCors("FloraliaPolicy");

app.UseStaticFiles();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/swagger/v1/swagger.json",
            "Floralia API v1"
        );

        options.DocumentTitle = "Floralia | Documentación de la API";

        options.InjectStylesheet("/css/swagger.css?v=1");

        options.InjectJavascript("/js/swagger-branding.js?v=1");
    });
}

app.UseAuthorization();

app.MapControllers();

app.Run();