export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
}

export interface AuthSession {
  accessToken: string;
  accessTokenExpiresAt: string;
  user: SessionUser;
  tenant: { id: string; name: string };
}

export interface TenantOption {
  tenantId: string;
  name: string;
}

export interface LoginResponse {
  tenantSelectionRequired: boolean;
  session: AuthSession | null;
  tenants: TenantOption[] | null;
}

export interface Me {
  user: SessionUser;
  tenant: { id: string; name: string };
  isOwner: boolean;
  permissions: string[];
  subscription?: { planName: string } | null;
}

/** Permissions the app checks (names as the API defines them). */
export const Permission = { ReportsView: "reports.view", InventoryView: "inventory.view" } as const;

export const hasPermission = (me: Me | null, permission: string): boolean => !!me && (me.isOwner || me.permissions.includes(permission));
