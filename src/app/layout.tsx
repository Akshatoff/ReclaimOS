import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { LangProvider } from "@/lib/i18n";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "ReclaimOS — AI operating system for scrap dealers",
  description:
    "Snap a photo of scrap, grade and price it with AI, log it to a digital ledger, and match lots with verified recycling buyers.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F172A",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <LangProvider>
          <StoreProvider>
            <AppShell>{children}</AppShell>
          </StoreProvider>
        </LangProvider>
      </body>
    </html>
  );
}
