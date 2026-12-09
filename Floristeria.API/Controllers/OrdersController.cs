using Floristeria.Application.Contract;
using Floristeria.Application.Core;
using Floristeria.Application.Dtos.Order;
using Floristeria.Domain.Entities;
using Floristeria.Infrastructure.Interfaces;
using Floristeria.Infrastructure.Models;
using Microsoft.AspNetCore.Mvc;

namespace Floristeria.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class OrdersController : ControllerBase
    {
        private readonly IOrderService _orderService;
        private readonly IOrderSummaryRepository _orderSummaryRepository;

        public OrdersController(
            IOrderService orderService,
            IOrderSummaryRepository orderSummaryRepository)
        {
            _orderService = orderService;
            _orderSummaryRepository = orderSummaryRepository;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Order>>> GetOrders()
        {
            var orders = await _orderService.GetAllAsync();

            return Ok(orders);
        }

        [HttpGet("summaries")]
        public async Task<ActionResult<IEnumerable<OrderSummaryModel>>> GetOrderSummaries()
        {
            var summaries =
                await _orderSummaryRepository.GetSummariesAsync();

            return Ok(summaries);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<Order>> GetOrder(int id)
        {
            var order = await _orderService.GetByIdAsync(id);

            if (order == null)
            {
                return NotFound(new ServiceResult
                {
                    Success = false,
                    Message = "El pedido no existe.",
                    ErrorType = ServiceErrorType.NotFound
                });
            }

            return Ok(order);
        }

        [HttpPost]
        public async Task<ActionResult<Order>> CreateOrder(
            CreateOrderDto dto)
        {
            var result = await _orderService.CreateAsync(dto);

            if (!result.Success)
            {
                return result.ErrorType switch
                {
                    ServiceErrorType.NotFound => NotFound(result),
                    ServiceErrorType.Conflict => Conflict(result),
                    _ => BadRequest(result)
                };
            }

            if (result.Data is not Order createdOrder)
            {
                return StatusCode(500, new ServiceResult
                {
                    Success = false,
                    Message = "No se pudo recuperar el pedido creado."
                });
            }

            return CreatedAtAction(
                nameof(GetOrder),
                new { id = createdOrder.Id },
                new
                {
                    createdOrder.Id,
                    createdOrder.CustomerId,
                    createdOrder.OrderDate,
                    createdOrder.Status,
                    createdOrder.Total
                });
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateOrder(
            int id, UpdateOrderDto dto)
        {
            var order = await _orderService.GetByIdAsync(id);

            if (order == null)
            {
                return NotFound(new ServiceResult
                {
                    Success = false,
                    Message = "El pedido no existe.",
                    ErrorType = ServiceErrorType.NotFound
                });
            }

            var updated = await _orderService.UpdateAsync(id, dto);

            if (!updated)
            {
                return Conflict(new ServiceResult
                {
                    Success = false,
                    Message = "No se puede actualizar el pedido debido a su estado actual o a una entrega asociada.",
                    ErrorType = ServiceErrorType.Conflict
                });
            }

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteOrder(int id)
        {
            var order = await _orderService.GetByIdAsync(id);

            if (order == null)
            {
                return NotFound(new ServiceResult
                {
                    Success = false,
                    Message = "El pedido no existe.",
                    ErrorType = ServiceErrorType.NotFound
                });
            }

            var deleted = await _orderService.DeleteAsync(id);

            if (!deleted)
            {
                return Conflict(new ServiceResult
                {
                    Success = false,
                    Message = "No se puede eliminar el pedido debido a su estado actual o a una entrega asociada.",
                    ErrorType = ServiceErrorType.Conflict
                });
            }

            return NoContent();
        }
    }
}