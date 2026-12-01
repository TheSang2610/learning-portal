import type { ReactNode } from "react";

import styles from "./BlogList.module.scss";

interface BlogShellProps {
  /** Phan tren cot trai: danh muc bai viet (BlogCategoryNav). */
  nav: ReactNode;
  /** Phan duoi cot trai: bai moi nhat, banner, chia se (BlogSidebar). */
  sidebar: ReactNode;
  /** Cot noi dung: tieu de + tong quan hoac danh sach bai. */
  children: ReactNode;
}

/**
 * Khung trang /blog: cot trai | noi dung tren may tinh. Duoi 1024px danh muc
 * thanh dai chip tren cung va phan duoi cot trai xuong sau noi dung - thu tu
 * trong HTML (nav, noi dung, sidebar) cung la thu tu doc tren dien thoai.
 */
export default function BlogShell({ nav, sidebar, children }: BlogShellProps) {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.layout}>
          <div className={styles.navCol}>{nav}</div>
          <div className={styles.main}>{children}</div>
          <div className={styles.sideCol}>{sidebar}</div>
        </div>
      </div>
    </div>
  );
}
