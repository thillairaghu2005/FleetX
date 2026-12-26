import type { EnterpriseRole, UserRole } from "@/types/fleet";

export type { EnterpriseRole };

export const ENTERPRISE_ROLES: EnterpriseRole[] = [
  "Super Administrator",
  "Organization Administrator",
  "Fleet Manager",
  "Dispatcher",
  "Driver",
  "Maintenance Manager",
  "Finance Manager",
  "Customer",
  "Read-only Auditor",
];

export type Permission =
  | "organizations:create"
  | "organizations:edit"
  | "organizations:archive"
  | "organizations:switch_all"
  | "members:manage"
  | "vehicles:create"
  | "vehicles:edit"
  | "vehicles:delete"
  | "vehicles:archive"
  | "shipments:create"
  | "shipments:edit"
  | "shipments:archive"
  | "shipments:cancel"
  | "dispatch:assign"
  | "dispatch:approve"
  | "maintenance:schedule"
  | "maintenance:approve"
  | "financials:read"
  | "compliance:verify"
  | "settings:org"
  | "driver_pwa:operate"
  | "customer_portal:read";

export const ROLE_PERMISSIONS: Record<EnterpriseRole, Permission[]> = {
  "Super Administrator": [
    "organizations:create",
    "organizations:edit",
    "organizations:archive",
    "organizations:switch_all",
    "members:manage",
    "vehicles:create",
    "vehicles:edit",
    "vehicles:delete",
    "vehicles:archive",
    "shipments:create",
    "shipments:edit",
    "shipments:archive",
    "shipments:cancel",
    "dispatch:assign",
    "dispatch:approve",
    "maintenance:schedule",
    "maintenance:approve",
    "financials:read",
    "compliance:verify",
    "settings:org",
    "driver_pwa:operate",
    "customer_portal:read",
  ],
  "Organization Administrator": [
    "organizations:create",
    "organizations:edit",
    "organizations:archive",
    "members:manage",
    "vehicles:create",
    "vehicles:edit",
    "vehicles:delete",
    "vehicles:archive",
    "shipments:create",
    "shipments:edit",
    "shipments:archive",
    "shipments:cancel",
    "dispatch:assign",
    "dispatch:approve",
    "maintenance:schedule",
    "maintenance:approve",
    "financials:read",
    "compliance:verify",
    "settings:org",
  ],
  "Fleet Manager": [
    "vehicles:create",
    "vehicles:edit",
    "vehicles:archive",
    "shipments:create",
    "dispatch:assign",
    "dispatch:approve",
    "maintenance:schedule",
    "maintenance:approve",
    "compliance:verify",
  ],
  Dispatcher: [
    "shipments:create",
    "shipments:edit",
    "shipments:cancel",
    "dispatch:assign",
  ],
  Driver: ["driver_pwa:operate"],
  "Maintenance Manager": [
    "vehicles:edit",
    "maintenance:schedule",
    "maintenance:approve",
  ],
  "Finance Manager": ["financials:read", "maintenance:approve"],
  Customer: ["customer_portal:read"],
  "Read-only Auditor": ["financials:read"],
};

export function mapUiRoleToEnterprise(role: UserRole): EnterpriseRole {
  if (role === "Admin") return "Organization Administrator";
  return role;
}

export function hasUiPermission(
  role: UserRole | EnterpriseRole,
  perm: Permission
): boolean {
  const ent =
    role in ROLE_PERMISSIONS
      ? (role as EnterpriseRole)
      : mapUiRoleToEnterprise(role as UserRole);
  return ROLE_PERMISSIONS[ent].includes(perm);
}

export const AUTHORIZATION_BOUNDARY_NOTE =
  "Simulated Role preview controls client-side UI visibility only. It does not provide server-side authentication, tenant enforcement, or real multi-tenant security.";
