"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CloudDownload,
  Download,
  Eye,
  Folder,
  Info,
  Landmark,
  Link2,
  Mail,
  Share,
} from "lucide-react";

import type { SharedDocument } from "@/src/services/document";
import { toggleSave, useSaved } from "@/src/hooks/savedStore";
import { useStoredUser } from "@/src/hooks/userStore";
import Avatar from "@/src/components/ui/Avatar";
import { keyFromName } from "@/src/lib/document/school-name";
import { allPath, schoolPath } from "@/src/lib/document/paths";
import { setPageSize, totalSize } from "@/src/lib/document/file-info";

import styles from "./DocumentToolbar.module.scss";

// Cuon qua nguong nay thi thanh thu gon: an hang thong tin, giu tieu de + nut.
const COLLAPSE_AT = 140;
const subscribeScroll = (notify: () => void) => {
  window.addEventListener("scroll", notify, { passive: true });
  return () => window.removeEventListener("scroll", notify);
};

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

/**
 * Thanh dau trang chi tiet tai lieu, dinh ngay duoi header: tieu de, mon /
 * truong / nguoi dang / ngay, nut Tai ve va Luu / Chia se / Thong tin.
 * Cuon xuong thi thu gon con tieu de va hang nut.
 *
 * Thanh la `position: fixed`, nam tren mot KHOI GIU CHO co chieu cao bang
 * thanh luc mo. Truoc day thanh la `sticky` - thu gon thi ca trang co lai
 * ~100px, Chrome (scroll anchoring) keo vi tri cuon lui theo, tut duoi nguong
 * -> mo ra -> trang gian -> keo len -> thu gon... lap vo tan ("Maximum update
 * depth exceeded"). Khoi giu cho giu bo cuc dung yen du thanh co gian.
 *
 * Header cua LearningPortal cao khac nhau theo man hinh (TopNav + header
 * khu) - thanh bam ngay duoi no qua bien --site-header-h (xem layout/Header.tsx).
 */
