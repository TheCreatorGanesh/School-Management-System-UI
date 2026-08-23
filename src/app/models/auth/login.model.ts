import { UserProfile } from '../profile/profile.model';

export interface LoginRequest {
  staffId: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  token: string;
  expiresIn?: number | string;
  user?: UserProfile;
}

export interface ApiErrorResponse {
  error: string;
  detail: string;
  traceId: string;
}
