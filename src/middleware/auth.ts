import type { NextFunction, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { HttpError } from "../errors/httpError";
import type { Role } from "../types/domain";

export function authenticateRequired(jwtSecret: string): RequestHandler {
  return (req, _res, next) => {
    try {
      req.auth = parseAuthorization(req, jwtSecret);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function authenticateOptional(jwtSecret: string): RequestHandler {
  return (req, _res, next) => {
    try {
      const header = req.get("authorization");
      if (header) {
        req.auth = parseAuthorization(req, jwtSecret);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requireRole(role: Role): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      next(new HttpError(401, "Authentication required", ["Authentication required"]));
      return;
    }

    if (req.auth.role !== role) {
      next(new HttpError(403, "Forbidden", [`${role} role required`]));
      return;
    }

    next();
  };
}

function parseAuthorization(req: Request, jwtSecret: string) {
  const header = req.get("authorization");
  if (!header?.startsWith("Bearer ")) {
    throw new HttpError(401, "Authentication required", ["Missing bearer token"]);
  }

  const token = header.slice("Bearer ".length);
  const payload = jwt.verify(token, jwtSecret);

  if (typeof payload !== "object" || typeof payload.sub !== "string" || !isRole(payload.role)) {
    throw new HttpError(401, "Invalid token", ["Invalid token claims"]);
  }

  return {
    id: payload.sub,
    role: payload.role
  };
}

function isRole(value: unknown): value is Role {
  return value === "author" || value === "reader";
}
