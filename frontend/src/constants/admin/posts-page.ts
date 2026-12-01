const LIST_HREF = "/admin/posts";
const SAVED_PARAM = "saved";
const SAVED_TITLE_PARAM = "title";

/** Chu va cau hinh cua trang /admin/posts (cam nang mon hoc). */
export const ADMIN_POSTS = {
  pageSize: 20,
  listHref: LIST_HREF,
  createHref: "/admin/post-create",
  /**
   * Trinh soan tao bai xong thi chuyen ve day kem ?saved=published|draft&title=...
   * de danh sach bao "Da dang..." (xem parts/SavedNotice). Doc xong la xoa.
   */
  savedParam: SAVED_PARAM,
  savedTitleParam: SAVED_TITLE_PARAM,
  savedHref: (kind: SavedKind, title: string) =>
    `${LIST_HREF}?${new URLSearchParams({ [SAVED_PARAM]: kind, [SAVED_TITLE_PARAM]: title })}`,
  /** Mili giay hien thong bao truoc khi tu an - bang trinh soan. */
  noticeMs: 4000,
  editHref: (id: string) => `/admin/post-create?id=${id}`,
  viewHref: (slug: string) => `/blog/${slug}`,

  title: "Cẩm nang môn học",
  intro: {
    before: "Bài viết do Admin biên tập, hiện ở trang ",
    code: "/blog",
    after: ". Tài liệu học viên tự đăng nằm ở mục khác.",
  },
  create: "Viết bài mới",

  filters: {
    searchPlaceholder: "Tìm theo tiêu đề",
    searchAria: "Tìm bài viết",
    search: "Tìm",
    statusAria: "Lọc theo trạng thái",
    statuses: [
      { value: "", label: "Mọi trạng thái" },
      { value: "published", label: "Đã đăng" },
      { value: "draft", label: "Bản nháp" },
    ],
    topicAria: "Lọc theo chủ đề",
    allTopics: "Mọi chủ đề",
    count: (n: number) => `${n} bài`,
    matching: (q: string) => ` khớp "${q}"`,
  },

  loading: "Đang tải bài viết...",
  errorTitle: "Đã xảy ra lỗi dữ liệu",
  emptyFiltered: "Không có bài nào khớp bộ lọc",
  empty: "Chưa có bài viết nào",
  emptyHint: 'Bấm "Viết bài mới" ở góc trên để bắt đầu.',

  card: {
    draft: "Bản nháp",
    published: "Đã đăng",
    anonymous: "Ẩn danh",
    views: (n: number) => `${n} lượt xem`,
    viewTitle: "Xem trang thật",
    editTitle: "Sửa bài viết",
    deleteTitle: "Xóa bài viết",
  },

  pager: {
    prev: "Trước",
    next: "Sau",
    info: (page: number, pages: number) => `Trang ${page}/${pages}`,
  },

  messages: {
    loadFailed: "Không tải được danh sách bài viết.",
    confirmDelete: (title: string) =>
      `Xóa bài "${title}"? Thao tác này không hoàn tác được.`,
    deleteFailed: "Xóa thất bại.",
    created: {
      published: (title: string) => `Đã đăng bài viết: ${title}`,
      draft: (title: string) => `Đã lưu bản nháp: ${title}`,
    },
  },
} as const;

export type PostStatusFilter = "" | "published" | "draft";

/** Kieu bai vua tao, truyen tu trinh soan sang danh sach. */
export type SavedKind = "published" | "draft";
