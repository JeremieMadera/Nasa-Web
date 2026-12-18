import type { ErrorRequestHandler, RequestHandler } from "express";
import type { ApiError } from "@nasa-explorer/shared";
import { HttpError } from "../lib/http-error.js";

export const notFound: RequestHandler = (_req, res) => {
  const body: ApiError = { status: "error", message: "Route not found" };
  res.status(404).json(body);
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const status = err instanceof HttpError ? err.status : 500;
  if (status >= 500) console.error(err);
  const body: ApiError = {
    status: "error",
    message: status >= 500 && !(err instanceof HttpError) ? "Internal server error" : err.message,
  };
  res.status(status).json(body);
};
