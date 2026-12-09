const mongoose = require('mongoose');

/**
 * Mot luot dung ma giam gia cua mot nguoi.
 *
 * VI SAO LA BANG RIENG CHU KHONG PHAI MANG TRONG MaGiamGia:
 *   Rang buoc "moi nguoi mot lan" phai duoc CSDL bao dam, khong phai ma nguon.
 *   Neu de mang `nguoiDaDung` trong tai lieu ma giam gia thi phep kiem se la
 *   doc-roi-ghi: hai yeu cau cua cung mot nguoi den cung luc deu doc thay
 *   "chua dung", ca hai cung ghi, va nguoi do dung ma hai lan.
 *
 *   Index duy nhat { ma, user } o day lam viec do thay: ban ghi thu hai bi
 *   CSDL tu choi, du hai yeu cau chay song song hoan toan.
 *
 * `donHang` de doi soat va de HOAN LUOT khi don bi huy - xem refundVoucherUsage
 * trong maGiamGiaController.
 */

const usageSchema = new mongoose.Schema(
    {
        ma: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'MaGiamGia',
            required: true,
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course',
        },

        soTienGiam: {
            type: Number,
            default: 0,
            min: 0,
        },

        // Rong o ban ghi cu tu thoi mua bang coin (khong sinh don chuyen khoan).
        donHang: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Order',
            default: null,
        },

        // Chep tu moiNguoiMotLan cua ma luc dat cho. Index duy nhat ben duoi chi
        // ap len luot co motLan = true.
        motLan: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true },
);

// RANG BUOC CHINH cua bang nay. Xem ghi chu dau file.
//
// Truoc 09/12/2026 index nay duy nhat VO DIEU KIEN: ma tao voi "khong gioi han
// moi nguoi" (moiNguoiMotLan = false) van chi dung duoc mot lan, lan hai CSDL
// bao trung khoa -> "Ban da dung ma nay roi". Gio chi rang buoc luot motLan.
// Khi deploy phai xoa index cu `ma_1_user_1` tren CSDL that (Mongoose khong
// tu xoa index cu), roi de autoIndex tao index moi.
usageSchema.index(
    { ma: 1, user: 1 },
    { unique: true, partialFilterExpression: { motLan: true }, name: 'ma_1_user_1_motLan' },
);

// Cho man hinh quan tri: ai da dung mot ma cu the.
usageSchema.index({ ma: 1, createdAt: -1 });

module.exports = mongoose.model('LuotDungMa', usageSchema);
