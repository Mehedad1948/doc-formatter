import type { Metadata, Viewport } from "next";
import "./fonts/vazirmatn.css";
import "./globals.css";

const title = "tableForm | تبدیل جدول‌های Word به HTML";
const description = "جدول‌های فارسی اسناد Word را با حفظ ساختار و سلول‌های ادغام‌شده به HTML سازگار تبدیل کنید. خصوصی، رایگان و قابل استفاده آفلاین.";
const deploymentHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (deploymentHost ? `https://${deploymentHost}` : "http://localhost:3000");
const socialImage = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "tableForm — تبدیل گر اسناد",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "tableForm",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "tableForm",
    locale: "fa_IR",
    title,
    description,
    images: [socialImage],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [{ url: socialImage.url, alt: socialImage.alt }],
  },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "tableForm" },
};
export const viewport: Viewport = { themeColor: "#16745c", width: "device-width", initialScale: 1 };

const themeScript = `(() => {
  let theme;
  try { theme = localStorage.getItem('tableform-theme'); } catch {}
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head>
      <body>{children}</body>
    </html>
  );
}
