import { randomUUID } from "node:crypto";
import type {
  AnalyticsRepository,
  ArticleFilters,
  ArticleRepository,
  AuthorArticleFilters,
  CreateArticleInput,
  CreateReadLogInput,
  CreateUserInput,
  ReadLogRepository,
  Repositories,
  UpdateArticleInput,
  UserRepository
} from "../../src/repositories/interfaces";
import type { Article, DashboardArticle, Page, User } from "../../src/types/domain";

function paginate<T>(items: T[], pageNumber: number, pageSize: number): Page<T> {
  const start = (pageNumber - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    pageNumber,
    pageSize
  };
}

export class FakeUserRepository implements UserRepository {
  public users = new Map<string, User>();

  async create(input: CreateUserInput): Promise<User> {
    const user: User = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date()
    };
    this.users.set(user.id, user);
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return [...this.users.values()].find((user) => user.email === email) ?? null;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }
}

export class FakeArticleRepository implements ArticleRepository {
  public articles = new Map<string, Article>();
  public dailyTotals = new Map<string, number>();

  async create(input: CreateArticleInput): Promise<Article> {
    const article: Article = {
      id: randomUUID(),
      title: input.title,
      content: input.content,
      category: input.category,
      status: input.status,
      authorId: input.authorId,
      createdAt: new Date(),
      deletedAt: null
    };
    this.articles.set(article.id, article);
    return article;
  }

  async findById(id: string): Promise<Article | null> {
    return this.articles.get(id) ?? null;
  }

  async listPublic(filters: ArticleFilters, pageNumber: number, pageSize: number): Promise<Page<Article>> {
    const items = [...this.articles.values()]
      .filter((article) => article.status === "Published" && !article.deletedAt)
      .filter((article) => !filters.category || article.category === filters.category)
      .filter((article) => !filters.q || article.title.toLowerCase().includes(filters.q.toLowerCase()))
      .filter((article) => !filters.author || (article.authorName ?? "").toLowerCase().includes(filters.author.toLowerCase()))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return paginate(items, pageNumber, pageSize);
  }

  async listByAuthor(authorId: string, filters: AuthorArticleFilters, pageNumber: number, pageSize: number): Promise<Page<Article>> {
    const items = [...this.articles.values()]
      .filter((article) => article.authorId === authorId)
      .filter((article) => filters.includeDeleted || !article.deletedAt)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return paginate(items, pageNumber, pageSize);
  }

  async update(id: string, input: UpdateArticleInput): Promise<Article> {
    const current = this.articles.get(id);
    if (!current) {
      throw new Error("Article not found");
    }
    const updated: Article = { ...current, ...input };
    this.articles.set(id, updated);
    return updated;
  }

  async softDelete(id: string): Promise<Article> {
    const current = this.articles.get(id);
    if (!current) {
      throw new Error("Article not found");
    }
    const updated = { ...current, deletedAt: new Date() };
    this.articles.set(id, updated);
    return updated;
  }

  async dashboard(authorId: string, pageNumber: number, pageSize: number): Promise<Page<DashboardArticle>> {
    const items = [...this.articles.values()]
      .filter((article) => article.authorId === authorId && !article.deletedAt)
      .map((article) => ({
        id: article.id,
        title: article.title,
        createdAt: article.createdAt,
        totalViews: this.dailyTotals.get(article.id) ?? 0
      }));
    return paginate(items, pageNumber, pageSize);
  }
}

export class FakeReadLogRepository implements ReadLogRepository {
  public logs: Array<CreateReadLogInput & { readAt: Date }> = [];

  async create(input: CreateReadLogInput): Promise<void> {
    this.logs.push({ ...input, readAt: new Date() });
  }

  async countRecent(input: CreateReadLogInput, since: Date): Promise<number> {
    return this.logs.filter((log) => {
      const sameActor = input.readerId ? log.readerId === input.readerId : log.ipHash === input.ipHash;
      return log.articleId === input.articleId && sameActor && log.readAt >= since;
    }).length;
  }
}

export class FakeAnalyticsRepository implements AnalyticsRepository {
  public processedDays: string[] = [];

  async aggregateReadsForDay(dayIso: string): Promise<number> {
    this.processedDays.push(dayIso);
    return 1;
  }
}

export function createFakeRepositories(): Repositories & {
  users: FakeUserRepository;
  articles: FakeArticleRepository;
  reads: FakeReadLogRepository;
  analytics: FakeAnalyticsRepository;
} {
  return {
    users: new FakeUserRepository(),
    articles: new FakeArticleRepository(),
    reads: new FakeReadLogRepository(),
    analytics: new FakeAnalyticsRepository()
  };
}
