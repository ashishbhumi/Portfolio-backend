import type { ErrorCode } from '@/common/exceptions/error-codes';

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  message?: string;
  data: T;
  meta?: PageMeta;
  requestId: string;
  timestamp: string;
}

export interface ApiError {
  success: false;
  error: {
    code: ErrorCode | string;
    message: string;
    fields?: Record<string, string>;
  };
  requestId: string;
  timestamp: string;
}
