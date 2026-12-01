"use client";

import Link from "next/link";
import { useEffect, useState, type FocusEvent } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import { BLOG } from "@/src/constants/portal/blog-page";

import styles from "./BlogPromo.module.scss";

const P = BLOG.promo;

/**
 * Dai banner gioi thieu tinh nang cua trang, tu chuyen sau P.intervalMs.
 *
 * Dung tu chuyen khi chuot dang tro vao hoac ban phim dang o trong dai (nguoi
 * ta dang doc / dang bam), va khong tu chuyen khi may dat
 * prefers-reduced-motion. Bam nut thi dem lai tu dau, khong nhay ngay sau do.
 *
 * Banner khong dang hien thi la `inert`: Tab khong roi vao nut cua banner bi
 * an, trinh doc man hinh khong doc no.
 */
export default function BlogPromoCarousel() {
  const slides = P.slides;
  const n = slides.length;
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  useEffect(() => {
    if (paused || n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % n), P.intervalMs);
    return () => window.clearInterval(id);
    // `index` co trong danh sach de bam nut xong thi dem lai tu dau.
  }, [paused, n, index]);

  const go = (i: number) => setIndex((i + n) % n);

  const onBlur = (e: FocusEvent<HTMLElement>) => {
    // Chuyen focus giua hai nut trong dai thi van tinh la dang o trong.
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };

  return (
    <section
      className={styles.carousel}
      aria-roledescription="carousel"
      aria-label={P.label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={onBlur}
    >
      <div className={styles.viewport}>
        <div
          className={styles.track}
          style={{ transform: `translateX(-${index * 100}%)` }}
          // Dang tu chuyen thi im lang, neu khong trinh doc man hinh doc lien
          // tuc moi 6 giay; dung lai (nguoi dung dang thao tac) thi bao.
          aria-live={paused ? "polite" : "off"}
        >
          {slides.map((s, i) => (
            <div
              key={s.id}
              role="group"
              aria-roledescription="slide"
              aria-label={P.slideLabel(i + 1, n)}
              inert={i !== index}
              className={`${styles.slide} ${styles[s.tone]}`}
            >
              <span className={styles.eyebrow}>{s.eyebrow}</span>
              <p className={styles.title}>{s.title}</p>
              <p className={styles.text}>{s.text}</p>
              <Link href={s.href} className={styles.cta}>
                {s.cta}
                <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
          ))}
        </div>

        {/* Vien cua banner nen nhat - ly do ve rieng xem .frame. */}
        <span
          aria-hidden
          className={`${styles.frame} ${slides[index].tone === "soft" ? styles.frameOn : ""}`}
        />
      </div>

      {n > 1 && (
        <>
          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowPrev}`}
            onClick={() => go(index - 1)}
            aria-label={P.prev}
          >
            <ChevronLeft size={20} aria-hidden />
          </button>
          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowNext}`}
            onClick={() => go(index + 1)}
            aria-label={P.next}
          >
            <ChevronRight size={20} aria-hidden />
          </button>

          <div className={styles.dots}>
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`${styles.dot} ${i === index ? styles.dotActive : ""}`}
                onClick={() => go(i)}
                aria-label={P.goTo(i + 1, n)}
                aria-current={i === index ? "true" : undefined}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
