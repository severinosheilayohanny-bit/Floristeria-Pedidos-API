namespace Floristeria.Application.Core
{
    public abstract class BaseService : IBaseService
    {
        public ServiceResult CreateSuccessResult(string message)
        {
            return new ServiceResult
            {
                Success = true,
                Message = message
            };
        }

        public abstract Task<bool> DeleteAsync(int id);

        public ServiceResult CreateSuccessResult(
            string message, object data)
        {
            var result = CreateSuccessResult(message);
            result.Data = data;

            return result;
        }

        public ServiceResult CreateErrorResult(string message)
        {
            return CreateErrorResult(
                message, ServiceErrorType.Validation);
        }

        public ServiceResult CreateErrorResult(
            string message, ServiceErrorType errorType)
        {
            return new ServiceResult
            {
                Success = false,
                Message = message,
                ErrorType = errorType
            };
        }
    }
}