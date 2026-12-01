import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { BLOG } from "@/src/constants/portal/blog-page";
import type { BlogPost, Topic } from "@/src/services/post";

import BlogPostCard from "./BlogPostCard";
import { buildBlogPath } from "./data";
import styles from "./BlogOverview.module.scss";

/** Mot chu de o trang tong quan: tieu de + "Xem tat ca" + luoi vai bai moi nhat. */
export default function BlogTopicSection({
  topic,
  posts,
}: {
  topic: Topic;
  posts: BlogPost[];
}) {
  const headingId = `blog-topic-${topic.slug}`;

  return (
    <section aria-labelledby={headingId}>
      <div className={styles.sectionHead}>
        <h2 id={headingId} className={styles.sectionTitle}>
          {topic.name}
        </h2>
        <Link href={buildBlogPath({ topic: topic.slug })} className={styles.viewAll}>
          {BLOG.overview.viewAll}
          <ArrowRight size={15} aria-hidden className={styles.viewAllArrow} />
        </Link>
      </div>

      <ul className={styles.topicGrid}>
        {posts.map((p) => (
          <li key={p._id} className={styles.topicItem}>
            <BlogPostCard post={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}
