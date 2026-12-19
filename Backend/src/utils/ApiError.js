import httpStatus from "http-status";

class ApiError extends Error {
    constructor(statusCode, message, errors = null) {
        super(message);
        this.name = "ApiError";
        this.statusCode = statusCode;
        this.success = false;
        this.message = message;
        if (errors) {
            this.errors = errors;
        }
    }

    // Ensures message is always included when res.json(apiError) is called
    toJSON() {
        return {
            name: this.name,
            statusCode: this.statusCode,
            success: this.success,
            message: this.message,
            ...(this.errors && { errors: this.errors }),
        };
    }

    static badRequest(message, errors = null) {
        return new ApiError(httpStatus.BAD_REQUEST, message, errors);
    }

    static conflict(message = "Conflict") {
        return new ApiError(httpStatus.CONFLICT, message);
    }

    static unauthorized(message = "Unauthorized") {
        return new ApiError(httpStatus.UNAUTHORIZED, message);
    }

    static forbidden(message = "Forbidden") {
        return new ApiError(httpStatus.FORBIDDEN, message);
    }

    static notFound(message = "Not Found") {
        return new ApiError(httpStatus.NOT_FOUND, message);
    }

    static locked(message = "Locked") {
        return new ApiError(httpStatus.LOCKED || 423, message);
    }

    static internal(message = "Internal Server Error") {
        return new ApiError(httpStatus.INTERNAL_SERVER_ERROR, message);
    }
}

export default ApiError;
