"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Eye, Pencil } from "lucide-react";

import { cleanHtml, stripTags } from "@/src/lib/post-html";
import {
  documentService,
  type RecommendedDocument,
  type SharedDocument,
} from "@/src/services/document";
import { useStoredUser, useUserLoading } from "@/src/hooks/userStore";
import { setPageSize } from "@/src/lib/document/file-info";
import DocumentComments from "./DocumentComments";
import DocumentToolbar from "./DocumentToolbar";
import DocumentPreview from "./DocumentPreview";
import DocumentDetailFooter from "./DocumentDetailFooter";
import DownloadLoginDialog from "./DownloadLoginDialog";

import styles from "./DocumentDetailClient.module.scss";

interface Props {
  doc: SharedDocument;
  related?: RecommendedDocument[];
}

/**
 * Trang chi tiet tai lieu, bo cuc kieu Studocu:
 *   thanh dau trang dinh (tieu de, mon, truong, nguoi dang, Tai ve / Luu /
 *   Chia se), dong tom tat mo ta, khung xem tai lieu lon o giua, roi
 *   "Đọc thêm từ <môn>", "Đề xuất cho bạn" va binh luan.
 */
export default function DocumentDetailClient({ doc, related = [] }: Props) {
  const user = useStoredUser();
  const userLoading = useUserLoading();
  const currentUserId = user?._id;

  // Chi CHU BAI thay dong dan sang trang ca nhan - noi duy nhat sua bai. Admin
  // quan ly o /admin/documents. Day chi la an hien dong dan - may chu van tu
  // kiem quyen o updateDocument.
  const isPostOwner = Boolean(user && user._id === doc.uploader?._id);

  // Ghi mot luot xem vao lich su. Goi tu TRINH DUYET chu khong phai luc may chu
  // dung trang: trang nay duoc dung san va luu 30 giay, luot dung do khong phai
  // mot nguoi that dang xem. Chi goi khi da dang nhap - may chu cung tu bo qua
  // khach. Phu thuoc currentUserId chu khong phai ca `user` (tham chieu moi moi
  // lan doc lai se ghi hai lan).
  useEffect(() => {
    if (!currentUserId) return;
    documentService.logView(doc._id).catch(() => {});
  }, [doc._id, currentUserId]);

  // Khach chi xem truoc; bam tai thi hien popup moi dang nhap / dang ky (may chu
  // cung chan: ?tai=1 cua khach tra 401). Dang doc phien thi tam bo qua cu bam,
  // khong hien nham popup cho nguoi da dang nhap.
  const [askLogin, setAskLogin] = useState(false);
  const closeAsk = useCallback(() => setAskLogin(false), []);
  const onDownload = (e: React.MouseEvent) => {
    if (!user) {
      e.preventDefault();
      if (!userLoading) setAskLogin(true);
      return;
    }
    // Dem luot tai la viec phu: hong cung khong duoc chan nguoi dung tai file.
    documentService.countDownload(doc._id).catch(() => {});
  };

  // KHONG dung duong Cloudinary truc tiep (bi chan 401) - di qua backend, xem
  // getDocumentFile. Duong TUONG DOI: next.config.ts chuyen tiep /api/* sang
  // backend. ?i= chon file (tu 0); ?tai=1 doi sang tai ve (attachment).
  const filePath = (i: number) => `/api/documents/${doc._id}/file?i=${i}`;
  const downloadUrl = (i: number) => `${filePath(i)}&tai=1`;

  // Tep dang mo o khung xem; nut "Tải về" tren cung tai DUNG tep nay.
  const [viewing, setViewing] = useState(0);
  const hasFiles = doc.files.length > 0;
  const picked = hasFiles ? Math.min(viewing, doc.files.length - 1) : 0;
  const viewFile = (i: number) => {
    setViewing(i);
    document
      .getElementById("xem-truoc")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <DocumentToolbar
        doc={doc}
        downloadUrl={hasFiles ? downloadUrl(picked) : null}
        onDownload={onDownload}
      />

      <div className={styles.background}>
        <div className={styles.column}>
          {isPostOwner && (
            <Link
              href={`/user/profile?tab=tai-lieu&sua=${doc._id}`}
              className={styles.editButton}
            >
              <Pencil size={14} />
              Sửa trong trang cá nhân
            </Link>
          )}

          {hasFiles ? (
            <>
              {/* Mo ta la loi gioi thieu cho file - mot dong, bam de doc het. */}
              <Summary html={doc.description} />
              <DocumentPreview
                documentId={doc._id}
                files={doc.files}
                picked={picked}
                setPicked={setViewing}
                filePath={filePath}
              />
            </>
          ) : (
            // Bai viet huong dan (khong kem file): chinh noi dung la tai lieu.
            // LOP CHAN CHINH NAM O MAY CHU (normalizeContent truoc khi luu);
            // cleanHtml chi la lop thu hai, chay trong trinh duyet.
            <article
              className={`${styles.article} ${styles.body}`}
              dangerouslySetInnerHTML={{ __html: cleanHtml(doc.description) }}
            />
          )}

          {/* Nhieu tep: danh sach de chon xem / tai tung tep. */}
          {doc.files.length > 1 && (
            <section className={styles.tep} aria-labelledby="tieu-de-tep">
              <h2 id="tieu-de-tep" className={styles.fileTitle}>
                Tệp đính kèm ({doc.files.length})
              </h2>
              <ul>
                {doc.files.map((f, i) => (
                  <li key={i} className={styles.fileItem}>
                    <span className={styles.fileExt}>{f.fileExt.toUpperCase()}</span>
                    <span className={styles.fileInfo}>
                      <span className={styles.fileName}>
                        {f.fileName || `${doc.title} (${i + 1}).${f.fileExt}`}
                      </span>
                      <span className={styles.fileSize}>{setPageSize(f.fileSize)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => viewFile(i)}
                      aria-pressed={picked === i}
                      className={styles.fileView}
                    >
                      <Eye size={15} />
                      Xem
                    </button>
                    <a
                      href={downloadUrl(i)}
                      onClick={onDownload}
                      className={styles.fileDownload}
                    >
                      <Download size={15} />
                      Tải
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <DocumentDetailFooter doc={doc} related={related} />

          <section className={styles.commentBox}>
            <DocumentComments documentId={doc._id} />
          </section>
        </div>
      </div>

      {askLogin && <DownloadLoginDialog onClose={closeAsk} />}
    </>
  );
}

/** Dong tom tat mo ta: mot dong chu tran, "…xem thêm" mo ra ban day du. */
function Summary({ html }: { html: string }) {
  const [open, setOpen] = useState(false);
  const text = stripTags(html);
  if (!text) return null;

  return (
    <div className={styles.summary}>
      {open ? (
        <>
          <div
            className={styles.body}
            dangerouslySetInnerHTML={{ __html: cleanHtml(html) }}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={styles.summaryToggle}
          >
            Thu gọn
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={styles.summaryLine}
        >
          <span className={styles.summaryText}>{text}</span>
          <span className={styles.summaryToggle}>…xem thêm</span>
        </button>
      )}
    </div>
  );
}
