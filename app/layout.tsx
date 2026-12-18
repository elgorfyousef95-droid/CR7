import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./lelo-v2.css";

export const metadata: Metadata = {
  title: "LELO CHAT — تواصل بلا حدود",
  description: "LELO CHAT — رسائلك، لحظاتك، وأصدقاؤك في مكان واحد.",
  applicationName: "LELO CHAT",
  manifest: "/manifest.json",
  icons: { icon: [{ url: "/icons/icon-192.svg", sizes: "192x192", type: "image/svg+xml" }, { url: "/icons/icon-512.svg", sizes: "512x512", type: "image/svg+xml" }], apple: "/icons/icon-192.svg" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "LELO" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#080d18",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
