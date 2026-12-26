import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6">
      <div className="max-w-md rounded-lg border border-[#E9EBEF] bg-white p-6 text-center">
        <p className="font-heading text-[12px] font-medium text-[#737982]">404 — Route Not Found</p>
        <h1 className="mt-1 font-heading text-[20px] font-semibold text-[#17191C]">
          Page does not exist
        </h1>
        <p className="mt-1.5 text-[13px] text-[#737982]">
          The requested FleetX module or record ID could not be located.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link
            href="/control-tower"
            className="rounded-md bg-[#172B4D] px-4 py-2 font-heading text-[13px] font-medium text-white hover:bg-[#10203A]"
          >
            Return to Control Tower
          </Link>
        </div>
      </div>
    </main>
  );
}
