"use client";

import * as React from "react";
import Link from "next/link";
import { fleetLogger } from "@/lib/observability/logger";
import { Button } from "@/components/ui/button";

export default function AppSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    fleetLogger.log("error", "AppErrorBoundary", error.message, {
      errorCode: error.digest ?? "RENDER_ERROR",
    });
  }, [error]);

  return (
    <div className="mx-auto max-w-lg rounded-lg border border-[#E9EBEF] bg-white p-6 mt-10">
      <h1 className="font-heading text-[18px] font-semibold text-[#17191C]">
        Unable to render this operational view
      </h1>
      <p className="mt-1.5 text-[13px] text-[#737982]">
        An unexpected client exception occurred. You can retry loading this route or return to Control Tower.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={reset}>
          Retry view
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link href="/control-tower">Go to Control Tower</Link>
        </Button>
      </div>
    </div>
  );
}
