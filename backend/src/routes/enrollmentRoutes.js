const express = require('express');
const router = express.Router();
const { guardObjectIds } = require('../middlewares/validObjectId');

// Chan id sai dinh dang -> 404 thay vi 500. Xem middlewares/validObjectId.js
guardObjectIds(router);

const {
    getMyEnrolledCourses,
    getEnrollmentByCourse,
    markLessonComplete,
    startLesson,
    updateWatchTime,
    getProgressStats,
    completeCourse,
    enrollInCourse
} = require('../controllers/enrollmentController');

const { protect } = require('../middlewares/authMiddleware');

// Tất cả các route dưới đây đều yêu cầu đăng nhập
router.use(protect);

// 1. Các route dạng tĩnh (Static) phải đưa lên ĐẦU để tránh bị trùng với param :courseId
router.get('/my-courses', getMyEnrolledCourses);

// 2. Các route thao tác theo courseId cụ thể (Dynamic)
router.route('/:courseId')
    .get(getEnrollmentByCourse) // Lấy chi tiết đăng ký
    .post(enrollInCourse);

router.route('/:courseId/progress')
    .get(getProgressStats); // Lấy thống kê tiến độ

// 3. Các hành động thay đổi trạng thái học tập (PUT)
router.put('/:courseId/start-lesson', startLesson);
router.put('/:courseId/update-watch-time', updateWatchTime);
router.put('/:courseId/complete-lesson', markLessonComplete);
router.put('/:courseId/complete-course', completeCourse);

module.exports = router;