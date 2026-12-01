const mongoose = require('mongoose');

/**
 * Lan cuoi MOT quan tri vien mo MOT muc cua trang quan tri (bai viet, tai
 * lieu, ghi danh...). Chuong quan tri dem "moi" = ban ghi tao sau moc nay.
 *
 * VI SAO LUU MOC THAY VI GHI MOT THONG BAO CHO MOI SU KIEN:
 *   Ban ghi goc (Post, Document, Order...) da co createdAt. Dem theo moc thi
 *   khong phai chen code vao tung cho tao du lieu - them mot duong tao don hay
 *   tai lieu moi sau nay cung tu duoc dem, khong co cho nao "quen bao". Du lieu
 *   co tu truoc khi co chuong cung dem dung.
 *
 * Moi quan tri vien mot moc rieng: nguoi nay xem roi khong lam mat so cua nguoi kia.
 */
const adminSeenSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    // Khoa muc - xem SECTION_KEYS trong utils/adminActivity.js.
    muc: {
        type: String,
        required: true,
    },
    luc: {
        type: Date,
        required: true,
    },
});

adminSeenSchema.index({ user: 1, muc: 1 }, { unique: true });

module.exports = mongoose.model('AdminSeen', adminSeenSchema);
