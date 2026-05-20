import cors from "cors";
import express from "express";
import helmet from "helmet";
import type { AppConfig } from "./config/env";
import type { Repositories } from "./repositories/interfaces";
import { authRoutes } from "./routes/authRoutes";
import { articleRoutes } from "./routes/articleRoutes";
import { authorRoutes } from "./routes/authorRoutes";
import { AuthService } from "./services/authService";
import { ArticleService } from "./services/articleService";
import { ReadTrackingService } from "./services/readTrackingService";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { ok } from "./utils/responses";

export interface AppDependencies {
  repositories: Repositories;
  config: Pick<AppConfig, "jwtSecret" | "jwtExpiresIn">;
}

export function createApp(deps: AppDependencies) {
  const app = express();
  const authService = new AuthService(deps.repositories.users, deps.config.jwtSecret, deps.config.jwtExpiresIn);
  const articleService = new ArticleService(deps.repositories.articles);
  const readTrackingService = new ReadTrackingService(deps.repositories.reads);

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.json(ok("API is healthy", { status: "ok" }));
  });

  app.use("/auth", authRoutes(authService));
  app.use("/articles", articleRoutes(articleService, readTrackingService, deps.config.jwtSecret));
  app.use("/author", authorRoutes(articleService, deps.config.jwtSecret));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
