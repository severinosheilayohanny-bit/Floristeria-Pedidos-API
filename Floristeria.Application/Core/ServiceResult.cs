namespace Floristeria.Application.Core
{
    public class ServiceResult
    {
        public bool Success { get; set; }

        public string Message { get; set; } = string.Empty;

        public object? Data { get; set; }

        public ServiceErrorType ErrorType { get; set; }
            = ServiceErrorType.None;
    }
}