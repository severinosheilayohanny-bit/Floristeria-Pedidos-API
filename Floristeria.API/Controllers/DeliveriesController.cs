using Floristeria.Application.Contract;
using Floristeria.Application.Core;
using Floristeria.Application.Dtos.Delivery;
using Floristeria.Domain.Entities;
using Microsoft.AspNetCore.Mvc;

namespace Floristeria.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class DeliveriesController : ControllerBase
    {
        private readonly IDeliveryService _deliveryService;

        public DeliveriesController(IDeliveryService deliveryService)
        {
            _deliveryService = deliveryService;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Delivery>>> GetDeliveries()
        {
            var deliveries = await _deliveryService.GetAllAsync();

            return Ok(deliveries);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<Delivery>> GetDelivery(int id)
        {
            var delivery = await _deliveryService.GetByIdAsync(id);

            if (delivery == null)
            {
                return NotFound(new ServiceResult
                {
                    Success = false,
                    Message = "La entrega no existe.",
                    ErrorType = ServiceErrorType.NotFound
                });
            }

            return Ok(delivery);
        }

        [HttpPost]
        public async Task<ActionResult<Delivery>> CreateDelivery(
            CreateDeliveryDto dto)
        {
            var result = await _deliveryService.CreateAsync(dto);

            if (!result.Success)
            {
                return result.ErrorType switch
                {
                    ServiceErrorType.NotFound => NotFound(result),
                    ServiceErrorType.Conflict => Conflict(result),
                    _ => BadRequest(result)
                };
            }

            if (result.Data is not Delivery createdDelivery)
            {
                return StatusCode(500, new ServiceResult
                {
                    Success = false,
                    Message = "No se pudo recuperar la entrega creada."
                });
            }

            return CreatedAtAction(
                nameof(GetDelivery),
                new { id = createdDelivery.Id },
                new
                {
                    createdDelivery.Id,
                    createdDelivery.OrderId,
                    createdDelivery.Address,
                    createdDelivery.ScheduledDate,
                    createdDelivery.Status,
                    createdDelivery.DeliveredDate
                });
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateDelivery(
            int id, UpdateDeliveryDto dto)
        {
            var delivery = await _deliveryService.GetByIdAsync(id);

            if (delivery == null)
            {
                return NotFound(new ServiceResult
                {
                    Success = false,
                    Message = "La entrega no existe.",
                    ErrorType = ServiceErrorType.NotFound
                });
            }

            var updated = await _deliveryService.UpdateAsync(id, dto);

            if (!updated)
            {
                return Conflict(new ServiceResult
                {
                    Success = false,
                    Message = "No se puede actualizar la entrega debido a su estado actual o al estado del pedido.",
                    ErrorType = ServiceErrorType.Conflict
                });
            }

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteDelivery(int id)
        {
            var delivery = await _deliveryService.GetByIdAsync(id);

            if (delivery == null)
            {
                return NotFound(new ServiceResult
                {
                    Success = false,
                    Message = "La entrega no existe.",
                    ErrorType = ServiceErrorType.NotFound
                });
            }

            var deleted = await _deliveryService.DeleteAsync(id);

            if (!deleted)
            {
                return Conflict(new ServiceResult
                {
                    Success = false,
                    Message = "No se puede eliminar la entrega debido a su estado actual.",
                    ErrorType = ServiceErrorType.Conflict
                });
            }

            return NoContent();
        }
    }
}