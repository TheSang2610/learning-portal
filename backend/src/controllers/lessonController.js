const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const { uploadToCloudinary } = require('../utils/uploadCloud');
const { canViewContent } = require('../utils/contentAccess');
const { createSlug } = require('../utils/textUtils');
const { isValidVideoId, attachPlaybackUrl, videoUploadParams } = require('../utils/privateVideo');

// @desc    Chu ky de trinh duyet upload video THANG len kho kin Cloudinary
// @route   POST /api/lessons/chu-ky-video
// @access  giang vien / admin
//
// Video bai giang khong di qua backend: Vercel chi nhan request ~4.5 MB nen
// upload qua day thi video that (vai tram MB) hong tren ban production.
const getVideoSignature = async (req, res) => {
    try {
        return res.json(videoUploadParams());
    } catch (error) {
        console.error('layChuKyVideo:', error.message);
        return res.status(503).json({ message: 'Máy chủ chưa cấu hình kho lưu video' });
    }
};

const slugify = (title) => createSlug(title, { dai: 200, defaults: 'bai-hoc' });

// @desc    Thêm bài học vào khóa học
// @route   POST /api/lessons
const addLesson = async (req, res) => {
    try {
        const { courseId, title, content, order } = req.body;
        // Dang "12:30". Truoc 26/12/2026 trang tao bai co gui len ma cho nay khong doc,
        // nen moi bai tao tu giao dien deu khong co thoi luong.
        const duration = String(req.body.duration || '').match(/^\d{1,3}:[0-5]\d$/)?.[0];

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: 'Không tìm thấy khóa học' });
        }

        // Kiểm tra quyền
        if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Bạn không có quyền thêm bài học vào khóa học này' });
        }

        // Tự động tạo slug bài học
        const slug = slugify(title);

        let videoUrl = req.body.videoUrl || "";
        let documentUrl = req.body.documentUrl || "";

        // Xử lý upload file khi tạo mới
        if (req.files) {
            if (req.files['video'] && req.files['video'][0]) {
                const videoFile = req.files['video'][0];
                const videoUpload = await uploadToCloudinary(videoFile.buffer, 'video');
                videoUrl = videoUpload.secure_url.replace(/\.[^/.]+$/, ".m3u8");
            }

            if (req.files['document'] && req.files['document'][0]) {
                const documentFile = req.files['document'][0];
                const documentUpload = await uploadToCloudinary(documentFile.buffer, 'raw');
                documentUrl = documentUpload.secure_url; 
            }
        }

        // Video trinh duyet da upload THANG len kho kin (utils/privateVideo.js).
        // Co ma nay thi bo videoUrl: bai hoc chi co mot nguon video.
        let videoPublicId = '';
        if (req.body.videoPublicId) {
            if (!isValidVideoId(req.body.videoPublicId)) {
                return res.status(400).json({ message: 'Mã video không hợp lệ, vui lòng tải video lên lại' });
            }
            videoPublicId = req.body.videoPublicId;
            videoUrl = '';
        }

        const lesson = await Lesson.create({
            courseId, title, slug, content, videoUrl, videoPublicId, documentUrl, order, duration
        });

        // Cập nhật mảng lessons trong Course model
        await Course.findByIdAndUpdate(courseId, {
            $push: { lessons: lesson._id }
        });

        res.status(201).json(attachPlaybackUrl(lesson, req.user));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Lấy chi tiết một bài học bằng ID (Dành cho Admin/Sửa bài học)
