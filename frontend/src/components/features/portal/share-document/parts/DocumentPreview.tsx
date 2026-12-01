"use client";

import { useEffect, useRef, useState } from "react";
import { FileWarning, Loader2 } from "lucide-react";

import type { DocumentFile } from "@/src/services/document";

import styles from "./DocumentPreview.module.scss";

/**
 * Xem truoc file dinh kem ngay tren trang chi tiet, de nguoi doc biet tai lieu
 * co dung thu minh can khong truoc khi tai ve.
 *
 * - PDF: ve tung trang len canvas bang pdf.js, thanh cac "trang giay" trang
 *   giong het ban DOCX ben duoi. KHONG nhung iframe: iframe mo trinh xem PDF
 *   cua trinh duyet (thanh cong cu xam, cot anh thu nho) - lech han giao dien
 *   ban ShareDocument (ban do chi co tai lieu DOCX nen khong lo ra). Thu vien
 *   chi nap khi gap file PDF dau tien.
 * - DOCX: trinh duyet khong tu doc duoc - tai file ve roi ve thanh trang bang
 *   docx-preview. Thu vien chi nap khi gap file DOCX dau tien.
 * - DOC (dinh dang Word cu, nhi phan): khong co cach ve trong trinh duyet -
 *   bao tai ve de doc.
 *
 * Nut tai nam o thanh dau trang (DocumentToolbar) - tai DUNG tep dang chon o day.
 */
export default function DocumentPreview({
  documentId,
  files,
  picked,
  setPicked,
  filePath,
}: {
  documentId: string;
  files: DocumentFile[];
  /** Vi tri file dang xem. */
  picked: number;
  setPicked: (i: number) => void;
  filePath: (i: number) => string;
}) {
  const file = files[picked];
  const fileName = (f: DocumentFile, i: number) =>
    f.fileName || `Tệp ${i + 1}.${f.fileExt}`;

  return (
    <section className={styles.frame} aria-label="Xem trước tài liệu" id="xem-truoc">
      {files.length > 1 && (
        <div
          className={styles.filePicker}
          role="tablist"
          aria-label="Chọn tệp để xem trước"
        >
          {files.map((f, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={picked === i}
              onClick={() => setPicked(i)}
              className={`${styles.tab} ${picked === i ? styles.tabOn : ""}`}
              title={fileName(f, i)}
            >
              <span className={styles.tabNumber}>{i + 1}</span>
              <span className={styles.tabName}>{fileName(f, i)}</span>
            </button>
          ))}
        </div>
      )}

      {file.fileExt === "pdf" ? (
        <PdfView
          key={`${documentId}-${picked}`}
          url={filePath(picked)}
          title={`Xem trước ${fileName(file, picked)}`}
        />
      ) : file.fileExt === "docx" ? (
        <DocxView key={`${documentId}-${picked}`} url={filePath(picked)} />
      ) : (
        <div className={styles.notice}>
          <FileWarning size={28} />
          <p>
            Tệp <strong>.doc</strong> (Word đời cũ) không xem trước được trên trình duyệt.
            Hãy tải về để đọc.
          </p>
        </div>
      )}
    </section>
  );
}

// Kho giay A4 docx-preview ve ra (~794px) - trang PDF ve cung be rong nay de
// hai loai tep trong giong nhau.
const PAGE_WIDTH = 794;

/** Ve file PDF thanh cac trang giay trang, cung khung voi ban DOCX. */
function PdfView({ url, title }: { url: string; title: string }) {
  const canvas = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      if (!pdfjs.GlobalWorkerOptions.workerPort) {
        pdfjs.GlobalWorkerOptions.workerPort = new Worker(
          new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url),
          { type: "module" },
        );
      }
      const task = pdfjs.getDocument({ url, withCredentials: true });
      destroy = () => void task.destroy();
      const pdf = await task.promise;
      const area = canvas.current;
      if (cancelled || !area) return;

      const wrapper = document.createElement("div");
      wrapper.className = styles.pdfWrapper;
      area.replaceChildren(wrapper);
      const ratio = window.devicePixelRatio || 1;

      for (let n = 1; n <= pdf.numPages; n++) {
        if (cancelled) return;
        const page = await pdf.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (PAGE_WIDTH / base.width) * ratio });
        const el = document.createElement("canvas");
        el.className = styles.pdfPage;
        el.width = Math.floor(viewport.width);
        el.height = Math.floor(viewport.height);
        // Giu ti le trang khi CSS thu nho canvas cho vua khung.
        el.style.aspectRatio = `${viewport.width} / ${viewport.height}`;
        wrapper.appendChild(el);
        await page.render({ canvas: el, viewport }).promise;
        // Hien ngay khi xong trang dau - tai lieu dai khong phai cho ve het.
        if (n === 1 && !cancelled) setStatus("done");
      }
    })().catch(() => {
      if (!cancelled) setStatus("error");
    });
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [url]);

  return (
    <div className={styles.docx}>
      {status === "loading" && (
        <div className={styles.notice}>
          <Loader2 size={24} className={styles.spin} />
          Đang tải bản xem trước…
        </div>
      )}
      {status === "error" && (
        <div className={styles.notice}>
          <FileWarning size={28} />
          <p>Không hiển thị được bản xem trước của tệp này. Hãy tải về để đọc.</p>
        </div>
      )}
      <div
        ref={canvas}
        role="document"
        aria-label={title}
        className={styles.canvas}
        hidden={status !== "done"}
      />
    </div>
  );
}

/** Ve file DOCX thanh cac trang giong Word. */
function DocxView({ url }: { url: string }) {
  const canvas = useRef<HTMLDivElement>(null);
  // Moi lan doi file la mot component moi (key o tren) - trang thai bat dau lai tu "dang tai".
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [{ renderAsync }, res] = await Promise.all([
        import("docx-preview"),
        fetch(url, { credentials: "include" }),
      ]);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (cancelled || !canvas.current) return;
      await renderAsync(blob, canvas.current, undefined, {
        className: "docx",
        inWrapper: true,
        breakPages: true,
        ignoreLastRenderedPageBreak: true,
        experimental: true,
      });
      if (!cancelled) setStatus("done");
    })().catch(() => {
      if (!cancelled) setStatus("error");
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  // Trang Word co chieu rong co dinh (kho A4 ~794px). Man hep hon thi thu nho
  // ca trang cho vua khung thay vi bat cuon ngang - do lai moi khi khung doi co.
  useEffect(() => {
    const area = canvas.current;
    if (status !== "done" || !area) return;
    const wrapper = area.querySelector<HTMLElement>(".docx-wrapper");
    const page = area.querySelector<HTMLElement>("section.docx");
    if (!wrapper || !page) return;
    const fit = () => {
      const pageWidth = page.offsetWidth;
      const ratio = pageWidth ? Math.min(1, (area.clientWidth - 16) / pageWidth) : 1;
      wrapper.style.zoom = ratio < 1 ? String(ratio) : "";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(area);
    return () => ro.disconnect();
  }, [status]);

  return (
    <div className={styles.docx}>
      {status === "loading" && (
        <div className={styles.notice}>
          <Loader2 size={24} className={styles.spin} />
          Đang tải bản xem trước…
        </div>
      )}
      {status === "error" && (
        <div className={styles.notice}>
          <FileWarning size={28} />
          <p>Không hiển thị được bản xem trước của tệp này. Hãy tải về để đọc.</p>
        </div>
      )}
      <div ref={canvas} className={styles.canvas} hidden={status !== "done"} />
    </div>
  );
}
