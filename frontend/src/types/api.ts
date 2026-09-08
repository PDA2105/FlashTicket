// Cấu trúc Response chuẩn cho các thao tác thành công: { message, data }
export interface ApiResponse<T> {
  message: string;
  data: T;
}

// Cấu trúc phân trang chuẩn từ PagedResult<T> của Backend
export interface PagedResult<T> {
  items: T[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

// Cấu trúc lỗi chuẩn hóa từ ExceptionHandlingMiddleware của Backend
export interface ApiErrorResponse {
  statusCode: number;
  message: string;
  errors?: Record<string, string[]> | null;
  timestamp: string;
  detailedMessage?: string | null;
}
