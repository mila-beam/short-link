import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rút Gọn Link — Quản lý liên kết cá nhân",
  description:
    "Ứng dụng rút gọn link cá nhân chạy local và sẵn sàng đưa lên Vercel miễn phí.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FAF9F6] text-[#1C1917]">{children}</body>
    </html>
  );
}
