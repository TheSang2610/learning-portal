"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle } from "lucide-react";

import { ADMIN_POSTS as C, type SavedKind } from "@/src/constants/admin/posts-page";

import styles from "../AdminPosts.module.scss";

const isSavedKind = (v: string | null): v is SavedKind =>
  v === "published" || v === "draft";

/**
 * "Da dang bai viet: ..." sau khi trinh soan tao bai xong va chuyen ve day
 * (ADMIN_POSTS.savedHref). Tu an sau C.noticeMs, giong thong bao trong trinh
 * soan.
 *
 * Phai nam trong <Suspense> vi doc useSearchParams() - xem AdminPosts.
 */
export default function SavedNotice() {
  const params = useSearchParams();
  const kind = params.get(C.savedParam);
  const fromUrl = isSavedKind(kind)
    ? C.messages.created[kind](params.get(C.savedTitleParam) ?? "")
    : null;

  // Giu chu trong state: ngay sau day tham so bi xoa khoi duong dan.
  const [message, setMessage] = useState(fromUrl);

  useEffect(() => {
    if (!fromUrl) return;
    // Xoa ?saved=&title= de F5 hay chep link khong hien lai thong bao cu.
    // Dung history goc chu khong phai router.replace: Next dong bo no voi
    // useSearchParams ma KHONG dieu huong lai, nen danh sach vua tai khong bi
    // tai lai va thong bao nay khong bi dung lai tu dau.
    window.history.replaceState(null, "", C.listHref);
  }, [fromUrl]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), C.noticeMs);
    return () => clearTimeout(t);
  }, [message]);

  if (!message) return null;

  return (
    <div role="status" className={styles.notice}>
      <CheckCircle className={styles.noticeIcon} size={20} aria-hidden />
      <span className={styles.noticeText}>{message}</span>
    </div>
  );
}
