/**
 * Phan thuan (khong dung CSDL) cua chuong quan tri: muc nao co, moc dem tinh
 * tu dau, va moi ban ghi doc thanh "ai - lam gi - voi cai gi" ra sao.
 * Doc/ghi CSDL nam o controllers/adminActivityController.js.
 */

// Thu tu o day la thu tu cac nhom trong chuong.
const SECTION_KEYS = ['documents', 'posts', 'courses', 'enrollments', 'orders', 'reviews', 'users'];

// Quan tri vien chua mo muc nao lan nao thi dem tu 7 ngay truoc. Dem tu dau
// thi lan dau dang nhap chuong bao hang nghin muc - con so vo nghia.
const DEFAULT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const isSectionKey = (key) => SECTION_KEYS.includes(key);

/**
 * Moc dem cua mot muc: lan cuoi quan tri vien mo muc do, chua mo thi 7 ngay truoc.
 * @param {Record<string, Date|string>} seen  muc -> luc (tu AdminSeen)
 */
const sinceFor = (seen, key, now = new Date()) => {
    const at = seen && seen[key] ? new Date(seen[key]) : null;
    return at && !Number.isNaN(at.getTime()) ? at : new Date(now.getTime() - DEFAULT_WINDOW_MS);
};

/**
 * Body "muc" cua PUT da-xem -> danh sach khoa can danh dau. "tat-ca" = moi muc.
 * Khoa la thi tra ve mang rong de controller tra 400.
 */
const keysToMark = (muc) => {
    if (muc === 'tat-ca') return [...SECTION_KEYS];
    return isSectionKey(muc) ? [muc] : [];
};

// Ten hien thi: ten, khong co thi phan truoc @ cua email. Nguoi da bi xoa thi
// populate tra ve null - van phai hien duoc dong thong bao.
const nameOf = (user) =>
    (user && typeof user.name === 'string' && user.name.trim()) ||
    (user && typeof user.email === 'string' && user.email.split('@')[0]) ||
    'Người dùng đã xoá';

const shorten = (text, max) => {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

const ROLE_LABEL = { student: 'Học viên', instructor: 'Giảng viên', admin: 'Quản trị viên' };
const ORDER_STATUS = {
    pending: 'chờ thanh toán',
    paid: 'đã thanh toán',
    cancelled: 'đã huỷ',
    expired: 'hết hạn',
};
const vnd = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;

/**
 * Moi muc: ban ghi (lean, da populate) -> { ai, tieuDe, moTa }.
 * "Lam gi" (da dang bai, da dat don...) do giao dien ghep theo muc.
 */
const FORMATTERS = {
    documents: (d) => ({ ai: nameOf(d.uploader), tieuDe: shorten(d.title, 120), moTa: '' }),
    posts: (d) => ({ ai: nameOf(d.author), tieuDe: shorten(d.title, 120), moTa: '' }),
    courses: (d) => ({ ai: nameOf(d.instructor), tieuDe: shorten(d.title, 120), moTa: '' }),
    enrollments: (d) => ({
        ai: nameOf(d.student),
        tieuDe: shorten(d.course?.title || 'Khóa học đã xoá', 120),
        moTa: '',
    }),
    orders: (d) => ({
        ai: nameOf(d.student),
        tieuDe: d.code || 'Đơn hàng',
        moTa: `${vnd(d.amount)} · ${ORDER_STATUS[d.status] || d.status || ''}`.trim(),
    }),
    reviews: (d) => ({
        ai: nameOf(d.student),
        tieuDe: shorten(d.course?.title || 'Khóa học đã xoá', 120),
        moTa: [`${d.rating || 0}★`, shorten(d.comment, 80)].filter(Boolean).join(' · '),
    }),
    users: (d) => ({ ai: nameOf(d), tieuDe: ROLE_LABEL[d.role] || 'Người dùng', moTa: '' }),
};

// Truong chi nguoi lam cua tung muc. Muc users: chinh ban ghi la nguoi do.
const ACTOR_FIELD = {
    documents: 'uploader',
    posts: 'author',
    courses: 'instructor',
    enrollments: 'student',
    orders: 'student',
    reviews: 'student',
    users: null,
};

/** Id nguoi lam (chuoi) - da populate hay chua deu doc duoc; khong co thi null. */
const actorIdOf = (key, doc) => {
    const field = ACTOR_FIELD[key];
    const actor = field ? doc?.[field] : doc;
    if (!actor) return null;
    const id = actor._id ?? actor;
    return id ? String(id) : null;
};

/** Anh dai dien cua nguoi lam (chuoi URL), khong co thi chuoi rong. */
const avatarOf = (key, doc) => {
    const field = ACTOR_FIELD[key];
    const actor = field ? doc?.[field] : doc;
    return actor && typeof actor.avatar === 'string' ? actor.avatar.trim() : '';
};

/**
 * Ban ghi -> mot dong trong chuong.
 *
 * - moi:    tao SAU moc da xem cua muc (giao dien to noi dong nay).
 * - cuaBan: chinh quan tri vien dang xem lam (giao dien ghi "Ban" thay ten).
 * - anh:    anh dai dien nguoi lam, rong thi giao dien hien chu viet tat.
 *
 * @param {{ since?: Date, me?: unknown }} [opts]
 */
const toItem = (key, doc, { since, me } = {}) => {
    const at = doc.createdAt ? new Date(doc.createdAt) : null;
    const actor = actorIdOf(key, doc);
    return {
        _id: String(doc._id),
        luc: doc.createdAt,
        ...FORMATTERS[key](doc),
        anh: avatarOf(key, doc),
        moi: Boolean(since && at && at.getTime() > new Date(since).getTime()),
        cuaBan: Boolean(me && actor && actor === String(me)),
    };
};

module.exports = {
    SECTION_KEYS,
    DEFAULT_WINDOW_MS,
    isSectionKey,
    sinceFor,
    keysToMark,
    nameOf,
    actorIdOf,
    avatarOf,
    toItem,
};
