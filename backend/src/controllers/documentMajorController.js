/**
 * Nganh dao tao cua tung truong (xem models/DocumentMajor.js). Doc cong khai,
 * them / sua / xoa chi admin.
 */
const mongoose = require('mongoose');
const Document = require('../models/Document');
const DocumentMajor = require('../models/DocumentMajor');
const DocumentSubject = require('../models/DocumentSubject');
const DocumentUniversity = require('../models/DocumentUniversity');
const { normalizeSubject } = require('../utils/rankDocuments');
const { validateMajorName, parseOrder } = require('../utils/documentMajor');

// Cung dieu kien "dang hien" voi documentController.
const VISIBLE = { daAn: { $ne: true } };
const MAX_MAJOR_SUBJECTS = 300;
const DUPLICATE = 'Trường này đã có ngành trùng tên';

/**
 * Danh sach mon admin gui len -> mang KHOA mon co that, khong trung, giu thu
 * tu. Mon khong con trong danh muc thi bo qua. Tra { loi } neu sai dinh dang.
 */
const readSubjectList = async (tho) => {
    if (!Array.isArray(tho) || tho.some((x) => typeof x !== 'string')) {
        return { loi: 'Danh sách môn phải là mảng khóa môn' };
    }
    if (tho.length > MAX_MAJOR_SUBJECTS) {
        return { loi: `Tối đa ${MAX_MAJOR_SUBJECTS} môn cho một ngành` };
    }
    const keys = [...new Set(tho.map(normalizeSubject).filter(Boolean))];
    const exists = new Set(await DocumentSubject.distinct('key', { key: { $in: keys } }));
    return { monHoc: keys.filter((k) => exists.has(k)) };
};

const toResponse = (n, soTaiLieu = 0) => ({
    _id: n._id,
    ten: n.ten,
    key: n.key,
    truong: String(n.truong),
    monHoc: n.monHoc || [],
    thuTu: n.thuTu || 0,
    soTaiLieu,
});

/**
 * Doi nganh nguoi dung chon thanh nganh THAT, thuoc DUNG truong da chon. Dung
 * chung cho createDocument va updateDocument.
 *
 * `tho` la _id nganh; rong -> khong chon nganh. `truongKey` la khoa truong da
 * qua validateSchool - nganh khong co nghia khi chua chon truong.
 *
 * Tra { ok: true, nganh, nganhId } hoac { ok: false, body }.
 */
const validateMajor = async (tho, truongKey) => {
    const id = typeof tho === 'string' ? tho.trim() : '';
    if (!id) return { ok: true, nganh: '', nganhId: null };

    const fail = (message) => ({ ok: false, body: { message, field: 'nganh' } });
    if (!truongKey) return fail('Chọn trường trước khi chọn ngành');
    if (!mongoose.Types.ObjectId.isValid(id)) return fail('Ngành không hợp lệ');

    const [n, t] = await Promise.all([
        DocumentMajor.findById(id).select('ten truong').lean(),
        DocumentUniversity.findOne({ key: truongKey }).select('_id').lean(),
    ]);
    if (!n || !t || String(n.truong) !== String(t._id)) {
        return fail('Ngành không thuộc trường đã chọn. Vui lòng chọn lại.');
    }
    return { ok: true, nganh: n.ten, nganhId: n._id };
};

