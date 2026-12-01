const express = require('express');
const router = express.Router();
const { guardObjectIds } = require('../middlewares/validObjectId');

// Chan id sai dinh dang -> 404 thay vi 500. Xem middlewares/validObjectId.js
guardObjectIds(router);
const { protect, admin } = require('../middlewares/authMiddleware');
const {
    // Dashboard
    getDashboardStatistics,
    getDashboardActivity,

    // Users Management
    getAllUsers,
    getUserDetails,
    createUserAdmin,
    updateUserAdmin,
    updateUserStatus,
    deleteUserAdmin,

    // Courses Management
    getAllCourses,
    getCourseDetailsAdmin,
    updateCoursePublishStatus,
    deleteCourseAdmin,

    // Enrollments Management
    getAllEnrollments,
    getEnrollmentDetailsAdmin,
    updateEnrollmentStatus,

    // Certificates Management
    getAllCertificates,
    verifyCertificate,
    revokeCertificate,

    // Reviews Management
    getAllReviews,
    deleteReviewAdmin
} = require('../controllers/adminController');

// Middleware: Protect all routes with admin authentication
const {
    getOrdersAdmin,
    getOrderAdmin,
    confirmOrder,
    rejectOrder
} = require('../controllers/adminOrderController');
const { giftCourseToStudent } = require('../controllers/giftCourseController');
const { getAdminActivity, markActivitySeen } = require('../controllers/adminActivityController');

router.use(protect, admin);

// ============ Dashboard ============
router.get('/dashboard/statistics', getDashboardStatistics);
router.get('/dashboard/activity', getDashboardActivity);

// ============ Chuong thong bao quan tri ============
router.get('/hoat-dong-moi', getAdminActivity);
router.put('/hoat-dong-moi/da-xem', markActivitySeen);

// ============ Users Management ============
router.get('/users', getAllUsers);
router.post('/users', createUserAdmin);
router.get('/users/:id', getUserDetails);
router.put('/users/:id', updateUserAdmin);
router.put('/users/:id/status', updateUserStatus);
router.delete('/users/:id', deleteUserAdmin);

// ============ Courses Management ============
router.get('/courses', getAllCourses);
router.get('/courses/:id', getCourseDetailsAdmin);
router.put('/courses/:id/publish', updateCoursePublishStatus);
router.delete('/courses/:id', deleteCourseAdmin);

// ============ Enrollments Management ============
router.get('/enrollments', getAllEnrollments);
router.get('/enrollments/:id', getEnrollmentDetailsAdmin);
router.put('/enrollments/:id/status', updateEnrollmentStatus);
router.post('/enrollments/tang-khoa', giftCourseToStudent);

// ============ Certificates Management ============
router.get('/certificates', getAllCertificates);
router.get('/certificates/:verificationCode/verify', verifyCertificate);
router.put('/certificates/:id/revoke', revokeCertificate);

// ============ Reviews Management ============
router.get('/reviews', getAllReviews);
router.delete('/reviews/:id', deleteReviewAdmin);

// ---------------------------------------------------------------------------
// Don hang
//
// Ma don di qua ':code' chu khong phai ':id', nen guardObjectIds khong dong toi -
// dung vay: ma don la dang "DHxxxx", khong phai ObjectId.
// ---------------------------------------------------------------------------
router.get('/orders', getOrdersAdmin);
router.get('/orders/:code', getOrderAdmin);
router.put('/orders/:code/confirm', confirmOrder);
router.put('/orders/:code/reject', rejectOrder);

module.exports = router;
