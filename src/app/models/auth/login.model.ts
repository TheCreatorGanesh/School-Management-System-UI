export interface LoginRequest {
  staffId: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  token: string;
  expiresIn?: number | string;
  user?: {
    username?: string;
    fullName?: string;
    role?: string;
    email?: string;
  };
}

export interface ApiErrorResponse {
  error: string;
  detail: string;
  traceId: string;
}
