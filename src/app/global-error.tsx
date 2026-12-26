"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6 text-[#17191C]">
        <div className="max-w-md rounded-lg border border-[#E9EBEF] bg-white p-6">
          <h1 className="text-[18px] font-semibold">FleetX Application Error</h1>
          <p className="mt-1.5 text-[13px] text-[#737982]">
            A critical rendering error occurred. Reload or reset the application shell.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-4 rounded-md bg-[#172B4D] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
          >
            Reload FleetX
          </button>
        </div>
      </body>
    </html>
  );
}
