using Floristeria.Application.Contract;
using Floristeria.Application.Core;
using Floristeria.Application.Dtos.Delivery;
using Floristeria.Domain.Entities;
using Floristeria.Domain.Interfaces;

namespace Floristeria.Application.Service
{
    public class DeliveryService : BaseService, IDeliveryService
    {
        private readonly IDeliveryRepository _deliveryRepository;

        public DeliveryService(IDeliveryRepository deliveryRepository)
        {
            _deliveryRepository = deliveryRepository;
        }

        public async Task<List<Delivery>> GetAllAsync()
        {
            return await _deliveryRepository.GetAllAsync();
        }

        public async Task<Delivery?> GetByIdAsync(int id)
        {
            return await _deliveryRepository.GetByIdAsync(id);
        }

        public async Task<ServiceResult> CreateAsync(CreateDeliveryDto dto)
        {
            var orderExists =
                await _deliveryRepository.OrderExistsAsync(dto.OrderId);

            if (!orderExists)
            {
                return CreateErrorResult(
                    "El pedido no existe o está cancelado.");
            }

            var deliveryExists =
                await _deliveryRepository.DeliveryExistsForOrderAsync(
                    dto.OrderId);

            if (deliveryExists)
            {
                return CreateErrorResult(
                    "Este pedido ya tiene una entrega registrada.",
                    ServiceErrorType.Conflict);
            }

            if (string.IsNullOrWhiteSpace(dto.Address))
            {
                return CreateErrorResult(
                    "La dirección de entrega es obligatoria.");
            }

            if (dto.ScheduledDate <= DateTime.UtcNow)
            {
                return CreateErrorResult(
                    "La fecha programada debe ser futura.");
            }

            var delivery = new Delivery
            {
                OrderId = dto.OrderId,
                Address = dto.Address.Trim(),
                ScheduledDate = dto.ScheduledDate,
                Status = "Pending",
                DeliveredDate = null
            };

            try
            {
                var createdDelivery =
                    await _deliveryRepository.AddAsync(delivery);

                return CreateSuccessResult(
                    "Entrega creada correctamente.", createdDelivery);
            }
            catch (InvalidOperationException ex)
            {
                return CreateErrorResult(
                    ex.Message,
                    ServiceErrorType.Conflict);
            }
        }

        public async Task<bool> UpdateAsync(
            int id, UpdateDeliveryDto dto)
        {
            var delivery = await _deliveryRepository.GetByIdAsync(id);

            if (delivery == null ||
                delivery.Status == "Delivered" ||
                delivery.Status == "Cancelled")
            {
                return false;
            }

            if (dto.Address != null)
            {
                if (string.IsNullOrWhiteSpace(dto.Address))
                {
                    return false;
                }

                var address = dto.Address.Trim();

                if (address != delivery.Address &&
                    delivery.Status != "Pending")
                {
                    return false;
                }

                delivery.Address = address;
            }

            if (dto.ScheduledDate.HasValue &&
                dto.ScheduledDate.Value != delivery.ScheduledDate)
            {
                if (delivery.Status != "Pending" ||
                    dto.ScheduledDate.Value <= DateTime.UtcNow)
                {
                    return false;
                }

                delivery.ScheduledDate = dto.ScheduledDate.Value;
            }

            delivery.Status = dto.Status;

            delivery.DeliveredDate = dto.Status == "Delivered"
                ? DateTime.UtcNow
                : null;

            return await _deliveryRepository.UpdateAsync(delivery);
        }

        public override async Task<bool> DeleteAsync(int id)
        {
            return await _deliveryRepository.DeleteAsync(id);
        }
    }
}