export type Role = "author" | "reader";
export type ArticleStatus = "Draft" | "Published";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Article {
  id: string;
  title: string;
  content: string;
  category: string;
  status: ArticleStatus;
  authorId: string;
  authorName?: string;
  createdAt: Date;
  deletedAt: Date | null;
}

export interface DashboardArticle {
  id: string;
  title: string;
  createdAt: Date;
  totalViews: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  pageNumber: number;
  pageSize: number;
}

export interface AuthenticatedUser {
  id: string;
  role: Role;
}
