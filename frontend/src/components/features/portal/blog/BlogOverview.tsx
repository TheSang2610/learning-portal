import { Newspaper } from "lucide-react";

import { BLOG } from "@/src/constants/portal/blog-page";
import type { BlogPost, Topic } from "@/src/services/post";

import BlogPostCard from "./BlogPostCard";
import BlogPromoCarousel from "./BlogPromoCarousel";
import BlogScroller from "./BlogScroller";
import BlogTopicSection from "./BlogTopicSection";
import styles from "./BlogOverview.module.scss";

interface BlogOverviewProps {
  popular: BlogPost[];
  sections: { topic: Topic; posts: BlogPost[] }[];
}

/**
 * Cot giua khi KHONG loc: doc nhieu nhat -> dai banner -> tung chu de co bai.
 * Chua co bai nao thi hien mot o trang thai trong (banner van giu - do la loi
 * dan sang cac khu khac, khong phu thuoc bai viet).
 */
export default function BlogOverview({ popular, sections }: BlogOverviewProps) {
  const O = BLOG.overview;

  if (popular.length === 0 && sections.length === 0) {
    return (
      <div className={styles.overview}>
        <div className={styles.empty}>
          <Newspaper
            size={32}
            strokeWidth={1.75}
            aria-hidden
            className={styles.emptyIcon}
          />
          <p className={styles.emptyTitle}>{O.emptyTitle}</p>
          <p className={styles.emptyText}>{O.emptyText}</p>
        </div>
        <BlogPromoCarousel />
      </div>
    );
  }

  return (
    <div className={styles.overview}>
      {popular.length > 0 && (
        <section aria-labelledby="blog-popular-heading">
          <BlogScroller
            heading={
              <h2 id="blog-popular-heading" className={styles.sectionTitle}>
                {O.popularTitle}
              </h2>
            }
            prevLabel={O.popularPrev}
            nextLabel={O.popularNext}
          >
            {popular.map((p) => (
              <BlogPostCard key={p._id} post={p} />
            ))}
          </BlogScroller>
        </section>
      )}

      <BlogPromoCarousel />

      {sections.map((s) => (
        <BlogTopicSection key={s.topic.slug} topic={s.topic} posts={s.posts} />
      ))}
    </div>
  );
}
