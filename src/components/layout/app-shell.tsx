"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BellRing,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  DollarSign,
  FileCheck2,
  FileText,
  Fuel,
  LayoutDashboard,
  MapPin,
  Menu,
  Package,
  Radio,
  RotateCcw,
  Route,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sliders,
  Sparkles,
  Store,
  Truck,
  UserCheck,
  Users,
  Warehouse,
  Wrench,
  X,
  Activity,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useFleetStore } from "@/stores/fleet-store";
import type { UserRole } from "@/types/fleet";
import { formatDateTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { GlobalCopilotDrawer } from "@/components/copilot/copilot-drawer";
import { OrganizationFormDialog } from "@/components/organizations/organization-form-dialog";
import {
  AnimatedDropdownPanel,
  AnimatedIcon,
  ClearableInput,
  GooeyActionMenu,
} from "@/components/motion";
import { ENTERPRISE_ROLES } from "@/lib/auth/permissions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Command & Operations",
    items: [
      { label: "Control Tower", href: "/control-tower", icon: ShieldAlert },
      { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { label: "Live Fleet", href: "/live-fleet", icon: Radio },
      { label: "Dispatch", href: "/dispatch", icon: Send },
      { label: "Shipments", href: "/shipments", icon: Package },
      { label: "Proof of Delivery", href: "/pod", icon: ClipboardCheck },
      { label: "Routes", href: "/routes", icon: Route },
      { label: "Route Optimizer", href: "/route-optimization", icon: Sliders },
    ],
  },
  {
    title: "Fleet & Hubs",
    items: [
      { label: "Vehicles", href: "/vehicles", icon: Truck },
      { label: "Drivers", href: "/drivers", icon: Users },
      { label: "Fuel & Anomalies", href: "/fuel", icon: Fuel },
      { label: "Maintenance", href: "/maintenance", icon: Wrench },
      { label: "Warehouses", href: "/warehouses", icon: Warehouse },
    ],
  },
  {
    title: "Risk, Finance & Portal",
    items: [
      { label: "Incidents", href: "/incidents", icon: AlertTriangle },
      { label: "Geofencing", href: "/geofencing", icon: MapPin },
      { label: "Compliance", href: "/compliance", icon: FileCheck2 },
      { label: "Financials", href: "/financials", icon: DollarSign },
      { label: "Customer Portal", href: "/customer-portal", icon: UserCheck },
      { label: "Vendors", href: "/vendors", icon: Store },
    ],
  },
  {
    title: "Intelligence",
    items: [
      { label: "AI Copilot", href: "/copilot", icon: Sparkles },
      { label: "What-If Simulator", href: "/simulator", icon: Building2 },
      { label: "Notifications", href: "/notifications", icon: Bell },
      { label: "Analytics", href: "/analytics", icon: BarChart3 },
      { label: "Reports", href: "/reports", icon: FileText },
      { label: "Organizations", href: "/organizations", icon: Building2 },
      { label: "System Health", href: "/system-health", icon: Activity },
      { label: "Driver PWA", href: "/driver/dashboard", icon: Truck },
    ],
  },
];

const ROUTE_LABELS: Record<string, string> = {
  "control-tower": "Control Tower",
  dashboard: "Overview",
  "live-fleet": "Live Fleet",
  dispatch: "Dispatch",
  vehicles: "Vehicles",
  drivers: "Drivers",
  shipments: "Shipments",
  pod: "Proof of Delivery",
  routes: "Routes",
  "route-optimization": "Route Optimizer",
  fuel: "Fuel & Anomalies",
  maintenance: "Maintenance",
  warehouses: "Warehouses",
  incidents: "Incidents",
  geofencing: "Geofencing",
  compliance: "Compliance",
  financials: "Financials",
  "customer-portal": "Customer Portal",
  vendors: "Vendors",
  copilot: "AI Copilot",
  simulator: "What-If Simulator",
  notifications: "Notifications",
  analytics: "Analytics",
  reports: "Reports",
  organizations: "Organizations",
  "system-health": "System Health",
  settings: "Settings",
};

