const { attachPlaybackUrl } = require('../utils/privateVideo');
const { isExpired, daysLeft } = require('../utils/accessPeriod');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const { createEnrollment, countCompletedLessons } = require('../utils/enrollment');
const Lesson = require('../models/Lesson');
const User = require('../models/User');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');


// @desc    Lấy tất cả khóa học của student
// @route   GET /api/enrollments/my-courses
const getMyEnrolledCourses = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ student: req.user._id })
            .populate('course', 'title slug thumbnail price rating instructor')
            .sort({ createdAt: -1 });

        res.json(enrollments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Lấy chi tiết enrollment của 1 khóa học
// @route   GET /api/enrollments/course/:courseId
const getEnrollmentByCourse = async (req, res) => {
    try {
        const { courseId } = req.params;

        const enrollment = await Enrollment.findOne({
            course: courseId,
            student: req.user._id
        })
            .populate('course')
            .populate({
                path: 'lessonProgress.lesson',
                select: 'title duration order content videoUrl videoPublicId'
            });

        // 🎯 SỬA CHỖ NÀY: Trả về status 200 thay vì 404
        if (!enrollment) {
            return res.status(200).json({ 
                isEnrolled: false, 
                message: 'Bạn chưa đăng ký khóa học này',
                data: null 
            });
        }

        // Nếu đã đăng ký, trả về thông tin enrollment và đính kèm thêm cờ isEnrolled: true
        // Video kho kin -> link ky, khong lo videoPublicId (utils/privateVideo.js).
        // Den day chac chan da ghi danh nen duoc xem.
        const copy = enrollment.toObject();
        copy.lessonProgress = (copy.lessonProgress || []).map((p) =>
            p && p.lesson && typeof p.lesson === 'object' ? { ...p, lesson: attachPlaybackUrl(p.lesson, req.user) } : p
        );
        res.json({
            isEnrolled: true,
            // Thoi han hoc khoa co phi (utils/accessPeriod.js): het han thi giao
            // dien hien nut gia han thay vi "Vao hoc".
            expired: isExpired(enrollment),
            daysLeft: daysLeft(enrollment),
            ...copy // Trải phẳng dữ liệu cũ của bạn ra
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Thoi luong xem do trinh duyet gui len: chuoi, so am hay NaN truoc day ghi
// thang vao CSDL. Chi nhan so giay >= 0, gioi han 24h cho mot bai.
const toWatchSeconds = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.min(n, 86400) : null;
};

// @desc    Đánh dấu bài học là đã hoàn thành (Hoặc ghi nhận tiến độ học)
// @route   PUT /api/enrollments/course/:courseId/complete-lesson
const markLessonComplete = async (req, res) => {
    try {
        const { courseId } = req.params;
        const { lessonId } = req.body;
        const watchedDuration = toWatchSeconds(req.body.watchedDuration);

        if (!lessonId) {
            return res.status(400).json({ message: 'Vui lòng cung cấp lessonId' });
        }

        const enrollment = await Enrollment.findOne({
            course: courseId,
            student: req.user._id
        });

        if (!enrollment) {
            return res.status(404).json({ message: 'Bạn chưa đăng ký khóa học này' });
        }

        const lesson = await Lesson.findById(lessonId);
        if (!lesson || lesson.courseId.toString() !== courseId) {
            return res.status(404).json({ message: 'Bài học không tồn tại trong khóa học này' });
        }

        // 1. Kiểm tra xem bài học này có bài Quiz nào bắt buộc không
        const quiz = await Quiz.findOne({ lesson: lessonId, isPublished: true });
        
        let isQuizPassed = false;
        if (quiz) {
            const passAttempt = await QuizAttempt.findOne({
                quiz: quiz._id,
                student: req.user._id,
                passed: true
            });
            if (passAttempt) {
                isQuizPassed = true;
            }
        }

        // 2. Xác định trạng thái mục tiêu: 
        // - Nếu KHÔNG CÓ quiz: Được phép 'completed'
        // - Nếu CÓ quiz: Chỉ được 'completed' nếu đã PASS quiz, ngược lại giữ là 'in_progress'
        let targetStatus = 'completed';
        let responseMessage = 'Chúc mừng! Bạn đã hoàn thành toàn bộ bài học.';

        if (quiz && !isQuizPassed) {
            targetStatus = 'in_progress';
            responseMessage = 'Hệ thống đã ghi nhận bạn xem xong bài học. Tuy nhiên, bạn cần làm ĐẠT bài Quiz của bài học này để được tính là hoàn thành 100%!';
        }

        // 3. Cập nhật vào mảng lessonProgress
        let lessonProgressIndex = enrollment.lessonProgress.findIndex(
            (lp) => lp.lesson.toString() === lessonId
        );

        if (lessonProgressIndex === -1) {
            enrollment.lessonProgress.push({
                lesson: lessonId,
                status: targetStatus,
                watchedDuration: watchedDuration || 0,
                completedAt: targetStatus === 'completed' ? new Date() : undefined
            });
        } else {
            // Bảo vệ trạng thái: Nếu trạng thái hiện tại ĐÃ LÀ 'completed' thì không hạ cấp xuống 'in_progress' nữa
            if (enrollment.lessonProgress[lessonProgressIndex].status !== 'completed') {
                enrollment.lessonProgress[lessonProgressIndex].status = targetStatus;
                if (targetStatus === 'completed') {
                    enrollment.lessonProgress[lessonProgressIndex].completedAt = new Date();
                }
            }
            
            enrollment.lessonProgress[lessonProgressIndex].watchedDuration = 
                watchedDuration || enrollment.lessonProgress[lessonProgressIndex].watchedDuration;
        }

        enrollment.lastAccessedAt = new Date();

        // 4. Tính toán tổng tiến độ khóa học
        const currentCourse = await Course.findById(courseId);
        if (!currentCourse) {
            return res.status(404).json({ message: 'Không tìm thấy thông tin khóa học để tính tiến độ' });
        }

        const totalLessons = currentCourse.lessons.length;
        const completedLessonsCount = countCompletedLessons(enrollment.lessonProgress, currentCourse.lessons);
        enrollment.totalProgress = totalLessons > 0 ? Math.round((completedLessonsCount / totalLessons) * 100) : 0;

        if (enrollment.totalProgress === 100 && enrollment.status === 'active') {
            enrollment.status = 'completed';
            enrollment.completedAt = new Date();
        }

        const savedEnrollment = await enrollment.save();
        
        await savedEnrollment.populate({
            path: 'lessonProgress.lesson',
            select: 'title duration'
        });

        res.json({
            message: responseMessage,
            status: targetStatus, 
            data: savedEnrollment
        });

    } catch (error) {
        console.error("LỖI TẠI MARK_LESSON_COMPLETE:", error);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Bắt đầu học bài
// @route   PUT /api/enrollments/course/:courseId/start-lesson
const startLesson = async (req, res) => {
    try {
        const { courseId } = req.params;
        const { lessonId } = req.body;

        if (!lessonId) {
            return res.status(400).json({ message: 'Vui lòng cung cấp lessonId' });
        }

        const enrollment = await Enrollment.findOne({
            course: courseId,
            student: req.user._id
        });

        if (!enrollment) {
            return res.status(404).json({ message: 'Bạn chưa đăng ký khóa học này' });
        }

        const lesson = await Lesson.findById(lessonId);
        if (!lesson || lesson.courseId.toString() !== courseId) {
            return res.status(404).json({ message: 'Bài học không tồn tại' });
        }

        // Kiểm tra xem đã có progress chưa
        let lessonProgressIndex = enrollment.lessonProgress.findIndex(
            (lp) => lp.lesson.toString() === lessonId
        );

        if (lessonProgressIndex === -1) {
            enrollment.lessonProgress.push({
                lesson: lessonId,
                status: 'in_progress',
                watchedDuration: 0
            });
        } else if (enrollment.lessonProgress[lessonProgressIndex].status === 'not_started') {
            enrollment.lessonProgress[lessonProgressIndex].status = 'in_progress';
        }

        enrollment.lastAccessedAt = new Date();
        const updatedEnrollment = await enrollment.save();

        res.json(updatedEnrollment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Cập nhật thời gian xem video
// @route   PUT /api/enrollments/course/:courseId/update-watch-time
const updateWatchTime = async (req, res) => {
    try {
        const { courseId } = req.params;
        const { lessonId } = req.body;
        const watchedDuration = toWatchSeconds(req.body.watchedDuration);

        if (!lessonId || watchedDuration === null) {
            return res.status(400).json({ message: 'Vui lòng cung cấp lessonId và watchedDuration' });
        }

        const enrollment = await Enrollment.findOne({
            course: courseId,
            student: req.user._id
        });

        if (!enrollment) {
            return res.status(404).json({ message: 'Bạn chưa đăng ký khóa học này' });
        }

        const lessonProgressIndex = enrollment.lessonProgress.findIndex(
            (lp) => lp.lesson.toString() === lessonId
        );

        if (lessonProgressIndex === -1) {
            return res.status(404).json({ message: 'Chưa bắt đầu học bài này' });
        }

        enrollment.lessonProgress[lessonProgressIndex].watchedDuration = watchedDuration;
        enrollment.lastAccessedAt = new Date();

        const updatedEnrollment = await enrollment.save();
        res.json(updatedEnrollment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Lấy thống kê tiến độ học
// @route   GET /api/enrollments/course/:courseId/progress
const getProgressStats = async (req, res) => {
    try {
        const { courseId } = req.params;

        const enrollment = await Enrollment.findOne({
            course: courseId,
            student: req.user._id
        }).populate({
            path: 'lessonProgress.lesson',
            select: 'title duration order'
        });

        if (!enrollment) {
            return res.status(404).json({ message: 'Bạn chưa đăng ký khóa học này' });
        }

        // Tính toán thống kê từ mảng lessonProgress mới
        //
        // Chi can DEM so bai hoc, nen chi lay truong `lessons` va lay ve doi
        // tuong thuong. Truoc day cho nay keo ca ban ghi khoa hoc - mo ta,
        // anh bia, danh sach review... - roi vut het di chi de doc mot con so.
        const course = await Course.findById(courseId).select('lessons').lean();
        const totalLessons = course?.lessons?.length || 0;
        
        // Đếm các bài học có trạng thái là completed trong mảng lessonProgress
        const completedLessonsCount = countCompletedLessons(enrollment.lessonProgress, course?.lessons);

        const progressPercentage = totalLessons > 0 
            ? Math.round((completedLessonsCount / totalLessons) * 100)
            : 0;

        const stats = {
            totalLessons,
            completedLessons: completedLessonsCount,
            inProgressLessons: enrollment.lessonProgress.filter(
                (lp) => lp.status === 'in_progress'
            ).length,
            progressPercentage,
            completionStatus: enrollment.status,
            lastAccessedAt: enrollment.lastAccessedAt,
            completedAt: enrollment.completedAt,
            lessonDetails: enrollment.lessonProgress.map((lp) => ({
                lesson: lp.lesson,
                status: lp.status,
                watchedDuration: lp.watchedDuration,
                completedAt: lp.completedAt
            }))
        };

        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Đánh dấu khóa học là hoàn thành
// @route   PUT /api/enrollments/course/:courseId/complete-course
const completeCourse = async (req, res) => {
    try {
        const { courseId } = req.params;

        const enrollment = await Enrollment.findOne({
            course: courseId,
            student: req.user._id
        });

        if (!enrollment) {
            return res.status(404).json({ message: 'Bạn chưa đăng ký khóa học này' });
        }

        // Chi dem bai hoc - khong can ca ban ghi khoa hoc. Xem ghi chu o
        // getProgressStats.
        const course = await Course.findById(courseId).select('lessons').lean();
        // Khoa hoc da bi xoa: phai chan han. Neu de roi xuong duoi voi
        // totalLessons = 0 thi dieu kien "da hoc het bai" thanh dung ngay ca
        // khi hoc vien chua hoc bai nao - cap chung nhan khong.
        if (!course) {
            return res.status(404).json({ message: 'Khóa học không tồn tại' });
        }
        const totalLessons = course.lessons?.length || 0;
        const completedLessonsCount = countCompletedLessons(enrollment.lessonProgress, course?.lessons);

        // Khoa chua co bai nao: 0 < 0 la sai nen truoc 09/12/2026 ghi danh xong
        // bam "hoan thanh" la qua, roi lay chung nhan cho khoa chua hoc gi.
        if (totalLessons === 0 || completedLessonsCount < totalLessons) {
            return res.status(400).json({
                message: `Bạn chưa hoàn thành tất cả bài học (${completedLessonsCount}/${totalLessons})`
            });
        }

        enrollment.status = 'completed';
        enrollment.completedAt = new Date();
        enrollment.totalProgress = 100;

        const updatedEnrollment = await enrollment.save();
        res.json(updatedEnrollment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Đăng ký khóa học mới (Miễn phí hoặc xử lý sau khi thanh toán)
// @route   POST /api/enrollments/course/:courseId/enroll
const enrollInCourse = async (req, res) => {
    try {
        const { courseId } = req.params;

        const course = await Course.findById(courseId).select('price');
        if (!course) {
            return res.status(404).json({ message: 'Khóa học không tồn tại' });
        }

        // CHAN KHOA CO PHI.
        //
        // Duong nay moi la duong giao dien that su goi (POST /api/enrollments/
        // :courseId). Con POST /api/courses/:id/enroll la mot ban trung lap
        // khong ai goi - chan mot ben ma quen ben kia thi coi nhu khong chan.
        if (course.price > 0) {
            const Order = require('../models/Order');
            // ordersContainingCourse: khoa co the nam trong don gio hang (truong `courses`).
            const paidOrder = await Order.findOne({
                ...require('../utils/orderCourses').ordersContainingCourse(courseId),
                student: req.user._id,
                status: 'paid'
            });

            if (!paidOrder) {
                return res.status(402).json({
                    message: 'Khóa học này có phí, vui lòng thanh toán trước',
                    requiresPayment: true,
                    price: course.price
                });
            }
        }

        const { enrollment, created } = await createEnrollment(courseId, req.user._id);

        if (!created) {
            return res.status(400).json({ message: 'Bạn đã đăng ký khóa học này rồi' });
        }

        const update = await Course.findById(courseId).select('studentsCount');

        return res.status(201).json({
            message: 'Đăng ký khóa học thành công',
            enrollment,
            studentsCount: update?.studentsCount
        });
    } catch (error) {
        console.error('enrollInCourse:', error.message);
        return res.status(500).json({ message: 'Không đăng ký được khóa học' });
    }
};

// @desc    Hủy đăng ký khóa học
// @route   PUT /api/enrollments/course/:courseId/drop
const dropCourse = async (req, res) => {
    try {
        const { courseId } = req.params;

        const enrollment = await Enrollment.findOne({
            course: courseId,
            student: req.user._id
        });

        if (!enrollment) {
            return res.status(404).json({ message: 'Bạn chưa đăng ký khóa học này' });
        }

        enrollment.status = 'dropped';
        const updatedEnrollment = await enrollment.save();

        res.json(updatedEnrollment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Lấy danh sách students đăng ký khóa học (instructor only)
// @route   GET /api/enrollments/course/:courseId/students
const getCourseStudents = async (req, res) => {
    try {
        const { courseId } = req.params;

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: 'Khóa học không tồn tại' });
        }

        if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Bạn không có quyền xem danh sách này' });
        }

        // Đọc danh sách học viên từ bảng Enrollment thay vì mảng của Course
        const enrollments = await Enrollment.find({ course: courseId })
            .populate('student', 'name email avatar')
            .sort({ createdAt: -1 });

        res.json(enrollments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Helper function: Cập nhật tiến độ enrollment dựa vào trạng thái bài học
const updateEnrollmentProgress = async (enrollment, courseId) => {
    try {
        const course = await Course.findById(courseId);
        if (!course) return;

        const totalLessons = course.lessons.length;
        const completedLessonsCount = countCompletedLessons(enrollment.lessonProgress, course?.lessons);

        const totalProgress = totalLessons > 0
            ? Math.round((completedLessonsCount / totalLessons) * 100)
            : 0;

        enrollment.totalProgress = totalProgress;

        if (totalProgress === 100 && enrollment.status === 'active') {
            enrollment.status = 'completed';
            enrollment.completedAt = new Date();
        }
    } catch (error) {
        console.error('Lỗi cập nhật tiến độ:', error.message);
    }
};

module.exports = {
    getMyEnrolledCourses,
    getEnrollmentByCourse,
    markLessonComplete,
    startLesson,
    updateWatchTime,
    getProgressStats,
    completeCourse,
    enrollInCourse, 
    dropCourse,
    getCourseStudents
};