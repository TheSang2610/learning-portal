import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import CourseCard from "@/src/components/common/CourseCard";
import type { Course, SuggestedCourse } from "@/src/services/course";

import styles from "./CourseSuggestions.module.scss";

interface CourseRowProps {
  title: string;
  courses: (Course | SuggestedCourse)[];
  /** Link "Xem tat ca" canh tieu de. */
  viewAll?: { href: string; label: string };
  /** Dang tai: ve khung xuong thay cho the. */
  loading?: boolean;
  loadingLabel?: string;
  skeletonCount?: number;
  /**
   * false = khong tu dat khung (max-w-7xl + padding) - dung khi hang nam san
   * trong khung cua trang khac (vd /user/my-courses), tranh lui vao hai lan.
   */
  contained?: boolean;
}

const hasReason = (c: Course | SuggestedCourse): c is SuggestedCourse =>
  "goiYCuThe" in c && Boolean(c.goiYCuThe);

/**
 * Mot hang khoa hoc: tieu de + luoi the CourseCard. Tach tu CourseSuggestions
 * (muc "Khoa hoc lien quan" cua trang /course) de trang khac dung dung cung
 * hinh dang ma khong chep lai.
 */
export default function CourseRow({
  title,
  courses,
  viewAll,
  loading = false,
  loadingLabel,
  skeletonCount = 4,
  contained = true,
}: CourseRowProps) {
  return (
    <section className={contained ? styles.section : styles.bare}>
      <div className={styles.row}>
        <Sparkles size={20} className={styles.box} aria-hidden />
        <h2 className={styles.heading}>{title}</h2>
        {viewAll && (
          <Link href={viewAll.href} className={styles.viewAll}>
            {viewAll.label}
            <ArrowRight size={15} aria-hidden />
          </Link>
        )}
      </div>

      {/* 2 cot tu dien thoai tro len: mot cot thi the qua to va phai cuon rat
          lau moi het sau khoa. Bon cot chi tu lg de the khong bi bop hep. */}
      {loading ? (
        <div className={styles.grid} role="status" aria-label={loadingLabel}>
          {Array.from({ length: skeletonCount }, (_, i) => (
            <div key={i} className={styles.skeleton} aria-hidden>
              <span className={styles.skeletonImage} />
              <span className={styles.skeletonLine} />
              <span className={styles.skeletonLineShort} />
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.grid}>
          {courses.map((k) => (
            <div key={k._id} className={styles.col}>
              <CourseCard khoa={k} sizes="(max-width: 768px) 50vw, 25vw" />

              {/* Ly do goi y. Chi hien khi ly do CU THE (goiYCuThe): cau chung
                  ("Đang được nhiều người học") khoa nao cung giong nhau, lap
                  lai duoi sau bay the khong noi them dieu gi. */}
              {hasReason(k) && <p className={styles.text}>{k.viSaoGoiY}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
