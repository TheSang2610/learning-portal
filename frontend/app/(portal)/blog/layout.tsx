import type { ReactNode } from "react";

/**
 * Moi trang /blog dung mau thuong hieu Learning Guide (bien --brand trong
 * globals.css). display: contents - the boc khong tao hop, khong doi bo cuc
 * cua trang.
 */
export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <div data-brand="guide" style={{ display: "contents" }}>
      {children}
    </div>
  );
}
