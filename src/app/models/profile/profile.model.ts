export interface UserProfile {
  employeeId: string;
  username: string;
  name: string;
  email: string;
  role: string;
  phone: string;
  dept: string;
  adminName?: string;
  adminEmail?: string;
  adminRole?: string;
  adminPhone?: string;
  adminDept?: string;
  lastPasswordReset?: string | null;
  twoFactorEnabled?: boolean;
  lastLogin?: string | null;
  lastLoginIp?: string | null;
  mustResetPassword?: boolean;
}

export interface ProfileUpdateRequest {
  name?: string | null;
  email?: string | null;
  role?: string | null;
  phone?: string | null;
  dept?: string | null;
}
