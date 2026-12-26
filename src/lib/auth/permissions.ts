import type { UserRole } from "@/types/fleet";

export type EnterpriseRole =
  | "Super Administrator"
  | "Organization Administrator"
  | "Fleet Manager"
  | "Dispatcher"
  | "Driver"
  | "Maintenance Manager"
  | "Finance Manager"
  | "Customer"
  | "Read-only Auditor";

export type Permission =
  | "vehicles:create"
  | "vehicles:edit"
  | "vehicles:delete"
  | "shipments:create"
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
    "vehicles:create", "vehicles:edit", "vehicles:delete",
    "shipments:create", "shipments:cancel",
    "dispatch:assign", "dispatch:approve",
    "maintenance:schedule", "maintenance:approve",
    "financials:read", "compliance:verify", "settings:org",
    "driver_pwa:operate", "customer_portal:read",
  ],
  "Organization Administrator": [
    "vehicles:create", "vehicles:edit", "vehicles:delete",
    "shipments:create", "shipments:cancel",
    "dispatch:assign", "dispatch:approve",
    "maintenance:schedule", "maintenance:approve",
    "financials:read", "compliance:verify", "settings:org",
  ],
  "Fleet Manager": [
    "vehicles:create", "vehicles:edit",
    "shipments:create",
    "dispatch:assign", "dispatch:approve",
    "maintenance:schedule", "maintenance:approve",
    "compliance:verify",
  ],
  Dispatcher: ["shipments:create", "dispatch:assign"],
  Driver: ["driver_pwa:operate"],
  "Maintenance Manager": ["vehicles:edit", "maintenance:schedule", "maintenance:approve"],
  "Finance Manager": ["financials:read", "maintenance:approve"],
  Customer: ["customer_portal:read"],
  "Read-only Auditor": ["financials:read"],
};

export function mapUiRoleToEnterprise(role: UserRole): EnterpriseRole {
  switch (role) {
    case "Admin":
      return "Organization Administrator";
    case "Fleet Manager":
      return "Fleet Manager";
    case "Dispatcher":
      return "Dispatcher";
    case "Driver":
      return "Driver";
    case "Customer":
      return "Customer";
  }
}

export function hasUiPermission(role: UserRole | EnterpriseRole, perm: Permission): boolean {
  const ent =
    role in ROLE_PERMISSIONS
      ? (role as EnterpriseRole)
      : mapUiRoleToEnterprise(role as UserRole);
  return ROLE_PERMISSIONS[ent].includes(perm);
}

export const AUTHORIZATION_BOUNDARY_NOTE =
  "UI role switching controls client-side view previews only. Real authorization must be enforced on a trusted server / API gateway before production deployment.";
