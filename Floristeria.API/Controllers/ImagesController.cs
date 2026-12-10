using Microsoft.AspNetCore.Mvc;

namespace Floristeria.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ImagesController : ControllerBase
    {
        private readonly IWebHostEnvironment _environment;

        public ImagesController(IWebHostEnvironment environment)
        {
            _environment = environment;
        }

        [HttpPost("products")]
        [RequestSizeLimit(6 * 1024 * 1024)]
        public async Task<IActionResult> UploadProductImage(IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(new
                {
                    message = "Debes seleccionar una imagen."
                });
            }

            if (file.Length > 5 * 1024 * 1024)
            {
                return BadRequest(new
                {
                    message = "La imagen no puede superar los 5 MB."
                });
            }

            var extension = Path.GetExtension(file.FileName)
                .ToLowerInvariant();

            var allowedExtensions = new[]
            {
                ".jpg", ".jpeg", ".png", ".webp"
            };

            if (!allowedExtensions.Contains(extension))
            {
                return BadRequest(new
                {
                    message = "Solo se permiten imágenes JPG, JPEG, PNG y WEBP."
                });
            }

            using var imageStream = file.OpenReadStream();

            var header = new byte[12];
            var bytesRead = await imageStream.ReadAtLeastAsync(
                header, header.Length, false);

            var isValidImage = extension switch
            {
                ".jpg" or ".jpeg" => bytesRead >= 3
                    && header[0] == 0xFF
                    && header[1] == 0xD8
                    && header[2] == 0xFF,

                ".png" => bytesRead >= 8
                    && header.Take(8).SequenceEqual(
                        new byte[]
                        {
                            137, 80, 78, 71, 13, 10, 26, 10
                        }),

                ".webp" => bytesRead >= 12
                    && System.Text.Encoding.ASCII
                        .GetString(header, 0, 4) == "RIFF"
                    && System.Text.Encoding.ASCII
                        .GetString(header, 8, 4) == "WEBP",

                _ => false
            };

            if (!isValidImage)
            {
                return BadRequest(new
                {
                    message = "El archivo seleccionado no es una imagen válida."
                });
            }

            var uploadFolder = Path.Combine(
                _environment.WebRootPath,
                "uploads",
                "products");

            Directory.CreateDirectory(uploadFolder);

            var fileName = $"{Guid.NewGuid()}{extension}";

            var filePath = Path.Combine(uploadFolder, fileName);

            using (var stream = new FileStream(
                filePath, FileMode.CreateNew))
            {
                await file.CopyToAsync(stream);
            }

            return Ok(new
            {
                imageUrl = $"/uploads/products/{fileName}"
            });
        }
    }
}