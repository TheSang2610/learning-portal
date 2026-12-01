/** Chu va cau hinh cua /blog va /blog/[slug]. */
export const BLOG = {
  /** Giay giu ban dung san truoc khi hoi lai may chu. */
  revalidate: 30,
  pageSize: 10,
  /** So bai cua tung khu o trang tong quan /blog (khong loc). */
  popularSize: 8,
  topicSectionSize: 3,
  latestSize: 5,
  tagCloudSize: 12,
  listHref: "/blog",
  postHref: (slug: string) => `/blog/${slug}`,
  shareDocumentHref: "/share-document",
  postsApi: (qs: string) => `/api/posts?${qs}`,
  topicsApi: "/api/posts/topics",
  tagsApi: (limit: number) => `/api/posts/tags?limit=${limit}`,
  postApi: (slug: string) => `/api/posts/${encodeURIComponent(slug)}`,

  metadata: {
    title: "Bài viết",
    description:
      "Tổng hợp các bài viết chia sẻ về kinh nghiệm tự học lập trình online và các kỹ thuật lập trình web.",
  },
  notFoundTitle: "Không tìm thấy bài viết",

  list: {
    title: "Bài viết",
    description:
      "Tổng hợp các bài viết chia sẻ về kinh nghiệm tự học lập trình online và các kỹ thuật lập trình web.",
    allPosts: "Tất cả bài viết",
    emptyTopic: "Chủ đề này chưa có bài viết",
    emptyTag: "Chưa có bài viết nào gắn thẻ này",
    empty: "Chưa có bài viết nào",
    seeAll: "Xem tất cả bài viết",
    anonymous: "Ẩn danh",
    readMinutes: (n: number) => `${n} phút đọc`,
    prev: "Trước",
    next: "Sau",
    pageOf: (p: number, total: number) => `Trang ${p}/${total}`,
    /** Tieu de trang khi loc theo the: "#react". */
    tagTitle: (tag: string) => `#${tag}`,
  },

  /** Dau cot trai: danh muc bai viet. */
  nav: {
    heading: "Danh mục bài viết",
    all: "Tất cả bài viết",
  },

  /** Hang chip the ngay duoi tieu de trang (BlogTagBar). */
  tags: {
    label: "Chủ đề nổi bật",
  },

  /** Cot noi dung khi KHONG loc: doc nhieu nhat, banner, tung chu de. */
  overview: {
    popularTitle: "Đọc nhiều nhất",
    popularPrev: "Xem các bài trước",
    popularNext: "Xem các bài tiếp theo",
    viewAll: "Xem tất cả",
    emptyTitle: "Chưa có bài viết nào",
    emptyText: "Bài viết mới sẽ hiện ở đây ngay khi được đăng.",
    /**
     * Be ngang anh the bai: 3 the / hang (toi da ~300px khi cot noi dung rong
     * nhat), 1 the ~80% man hinh tren dien thoai.
     */
    cardImageSizes: "(min-width: 1024px) 300px, (min-width: 640px) 33vw, 80vw",
  },

  /**
   * Dai banner tu chuyen o cot noi dung. Moi banner gioi thieu mot tinh nang that
   * cua trang - sua chu / duong dan o day, khong phai dong vao component.
   * tone: "solid" nen dac mau khu, "ink" nen toi, "soft" nen nhat.
   */
  promo: {
    label: "Tính năng nổi bật",
    prev: "Banner trước",
    next: "Banner tiếp theo",
    goTo: (i: number, n: number) => `Xem banner ${i} trên ${n}`,
    slideLabel: (i: number, n: number) => `${i} / ${n}`,
    /** Mili giay giua hai lan tu chuyen. */
    intervalMs: 6000,
    slides: [
      {
        id: "courses",
        tone: "solid",
        eyebrow: "Khóa học",
        title: "Học theo lộ trình, có chứng nhận khi hoàn thành",
        text: "Bài giảng video, bài tập và bài kiểm tra trong cùng một khóa. Học lúc nào cũng được, theo tốc độ của bạn.",
        cta: "Xem khóa học",
        href: "/courses",
      },
      {
        id: "share-document",
        tone: "ink",
        eyebrow: "Chia sẻ tài liệu",
        title: "Đề cương, đề thi, slide bài giảng của các trường",
        text: "Tìm tài liệu theo trường và môn học, tải về miễn phí, hoặc đăng tài liệu của bạn để giúp người khác.",
        cta: "Khám phá tài liệu",
        href: "/share-document",
      },
      {
        id: "gpa",
        tone: "soft",
        eyebrow: "Tính điểm GPA",
        title: "Theo dõi GPA và CPA qua từng học kỳ",
        text: "Nhập điểm từng môn để biết ngay điểm trung bình, kèm công cụ tính điểm tổng kết và đổi thang 10 sang thang 4.",
        cta: "Tính điểm ngay",
        href: "/gpa-calculator",
      },
    ],
  },

  /** Phan duoi cot trai (BlogSidebar). */
  sidebar: {
    latestHeading: "Bài viết mới nhất",
    /** Banner doc. */
    banner: {
      eyebrow: "Luyện tập",
      title: "Ôn thi trắc nghiệm theo từng môn",
      text: "Chọn môn, làm đề luyện tập và xem lại câu đúng, câu sai ngay sau khi nộp bài.",
      cta: "Vào luyện đề",
      href: "/practice",
    },
    shareTitle: "Bạn có tài liệu muốn chia sẻ?",
    shareText: "Đăng đề cương, đề thi hoặc slide bài giảng để mọi người cùng tải về.",
    shareCta: "Chia sẻ tài liệu",
  },

  detail: {
    back: "Về danh sách bài viết",
    anonymous: "Ẩn danh",
    views: (n: number) => `${n} lượt xem`,
    readMinutes: (n: number) => `${n} phút đọc`,
    noOutline: "Bài viết này chưa chia mục.",
    imageSizes: "(max-width: 1152px) 100vw, 1152px",
  },
} as const;

export type BlogPromoSlide = (typeof BLOG.promo.slides)[number];
