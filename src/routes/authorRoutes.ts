import { Router } from "express";
import type { ArticleService } from "../services/articleService";
import { asyncHandler } from "../middleware/asyncHandler";
import { authenticateRequired, requireRole } from "../middleware/auth";
import { paginated } from "../utils/responses";

export function authorRoutes(articleService: ArticleService, jwtSecret: string): Router {
  const router = Router();

  router.get(
    "/dashboard",
    authenticateRequired(jwtSecret),
    requireRole("author"),
    asyncHandler(async (req, res) => {
      const pageNumber = Number(req.query.page ?? 1);
      const pageSize = Number(req.query.pageSize ?? 10);
      const page = await articleService.dashboard(req.auth!.id, pageNumber, pageSize);
      res.json(paginated("Dashboard fetched successfully", page));
    })
  );

  return router;
}
