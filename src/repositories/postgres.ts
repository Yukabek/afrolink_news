import { randomUUID } from "node:crypto";
import { Pool } from "pg";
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
} from "./interfaces";
import type { Article, DashboardArticle, Page, User } from "../types/domain";
import { normalizePagination } from "../utils/pagination";

function mapUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    role: row.role as User["role"],
    createdAt: new Date(String(row.created_at))
  };
}

function mapArticle(row: Record<string, unknown>): Article {
  return {
    id: String(row.id),
    title: String(row.title),
    content: String(row.content),
    category: String(row.category),
    status: row.status as Article["status"],
    authorId: String(row.author_id),
    authorName: row.author_name ? String(row.author_name) : undefined,
    createdAt: new Date(String(row.created_at)),
    deletedAt: row.deleted_at ? new Date(String(row.deleted_at)) : null
  };
}

function mapDashboard(row: Record<string, unknown>): DashboardArticle {
  return {
    id: String(row.id),
    title: String(row.title),
    createdAt: new Date(String(row.created_at)),
    totalViews: Number(row.total_views ?? 0)
  };
}

export class PostgresUserRepository implements UserRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: CreateUserInput): Promise<User> {
    const result = await this.pool.query(
      `INSERT INTO users (id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [randomUUID(), input.name, input.email, input.passwordHash, input.role]
    );

    return mapUser(result.rows[0]);
  }

  async findByEmail(email: string): Promise<User | null> {
    const result = await this.pool.query("SELECT * FROM users WHERE email = $1", [email]);
    return result.rowCount ? mapUser(result.rows[0]) : null;
  }

  async findById(id: string): Promise<User | null> {
    const result = await this.pool.query("SELECT * FROM users WHERE id = $1", [id]);
    return result.rowCount ? mapUser(result.rows[0]) : null;
  }
}

export class PostgresArticleRepository implements ArticleRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: CreateArticleInput): Promise<Article> {
    const result = await this.pool.query(
      `INSERT INTO articles (id, title, content, category, status, author_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [randomUUID(), input.title, input.content, input.category, input.status, input.authorId]
    );

    return mapArticle(result.rows[0]);
  }

  async findById(id: string): Promise<Article | null> {
    const result = await this.pool.query(
      `SELECT a.*, u.name AS author_name
       FROM articles a
       JOIN users u ON u.id = a.author_id
       WHERE a.id = $1`,
      [id]
    );

    return result.rowCount ? mapArticle(result.rows[0]) : null;
  }

  async listPublic(filters: ArticleFilters, pageNumber: number, pageSize: number): Promise<Page<Article>> {
    const params: unknown[] = [];
    const where = ["a.status = 'Published'", "a.deleted_at IS NULL"];

    if (filters.category) {
      params.push(filters.category);
      where.push(`a.category = $${params.length}`);
    }

    if (filters.author) {
      params.push(`%${filters.author}%`);
      where.push(`u.name ILIKE $${params.length}`);
    }

    if (filters.q) {
      params.push(`%${filters.q}%`);
      where.push(`a.title ILIKE $${params.length}`);
    }

    const pagination = normalizePagination({ page: pageNumber, pageSize });
    const whereSql = where.join(" AND ");

    const count = await this.pool.query(
      `SELECT COUNT(*)::int AS total
       FROM articles a
       JOIN users u ON u.id = a.author_id
       WHERE ${whereSql}`,
      params
    );

    params.push(pagination.pageSize, pagination.offset);
    const rows = await this.pool.query(
      `SELECT a.*, u.name AS author_name
       FROM articles a
       JOIN users u ON u.id = a.author_id
       WHERE ${whereSql}
       ORDER BY a.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return {
      items: rows.rows.map(mapArticle),
      total: Number(count.rows[0]?.total ?? 0),
      pageNumber: pagination.pageNumber,
      pageSize: pagination.pageSize
    };
  }

  async listByAuthor(authorId: string, filters: AuthorArticleFilters, pageNumber: number, pageSize: number): Promise<Page<Article>> {
    const pagination = normalizePagination({ page: pageNumber, pageSize });
    const deletedClause = filters.includeDeleted ? "" : "AND deleted_at IS NULL";

    const count = await this.pool.query(
      `SELECT COUNT(*)::int AS total
       FROM articles
       WHERE author_id = $1 ${deletedClause}`,
      [authorId]
    );

    const rows = await this.pool.query(
      `SELECT *
       FROM articles
       WHERE author_id = $1 ${deletedClause}
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [authorId, pagination.pageSize, pagination.offset]
    );

    return {
      items: rows.rows.map(mapArticle),
      total: Number(count.rows[0]?.total ?? 0),
      pageNumber: pagination.pageNumber,
      pageSize: pagination.pageSize
    };
  }

