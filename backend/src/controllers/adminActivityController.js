/**
 * Chuong thong bao cua trang quan tri: muc nao co gi moi tu lan cuoi quan tri
 * vien mo muc do, va ai vua lam gi.
 *
 * Phan thuan (moc dem, cach doc tung ban ghi) o utils/adminActivity.js.
 */

const AdminSeen = require('../models/AdminSeen');
const Course = require('../models/Course');
const Document = require('../models/Document');
const Enrollment = require('../models/Enrollment');
const Order = require('../models/Order');
const Post = require('../models/Post');
const Review = require('../models/Review');
const User = require('../models/User');
const { SECTION_KEYS, sinceFor, keysToMark, toItem } = require('../utils/adminActivity');

// So dong gan day moi muc. Chuong chi hien chung nay (tab "Tat ca" gop moi muc,
// tab tung muc hien rieng), con lai xem o trang cua muc.
const RECENT_LIMIT = 10;
// avatar: chuong hien anh nguoi lam (khong co thi chu viet tat).
const WHO = 'name email avatar';

/**
 * Nguon cua tung muc. Viec do CHINH quan tri vien dang xem lam van hien va van
 * dem (dong do ghi "Ban") - truoc day bi loc bo, nen admin tu dang bai thi
 * chuong cu bao "Chua co gi moi". Chi loc tai khoan admin o muc users.
 */
const SOURCES = {
    documents: {
        model: Document,
        filter: () => ({}),
        select: 'title uploader createdAt',
        populate: [['uploader', WHO]],
    },
    posts: {
        model: Post,
        filter: () => ({}),
        select: 'title author createdAt',
        populate: [['author', WHO]],
    },
    courses: {
        model: Course,
        filter: () => ({}),
        select: 'title instructor createdAt',
        populate: [['instructor', WHO]],
    },
    enrollments: {
        model: Enrollment,
        filter: () => ({}),
        select: 'student course createdAt',
        populate: [['student', WHO], ['course', 'title']],
    },
    orders: {
        model: Order,
        filter: () => ({}),
        select: 'code amount status student createdAt',
        populate: [['student', WHO]],
    },
    reviews: {
        model: Review,
        filter: () => ({}),
        select: 'student course rating comment createdAt',
        populate: [['student', WHO], ['course', 'title']],
    },
    users: {
        model: User,
        filter: () => ({ role: { $ne: 'admin' } }),
        select: 'name email avatar role createdAt',
        populate: [],
    },
};

/**
 * Mot muc: so moi (sau moc da xem) + RECENT_LIMIT dong gan nhat.
 *
 * Dong gan nhat KHONG loc theo moc: danh dau da xem chi xoa so va phan to noi,
 * danh sach van con (truoc day mo trang cua muc la muc bien mat khoi chuong).
 * Hong thi tra rong, khong keo ca chuong.
 */
const readSection = async (key, me, since) => {
    const src = SOURCES[key];
    const base = src.filter();
    try {
        let find = src.model.find(base).sort({ createdAt: -1 }).limit(RECENT_LIMIT).select(src.select);
        for (const [path, fields] of src.populate) find = find.populate(path, fields);

        const [moi, docs] = await Promise.all([
            src.model.countDocuments({ ...base, createdAt: { $gt: since } }),
            find.lean(),
        ]);
        return { moi, ganDay: docs.map((d) => toItem(key, d, { since, me })) };
    } catch (error) {
        console.error(`[chuong-quan-tri] ${key}:`, error.message);
        return { moi: 0, ganDay: [] };
    }
};

/**
 * @route   GET /api/admin/hoat-dong-moi
 * @access  admin
 */
const getAdminActivity = async (req, res) => {
    try {
        const me = req.user._id;
        const seenRows = await AdminSeen.find({ user: me }).select('muc luc').lean();
        const seen = Object.fromEntries(seenRows.map((r) => [r.muc, r.luc]));
        const now = new Date();

        const sections = await Promise.all(
            SECTION_KEYS.map(async (key) => [key, await readSection(key, me, sinceFor(seen, key, now))]),
        );

        res.json({
            tong: sections.reduce((sum, [, s]) => sum + s.moi, 0),
            muc: Object.fromEntries(sections),
        });
    } catch (error) {
        console.error('[chuong-quan-tri]', error.message);
        res.status(500).json({ message: 'Không đọc được thông báo quản trị.' });
    }
};

/**
 * Danh dau da xem mot muc ("muc": "orders"...) hoac moi muc ("muc": "tat-ca").
 *
 * @route   PUT /api/admin/hoat-dong-moi/da-xem
 * @access  admin
 */
const markActivitySeen = async (req, res) => {
    try {
        const keys = keysToMark(req.body?.muc);
        if (keys.length === 0) {
            return res.status(400).json({ message: 'Mục không hợp lệ.' });
        }

        const now = new Date();
        await AdminSeen.bulkWrite(
            keys.map((muc) => ({
                updateOne: {
                    filter: { user: req.user._id, muc },
                    update: { $set: { luc: now } },
                    upsert: true,
                },
            })),
        );

        res.json({ daXem: keys });
    } catch (error) {
        console.error('[chuong-quan-tri]', error.message);
        res.status(500).json({ message: 'Không cập nhật được thông báo quản trị.' });
    }
};

module.exports = { getAdminActivity, markActivitySeen };