export default function DocumentToolbar({
  doc,
  downloadUrl,
  onDownload,
}: {
  doc: SharedDocument;
  /** Duong tai TEP dang xem truoc. */
  downloadUrl: string | null;
  /** Bam tai - trang cha quyet dinh cho tai hay moi dang nhap. */
  onDownload: (e: React.MouseEvent) => void;
}) {
  const collapsed = useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > COLLAPSE_AT,
    () => false,
  );
  const [infoOpen, setInfoOpen] = useState(false);

  // Chieu cao thanh LUC MO - do bang ResizeObserver (goi lai ca lan dau khi
  // bat dau theo doi). Luc thu gon thi khong cap nhat: khoi giu cho phai dung yen.
  const bar = useRef<HTMLElement>(null);
  const [openHeight, setOpenHeight] = useState<number | null>(null);
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (!el.classList.contains(styles.collapsed))
        setOpenHeight(Math.ceil(el.offsetHeight));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const user = useStoredUser();
  const saved = useSaved("taiLieu", doc._id);
  const clickSave = () => {
    if (!user) {
      // Mo hop dang nhap ngay tren trang (AuthModalGate nghe ?auth).
      const u = new URL(window.location.href);
      u.searchParams.set("auth", "login");
      u.searchParams.set("vi", "luu");
      window.history.pushState(null, "", u.toString());
      return;
    }
    toggleSave("taiLieu", doc._id).catch(() => {});
  };

  const subjects = doc.monHoc ?? [];

  return (
    <div
      className={styles.placeholder}
      style={
        openHeight ? ({ "--cao": `${openHeight}px` } as React.CSSProperties) : undefined
      }
    >
      <section ref={bar} className={`${styles.bar} ${collapsed ? styles.collapsed : ""}`}>
        <div className={styles.inner}>
          <div className={styles.titleRow}>
            {/* Thu gon: "Môn › Tiêu đề" tren mot hang, nhu duong dan. */}
            {subjects[0] && (
              <span className={styles.subjectTrail}>
                <Link
                  href={allPath({ mon: keyFromName(subjects[0]) })}
                  className={styles.link}
                >
                  {subjects[0]}
                </Link>
                <ChevronRight size={18} aria-hidden />
              </span>
            )}
            <h1 className={styles.title} title={doc.title}>
              {doc.title}
            </h1>
          </div>

          <div className={styles.meta}>
            {subjects.length > 0 && (
              <span className={styles.item}>
                <Folder size={16} className={styles.icon} aria-hidden />
                <span className={styles.label}>Môn học:</span>
                {subjects.map((m, i) => (
                  <span key={m}>
                    {i > 0 && ", "}
                    <Link href={allPath({ mon: keyFromName(m) })} className={styles.link}>
                      {m}
                    </Link>
                  </span>
                ))}
              </span>
            )}
            {doc.truong && (
              <span className={styles.item}>
                <Landmark size={16} className={styles.icon} aria-hidden />
                <span className={styles.label}>Trường:</span>
                <Link href={schoolPath(keyFromName(doc.truong))} className={styles.link}>
                  {doc.truong}
                </Link>
              </span>
            )}
            <span className={styles.item}>
              <Avatar
                src={doc.uploader?.avatar}
                ten={doc.uploader?.name}
                size={26}
                letterBackground={styles.avatarBg}
              />
              <span className={styles.uploader}>
                {doc.uploader?.name || "Người dùng đã xóa"}
              </span>
            </span>
            <span className={styles.item}>
              <CalendarDays size={15} className={styles.icon} aria-hidden />
              {shortDate(doc.createdAt)}
            </span>
          </div>

          <div className={styles.buttonRow}>
            {downloadUrl ? (
              <a
                href={downloadUrl}
                onClick={onDownload}
                className={styles.downloadButton}
              >
                <CloudDownload size={18} aria-hidden />
                Tải về
              </a>
            ) : (
              <span />
            )}

            <div className={styles.rightButtons}>
              <span className={styles.figure} title="Lượt xem">
                <Eye size={16} aria-hidden />
                {doc.luotXem ?? 0}
              </span>
              <span className={styles.figure} title="Lượt tải">
                <Download size={16} aria-hidden />
                {doc.downloadCount}
              </span>
              <span className={styles.divider} aria-hidden />
              <button
                type="button"
                onClick={clickSave}
                aria-pressed={saved}
                className={`${styles.ghostButton} ${saved ? styles.ghostButtonOn : ""}`}
              >
                {saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
                {saved ? "Đã lưu" : "Lưu"}
              </button>
              <ShareMenu title={doc.title} />
              <button
                type="button"
                onClick={() => setInfoOpen((x) => !x)}
                aria-expanded={infoOpen}
                aria-label="Thông tin tài liệu"
                className={styles.ghostButton}
              >
                <Info size={17} />
                <ChevronDown
                  size={16}
                  className={`${styles.arrow} ${infoOpen ? styles.arrowOpen : ""}`}
                />
              </button>
            </div>
          </div>

          {infoOpen && (
            <dl className={styles.infoTable}>
              <div>
                <dt>Ngành</dt>
                <dd>{doc.nganh || "—"}</dd>
              </div>
              <div>
                <dt>Tệp đính kèm</dt>
                <dd>
                  {doc.files.length
                    ? `${doc.files.length} tệp · ${setPageSize(totalSize(doc.files))}`
                    : "Bài viết hướng dẫn"}
                </dd>
              </div>
              <div>
                <dt>Lượt xem</dt>
                <dd>{doc.luotXem ?? 0}</dd>
              </div>
              <div>
                <dt>Lượt tải</dt>
                <dd>{doc.downloadCount}</dd>
              </div>
              <div>
                <dt>Ngày đăng</dt>
                <dd>{shortDate(doc.createdAt)}</dd>
              </div>
            </dl>
          )}
        </div>
      </section>
    </div>
  );
}

/** Nut chia se: sao chep lien ket, Facebook, email. */
function ShareMenu({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (area.current && !area.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Trinh duyet chan clipboard - nguoi dung tu chep tren thanh dia chi.
    }
  };

  // Doc dia chi trang NGAY LUC BAM: tinh san luc dung trang thi may chu khong
  // co window -> lech giua ban may chu va ban trinh duyet.
  const facebook = () =>
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`,
      "_blank",
      "noopener",
    );
  const email = () => {
    window.location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${title}\n${window.location.href}`)}`;
  };

  return (
    <div className={styles.share} ref={area}>
      <button
        type="button"
        onClick={() => setOpen((x) => !x)}
        aria-expanded={open}
        aria-label="Chia sẻ tài liệu"
        className={`${styles.ghostButton} ${styles.roundButton}`}
      >
        <Share size={17} />
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          <button type="button" role="menuitem" onClick={copy}>
            <Link2 size={16} />
            {copied ? "Đã sao chép liên kết" : "Sao chép liên kết"}
          </button>
          <button type="button" role="menuitem" onClick={facebook}>
            {/* Ve bang SVG: lucide-react khong co bieu tuong thuong hieu. */}
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="currentColor"
              aria-hidden
            >
              <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
            </svg>
            Facebook
          </button>
          <button type="button" role="menuitem" onClick={email}>
            <Mail size={16} />
            Gửi qua email
          </button>
        </div>
      )}
    </div>
  );
}