// @route   GET /api/lessons/:id
const getLessonById = async (req, res) => {
    try {
        const lesson = await Lesson.findById(req.params.id);

        if (!lesson) {
            return res.status(404).json({ message: 'Không tìm thấy bài học' });
        }

        // Dang nhap thoi CHUA du. Truoc day duong nay chi co `protect`, nen mot
        // tai khoan mien phi bat ky goi thang vao day la lay duoc videoUrl cua
        // khoa co phi - di vong hoan toan qua cong 402 o enrollInCourse.
        const course = await Course.findById(lesson.courseId).select('instructor');
        if (!(await canViewContent(course, req.user))) {
            return res.status(403).json({
                message: 'Bạn cần đăng ký khóa học này để xem nội dung bài học',
                requiresEnrollment: true,
            });
        }

        res.status(200).json(attachPlaybackUrl(lesson, req.user));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Cập nhật thông tin bài học
// @route   PUT /api/lessons/:id
const updateLesson = async (req, res) => {
    try {
        const { title, content, order } = req.body;
        
        let lesson = await Lesson.findById(req.params.id);
        if (!lesson) {
            return res.status(404).json({ message: 'Không tìm thấy bài học để cập nhật' });
        }

        // Kiểm tra quyền
        const course = await Course.findById(lesson.courseId);
        if (course && course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Bạn không có quyền chỉnh sửa bài học này' });
        }

        // Form sua bai nhan videoUrl la LINK PHAT cua video kho kin (attachPlaybackUrl):
        // truoc 10/10/2026 la link ky Cloudinary, nay la /api/video/... kem ve het
        // han sau 2 gio. Bam luu khong doi gi thi form gui nguyen link do len -
        // nhan no la ghi mot link song 2 gio vao CSDL. Bo qua ca hai dang.
        if (
            lesson.videoPublicId &&
            typeof req.body.videoUrl === 'string' &&
            (req.body.videoUrl.includes('/video/authenticated/') || req.body.videoUrl.startsWith('/api/video/'))
        ) {
            delete req.body.videoUrl;
        }

        // So gia tri chu khong dung isModified: bai cu chua co truong videoPublicId,
        // gan '' vao la mongoose bao da doi du video van nhu cu.
        const videoSource = () => `${lesson.videoPublicId || ''}|${lesson.videoUrl || ''}`;
        const oldVideo = videoSource();

        // XỬ LÝ UPLOAD FILE KHI CẬP NHẬT
        if (req.files) {
            if (req.files['video'] && req.files['video'][0]) {
                const videoFile = req.files['video'][0];
                const videoUpload = await uploadToCloudinary(videoFile.buffer, 'video');
                lesson.videoUrl = videoUpload.secure_url.replace(/\.[^/.]+$/, ".m3u8");
            } else {
                lesson.videoUrl = req.body.videoUrl !== undefined ? req.body.videoUrl : lesson.videoUrl;
            }

            if (req.files['document'] && req.files['document'][0]) {
                const documentFile = req.files['document'][0];
                const documentUpload = await uploadToCloudinary(documentFile.buffer, 'raw');
                lesson.documentUrl = documentUpload.secure_url;
            } else {
                lesson.documentUrl = req.body.documentUrl !== undefined ? req.body.documentUrl : lesson.documentUrl;
            }
        } else {
            lesson.videoUrl = req.body.videoUrl !== undefined ? req.body.videoUrl : lesson.videoUrl;
            lesson.documentUrl = req.body.documentUrl !== undefined ? req.body.documentUrl : lesson.documentUrl;
        }

        // Tiến hành cập nhật dữ liệu chữ mới và cập nhật lại slug nếu đổi tiêu đề bài học
        if (title) {
            lesson.title = title;
            lesson.slug = slugify(title); 
        }
        
        // Nguon video moi: ma kho kin thang tu trinh duyet, HOAC file / link
        // moi thay cho video kin cu. Bai hoc chi giu mot nguon.
        const newId = req.body.videoPublicId;
        if (typeof newId === 'string' && newId) {
            if (!isValidVideoId(newId)) {
                return res.status(400).json({ message: 'Mã video không hợp lệ, vui lòng tải video lên lại' });
            }
            lesson.videoPublicId = newId;
            lesson.videoUrl = '';
        } else if (
            req.files?.video?.[0] ||
            (typeof req.body.videoUrl === 'string' && req.body.videoUrl.trim())
        ) {
            lesson.videoPublicId = '';
        }

        lesson.content = content !== undefined ? content : lesson.content;
        lesson.order = order !== undefined ? order : lesson.order;

        const updatedLesson = await lesson.save();
        // Video khac thi so giay da xem cua video cu het nghia, ma updateWatchTime chi
        // tang nen phai dat lai o day; muon lam bai kiem tra thi xem het video moi.
        // Bai da hoan thanh thi giu nguyen.
        if (videoSource() !== oldVideo) {
            await Enrollment.updateMany(
                { course: lesson.courseId, 'lessonProgress.lesson': lesson._id },
                { $set: { 'lessonProgress.$[lp].watchedDuration': 0, 'lessonProgress.$[lp].videoWatched': false } },
                { arrayFilters: [{ 'lp.lesson': lesson._id, 'lp.status': { $ne: 'completed' } }] },
            );
        }
        res.status(200).json(attachPlaybackUrl(updatedLesson, req.user));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Xóa một bài học
// @route   DELETE /api/lessons/:id
const deleteLesson = async (req, res) => {
    try {
        const lesson = await Lesson.findById(req.params.id);
        if (!lesson) {
            return res.status(404).json({ message: 'Không tìm thấy bài học để xóa' });
        }

        // Kiểm tra quyền (Chỉ Admin hoặc Instructor sở hữu khóa học mới được xóa)
        const course = await Course.findById(lesson.courseId);
        if (course && course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Bạn không có quyền xóa bài học này' });
        }

        // 1. Gỡ ID bài học ra khỏi mảng lessons của khóa học tương ứng
        await Course.findByIdAndUpdate(lesson.courseId, {
            $pull: { lessons: lesson._id }
        });

        // 2. Tiến hành xóa bài học khỏi bảng Lesson
        await lesson.deleteOne();

        res.status(200).json({ message: 'Xóa bài học thành công' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { addLesson, getLessonById, updateLesson, deleteLesson, getVideoSignature };