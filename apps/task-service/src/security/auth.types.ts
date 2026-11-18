import type { UserRole } from "@ruralgig/shared-types";

export interface AuthenticatedUser {
  id: number;
  role: UserRole;
  email?: string;
  //Display / company name when the token carries one (used for TaskCreatedEvent.businessName)
  name?: string;
}
