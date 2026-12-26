import type { Metadata } from "next";
import { Geist, Inter_Tight } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-geist",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter-tight",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "FleetX — Fleet & Logistics Management System",
    template: "%s | FleetX",
  },
  description:
    "Enterprise fleet monitoring, simulated live vehicle tracking, shipment orchestration, route planning, fuel analytics, and maintenance management.",
  applicationName: "FleetX",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${interTight.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#F8F9FB] text-[#17191C] antialiased">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#FFFFFF",
              border: "1px solid #E9EBEF",
              color: "#17191C",
              fontFamily: "var(--font-inter-tight), sans-serif",
              fontSize: "13px",
              boxShadow: "0 4px 14px rgba(23, 25, 28, 0.08)",
            },
          }}
        />
      </body>
    </html>
  );
}
