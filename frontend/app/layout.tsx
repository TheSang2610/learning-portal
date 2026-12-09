import "./globals.css";

import type { Metadata } from "next";

import ProfilePrefetchScript from "@/src/components/common/ProfilePrefetchScript";

import styles from "./layout.module.scss";

// Root layout DUY NHAT cua ca app: chi dung <html>/<body> va nap CSS chung.
//
// Truoc day moi khu (admin, instructor, portal) tu dung <html> rieng trong
// mot nhom route (admin)/(instructor)/(portal), nen cay thu muc thanh
// app/(admin)/admin/... Gio admin va instructor nam thang o app/admin,
// app/instructor; chi portal con nhom (portal) vi no can header/footer rieng
// ma khong them doan nao vao URL.
//
// Phan rieng tung khu (khung, font, hoi "toi la ai") nam trong layout.tsx cua
// khu do.
// Tieu de mac dinh cho moi trang khong tu khai bao (admin, gio hang, ho so...).
// Truoc day cac trang do khong co <title> nao, tab trinh duyet chi hien URL.
export const metadata: Metadata = { title: "Learning Platform" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <ProfilePrefetchScript />
      </head>
      <body className={styles.box}>{children}</body>
    </html>
  );
}
