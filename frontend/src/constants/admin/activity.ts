import type { AdminActivityKey } from "@/src/services/adminActivity";

/**
 * Cach ghep cau cho dong thong bao: "<ai> <hanhDong> <doi tuong>".
 *   quote: doi tuong la tieuDe trong ngoac kep, moTa xuong dong phu.
 *   plain: doi tuong la tieuDe + moTa ngay trong cau (don hang: ma · tien · trang thai).
 *   none:  cau khong co doi tuong, tieuDe xuong dong phu (nguoi dung moi: vai tro).
 */
export type AdminActivityTarget = "quote" | "plain" | "none";

/**
 * Cac muc cua chuong quan tri. `href` phai trung href cua muc trong ADMIN_NAV
 * (menu.ts): so moi hien canh muc do o thanh ben, va mo trang do la danh dau
 * da xem. `label` la ten tab va dong phu cua moi dong.
 */
export const ADMIN_ACTIVITY: Record<
  AdminActivityKey,
  { label: string; href: string; hanhDong: string; target: AdminActivityTarget }
> = {
  documents: {
    label: "Tài liệu",
    href: "/admin/documents",
    hanhDong: "đã đăng tài liệu",
    target: "quote",
  },
  posts: {
    label: "Bài viết",
    href: "/admin/posts",
    hanhDong: "đã đăng bài viết",
    target: "quote",
  },
  courses: {
    label: "Khóa học",
    href: "/admin/courses",
    hanhDong: "đã tạo khóa học",
    target: "quote",
  },
  enrollments: {
    label: "Ghi danh",
    href: "/admin/enrollments",
    hanhDong: "đã đăng ký khóa học",
    target: "quote",
  },
  orders: {
    label: "Đơn hàng",
    href: "/admin/orders",
    hanhDong: "đã đặt đơn",
    target: "plain",
  },
  reviews: {
    label: "Đánh giá",
    href: "/admin/reviews",
    hanhDong: "đã đánh giá khóa học",
    target: "quote",
  },
  users: {
    label: "Người dùng",
    href: "/admin/users",
    hanhDong: "vừa tạo tài khoản",
    target: "none",
  },
};

/** Thu tu muc giong backend (SECTION_KEYS) - dung cho so moi va thanh ben. */
export const ADMIN_ACTIVITY_ORDER: AdminActivityKey[] = [
  "documents",
  "posts",
  "courses",
  "enrollments",
  "orders",
  "reviews",
  "users",
];

/** Thu tu tab trong chuong, sau tab "Tat ca". */
export const ADMIN_BELL_TABS: AdminActivityKey[] = [
  "posts",
  "documents",
  "courses",
  "enrollments",
  "orders",
  "reviews",
  "users",
];

/** Chu tren chuong quan tri. */
export const ADMIN_BELL = {
  title: "Thông báo",
  aria: "Thông báo quản trị",
  tabsAria: "Lọc thông báo theo loại",
  all: "Tất cả",
  markAll: "Đánh dấu đã xem hết",
  empty: "Chưa có hoạt động nào.",
  /** Thay ten nguoi lam khi do chinh quan tri vien dang xem lam. */
  you: "Bạn",
  /** Nhan cho trinh doc man hinh o dong moi (dong moi duoc to noi). */
  newRow: "Mới:",
  error: "Không tải được thông báo.",
  newCount: "mới",
  quote: (s: string) => `“${s}”`,
} as const;
