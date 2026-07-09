import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { getActiveTenant } from "@/lib/tenants";
import "./globals.css";

const tenant = getActiveTenant();

export const metadata: Metadata = {
  title: `${tenant.business.name} — ${tenant.business.tagline}`,
  description: tenant.business.tagline,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Theme is injected per-tenant here — the same layout renders any tradie's
  // brand colours purely from config.
  const themeVars = {
    "--brand": tenant.theme.brand,
    "--brand-dark": tenant.theme.brandDark,
    "--accent": tenant.theme.accent,
  } as CSSProperties;

  return (
    <html lang="en-AU">
      <body style={themeVars}>{children}</body>
    </html>
  );
}
