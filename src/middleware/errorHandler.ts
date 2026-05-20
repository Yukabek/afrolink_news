import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { HttpError } from "../errors/httpError";
import { fail } from "../utils/responses";

export function notFound(_req: Request, res: Response) {
  res.status(404).json(fail("Route not found", ["Route not found"]));
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof HttpError) {
    res.status(error.statusCode).json(fail(error.message, error.errors));
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json(fail("Validation failed", error.issues.map((issue) => issue.message)));
    return;
  }

  console.error(error);
  res.status(500).json(fail("Internal server error", ["Internal server error"]));
}
