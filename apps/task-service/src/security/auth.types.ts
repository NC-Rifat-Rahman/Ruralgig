import type { UserRole } from "@ruralgig/shared-types";

export interface AuthenticatedUser {
  userId: number;
  role: UserRole;
  email?: string;
  businessName?: string;
}