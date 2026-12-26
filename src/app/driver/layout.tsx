import { Suspense } from "react";
import { DriverShell } from "@/components/driver/driver-shell";

export default function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] text-[13px] text-[#737982]">
          Loading Driver Companion...
        </div>
      }
    >
      <DriverShell>{children}</DriverShell>
    </Suspense>
  );
}
