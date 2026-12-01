import Link from "next/link";

import { BLOG } from "@/src/constants/portal/blog-page";
import type { TagCount } from "@/src/services/post";

import { buildBlogPath } from "./data";
import styles from "./BlogList.module.scss";

interface BlogTagBarProps {
  tags: TagCount[];
  /** The dang loc, de to mau chip tuong ung. */
  tag: string;
}

/**
 * "Chu de noi bat": mot hang chip the ngay duoi tieu de trang, tu xuong dong.
 * Hien o ca trang tong quan lan trang dang loc. Chua co the nao thi an han.
 */
export default function BlogTagBar({ tags, tag }: BlogTagBarProps) {
  if (tags.length === 0) return null;

  return (
    <nav aria-labelledby="blog-tags-label" className={styles.tagBar}>
      <span id="blog-tags-label" className={styles.tagLabel}>
        {BLOG.tags.label}
      </span>
      <ul className={styles.tagList}>
        {tags.map((t) => {
          const active = t.tag === tag;
          return (
            <li key={t.tag}>
              <Link
                href={buildBlogPath({ tag: t.tag })}
                aria-current={active ? "page" : undefined}
                className={`${styles.tag} ${active ? styles.tagActive : ""}`}
              >
                {BLOG.list.tagTitle(t.tag)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
