// Shared HTTP helpers: consistent responses and error handling.
// Every API response has the shape { success, data?, message?, ...extra }.

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (message, details) => new HttpError(400, message, details);
export const unauthorized = (message = "Authentication required") => new HttpError(401, message);
export const forbidden = (message = "Access denied") => new HttpError(403, message);
export const notFound = (message = "Not found") => new HttpError(404, message);
export const conflict = (message) => new HttpError(409, message);

export const sendSuccess = (res, data, { status = 200, ...extra } = {}) =>
  res.status(status).json({ success: true, data, ...extra });

// Wraps an async route handler so rejected promises reach the error middleware
// (Express 5 does this natively, but being explicit keeps intent obvious).
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const isProduction = () => process.env.NODE_ENV === "production";

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  const status = err.status || err.statusCode || 500;

  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  // Never leak internal error details (SQL, stack traces) to clients in production.
  const message =
    status >= 500 && isProduction()
      ? "Something went wrong on our side. Please try again."
      : err.message || "Internal server error";

  res.status(status).json({
    success: false,
    message,
    ...(err.details ? { details: err.details } : {}),
  });
};
