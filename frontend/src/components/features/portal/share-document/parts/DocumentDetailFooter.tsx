"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, FolderOpen, Landmark } from "lucide-react";

import {
  documentService,
  type DocumentSummary,
  type RecommendedDocument,
  type SharedDocument,
} from "@/src/services/document";
import { useStoredUser } from "@/src/hooks/userStore";
import { allPath } from "@/src/lib/document/paths";
import { keyFromName } from "@/src/lib/document/school-name";
import DocumentShelf from "./DocumentShelf";

import styles from "./DocumentDetailFooter.module.scss";

const CARD_COUNT = 12;

/**
 * Cuoi trang chi tiet tai lieu: dong "Hết tài liệu", hang "Đọc thêm từ <môn>"
 * (tai lieu cung mon) va hang "Đề xuất cho bạn" (goi y theo tai lieu dang xem,
 * cong lich su xem / tai / tim neu da dang nhap).
 */
export default function DocumentDetailFooter({
  doc,
  related,
}: {
  doc: SharedDocument;
  /** Goi y may chu da lay san (ban "khach") - hien ngay, thay khi co ban rieng. */
  related: RecommendedDocument[];
}) {
  const mainSubject = doc.monHoc?.[0] ?? "";
  const subjectKey = mainSubject ? keyFromName(mainSubject) : "";
  const currentUserId = useStoredUser()?._id ?? null;

  const [sameSubject, setSameSubject] = useState<{
    items: DocumentSummary[];
    total: number;
  } | null>(null);
  const [suggested, setSuggested] = useState<{
    items: RecommendedDocument[];
    personalized: boolean;
  } | null>(null);

  useEffect(() => {
    if (!subjectKey) return;
    let cancelled = false;
    documentService
      .getDocuments({ mon: subjectKey, limit: CARD_COUNT + 1 })
      .then((res) => {
        if (cancelled) return;
        setSameSubject({
          items: res.documents.filter((d) => d._id !== doc._id).slice(0, CARD_COUNT),
          total: res.total,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [subjectKey, doc._id]);

  // Goi lai khi dang nhap / dang xuat: may chu doc cookie de them lich su rieng.
  useEffect(() => {
    let cancelled = false;
    documentService
      .getRecommendations({ id: doc._id, limit: CARD_COUNT })
      .then((res) => {
        if (!cancelled)
          setSuggested({ items: res.documents, personalized: res.caNhanHoa });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [doc._id, currentUserId]);

  const suggestions = suggested?.items ?? related;

  return (
    <div className={styles.footer}>
      <div className={styles.end} role="separator">
        <span>Hết tài liệu</span>
      </div>

      {subjectKey && sameSubject && (
        <DocumentShelf
          id="doc-them"
          tieuDe={`Đọc thêm từ: ${mainSubject}`}
          titleNode={
            <>
              Đọc thêm từ:{" "}
              <Link href={allPath({ mon: subjectKey })} className={styles.subjectName}>
                {mainSubject}
              </Link>
            </>
          }
          ds={sameSubject.items}
          className={styles.frame}
          leadItem={
            <div className={styles.explore}>
              <span className={styles.exploreLabel}>Khám phá thêm từ:</span>
              <FolderOpen
                size={56}
                strokeWidth={1.5}
                className={styles.exploreIcon}
                aria-hidden
              />
              <span className={styles.exploreName}>{mainSubject}</span>
              {doc.truong && (
                <span className={styles.exploreSub}>
                  <Landmark size={13} aria-hidden />
                  {doc.truong}
                </span>
              )}
              <span className={styles.exploreSub}>
                <FileText size={13} aria-hidden />
                {sameSubject.total} tài liệu
              </span>
              <Link href={allPath({ mon: subjectKey })} className={styles.exploreButton}>
                Đi tới môn học
              </Link>
            </div>
          }
        />
      )}

      {suggestions.length > 0 && (
        <DocumentShelf
          id="de-xuat"
          tieuDe="Đề xuất cho bạn"
          phu={
            suggested?.personalized
              ? "Dựa trên tài liệu này và những môn, từ khóa bạn hay xem, tìm."
              : "Dựa trên môn học và nội dung của tài liệu này."
          }
          ds={suggestions}
          chan="phoBien"
          className={styles.frame}
        />
      )}
    </div>
  );
}
