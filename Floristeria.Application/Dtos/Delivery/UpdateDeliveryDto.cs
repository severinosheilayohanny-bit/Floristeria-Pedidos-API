using System.ComponentModel.DataAnnotations;

namespace Floristeria.Application.Dtos.Delivery
{
    public class UpdateDeliveryDto
    {
        [Required]
        [RegularExpression(
            "^(Pending|InTransit|Delivered|Cancelled)$",
            ErrorMessage = "El estado debe ser Pending, InTransit, Delivered o Cancelled.")]
        public string Status { get; set; } = string.Empty;

        [MaxLength(250)]
        public string? Address { get; set; }

        public DateTime? ScheduledDate { get; set; }

        public DateTime? DeliveredDate { get; set; }
    }
}