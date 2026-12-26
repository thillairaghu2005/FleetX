"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ClipboardCheck,
  Home,
  Navigation,
  Package,
  RefreshCw,
  Route,
  Truck,
  User,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useDriverPwaStore } from "@/stores/driver-pwa-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const DRIVER_NAV = [
  { label: "Home", href: "/driver/dashboard", icon: Home },
  { label: "Trips", href: "/driver/my-trips", icon: Route },
  { label: "Shipments", href: "/driver/shipments", icon: Package },
  { label: "POD", href: "/driver/proof-of-delivery", icon: ClipboardCheck },
  { label: "Profile", href: "/driver/profile", icon: User },
];

const SECONDARY_LINKS = [
  { label: "Vehicle", href: "/driver/my-vehicle", icon: Truck },
  { label: "Navigate", href: "/driver/navigation", icon: Navigation },
  { label: "Incidents", href: "/driver/incidents", icon: AlertTriangle },
];

export function DriverShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrate = useDriverPwaStore((s) => s.hydrate);
  const browserOnline = useDriverPwaStore((s) => s.browserOnline);
  const simulatedOffline = useDriverPwaStore((s) => s.simulatedOffline);
  const setBrowserOnline = useDriverPwaStore((s) => s.setBrowserOnline);
  const toggleSimulatedOffline = useDriverPwaStore((s) => s.toggleSimulatedOffline);
  const queue = useDriverPwaStore((s) => s.queue);
  const syncQueue = useDriverPwaStore((s) => s.syncQueue);

  React.useEffect(() => {
    hydrate();
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [hydrate, setBrowserOnline]);

  const isOnline = browserOnline && !simulatedOffline;
  const queuedCount = queue.filter((q) => q.status === "queued" || q.status === "failed").length;

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex flex-col">
      {/* Top Mobile-First Header */}
      <header className="sticky top-0 z-30 border-b border-[#E9EBEF] bg-white px-4 py-2.5">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <Link href="/driver/dashboard" className="flex items-center gap-2 min-w-0">
            <img src="/branding/fleetx-mark.svg" alt="FleetX" className="size-6 shrink-0" />
            <div className="min-w-0">
              <span className="font-heading text-[14px] font-semibold text-[#17191C]">
                FleetX Driver
              </span>
              <span className="ml-1.5 text-[11px] text-[#737982] hidden sm:inline">PWA</span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleSimulatedOffline}
              aria-label="Toggle simulated offline mode"
              className="inline-flex items-center gap-1 rounded-md border border-[#E9EBEF] bg-[#F8F9FB] px-2 py-1 text-[11.5px] font-heading cursor-pointer"
            >
              {isOnline ? (
                <>
                  <Wifi className="size-3.5 text-[#1D5C43]" strokeWidth={1.75} />
                  <span className="text-[#1D5C43]">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="size-3.5 text-[#85520A]" strokeWidth={1.75} />
                  <span className="text-[#85520A]">Offline</span>
                </>
              )}
            </button>

            {queuedCount > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2 text-[11px]"
                onClick={async () => {
                  if (!isOnline) {
                    toast.info("Device is offline — mutations remain safely queued.");
                    return;
                  }
                  const res = await syncQueue();
                  toast.success(`Synced ${res.synced} queued update(s)`);
                }}
              >
                <RefreshCw className="size-3" strokeWidth={1.75} />
                Sync ({queuedCount})
              </Button>
            )}

            <Link
              href="/control-tower"
              className="rounded-md border border-[#E9EBEF] bg-white px-2 py-1 text-[11.5px] font-heading text-[#172B4D] hover:bg-[#F8F9FB]"
            >
              Ops View
            </Link>
          </div>
        </div>

        {/* Secondary quick links */}
        <div className="mx-auto mt-2 flex max-w-2xl items-center gap-1.5 overflow-x-auto pb-0.5">
          {SECONDARY_LINKS.map((lnk) => {
            const Icon = lnk.icon;
            const active = pathname === lnk.href;
            return (
              <Link
                key={lnk.href}
                href={lnk.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-heading whitespace-nowrap",
                  active
                    ? "border-[#172B4D] bg-[#172B4D] text-white"
                    : "border-[#E9EBEF] bg-[#F8F9FB] text-[#58606B]"
                )}
              >
                <Icon className="size-3.5" strokeWidth={1.75} />
                {lnk.label}
              </Link>
            );
          })}
          <Badge tone="muted" className="ml-auto shrink-0">
            Simulated Driver Feed
          </Badge>
        </div>
      </header>

      {/* Main Mobile Workspace */}
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-4 pb-24">
        {children}
      </main>

      {/* Fixed Bottom Tab Bar (5 primary touch targets >=44px) */}
      <nav
        aria-label="Driver mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-[#E9EBEF] bg-white"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          {DRIVER_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-heading transition-colors",
                  active ? "text-[#172B4D] font-semibold" : "text-[#737982]"
                )}
              >
                <Icon className="size-4" strokeWidth={1.75} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