// @desc    Nganh cua mot truong (?truong=<khoa truong>), hoac tat ca nganh
// @route   GET /api/documents/nganh
const getMajors = async (req, res) => {
    try {
        const filter = {};
        if (req.query.truong !== undefined) {
            const key = normalizeSubject(String(req.query.truong));
            const t = key ? await DocumentUniversity.findOne({ key }).select('_id').lean() : null;
            // Truong khong co -> danh sach rong, khong phai loi: o chon nganh chi an di.
            if (!t) return res.json([]);
            filter.truong = t._id;
        }

        const [items, tally] = await Promise.all([
            DocumentMajor.find(filter).sort({ thuTu: 1, ten: 1 }).lean(),
            Document.aggregate([
                { $match: { ...VISIBLE, nganhId: { $ne: null } } },
                { $group: { _id: '$nganhId', so: { $sum: 1 } } },
            ]),
        ]);
        const countByMajor = new Map(tally.map((d) => [String(d._id), d.so]));
        res.json(items.map((n) => toResponse(n, countByMajor.get(String(n._id)) || 0)));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Them nganh cho mot truong
// @route   POST /api/documents/nganh   { ten, truong: <_id truong>, monHoc?: [khoa], thuTu? }
const addMajor = async (req, res) => {
    try {
        const body = req.body || {};
        const k = validateMajorName(body.ten);
        if (k.loi) return res.status(400).json({ message: k.loi });

        if (typeof body.truong !== 'string' || !mongoose.Types.ObjectId.isValid(body.truong)) {
            return res.status(400).json({ message: 'Vui lòng chọn trường của ngành' });
        }
        const t = await DocumentUniversity.findById(body.truong).select('_id').lean();
        if (!t) return res.status(400).json({ message: 'Trường không tồn tại' });

        let monHoc = [];
        if (body.monHoc !== undefined) {
            const dm = await readSubjectList(body.monHoc);
            if (dm.loi) return res.status(400).json({ message: dm.loi });
            monHoc = dm.monHoc;
        }
        const thuTu = parseOrder(body.thuTu);
        if (thuTu === null) return res.status(400).json({ message: 'Thứ tự phải là số nguyên' });

        if (await DocumentMajor.exists({ truong: t._id, key: k.key })) {
            return res.status(409).json({ message: DUPLICATE });
        }
        const n = await DocumentMajor.create({ ten: k.ten, key: k.key, truong: t._id, monHoc, thuTu });
        res.status(201).json(toResponse(n));
    } catch (error) {
        if (error && error.code === 11000) return res.status(409).json({ message: DUPLICATE });
        res.status(500).json({ message: error.message });
    }
};

// @desc    Sua nganh: doi ten, danh sach mon, thu tu
// @route   PUT /api/documents/nganh/:id   { ten?, monHoc?, thuTu? }
const editMajor = async (req, res) => {
    try {
        const n = await DocumentMajor.findById(req.params.id);
        if (!n) return res.status(404).json({ message: 'Không tìm thấy ngành' });
        const body = req.body || {};

        if (body.monHoc !== undefined) {
            const dm = await readSubjectList(body.monHoc);
            if (dm.loi) return res.status(400).json({ message: dm.loi });
            n.monHoc = dm.monHoc;
        }
        if (body.thuTu !== undefined) {
            const so = parseOrder(body.thuTu);
            if (so === null) return res.status(400).json({ message: 'Thứ tự phải là số nguyên' });
            n.thuTu = so;
        }

        let renamed = false;
        if (body.ten !== undefined) {
            const k = validateMajorName(body.ten);
            if (k.loi) return res.status(400).json({ message: k.loi });
            if (k.key !== n.key && (await DocumentMajor.exists({ truong: n.truong, key: k.key }))) {
                return res.status(409).json({ message: DUPLICATE });
            }
            renamed = k.ten !== n.ten;
            n.ten = k.ten;
            n.key = k.key;
        }

        await n.save();
        // Tai lieu chep ten nganh - doi theo.
        const { modifiedCount } = renamed
            ? await Document.updateMany({ nganhId: n._id }, { nganh: n.ten })
            : { modifiedCount: 0 };
        res.json({ ...toResponse(n), soTaiLieuDaCapNhat: modifiedCount });
    } catch (error) {
        if (error && error.code === 11000) return res.status(409).json({ message: DUPLICATE });
        res.status(500).json({ message: error.message });
    }
};

// @desc    Xoa nganh - tai lieu cua nganh giu nguyen, chi bo gan nganh
// @route   DELETE /api/documents/nganh/:id
const deleteMajor = async (req, res) => {
    try {
        const n = await DocumentMajor.findById(req.params.id);
        if (!n) return res.status(404).json({ message: 'Không tìm thấy ngành' });
        const { modifiedCount } = await Document.updateMany(
            { nganhId: n._id },
            { nganh: '', nganhId: null },
        );
        await n.deleteOne();
        res.json({ message: 'Đã xóa ngành', soTaiLieuDaGo: modifiedCount });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getMajors, addMajor, editMajor, deleteMajor, validateMajor };
