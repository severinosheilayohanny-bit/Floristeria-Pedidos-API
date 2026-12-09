namespace Floristeria.Application.Core
{
    public interface IBaseService
    {
        ServiceResult CreateSuccessResult(string message);

        ServiceResult CreateSuccessResult(
            string message, object data);

        ServiceResult CreateErrorResult(string message);

        ServiceResult CreateErrorResult(
            string message, ServiceErrorType errorType);
    }
}