"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import styles from "./BlogOverview.module.scss";

interface BlogScrollerProps {
  /** Tieu de khu (the h2), nam cung hang voi hai nut truoc / sau. */
  heading: ReactNode;
  prevLabel: string;
  nextLabel: string;
  /** Cac the bai - dung san o may chu, o day chi boc tung cai vao <li>. */
  children: ReactNode;
}

/**
 * Dai the truot ngang: vuot tay tren dien thoai (scroll-snap), bam nut truoc /
 * sau tren may tinh. Chi la cuon CSS + scrollBy, khong dung thu vien.
 *
 * Nut nao het cho cuon thi tat; ca hai deu het (it bai, vua khung) thi an han.
 */
export default function BlogScroller({
  heading,
  prevLabel,
  nextLabel,
  children,
}: BlogScrollerProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  // null = chua do (HTML dung san, chua hydrate): chua biet co tran khong nen
  // chua hien nut, tranh nhay nut ra roi bien mat khi chi co mot hai bai.
  const [edge, setEdge] = useState<{ atStart: boolean; atEnd: boolean } | null>(null);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      // Chua vai px: Safari / man hinh co ti le diem anh le tra scrollLeft
      // kieu 299.5 thay vi 300, so bang tuyet doi se khong bao gio "toi cuoi".
      setEdge({ atStart: el.scrollLeft <= 4, atEnd: el.scrollLeft >= max - 4 });
    };
    // ResizeObserver goi mot lan ngay khi bat dau theo doi - khong can goi tay.
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Truot dung mot khung nhin; scroll-snap keo ve dau the gan nhat.
    el.scrollBy({ left: dir * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };

  const scrollable = edge !== null && !(edge.atStart && edge.atEnd);

  return (
    <div>
      <div className={styles.sectionHead}>
        {heading}
        {scrollable && (
          <div className={styles.scrollerNav}>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => scroll(-1)}
              disabled={edge.atStart}
              aria-label={prevLabel}
            >
              <ChevronLeft size={18} aria-hidden />
            </button>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => scroll(1)}
              disabled={edge.atEnd}
              aria-label={nextLabel}
            >
              <ChevronRight size={18} aria-hidden />
            </button>
          </div>
        )}
      </div>

      <ul ref={trackRef} className={styles.track}>
        {Children.map(children, (child) => (
          <li className={styles.slide}>{child}</li>
        ))}
      </ul>
    </div>
  );
}
