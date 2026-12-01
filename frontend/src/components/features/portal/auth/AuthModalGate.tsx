"use client";

import { usePathname, useSearchParams } from "next/navigation";
import AuthModal from "@/src/components/features/portal/auth/AuthModal";

// Hop dang nhap, mo bang tham so ?auth tren dia chi.
//
// Truoc day chi trang chu gan cai nay, nen moi cho can dang nhap deu phai
// day nguoi dung ve "/?auth=login" - khach dang xem mot khoa hoc, bam "Vào
// học", va bi nem ve trang chu. Dang nhap xong thi ho dung o trang chu, phai
// tu tim lai khoa hoc luc nay.
//
// Nay no nam o layout cua ca khu hoc vien (app/(portal)/layout.tsx) nen ?auth
// mo duoc hop ngay tren trang dang xem, va dong lai la ve dung cho cu.
//
// Tach rieng khoi layout vi no goi useSearchParams(): khong boc Suspense thi
// TOAN BO khu portal mat kha nang prerender tinh.

// Vi sao hop nay hien ra. Tham so `vi` tren dia chi -> cau giai thich.
//
// Chi nhan cac ma DA BIET TRUOC, khong bao gio hien thang gia tri tren dia
// chi ra man hinh: tham so URL la thu bat ky ai cung dat duoc, va mot cau
// kieu "Phiên của bạn hết hạn, hãy nhập lại thẻ ngân hàng" nhet vao day roi
// gui link cho nguoi khac la mot cai bay hoan chinh.
const EXPLANATION_TEXT: Record<string, string> = {
  hoc: "Bạn cần đăng nhập để vào học khóa này.",
  ghidanh: "Bạn cần đăng nhập để đăng ký khóa học.",
  chiase: "Bạn cần đăng nhập để chia sẻ tài liệu.",
  luu: "Đăng nhập để lưu bài vào trang cá nhân của bạn.",
  tai: "Đăng nhập hoặc đăng ký miễn phí để tải tài liệu về máy.",
};

export default function AuthModalGate() {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const openId = searchParams.get("auth") !== null;
  const labelError = EXPLANATION_TEXT[searchParams.get("vi") || ""] || undefined;

  // Dong hop = bo hai tham so nay, GIU nguyen cac tham so khac. Truoc day cho
  // nay lam router.replace("/") - tuc la dong hop dang nhap tren trang khoa
  // hoc se nem nguoi dung ve trang chu, mat ca ?slug dang xem.
  // Dung window.history.replaceState chu KHONG phai router.replace().
  //
  // router.replace() chay dung o dev nhung LA MOT LENH RONG tren ban build
  // that: cac trang nhu /course duoc dung san tinh, va khi chi doi phan query
  // thi Next coi nhu khong co gi de tai lai nen bo qua ca viec doi dia chi.
  // Hau qua: bam dau X khong dong duoc hop, Escape cung khong - do tren
  // production va tai hien lai duoc bang `next start` o may.
  //
  // Next co ho tro san history.pushState/replaceState: goi thang nhu duoi day
  // thi usePathname va useSearchParams van cap nhat theo. Da do: dia chi doi,
  // hop dong, khoa cuon duoc go.
  const rows = () => {
    const left = new URLSearchParams(searchParams.toString());
    left.delete("auth");
    left.delete("vi");
    const extension = left.toString();
    window.history.replaceState(
      null,
      "",
      extension ? `${pathname}?${extension}` : pathname,
    );
  };

  return (
    <AuthModal
      open={openId}
      onClose={rows}
      labelError={labelError}
      // ?auth=register (nut "Dang ky mien phi", dai moi dang ky) mo thang tab
      // Dang ky; moi gia tri khac mo tab Dang nhap.
      startTab={searchParams.get("auth") === "register" ? "register" : "login"}
    />
  );
}
