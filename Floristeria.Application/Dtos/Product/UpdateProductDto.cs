using System.ComponentModel.DataAnnotations;

namespace Floristeria.Application.Dtos.Product
{
    public class UpdateProductDto
    {
        [Required]
        public string Name { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        [Range(0.01, double.MaxValue)]
        public decimal Price { get; set; }

        [Range(0, int.MaxValue)]
        public int Stock { get; set; }

        public bool IsAvailable { get; set; }

        public string? ImageUrl { get; set; }
    }
}