import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";

export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] text-[13px] text-[#737982]">
          Loading FleetX workspace...
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
