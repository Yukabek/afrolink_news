import { HttpError } from "../errors/httpError";
import type {
  ArticleFilters,
  ArticleRepository,
  AuthorArticleFilters,
  CreateArticleInput,
  UpdateArticleInput
} from "../repositories/interfaces";
import type { Article, DashboardArticle, Page } from "../types/domain";

export class ArticleService {
  constructor(private readonly articles: ArticleRepository) {}

  async create(input: CreateArticleInput): Promise<Article> {
    return this.articles.create(input);
  }

  async listPublic(filters: ArticleFilters, pageNumber: number, pageSize: number): Promise<Page<Article>> {
    return this.articles.listPublic(filters, pageNumber, pageSize);
  }

  async listMine(authorId: string, filters: AuthorArticleFilters, pageNumber: number, pageSize: number): Promise<Page<Article>> {
    return this.articles.listByAuthor(authorId, filters, pageNumber, pageSize);
  }

  async getReadableArticle(id: string): Promise<Article> {
    const article = await this.articles.findById(id);

    if (!article) {
      throw new HttpError(404, "Article not found", ["Article not found"]);
    }

    if (article.deletedAt) {
      throw new HttpError(404, "News article no longer available", ["News article no longer available"]);
    }

    if (article.status !== "Published") {
      throw new HttpError(404, "Article not found", ["Article is not published"]);
    }

    return article;
  }

  async update(id: string, authorId: string, input: UpdateArticleInput): Promise<Article> {
    const article = await this.ensureAuthorOwnsArticle(id, authorId);
    return this.articles.update(article.id, input);
  }

  async softDelete(id: string, authorId: string): Promise<Article> {
    const article = await this.ensureAuthorOwnsArticle(id, authorId);
    return this.articles.softDelete(article.id);
  }

  async dashboard(authorId: string, pageNumber: number, pageSize: number): Promise<Page<DashboardArticle>> {
    return this.articles.dashboard(authorId, pageNumber, pageSize);
  }

  private async ensureAuthorOwnsArticle(id: string, authorId: string): Promise<Article> {
    const article = await this.articles.findById(id);

    if (!article || article.deletedAt) {
      throw new HttpError(404, "Article not found", ["Article not found"]);
    }

    if (article.authorId !== authorId) {
      throw new HttpError(403, "Forbidden", ["You can only modify your own articles"]);
    }

    return article;
  }
}
