import { ApiErrorCode } from '../domain/enums/api-error-codes.enum';

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ApiErrorCode;
    message: string;
    details?: string;
    documentation_url?: string;
    timestamp: string;
  };
  meta: {
    api_version: string;
  };
}

export interface ApiErrorDetail {
  field?: string;
  code: string;
  message: string;
  rejected_value?: any;
}

export interface ValidationErrorResponse extends ApiErrorResponse {
  error: ApiErrorResponse['error'] & {
    validation_errors: ApiErrorDetail[];
  };
}

export interface ApiSuccessResponse<T = any> {
  success: true;
  data: T;
  meta: {
    api_version: string;
  };
}
