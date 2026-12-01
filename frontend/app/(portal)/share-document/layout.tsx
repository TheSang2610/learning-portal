import type { ReactNode } from "react";

/**
 * Moi trang /share-document dung mau thuong hieu Learning Document (bien
 * --brand trong globals.css). display: contents - the boc khong tao hop,
 * khong doi bo cuc cua trang.
 */
export default function ShareDocumentLayout({ children }: { children: ReactNode }) {
  return (
    <div data-brand="document" style={{ display: "contents" }}>
      {children}
    </div>
  );
}
