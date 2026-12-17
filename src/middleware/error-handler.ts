import { ErrorRequestHandler, RequestHandler } from "express";
import { HttpError, NotFoundError } from "../lib/http-error";

export const notFoundHandler: RequestHandler = (req, res, next) => {
  next(new NotFoundError(`Route not found: ${req.method} ${req.path}`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  // Unexpected errors: log the detail, don't leak it to the client.
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};
