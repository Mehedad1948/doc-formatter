import type { Metadata, Viewport } from "next";
import "./fonts/vazirmatn.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "tableForm — قالب‌بندی اسناد",
  description: "تبدیل جدول‌های Word به HTML سازگار، با پردازش محلی و آفلاین.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "tableForm" },
};
export const viewport: Viewport = { themeColor: "#16745c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}


