"use client";

import { useEffect } from "react";
import { CloudDownload, X } from "lucide-react";

import { updateUrl } from "@/src/components/features/portal/auth/loginUrl";

import styles from "./DownloadLoginDialog.module.scss";

/**
 * Popup khi KHACH bam "Tải về": phai dang nhap / dang ky moi tai duoc (khach
 * chi duoc xem truoc). May chu cung chan - xem getDocumentFile (?tai=1 -> 401).
 *
 * Hai nut mo hop dang nhap ngay tren trang (AuthModalGate nghe ?auth, `vi=tai`
 * de hop noi ro vi sao). Dang nhap xong trang tai lai, bam tai la tai duoc.
 */
export default function DownloadLoginDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const openAuth = (mode: "login" | "register") => {
    const u = new URL(window.location.href);
    u.searchParams.set("auth", mode);
    u.searchParams.set("vi", "tai");
    onClose();
    updateUrl(`${u.pathname}${u.search}`);
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tieu-de-dang-nhap-de-tai"
        className={styles.dialog}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className={styles.close}
        >
          <X size={22} />
        </button>
        <h2 id="tieu-de-dang-nhap-de-tai" className={styles.title}>
          Tải tài liệu này?
        </h2>
        <p className={styles.description}>
          Đăng nhập hoặc tạo tài khoản miễn phí để tải về mọi tài liệu trên Learning
          Document.
        </p>
        <button
          type="button"
          onClick={() => openAuth("login")}
          className={styles.primaryButton}
          autoFocus
        >
          <CloudDownload size={18} aria-hidden />
          Đăng nhập để tải về
        </button>
        <div className={styles.foot}>
          Chưa có tài khoản?{" "}
          <button
            type="button"
            onClick={() => openAuth("register")}
            className={styles.link}
          >
            Đăng ký miễn phí
          </button>
        </div>
      </div>
    </div>
  );
}
