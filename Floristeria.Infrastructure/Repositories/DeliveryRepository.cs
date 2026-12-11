using Floristeria.Domain.Entities;
using Floristeria.Domain.Interfaces;
using Floristeria.Infrastructure.Context;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace Floristeria.Infrastructure.Repositories
{
    public class DeliveryRepository : IDeliveryRepository
    {
        private readonly ApplicationDbContext _context;

        public DeliveryRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<Delivery>> GetAllAsync()
        {
            return await _context.Deliveries
                .Include(d => d.Order)
                    .ThenInclude(o => o.Customer)
                .AsNoTracking()
                .OrderByDescending(d => d.Id)
                .ToListAsync();
        }

        public async Task<Delivery?> GetByIdAsync(int id)
        {
            return await _context.Deliveries
                .Include(d => d.Order)
                    .ThenInclude(o => o.Customer)
                .AsNoTracking()
                .FirstOrDefaultAsync(d => d.Id == id);
        }

        public async Task<bool> OrderExistsAsync(int orderId)
        {
            return await _context.Orders
                .AnyAsync(o => o.Id == orderId &&
                    o.Status != "Cancelled");
        }

        public async Task<bool> DeliveryExistsForOrderAsync(int orderId)
        {
            return await _context.Deliveries
                .AnyAsync(d => d.OrderId == orderId);
        }

        public async Task<Delivery> AddAsync(Delivery delivery)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var order = await _context.Orders
                .FirstOrDefaultAsync(o => o.Id == delivery.OrderId);

            if (order == null || order.Status == "Cancelled")
            {
                throw new InvalidOperationException(
                    "El pedido no existe o está cancelado.");
            }

            var exists = await _context.Deliveries
                .AnyAsync(d => d.OrderId == delivery.OrderId);

            if (exists)
            {
                throw new InvalidOperationException(
                    "Este pedido ya tiene una entrega registrada.");
            }

            _context.Deliveries.Add(delivery);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return delivery;
        }

        public async Task<bool> UpdateAsync(Delivery delivery)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var existingDelivery = await _context.Deliveries
                .Include(d => d.Order)
                .FirstOrDefaultAsync(d => d.Id == delivery.Id);

            if (existingDelivery == null ||
                existingDelivery.Status == "Delivered" ||
                existingDelivery.Status == "Cancelled")
            {
                return false;
            }

            if (existingDelivery.Order == null)
            {
                return false;
            }

            if (existingDelivery.Order.Status == "Cancelled" &&
                delivery.Status != "Cancelled")
            {
                return false;
            }

            var addressChanged =
                existingDelivery.Address != delivery.Address;

            var dateChanged =
                existingDelivery.ScheduledDate != delivery.ScheduledDate;

            if ((addressChanged || dateChanged) &&
                existingDelivery.Status != "Pending")
            {
                return false;
            }

            if (dateChanged &&
                delivery.ScheduledDate <= DateTime.UtcNow)
            {
                return false;
            }

            if (delivery.Status == "Delivered")
            {
                existingDelivery.Order.Status = "Completed";
            }

            existingDelivery.Address = delivery.Address;
            existingDelivery.ScheduledDate = delivery.ScheduledDate;
            existingDelivery.Status = delivery.Status;

            existingDelivery.DeliveredDate =
                delivery.Status == "Delivered"
                    ? DateTime.UtcNow
                    : null;

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return true;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var delivery = await _context.Deliveries.FindAsync(id);

            if (delivery == null ||
                delivery.Status == "Delivered")
            {
                return false;
            }

            _context.Deliveries.Remove(delivery);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return true;
        }
    }
}