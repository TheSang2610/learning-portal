const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true
    },

    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },

    comment: {
        type: String,
        required: true,
        minlength: 10,
        maxlength: 2000
    },

    helpful: {
        type: Number,
        default: 0
    },

    unhelpful: {
        type: Number,
        default: 0
    },

    // Ai da bam, de moi nguoi chi bam mot lan. select:false de danh sach danh
    // gia cong khai khong keo theo mang id nguoi dung.
    helpfulBy: { type: [mongoose.Schema.Types.ObjectId], select: false, default: [] },
    unhelpfulBy: { type: [mongoose.Schema.Types.ObjectId], select: false, default: [] },

    isVerifiedPurchase: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

// Đảm bảo mỗi student chỉ review 1 lần cho 1 course
reviewSchema.index({ course: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
