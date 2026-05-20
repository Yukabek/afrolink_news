import { Router } from "express";
import type { AuthService } from "../services/authService";
import { asyncHandler } from "../middleware/asyncHandler";
import { validate } from "../middleware/validate";
import { loginSchema, signupSchema } from "../validators/authSchemas";
import { ok } from "../utils/responses";

export function authRoutes(authService: AuthService): Router {
  const router = Router();

  router.post(
    "/signup",
    validate(signupSchema),
    asyncHandler(async (_req, res) => {
      const { body } = res.locals.validated as { body: { name: string; email: string; password: string; role: "author" | "reader" } };
      const result = await authService.signup(body);
      res.status(201).json(ok("Signup successful", result));
    })
  );

  router.post(
    "/login",
    validate(loginSchema),
    asyncHandler(async (_req, res) => {
      const { body } = res.locals.validated as { body: { email: string; password: string } };
      const result = await authService.login(body);
      res.status(200).json(ok("Login successful", result));
    })
  );

  return router;
}
