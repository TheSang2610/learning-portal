const mongoose = require('mongoose');

/**
 * Nganh dao tao cua MOT truong (vd. "Công nghệ thông tin" cua PTIT) - do ADMIN
 * quan ly.
 *
 * Nganh thuoc rieng tung truong: CNTT cua PTIT va CNTT cua FPT la hai ban ghi,
 * moi ban mot danh sach mon rieng. Mon hoc thi la danh muc CHUNG
 * (DocumentSubject): "Triết học" chi co mot ban ghi, nhieu nganh cung chon -
 * nho vay goi y "cung mon" noi duoc tai lieu giua cac truong.
 *
 * `monHoc` luu KHOA mon (DocumentSubject.key), cung cach Document.monHocKey.
 * Doi ten mon thi documentController.updateSubject cap nhat lai mang nay.
 */
const documentMajorSchema = new mongoose.Schema({
    ten: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120,
    },
    key: {
        type: String,
        required: true,
    },
    truong: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'DocumentUniversity',
        required: true,
    },
    monHoc: {
        type: [String],
        default: [],
    },
    thuTu: {
        type: Number,
        default: 0,
    },
}, { timestamps: true });

// Trong MOT truong khong co hai nganh trung ten; hai truong thi duoc.
documentMajorSchema.index({ truong: 1, key: 1 }, { unique: true });
// Tim nganh co day mon X - khi doi ten / xoa mon.
documentMajorSchema.index({ monHoc: 1 });

module.exports = mongoose.model('DocumentMajor', documentMajorSchema);