  async update(id: string, input: UpdateArticleInput): Promise<Article> {
    const result = await this.pool.query(
      `UPDATE articles
       SET title = COALESCE($2, title),
           content = COALESCE($3, content),
           category = COALESCE($4, category),
           status = COALESCE($5, status)
       WHERE id = $1
       RETURNING *`,
      [id, input.title ?? null, input.content ?? null, input.category ?? null, input.status ?? null]
    );

    return mapArticle(result.rows[0]);
  }

  async softDelete(id: string): Promise<Article> {
    const result = await this.pool.query(
      `UPDATE articles
       SET deleted_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    return mapArticle(result.rows[0]);
  }

  async dashboard(authorId: string, pageNumber: number, pageSize: number): Promise<Page<DashboardArticle>> {
    const pagination = normalizePagination({ page: pageNumber, pageSize });
    const count = await this.pool.query(
      `SELECT COUNT(*)::int AS total
       FROM articles
       WHERE author_id = $1 AND deleted_at IS NULL`,
      [authorId]
    );

    const rows = await this.pool.query(
      `SELECT a.id, a.title, a.created_at, COALESCE(SUM(d.view_count), 0)::int AS total_views
       FROM articles a
       LEFT JOIN daily_analytics d ON d.article_id = a.id
       WHERE a.author_id = $1 AND a.deleted_at IS NULL
       GROUP BY a.id
       ORDER BY a.created_at DESC
       LIMIT $2 OFFSET $3`,
      [authorId, pagination.pageSize, pagination.offset]
    );

    return {
      items: rows.rows.map(mapDashboard),
      total: Number(count.rows[0]?.total ?? 0),
      pageNumber: pagination.pageNumber,
      pageSize: pagination.pageSize
    };
  }
}

export class PostgresReadLogRepository implements ReadLogRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: CreateReadLogInput): Promise<void> {
    await this.pool.query(
      `INSERT INTO read_logs (id, article_id, reader_id, ip_hash, user_agent)
       VALUES ($1, $2, $3, $4, $5)`,
      [randomUUID(), input.articleId, input.readerId, input.ipHash, input.userAgent]
    );
  }

  async countRecent(input: CreateReadLogInput, since: Date): Promise<number> {
    const result = await this.pool.query(
      `SELECT COUNT(*)::int AS total
       FROM read_logs
       WHERE article_id = $1
         AND read_at >= $2
         AND (
           ($3::uuid IS NOT NULL AND reader_id = $3::uuid)
           OR ($3::uuid IS NULL AND ip_hash = $4)
         )`,
      [input.articleId, since, input.readerId, input.ipHash]
    );

    return Number(result.rows[0]?.total ?? 0);
  }
}

export class PostgresAnalyticsRepository implements AnalyticsRepository {
  constructor(private readonly pool: Pool) {}

  async aggregateReadsForDay(dayIso: string): Promise<number> {
    const result = await this.pool.query(
      `INSERT INTO daily_analytics (article_id, date, view_count)
       SELECT article_id,
              (read_at AT TIME ZONE 'GMT')::date AS date,
              COUNT(*)::int AS view_count
       FROM read_logs
       WHERE (read_at AT TIME ZONE 'GMT')::date = $1::date
       GROUP BY article_id, (read_at AT TIME ZONE 'GMT')::date
       ON CONFLICT (article_id, date)
       DO UPDATE SET view_count = EXCLUDED.view_count
       RETURNING article_id`,
      [dayIso]
    );

    return result.rowCount ?? 0;
  }
}

export function createPgRepositories(pool: Pool): Repositories {
  return {
    users: new PostgresUserRepository(pool),
    articles: new PostgresArticleRepository(pool),
    reads: new PostgresReadLogRepository(pool),
    analytics: new PostgresAnalyticsRepository(pool)
  };
}
