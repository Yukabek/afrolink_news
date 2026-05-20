export interface PaginationInput {
  page?: unknown;
  pageSize?: unknown;
}

export interface Pagination {
  pageNumber: number;
  pageSize: number;
  offset: number;
}

export function normalizePagination(input: PaginationInput): Pagination {
  const parsedPage = Number(input.page ?? 1);
  const parsedSize = Number(input.pageSize ?? 10);
  const pageNumber = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;
  const pageSize = Number.isFinite(parsedSize) && parsedSize > 0 ? Math.min(Math.floor(parsedSize), 100) : 10;

  return {
    pageNumber,
    pageSize,
    offset: (pageNumber - 1) * pageSize
  };
}
