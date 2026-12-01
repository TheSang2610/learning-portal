import Link from "next/link";
import { ArrowRight, PenLine } from "lucide-react";

import SafeImage from "@/src/components/ui/SafeImage";
import { BLOG } from "@/src/constants/portal/blog-page";
import { relativeTime } from "@/src/lib/post-time";
import type { BlogPost } from "@/src/services/post";

import list from "./BlogList.module.scss";
import promo from "./BlogPromo.module.scss";
import styles from "./BlogSidebar.module.scss";

/**
 * Phan duoi cot trai: bai moi nhat, banner doc, loi moi chia se tai lieu.
 *
 * Tach khoi BlogCategoryNav (phan tren cot trai) vi duoi 1024px hai phan tach
 * ra: danh muc len dau trang thanh dai chip, con phan nay xuong duoi noi dung
 * - xem .layout trong BlogList.module.scss.
 */
export default function BlogSidebar({ latest }: { latest: BlogPost[] }) {
  const S = BLOG.sidebar;

  return (
    <div className={styles.sidebar}>
      {latest.length > 0 && (
        <section aria-labelledby="blog-latest-heading">
          <h2 id="blog-latest-heading" className={styles.blockTitle}>
            {S.latestHeading}
          </h2>
          <ul className={styles.latest}>
            {latest.map((p) => (
              <li key={p._id}>
                <Link href={BLOG.postHref(p.slug)} className={styles.latestItem}>
                  <span className={styles.latestThumb}>
                    <PenLine size={18} strokeWidth={1.75} aria-hidden />
                    {p.thumbnail && (
                      <SafeImage
                        src={p.thumbnail}
                        alt=""
                        fill
                        sizes="72px"
                        className={styles.latestImage}
                        hideOnError
                      />
                    )}
                  </span>
                  <span className={styles.latestBody}>
                    <span className={styles.latestTitle}>{p.title}</span>
                    <time dateTime={p.createdAt} className={styles.latestDate}>
                      {relativeTime(p.createdAt)}
                    </time>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={promo.vertical}>
        <span className={promo.eyebrow}>{S.banner.eyebrow}</span>
        <p className={promo.title}>{S.banner.title}</p>
        <p className={promo.text}>{S.banner.text}</p>
        <Link href={S.banner.href} className={promo.cta}>
          {S.banner.cta}
          <ArrowRight size={16} aria-hidden />
        </Link>
      </div>

      <div className={list.card3}>
        <p className={list.text2}>{S.shareTitle}</p>
        <p className={list.text3}>{S.shareText}</p>
        <Link href={BLOG.shareDocumentHref} className={list.box5}>
          {S.shareCta}
        </Link>
      </div>
    </div>
  );
}
