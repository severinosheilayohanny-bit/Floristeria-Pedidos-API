using Floristeria.Domain.Entities;
using Floristeria.Domain.Interfaces;
using Floristeria.Infrastructure.Context;
using Microsoft.EntityFrameworkCore;
using Floristeria.Infrastructure.Models;
using Floristeria.Infrastructure.Interfaces;
using System.Data;

namespace Floristeria.Infrastructure.Repositories
{
    public class OrderRepository : IOrderRepository, IOrderSummaryRepository
    {
        private readonly ApplicationDbContext _context;

        public OrderRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<Order>> GetAllAsync()
        {
            return await _context.Orders
                .Include(o => o.Customer)
                .Include(o => o.OrderDetails)
                    .ThenInclude(d => d.Product)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<List<OrderSummaryModel>> GetSummariesAsync()
        {
            return await _context.Orders
                .AsNoTracking()
                .Select(o => new OrderSummaryModel
                {
                    Id = o.Id,
                    CustomerId = o.CustomerId,
                    OrderDate = o.OrderDate,
                    Status = o.Status,
                    Total = o.Total
                })
                .ToListAsync();
        }


        public async Task<Order?> GetByIdAsync(int id)
        {
            return await _context.Orders
                .Include(o => o.Customer)
                .Include(o => o.OrderDetails)
                    .ThenInclude(d => d.Product)
                .AsNoTracking()
                .FirstOrDefaultAsync(o => o.Id == id);
        }

        public async Task<bool> CustomerExistsAsync(int customerId)
        {
            return await _context.Customers
                .AnyAsync(c => c.Id == customerId);
        }

        public async Task<Dictionary<int, Product>> GetProductsByIdsAsync(
            List<int> productIds)
        {
            return await _context.Products
                .AsNoTracking()
                .Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id);
        }

        public async Task<Order> AddAsync(Order order)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            foreach (var detail in order.OrderDetails.OrderBy(d => d.ProductId))
            {
                var product = await _context.Products
                    .FindAsync(detail.ProductId);

                if (product == null ||
                    !product.IsAvailable ||
                    detail.Quantity <= 0 ||
                    product.Stock < detail.Quantity)
                {
                    throw new InvalidOperationException(
                        "El producto no está disponible o tiene stock insuficiente.");
                }

                product.Stock -= detail.Quantity;
            }

            order.IsStockDeducted = true;

            _context.Orders.Add(order);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return order;
        }
        public async Task<bool> UpdateAsync(Order order)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var existingOrder = await _context.Orders
                .Include(o => o.OrderDetails)
                .FirstOrDefaultAsync(o => o.Id == order.Id);

            if (existingOrder == null)
            {
                return false;
            }

            if (existingOrder.Status == "Cancelled" ||
                existingOrder.Status == "Completed")
            {
                return false;
            }

            if (order.Status == "Cancelled")
            {
                var hasActiveDelivery = await _context.Deliveries
                    .AnyAsync(d => d.OrderId == order.Id &&
                        d.Status != "Cancelled");

                if (hasActiveDelivery)
                {
                    return false;
                }

                if (existingOrder.IsStockDeducted)
                {
                    foreach (var detail in existingOrder.OrderDetails
                        .OrderBy(d => d.ProductId))
                    {
                        var product = await _context.Products
                            .FindAsync(detail.ProductId);

                        if (product != null)
                        {
                            product.Stock += detail.Quantity;
                        }
                    }

                    existingOrder.IsStockDeducted = false;
                }
            }

            existingOrder.Status = order.Status;

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return true;
        }
        public async Task<bool> DeleteAsync(int id)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var order = await _context.Orders
                .Include(o => o.OrderDetails)
                .FirstOrDefaultAsync(o => o.Id == id);

            if (order == null)
            {
                return false;
            }

            if (order.Status != "Pending" &&
                order.Status != "Cancelled")
            {
                return false;
            }

            var hasDelivery = await _context.Deliveries
                .AnyAsync(d => d.OrderId == id);

            if (hasDelivery)
            {
                return false;
            }

            if (order.IsStockDeducted)
            {
                foreach (var detail in order.OrderDetails
                    .OrderBy(d => d.ProductId))
                {
                    var product = await _context.Products
                        .FindAsync(detail.ProductId);

                    if (product != null)
                    {
                        product.Stock += detail.Quantity;
                    }
                }
            }

            _context.OrderDetails.RemoveRange(order.OrderDetails);
            _context.Orders.Remove(order);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return true;
        }
    }
}
