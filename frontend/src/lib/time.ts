/**
 * Cach day bao lau, doc bang tieng Viet: "vừa xong", "3 giờ trước"...
 * Qua 7 ngay thi ghi ngay thang (vi-VN).
 *
 * Khong dung toLocaleString: mot cai nhan "14:32 12/09" bat nguoi doc phai tu
 * tinh xem no la lau chua. "3 giờ trước" tra loi thang cau ho dang hoi.
 *
 * Truoc day chuong thong bao, hoi dap bai hoc va trang hoi dap giang vien moi
 * noi chep mot ban. Ban 30 ngay cua blog nam o components/common/time.ts.
 */
export function gap(moc: string): string {
  const seconds = Math.floor((Date.now() - new Date(moc).getTime()) / 1000);

  if (seconds < 60) return "vừa xong";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} phút trước`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} giờ trước`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} ngày trước`;

  return new Date(moc).toLocaleDateString("vi-VN");
}

/** Ten hien thi cua mot nguoi: ten, khong co thi phan truoc @ cua email. */
export function displayName(
  n: { name?: string; email?: string } | null | undefined,
  defaults: string,
): string {
  return n?.name?.trim() || n?.email?.split("@")[0] || defaults;
}

/** 754 -> "12:34". Luon hai chu so de con so khong nhay qua lai. So am tinh la 0. */
export function clockFormat(seconds: number): string {
  const hidden = Math.max(0, seconds);
  return `${String(Math.floor(hidden / 60)).padStart(2, "0")}:${String(hidden % 60).padStart(2, "0")}`;
}

/** Thoi luong luu dang chuoi "12:30" (model Lesson) hoac so giay (du lieu cu). */
export function formatDuration(value?: number | string) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value === "string" && value.includes(":")) return value;
  const seconds = Math.round(Number(value));
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * "22:32 29/11" theo gio may - kieu moc gio cua bang thong bao, khi nguoi doc
 * can biet chinh xac luc nao (khac `gap` o tren). Chuoi hong thi tra chuoi rong.
 */
export function clockDate(moc: string): string {
  const d = new Date(moc);
  if (Number.isNaN(d.getTime())) return "";
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(d.getHours())}:${two(d.getMinutes())} ${two(d.getDate())}/${two(d.getMonth() + 1)}`;
}
