
import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import mongoose from "mongoose";

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode = 400) {
    super(message);

    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error(`[${req.method}] ${req.originalUrl}`, error);

  // Zod validation errors
  if (error instanceof ZodError) {
    res.status(400).json({
      message: "Validation failed",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  // Mongoose validation errors
  if (error instanceof mongoose.Error.ValidationError) {
    res.status(400).json({
      message: "Validation failed",
      errors: Object.values(error.errors).map((err) => ({
        field: err.path,
        message: err.message,
      })),
    });
    return;
  }

  // MongoDB duplicate key errors
  if (error.code === 11000) {
    const field = Object.keys(error.keyValue || {})[0];

    res.status(409).json({
      message: field
        ? `${field} already exists`
        : "A record with these details already exists",
    });
    return;
  }

  // Mongoose Cast errors (invalid ObjectId, etc.)
  if (error instanceof mongoose.Error.CastError) {
    res.status(400).json({
      message: `Invalid value for ${error.path}`,
    });
    return;
  }

  // Custom application errors
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      message: error.message,
    });
    return;
  }

  // Other explicitly assigned HTTP errors
  if (typeof error.statusCode === "number") {
    res.status(error.statusCode).json({
      message: error.message || "Request failed",
    });
    return;
  }

  // Unexpected errors
  res.status(500).json({
    message:
      process.env.NODE_ENV === "production"
        ? "Something went wrong. Please try again later."
        : error.message || "Internal server error",
  });
};
