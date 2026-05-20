import { Router } from "express";
import type { Request } from "express";
import type { ArticleService } from "../services/articleService";
import type { ReadTrackingService } from "../services/readTrackingService";
import { asyncHandler } from "../middleware/asyncHandler";
import { authenticateOptional, authenticateRequired, requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  articleIdSchema,
  createArticleSchema,
  listArticlesSchema,
  listMineSchema,
  updateArticleSchema
} from "../validators/articleSchemas";
import { ok, paginated } from "../utils/responses";

export function articleRoutes(
  articleService: ArticleService,
  readTrackingService: ReadTrackingService,
  jwtSecret: string
): Router {
  const router = Router();
  const authorOnly = [authenticateRequired(jwtSecret), requireRole("author")];

  router.get(
    "/",
    validate(listArticlesSchema),
    asyncHandler(async (_req, res) => {
      const { query } = res.locals.validated as {
        query: { category?: string; author?: string; q?: string; page?: number; pageSize?: number };
      };
      const page = await articleService.listPublic(query, query.page ?? 1, query.pageSize ?? 10);
      res.json(paginated("Articles fetched successfully", page));
    })
  );

  router.post(
    "/",
    ...authorOnly,
    validate(createArticleSchema),
    asyncHandler(async (req, res) => {
      const { body } = res.locals.validated as {
        body: { title: string; content: string; category: string; status: "Draft" | "Published" };
      };
      const article = await articleService.create({
        ...body,
        authorId: req.auth!.id
      });
      res.status(201).json(ok("Article created successfully", article));
    })
  );

  router.get(
    "/me",
    ...authorOnly,
    validate(listMineSchema),
    asyncHandler(async (req, res) => {
      const { query } = res.locals.validated as { query: { includeDeleted?: boolean; page?: number; pageSize?: number } };
      const page = await articleService.listMine(req.auth!.id, { includeDeleted: query.includeDeleted }, query.page ?? 1, query.pageSize ?? 10);
      res.json(paginated("Author articles fetched successfully", page));
    })
  );

  router.get(
    "/:id",
    authenticateOptional(jwtSecret),
    validate(articleIdSchema),
    asyncHandler(async (req: Request, res) => {
      const { params } = res.locals.validated as { params: { id: string } };
      const article = await articleService.getReadableArticle(params.id);

      void readTrackingService.trackArticleRead(req, article.id).catch((error) => {
        console.error("Failed to record read log", error);
      });

      res.json(ok("Article fetched successfully", article));
    })
  );

  router.put(
    "/:id",
    ...authorOnly,
    validate(updateArticleSchema),
    asyncHandler(async (req, res) => {
      const { params, body } = res.locals.validated as {
        params: { id: string };
        body: { title?: string; content?: string; category?: string; status?: "Draft" | "Published" };
      };
      const article = await articleService.update(params.id, req.auth!.id, body);
      res.json(ok("Article updated successfully", article));
    })
  );

  router.delete(
    "/:id",
    ...authorOnly,
    validate(articleIdSchema),
    asyncHandler(async (req, res) => {
      const { params } = res.locals.validated as { params: { id: string } };
      const article = await articleService.softDelete(params.id, req.auth!.id);
      res.json(ok("Article deleted successfully", article));
    })
  );

  return router;
}
