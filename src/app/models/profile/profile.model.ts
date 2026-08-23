export interface UserProfile {
  employeeId: string;
  username: string;
  adminName: string;
  adminEmail: string;
  adminRole: string;
  adminPhone: string;
  adminDept: string;
  lastPasswordReset?: string | null;
  twoFactorEnabled?: boolean;
  lastLogin?: string | null;
  lastLoginIp?: string | null;
  mustResetPassword?: boolean;
}

export interface ProfileUpdateRequest {
  adminName?: string | null;
  adminEmail?: string | null;
  adminRole?: string | null;
  adminPhone?: string | null;
  adminDept?: string | null;
}