const ROLES: UserRole[] = [
  "Admin",
  ...ENTERPRISE_ROLES,
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [activeMenu, setActiveMenu] = React.useState<{
    kind: "mobile" | "notif" | "org" | "profile";
    path: string;
  } | null>(null);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [resetConfirmOpen, setResetConfirmOpen] = React.useState(false);
  const [createOrgOpen, setCreateOrgOpen] = React.useState(false);

  const mobileOpen = activeMenu?.kind === "mobile" && activeMenu.path === pathname;
  const notifOpen = activeMenu?.kind === "notif" && activeMenu.path === pathname;
  const orgOpen = activeMenu?.kind === "org" && activeMenu.path === pathname;
  const profileOpen = activeMenu?.kind === "profile" && activeMenu.path === pathname;

  const setMobileOpen = React.useCallback(
    (open: boolean) =>
      setActiveMenu((prev) =>
        open
          ? { kind: "mobile", path: pathname }
          : prev?.kind === "mobile"
          ? null
          : prev
      ),
    [pathname]
  );
  const setNotifOpen = React.useCallback(
    (open: boolean | ((prev: boolean) => boolean)) =>
      setActiveMenu((prev) => {
        const cur = prev?.kind === "notif" && prev.path === pathname;
        const next = typeof open === "function" ? open(cur) : open;
        if (next) return { kind: "notif", path: pathname };
        return prev?.kind === "notif" ? null : prev;
      }),
    [pathname]
  );
  const setOrgOpen = React.useCallback(
    (open: boolean | ((prev: boolean) => boolean)) =>
      setActiveMenu((prev) => {
        const cur = prev?.kind === "org" && prev.path === pathname;
        const next = typeof open === "function" ? open(cur) : open;
        if (next) return { kind: "org", path: pathname };
        return prev?.kind === "org" ? null : prev;
      }),
    [pathname]
  );
  const setProfileOpen = React.useCallback(
    (open: boolean | ((prev: boolean) => boolean)) =>
      setActiveMenu((prev) => {
        const cur = prev?.kind === "profile" && prev.path === pathname;
        const next = typeof open === "function" ? open(cur) : open;
        if (next) return { kind: "profile", path: pathname };
        return prev?.kind === "profile" ? null : prev;
      }),
    [pathname]
  );

  const notifications = useFleetStore((s) => s.notifications);
  const organizations = useFleetStore((s) => s.organizations);
  const activeOrganizationId = useFleetStore((s) => s.activeOrganizationId);
  const vehiclesByOrg = useFleetStore((s) => s.vehiclesByOrg);
  const shipmentsByOrg = useFleetStore((s) => s.shipmentsByOrg);
  const switchOrganization = useFleetStore((s) => s.switchOrganization);
  const createOrganization = useFleetStore((s) => s.createOrganization);
  const persistenceStatus = useFleetStore((s) => s.persistenceStatus);
  const clearPersistenceNotice = useFleetStore((s) => s.clearPersistenceNotice);
  const selectedOrg = useFleetStore((s) => s.selectedOrg);
  const userRole = useFleetStore((s) => s.userRole);
  const setUserRole = useFleetStore((s) => s.setUserRole);
  const copilotOpen = useFleetStore((s) => s.copilotOpen);
  const setCopilotOpen = useFleetStore((s) => s.setCopilotOpen);
  const recentlyViewed = useFleetStore((s) => s.recentlyViewed);
  const recordRecentView = useFleetStore((s) => s.recordRecentView);
  const markNotificationRead = useFleetStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useFleetStore((s) => s.markAllNotificationsRead);
  const resetDemoData = useFleetStore((s) => s.resetDemoData);
  const hydrateFromStorage = useFleetStore((s) => s.hydrateFromStorage);

  React.useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  React.useEffect(() => {
    if (persistenceStatus.notice) {
      toast.info(persistenceStatus.notice);
      clearPersistenceNotice();
    }
  }, [persistenceStatus.notice, clearPersistenceNotice]);

  // Track recently viewed detail/module pages
  React.useEffect(() => {
    const segs = pathname.split("/").filter(Boolean);
    if (segs.length === 2) {
      recordRecentView({
        label: segs[1].toUpperCase(),
        subtitle: ROUTE_LABELS[segs[0]] ?? segs[0],
        href: pathname,
        type: segs[0],
      });
    }
  }, [pathname, recordRecentView]);

  // Keyboard shortcuts: Ctrl+K (Command Palette), Ctrl+/ (AI Copilot), Esc
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault();
        setCopilotOpen(!copilotOpen);
      }
      if (e.key === "Escape") {
        setActiveMenu(null);
        setCopilotOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [copilotOpen, setCopilotOpen]);

  const unreadCount = React.useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((seg, idx) => ({
    label: ROUTE_LABELS[seg] ?? seg.toUpperCase(),
    href: "/" + segments.slice(0, idx + 1).join("/"),
    isLast: idx === segments.length - 1,
  }));

  const searchResults = React.useMemo(() => {
    const empty = {
      pages: [] as NavItem[],
      vehicles: [] as ReturnType<typeof useFleetStore.getState>["vehicles"],
      drivers: [] as ReturnType<typeof useFleetStore.getState>["drivers"],
      shipments: [] as ReturnType<typeof useFleetStore.getState>["shipments"],
      routes: [] as ReturnType<typeof useFleetStore.getState>["routes"],
      incidents: [] as ReturnType<typeof useFleetStore.getState>["incidents"],
      warehouses: [] as ReturnType<typeof useFleetStore.getState>["warehouses"],
      vendors: [] as ReturnType<typeof useFleetStore.getState>["vendors"],
    };
    if (!searchOpen) return empty;
    const snap = useFleetStore.getState();
    const q = searchQuery.trim().toLowerCase();
    const allNav = NAV_GROUPS.flatMap((g) => g.items);
    if (!q) {
      return {
        pages: allNav.slice(0, 4),
        vehicles: snap.vehicles.slice(0, 3),
        drivers: snap.drivers.slice(0, 3),
        shipments: snap.shipments.slice(0, 3),
        routes: snap.routes.slice(0, 2),
        incidents: snap.incidents.slice(0, 2),
        warehouses: snap.warehouses.slice(0, 2),
        vendors: [] as typeof snap.vendors,
      };
    }
    return {
      pages: allNav.filter((p) => p.label.toLowerCase().includes(q)).slice(0, 5),
      vehicles: snap.vehicles
        .filter(
          (v) =>
            v.id.toLowerCase().includes(q) ||
            v.registrationNumber.toLowerCase().includes(q) ||
            v.model.toLowerCase().includes(q)
        )
        .slice(0, 4),
      drivers: snap.drivers
        .filter(
          (d) =>
            d.id.toLowerCase().includes(q) ||
            d.name.toLowerCase().includes(q) ||
            d.baseCity.toLowerCase().includes(q)
        )
        .slice(0, 4),
      shipments: snap.shipments
        .filter(
          (s) =>
            s.id.toLowerCase().includes(q) ||
            s.trackingNumber.toLowerCase().includes(q) ||
            s.customerName.toLowerCase().includes(q) ||
            s.destination.toLowerCase().includes(q)
        )
        .slice(0, 4),
      routes: snap.routes
        .filter(
          (r) =>
            r.id.toLowerCase().includes(q) ||
            r.name.toLowerCase().includes(q) ||
            r.code.toLowerCase().includes(q)
        )
        .slice(0, 3),
      incidents: snap.incidents
        .filter(
          (inc) =>
            inc.id.toLowerCase().includes(q) ||
            inc.title.toLowerCase().includes(q)
        )
        .slice(0, 3),
      warehouses: snap.warehouses
        .filter(
          (w) =>
            w.code.toLowerCase().includes(q) ||
            w.name.toLowerCase().includes(q) ||
            w.city.toLowerCase().includes(q)
        )
        .slice(0, 3),
      vendors: snap.vendors
        .filter(
          (v) =>
            v.name.toLowerCase().includes(q) || v.city.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchOpen, searchQuery]);

  const isNavActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white">
      <div
        className={cn(
          "flex h-14 items-center gap-2.5 px-4 shrink-0",
          collapsed && !isMobile ? "justify-center px-2" : "justify-between"
        )}
      >
        <Link
          href="/control-tower"
          className="flex items-center gap-2.5 min-w-0 focus:outline-none"
        >
          <img
            src="/branding/fleetx-mark.svg"
            alt="FleetX"
            className="size-7 shrink-0"
          />
          {(!collapsed || isMobile) && (
            <div className="flex flex-col leading-none min-w-0">
              <span className="font-heading text-[15px] font-semibold tracking-[-0.025em] text-[#17191C]">
                FleetX
              </span>
              <span className="text-[10.5px] text-[#737982] truncate mt-0.5">
                Control Tower
              </span>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1.5 text-[#737982] hover:bg-[#F2F4F7] cursor-pointer"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-2 flex flex-col gap-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="flex flex-col gap-0.5">
            {(!collapsed || isMobile) && (
              <p className="px-2.5 pb-1 font-heading text-[10.5px] font-medium text-[#9AA0A8]">
                {group.title}
              </p>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-heading transition-colors",
                    collapsed && !isMobile && "justify-center px-2 py-2",
                    active
                      ? "bg-[#EEF2F7] text-[#172B4D] font-medium"
                      : "text-[#58606B] hover:bg-[#F4F5F7] hover:text-[#17191C]"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      active ? "text-[#172B4D]" : "text-[#737982]"
                    )}
                    strokeWidth={1.75}
                  />
                  {(!collapsed || isMobile) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="px-2.5 pb-3 pt-2 flex flex-col gap-1 shrink-0 bg-white border-t border-[#F0F2F5]">
        <Link
          href="/settings"
          title={collapsed && !isMobile ? "Settings" : undefined}
          className={cn(
            "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-heading transition-colors",
            collapsed && !isMobile && "justify-center px-2 py-2",
            isNavActive("/settings")
              ? "bg-[#EEF2F7] text-[#172B4D] font-medium"
              : "text-[#58606B] hover:bg-[#F4F5F7] hover:text-[#17191C]"
          )}
        >
          <Settings
            className={cn(
              "size-4 shrink-0",
              isNavActive("/settings") ? "text-[#172B4D]" : "text-[#737982]"
            )}
            strokeWidth={1.75}
          />
          {(!collapsed || isMobile) && <span>Settings</span>}
        </Link>

        <div
          className={cn(
            "mt-1 flex items-center gap-2.5 rounded-md bg-[#F8F9FB] px-2.5 py-2",
            collapsed && !isMobile && "justify-center px-1.5"
          )}
        >
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#172B4D] text-[11px] font-heading font-medium text-white">
            RV
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-heading font-medium text-[#17191C] leading-tight">
                Raghav Venkat
              </p>
              <p className="truncate text-[10.5px] text-[#737982] leading-tight mt-0.5">
                {userRole} View
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen lg:h-screen lg:overflow-hidden w-full bg-[#F8F9FB]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[#172B4D] focus:px-3 focus:py-2 focus:text-[12.5px] focus:font-heading focus:text-white"
      >
        Skip to main content
      </a>
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-[#E9EBEF] bg-white relative h-screen transition-[width] duration-200 ease-out",
          collapsed ? "w-[68px]" : "w-[236px]"
        )}
      >
        {renderSidebarContent(false)}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3 top-16 z-20 flex size-6 items-center justify-center rounded-full border border-[#E9EBEF] bg-white text-[#737982] hover:text-[#17191C] transition-colors cursor-pointer"
        >
          <AnimatedIcon iconKey={collapsed ? "right" : "left"}>
            {collapsed ? (
              <ChevronRight className="size-3.5" strokeWidth={1.75} />
            ) : (
              <ChevronLeft className="size-3.5" strokeWidth={1.75} />
            )}
          </AnimatedIcon>
        </button>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#17191C]/35"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[256px] max-w-[82vw] border-r border-[#E9EBEF] bg-white shadow-lg">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:h-screen lg:overflow-hidden">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[#E9EBEF] bg-white/95 backdrop-blur-sm px-4 lg:px-6 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="inline-flex lg:hidden items-center justify-center rounded-md p-1.5 text-[#58606B] hover:bg-[#F2F4F7] cursor-pointer"
            >
              <AnimatedIcon iconKey={mobileOpen ? "close" : "menu"}>
                {mobileOpen ? (
                  <X className="size-5" strokeWidth={1.75} />
                ) : (
                  <Menu className="size-5" strokeWidth={1.75} />
                )}
              </AnimatedIcon>
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-[13px] min-w-0"
            >
              <Link
                href="/control-tower"
                className="text-[#737982] hover:text-[#17191C] hidden sm:inline whitespace-nowrap"
              >
                FleetX
              </Link>
              <span className="text-[#CBD1D9] hidden md:inline">/</span>
              <Link
                href="/organizations"
                className="hidden md:inline text-[#737982] hover:text-[#17191C] truncate max-w-[170px]"
              >
                {selectedOrg}
              </Link>
              {breadcrumbs.map((bc) => (
                <React.Fragment key={bc.href}>
                  <span className="text-[#CBD1D9] hidden sm:inline">/</span>
                  {bc.isLast ? (
                    <span className="font-heading font-medium text-[#17191C] truncate">
                      {bc.label}
                    </span>
                  ) : (
                    <Link
                      href={bc.href}
                      className="text-[#737982] hover:text-[#17191C] truncate"
                    >
                      {bc.label}
                    </Link>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Command Palette / Search */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-8 items-center gap-2 rounded-md border border-[#E9EBEF] bg-[#F8F9FB] px-2.5 text-[12.5px] text-[#737982] hover:border-[#D3D8E0] hover:text-[#17191C] transition-colors cursor-pointer"
            >
              <Search className="size-3.5 shrink-0" strokeWidth={1.75} />
              <span className="hidden md:inline whitespace-nowrap">
                Search vehicles, drivers, shipments...
              </span>
              <span className="hidden sm:inline md:hidden">Command</span>
              <span className="hidden xl:inline rounded border border-[#E1E5EB] bg-white px-1.5 py-0 text-[10.5px] text-[#737982]">
                Ctrl K
              </span>
            </button>

            {/* AI Copilot Trigger */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCopilotOpen(!copilotOpen)}
              className="h-8 px-2.5"
            >
              <Sparkles className="size-3.5 text-[#172B4D]" strokeWidth={1.75} />
              <span className="hidden sm:inline">Copilot</span>
            </Button>

            {/* Organization Switcher */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                aria-label={`Switch active organization: ${selectedOrg}`}
                onClick={() => setOrgOpen((v) => !v)}
                className="flex h-8 items-center gap-1.5 rounded-md border border-[#E9EBEF] bg-white px-2.5 text-[12.5px] font-heading text-[#17191C] hover:bg-[#F8F9FB] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Building2 className="size-3.5 text-[#737982] shrink-0" strokeWidth={1.75} />
                <span className="max-w-[165px] truncate">{selectedOrg}</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 text-[#737982] transition-transform duration-200",
                    orgOpen && "rotate-180"
                  )}
                  strokeWidth={1.75}
                />
              </button>
              <AnimatedDropdownPanel open={orgOpen} className="w-72 p-1.5">
                  <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-[#E9EBEF] mb-1">
                    <span className="font-heading text-[11px] font-medium text-[#737982]">
                      Simulated Organizations
                    </span>
                    <span className="text-[10.5px] text-[#9AA0A8]">Demo Mode</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto flex flex-col gap-0.5">
                    {organizations
                      .filter((o) => o.status === "Active")
                      .map((org) => {
                        const vCount = (vehiclesByOrg[org.id] ?? []).filter(
                          (v) => !v.archivedAt
                        ).length;
                        const sCount = (shipmentsByOrg[org.id] ?? []).filter(
                          (s) => !s.archivedAt
                        ).length;
                        const active = org.id === activeOrganizationId;
                        return (
                          <button
                            key={org.id}
                            type="button"
                            onClick={() => {
                              const res = switchOrganization(org.id);
                              setOrgOpen(false);
                              if (res.ok) {
                                toast.success(`Switched organization to ${org.name}`);
                              } else if (res.error) {
                                toast.error(res.error);
                              }
                            }}
                            className={cn(
                              "flex w-full flex-col gap-0.5 rounded-sm px-2.5 py-2 text-left text-[12.5px] cursor-pointer",
                              active
                                ? "bg-[#EEF2F7] text-[#172B4D]"
                                : "text-[#17191C] hover:bg-[#F4F5F7]"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-heading font-medium truncate">
                                {org.name}
                              </span>
                              <span className="text-[10.5px] text-[#737982] shrink-0">
                                {active ? "Active" : org.status}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#737982] truncate">
                              {org.city}, {org.state} · {vCount} vehicles · {sCount} shipments
                            </span>
                          </button>
                        );
                      })}
                  </div>
                  <div className="my-1 border-t border-[#E9EBEF]" />
                  <button
                    type="button"
                    onClick={() => {
                      setOrgOpen(false);
                      setCreateOrgOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-[12.5px] font-heading text-[#172B4D] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    Create organization
                  </button>
                  <Link
                    href="/organizations"
                    onClick={() => setOrgOpen(false)}
                    className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-[12.5px] text-[#58606B] hover:bg-[#F4F5F7]"
                  >
                    Manage organizations
                  </Link>
              </AnimatedDropdownPanel>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                aria-label={`Notifications, ${unreadCount} unread`}
                onClick={() => setNotifOpen((v) => !v)}
                className="relative flex size-8 items-center justify-center rounded-md border border-[#E9EBEF] bg-white text-[#58606B] hover:bg-[#F8F9FB] hover:text-[#17191C] transition-colors cursor-pointer"
              >
                <AnimatedIcon iconKey={unreadCount > 0 ? "active" : "idle"}>
                  {unreadCount > 0 ? (
                    <BellRing className="size-4 text-[#172B4D]" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Bell className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </AnimatedIcon>
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#172B4D] px-1 text-[10px] font-heading font-medium text-white tabular-nums"
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatedDropdownPanel open={notifOpen} className="w-[340px] max-w-[calc(100vw-2rem)] rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#E9EBEF]">
                    <p className="font-heading text-[13px] font-semibold text-[#17191C]">
                      Notifications ({unreadCount} unread)
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        markAllNotificationsRead();
                        toast.success("All notifications marked as read");
                      }}
                      className="text-[11.5px] font-heading text-[#172B4D] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.slice(0, 7).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                          router.push(n.href);
                        }}
                        className={cn(
                          "flex w-full flex-col gap-0.5 px-4 py-2.5 text-left transition-colors hover:bg-[#F8F9FB] cursor-pointer",
                          !n.read && "bg-[#F4F7FB]"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[12.5px] font-heading font-medium text-[#17191C]">
                            {n.title}
                          </span>
                          {!n.read && (
                            <span className="text-[10.5px] font-medium text-[#172B4D] shrink-0">
                              New
                            </span>
                          )}
                        </div>
                        <span className="text-[12px] text-[#737982] line-clamp-2">
                          {n.description}
                        </span>
                        <span className="text-[11px] text-[#9AA0A8] mt-0.5 tabular-nums">
                          {formatDateTime(n.timestampIso)}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-[#E9EBEF] px-4 py-2 text-center">
                    <Link
                      href="/notifications"
                      className="text-[12px] font-heading font-medium text-[#172B4D] hover:underline"
                    >
                      Open Notification & Alert Center
                    </Link>
                  </div>
              </AnimatedDropdownPanel>
            </div>

            {/* Profile & Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex h-8 items-center gap-2 rounded-md border border-[#E9EBEF] bg-white pl-1.5 pr-2.5 text-[12.5px] hover:bg-[#F8F9FB] transition-colors cursor-pointer"
              >
                <span className="sr-only">User profile menu: </span>
                <span
                  aria-hidden="true"
                  className="flex size-5 items-center justify-center rounded-full bg-[#172B4D] text-[10px] font-heading font-medium text-white"
                >
                  RV
                </span>
                <span className="hidden sm:inline font-heading font-medium text-[#17191C]">
                  {userRole}
                </span>
              </button>
              <AnimatedDropdownPanel open={profileOpen} className="w-64 p-1.5">
                  <div className="px-2.5 py-2 border-b border-[#E9EBEF] mb-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-heading text-[12.5px] font-medium text-[#17191C]">
                        Raghav Venkat
                      </p>
                      <span className="rounded bg-[#F4F5F7] px-1.5 py-0.5 text-[10px] text-[#58606B]">
                        Simulated Role
                      </span>
                    </div>
                    <p className="text-[11px] text-[#737982] truncate mt-0.5">
                      {selectedOrg}
                    </p>
                  </div>
                  <div className="px-2 py-1">
                    <p className="text-[10.5px] font-heading text-[#9AA0A8] mb-1">
                      Demo Access Role
                    </p>
                    <div className="flex flex-wrap gap-1 max-h-36 overflow-y-auto">
                      {ROLES.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            setUserRole(r);
                            toast.success(`Switched simulated role to ${r}`);
                          }}
                          className={cn(
                            "rounded px-2 py-0.5 text-[11px] font-heading cursor-pointer",
                            userRole === r
                              ? "bg-[#172B4D] text-white"
                              : "bg-[#F4F5F7] text-[#58606B] hover:text-[#17191C]"
                          )}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="my-1 border-t border-[#E9EBEF]" />
                  <Link
                    href="/organizations"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-[12.5px] text-[#17191C] hover:bg-[#F4F5F7]"
                  >
                    <Building2 className="size-3.5 text-[#737982]" strokeWidth={1.75} />
                    Organizations &amp; Members
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-[12.5px] text-[#17191C] hover:bg-[#F4F5F7]"
                  >
                    <Settings className="size-3.5 text-[#737982]" strokeWidth={1.75} />
                    Settings &amp; Governance
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setResetConfirmOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-[12.5px] text-[#8F2424] hover:bg-[#FBF2F2] cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" strokeWidth={1.75} />
                    Reset Demo Data
                  </button>
              </AnimatedDropdownPanel>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 lg:overflow-y-auto px-4 py-5 lg:px-6 lg:py-6 focus:outline-none">
          {children}
        </main>
      </div>

      {/* Global Command Palette (Ctrl + K) */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden gap-0">
          <DialogHeader className="px-4 pt-4 pb-3 mb-0 border-b border-[#E9EBEF]">
            <DialogTitle className="sr-only">FleetX Command Palette</DialogTitle>
            <div className="flex items-center gap-2.5 pr-6">
              <Search className="size-4 text-[#737982] shrink-0" strokeWidth={1.75} />
              <ClearableInput
                autoFocus
                value={searchQuery}
                onValueChange={setSearchQuery}
                placeholder="Search vehicles, drivers, shipments, routes, warehouses, incidents, or jump to module..."
                className="border-0 px-0 focus-visible:ring-0 h-8 text-[14px]"
              />
            </div>
          </DialogHeader>
          <div className="max-h-[460px] overflow-y-auto p-3 flex flex-col gap-4">
            {!searchQuery.trim() && recentlyViewed.length > 0 && (
              <div>
                <p className="px-2 pb-1 font-heading text-[11px] font-medium text-[#9AA0A8]">
                  Recently Viewed
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {recentlyViewed.slice(0, 4).map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(item.href);
                      }}
                      className="flex items-center justify-between rounded-md bg-[#F8F9FB] px-2.5 py-2 text-left text-[12.5px] hover:bg-[#EEF2F7] cursor-pointer"
                    >
                      <span className="font-heading font-medium text-[#172B4D]">{item.label}</span>
                      <span className="text-[11px] text-[#737982]">{item.subtitle}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.pages.length > 0 && (
              <div>
                <p className="px-2 pb-1 font-heading text-[11px] font-medium text-[#9AA0A8]">
                  Quick Navigation
                </p>
                {searchResults.pages.map((p) => (
                  <button
                    key={p.href}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(p.href);
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    <span className="font-heading font-medium text-[#17191C]">{p.label}</span>
                    <span className="text-[11.5px] text-[#9AA0A8]">{p.href}</span>
                  </button>
                ))}
              </div>
            )}

            {searchResults.vehicles.length > 0 && (
              <div>
                <p className="px-2 pb-1 font-heading text-[11px] font-medium text-[#9AA0A8]">
                  Vehicles
                </p>
                {searchResults.vehicles.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(`/vehicles/${v.id}`);
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Truck className="size-3.5 text-[#737982] shrink-0" strokeWidth={1.75} />
                      <span className="font-heading font-medium text-[#17191C]">
                        {v.registrationNumber}
                      </span>
                      <span className="text-[#737982] truncate">
                        {v.manufacturer} {v.model}
                      </span>
                    </span>
                    <span className="text-[11.5px] text-[#737982] shrink-0">{v.status}</span>
                  </button>
                ))}
              </div>
            )}

            {searchResults.drivers.length > 0 && (
              <div>
                <p className="px-2 pb-1 font-heading text-[11px] font-medium text-[#9AA0A8]">
                  Drivers
                </p>
                {searchResults.drivers.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(`/drivers/${d.id}`);
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Users className="size-3.5 text-[#737982] shrink-0" strokeWidth={1.75} />
                      <span className="font-heading font-medium text-[#17191C]">{d.name}</span>
                      <span className="text-[#737982]">{d.baseCity}</span>
                    </span>
                    <span className="text-[11.5px] text-[#737982]">{d.id}</span>
                  </button>
                ))}
              </div>
            )}

            {searchResults.shipments.length > 0 && (
              <div>
                <p className="px-2 pb-1 font-heading text-[11px] font-medium text-[#9AA0A8]">
                  Shipments
                </p>
                {searchResults.shipments.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(`/shipments/${s.id}`);
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Package className="size-3.5 text-[#737982] shrink-0" strokeWidth={1.75} />
                      <span className="font-heading font-medium text-[#17191C]">{s.id}</span>
                      <span className="text-[#737982] truncate">
                        {s.origin} to {s.destination}
                      </span>
                    </span>
                    <span className="text-[11.5px] text-[#737982] shrink-0">{s.status}</span>
                  </button>
                ))}
              </div>
            )}

            {(searchResults.incidents.length > 0 || searchResults.warehouses.length > 0 || searchResults.vendors.length > 0) && (
              <div>
                <p className="px-2 pb-1 font-heading text-[11px] font-medium text-[#9AA0A8]">
                  Operations, Hubs & Vendors
                </p>
                {searchResults.incidents.map((inc) => (
                  <button
                    key={inc.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push("/incidents");
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    <span className="truncate font-medium text-[#17191C]">{inc.id}: {inc.title}</span>
                    <span className="text-[11.5px] text-[#737982] shrink-0">{inc.severity}</span>
                  </button>
                ))}
                {searchResults.warehouses.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push("/warehouses");
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    <span className="truncate font-medium text-[#17191C]">{w.name}</span>
                    <span className="text-[11.5px] text-[#737982] shrink-0">{w.code}</span>
                  </button>
                ))}
                {searchResults.vendors.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push("/vendors");
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    <span className="truncate font-medium text-[#17191C]">{v.name}</span>
                    <span className="text-[11.5px] text-[#737982] shrink-0">{v.category}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="border-t border-[#E9EBEF] bg-[#F8F9FB] px-4 py-2 flex items-center justify-between text-[11px] text-[#737982]">
            <span>Ctrl+K Search · Ctrl+/ AI Copilot · Esc Close</span>
            <span>Role: {userRole}</span>
          </div>
        </DialogContent>
      </Dialog>

      <GlobalCopilotDrawer
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
      />

      <GooeyActionMenu />

      <OrganizationFormDialog
        open={createOrgOpen}
        onOpenChange={setCreateOrgOpen}
        onSubmit={(input, opts) => createOrganization(input, opts)}
        onSuccess={(org) => {
          switchOrganization(org.id);
          toast.success(`Created and switched to ${org.name}`);
        }}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset all demo data?"
        description="This restores FleetX Demo Logistics (100 vehicles, 500 shipments), Chennai Express Logistics (25 vehicles, 80 shipments), Southern Cargo Solutions (40 vehicles, 120 shipments), and clears custom browser edits."
        confirmLabel="Reset Demo Data"
        destructive
        onConfirm={() => {
          resetDemoData();
          toast.success("Demo datasets restored across all predefined organizations");
        }}
      />
    </div>
  );
}
