import Link from "next/link";
import { PenLine } from "lucide-react";

import SafeImage from "@/src/components/ui/SafeImage";
import { BLOG } from "@/src/constants/portal/blog-page";
import { readingMinutes, relativeTime } from "@/src/lib/post-time";
import type { BlogPost } from "@/src/services/post";

import styles from "./BlogOverview.module.scss";

/**
 * The bai doc: anh 16:9, tieu de toi da hai dong, tac gia, ngay + thoi gian
 * doc. Dung chung cho dai "Doc nhieu nhat" va luoi bai cua tung chu de.
 *
 * Ca the la MOT lien ket (tieu de nam trong) - anh chi trang tri nen alt rong,
 * neu khong trinh doc man hinh doc ten bai hai lan.
 */
export default function BlogPostCard({ post }: { post: BlogPost }) {
  const L = BLOG.list;

  return (
    <article className={styles.card}>
      <Link href={BLOG.postHref(post.slug)} className={styles.cardLink}>
        {/* Nen chuyen mau + bieu tuong luon nam duoi: bai khong co anh, hoac
            link anh chet (SafeImage hideOnError an anh di), van ra mot o
            mau gon gang thay vi khung trong. */}
        <div className={styles.cardMedia}>
          <PenLine size={28} strokeWidth={1.75} aria-hidden />
          {post.thumbnail && (
            <SafeImage
              src={post.thumbnail}
              alt=""
              fill
              sizes={BLOG.overview.cardImageSizes}
              className={styles.cardImage}
              hideOnError
            />
          )}
        </div>

        <div className={styles.cardBody}>
          <h3 className={styles.cardTitle}>{post.title}</h3>
          <p className={styles.cardAuthor}>{post.author?.name || L.anonymous}</p>
          <p className={styles.cardMeta}>
            <time dateTime={post.createdAt}>{relativeTime(post.createdAt)}</time>
            <span aria-hidden>&middot;</span>
            <span>{L.readMinutes(readingMinutes(post.excerpt))}</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
