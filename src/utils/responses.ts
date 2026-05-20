import type { Page } from "../types/domain";

export function ok<T>(message: string, object: T) {
  return {
    Success: true,
    Message: message,
    Object: object,
    Errors: null
  };
}

export function fail(message: string, errors: string[] | null = [message], object: unknown = null) {
  return {
    Success: false,
    Message: message,
    Object: object,
    Errors: errors
  };
}

export function paginated<T>(message: string, page: Page<T>) {
  return {
    Success: true,
    Message: message,
    Object: page.items,
    PageNumber: page.pageNumber,
    PageSize: page.pageSize,
    TotalSize: page.total,
    Errors: null
  };
}
