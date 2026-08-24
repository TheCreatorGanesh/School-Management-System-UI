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

export interface ForgotPasswordRequest {
  emailOrStaffId: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  emailOrStaffId?: string;
}

export interface ResetPasswordResponse {
  message: string;
}

