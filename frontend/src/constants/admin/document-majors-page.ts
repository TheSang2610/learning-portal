/** Chu va gioi han cua trang /admin/document-majors (nganh cua tung truong). */
export const ADMIN_DOCUMENT_MAJORS = {
  title: "Ngành",
  intro:
    "Mỗi trường có nhiều ngành, mỗi ngành có danh sách môn riêng chọn từ danh mục môn học chung. Khi đăng tài liệu, chọn trường và ngành thì danh sách môn chỉ còn môn của ngành đó.",
  /** Tran mon mot nganh - khop MAX_MAJOR_SUBJECTS ben backend. */
  maxSubjects: 300,
  maxLength: 120,

  add: "Thêm ngành",
  schoolLabel: "Trường:",
  pickSchool: "— Chọn trường —",
  schoolOption: (name: string, majors?: number) =>
    majors ? `${name} (${majors} ngành)` : name,
  loading: "Đang tải…",
  loadingMajors: "Đang tải ngành…",
  noSchool: "Chưa có trường nào. Thêm trường ở trang Trường đại học trước.",
  schoolsLink: "Trường đại học",
  noMajor: (school: string) => `${school} chưa có ngành nào.`,
  addFirst: "Thêm ngành đầu tiên",
  count: (subjects: number, docs: number) => `${subjects} môn · ${docs} tài liệu`,
  editTitle: "Sửa tên, môn học",
  editAria: (name: string) => `Sửa ${name}`,
  deleteTitle: "Xóa ngành (tài liệu giữ nguyên)",
  deleteAria: (name: string) => `Xóa ${name}`,
  closeAria: "Đóng",

  form: {
    addTitle: "Thêm ngành",
    editTitle: (name: string) => `Sửa ngành "${name}"`,
    school: "Trường",
    name: "Tên ngành",
    nameHint: "Đổi tên thì các tài liệu đang gắn ngành này cũng đổi theo.",
    namePlaceholder: "VD: Công nghệ thông tin",
    order: "Thứ tự hiển thị",
    orderHint: "Số nhỏ hiện trước.",
    subjects: (n: number) => `Môn học của ngành (${n})`,
    subjectsHint:
      "Bấm để chọn / bỏ chọn. Môn chưa có trong danh mục thì thêm ở trang Môn học trước.",
    noSubjects: "Danh mục môn học đang trống.",
    subjectsLink: "Thêm môn",
    cancel: "Hủy",
    save: "Lưu thay đổi",
    create: "Thêm ngành",
    orderInvalid: "Thứ tự phải là số nguyên.",
  },

  messages: {
    loadFailed: "Không tải được danh sách trường / môn học.",
    majorsFailed: "Không tải được danh sách ngành.",
    added: (name: string, subjects: number, school: string) =>
      `Đã thêm ngành "${name}" (${subjects} môn) cho ${school}.`,
    updated: (name: string, subjects: number) =>
      `Đã cập nhật ngành "${name}" (${subjects} môn).`,
    updatedDocs: (name: string, docs: number) =>
      `Đã cập nhật ngành "${name}" và ${docs} tài liệu của ngành.`,
    saveFailed: "Không lưu được ngành.",
    confirmDelete: (name: string, docs: number) =>
      `Xóa ngành "${name}"? ${docs} tài liệu đang gắn ngành này sẽ thành "không có ngành" (tài liệu không bị xóa).`,
    deleted: (name: string) => `Đã xóa ngành "${name}".`,
    deleteFailed: "Không xóa được ngành.",
  },
} as const;
