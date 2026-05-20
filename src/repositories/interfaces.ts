import type { Article, ArticleStatus, DashboardArticle, Page, Role, User } from "../types/domain";

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface UserRepository {
  create(input: CreateUserInput): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
}

export interface CreateArticleInput {
  title: string;
  content: string;
  category: string;
  status: ArticleStatus;
  authorId: string;
}

export interface UpdateArticleInput {
  title?: string;
  content?: string;
  category?: string;
  status?: ArticleStatus;
}

export interface ArticleFilters {
  category?: string;
  author?: string;
  q?: string;
}

export interface AuthorArticleFilters {
  includeDeleted?: boolean;
}

export interface ArticleRepository {
  create(input: CreateArticleInput): Promise<Article>;
  findById(id: string): Promise<Article | null>;
  listPublic(filters: ArticleFilters, pageNumber: number, pageSize: number): Promise<Page<Article>>;
  listByAuthor(authorId: string, filters: AuthorArticleFilters, pageNumber: number, pageSize: number): Promise<Page<Article>>;
  update(id: string, input: UpdateArticleInput): Promise<Article>;
  softDelete(id: string): Promise<Article>;
  dashboard(authorId: string, pageNumber: number, pageSize: number): Promise<Page<DashboardArticle>>;
}

export interface CreateReadLogInput {
  articleId: string;
  readerId: string | null;
  ipHash: string | null;
  userAgent: string | null;
}

export interface ReadLogRepository {
  create(input: CreateReadLogInput): Promise<void>;
  countRecent(input: CreateReadLogInput, since: Date): Promise<number>;
}

export interface AnalyticsRepository {
  aggregateReadsForDay(dayIso: string): Promise<number>;
}

export interface Repositories {
  users: UserRepository;
  articles: ArticleRepository;
  reads: ReadLogRepository;
  analytics: AnalyticsRepository;
}
