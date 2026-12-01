import Link from "next/link";

import { BLOG } from "@/src/constants/portal/blog-page";
import type { Topic } from "@/src/services/post";

import { buildBlogPath } from "./data";
import styles from "./BlogSidebar.module.scss";

interface BlogCategoryNavProps {
  topics: Topic[];
  /** Chu de / the dang loc (chuoi rong = khong loc). */
  topic: string;
  tag: string;
}

/**
 * Dau cot trai: "Tat ca bai viet" + cac chu de kem so bai. Tren man hinh hep
 * (duoi 1024px) thanh dai chip cuon ngang nam tren cung - xem
 * BlogSidebar.module.scss.
 */
export default function BlogCategoryNav({ topics, topic, tag }: BlogCategoryNavProps) {
  const N = BLOG.nav;
  const total = topics.reduce((sum, t) => sum + t.count, 0);

  const items = [
    {
      key: "all",
      href: BLOG.listHref,
      label: N.all,
      // Backend hong thi khong co chu de nao -> khong biet tong, an so di
      // chu dung ghi "0" de nguoi doc tuong trang chua co bai.
      count: topics.length > 0 ? total : null,
      active: !topic && !tag,
    },
    ...topics.map((t) => ({
      key: t.slug,
      href: buildBlogPath({ topic: t.slug }),
      label: t.name,
      count: t.count,
      active: t.slug === topic,
    })),
  ];

  return (
    <nav aria-labelledby="blog-nav-heading">
      <h2 id="blog-nav-heading" className={styles.navHeading}>
        {N.heading}
      </h2>
      <ul className={styles.navList}>
        {items.map((item) => (
          <li key={item.key} className={styles.navEntry}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`${styles.navItem} ${item.active ? styles.navItemActive : ""}`}
            >
              <span className={styles.navLabel}>{item.label}</span>
              {item.count !== null && (
                <span className={styles.navCount}>{item.count}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
