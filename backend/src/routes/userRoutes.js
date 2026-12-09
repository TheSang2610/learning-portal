const express = require('express');
const multer = require('multer');
const router = express.Router();
const { guardObjectIds } = require('../middlewares/validObjectId');

// Chan id sai dinh dang -> 404 thay vi 500. Xem middlewares/validObjectId.js
guardObjectIds(router);
const {
    getUsers,
    registerUser,
    loginUser,
    logoutUser,
    googleLogin,
    updateUserProfile,
    uploadAvatar,
    deactivateMyAccount,
    getInstructorsByProvider
} = require('../controllers/userController');
// Hai duong cu /:id/role va DELETE /:id tung co handler rieng KHONG chan admin
// tu ha quyen/tu xoa minh va xoa user ma bo lai enrollment mo coi. Dung chung
// handler voi /api/admin/users de chi con mot cho kiem.
const { updateUserAdmin, deleteUserAdmin } = require('../controllers/adminController');
const { protect, admin } = require('../middlewares/authMiddleware');
const { loginRateLimit } = require('../middlewares/loginRateLimit');
const { limit } = require('../middlewares/rateLimit');
const { noStore } = require('../middlewares/cacheControl');

// Toan bo router nay tra du lieu rieng cua tung nguoi va dat cookie phien -
// khong mot duong nao trong day duoc phep nam lai trong bo dem cua CDN hay
// trinh duyet. Xem middlewares/cacheControl.js.
router.use(noStore);

// Dang ky khong co "lan sai" de dem nhu dang nhap - ban than viec goi nhieu da
// la van de: mo hang loat tai khoan rac, va moi luot goi gio con keo theo mot
// la thu that gui di (hom thu Gmail co tran ngay).
//
// Kenh do email o duong nay DA DUOC DONG: registerUser tra dung mot cau cho
// ca ba truong hop - xem ghi chu trong controller. Tran duoi day khong con la
// lop chan chinh nua, nhung van can, va gio no moi thuc su co hieu luc: bo dem
// da chuyen sang kho dung chung nen khong con bi moi lambda instance cap lai
// han muc moi.
const registerLimit = limit({
    ten: 'dangky',
    hits: 10,
    windowMs: 60 * 60 * 1000, // 1 gio
    thongBao: 'Bạn đã tạo quá nhiều tài khoản từ địa chỉ này. Vui lòng thử lại sau.',
});

// Google tu xac thuc nen khong do mat khau duoc, nhung moi luot goi deu keo
// theo mot lan xac minh token voi may chu Google - van nen co tran.
const googleLimit = limit({
    ten: 'google',
    hits: 30,
    windowMs: 15 * 60 * 1000,
    thongBao: 'Quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau ít phút.',
});
// Quen mat khau: ba duong, ba tran theo IP khac nhau.
//
// Bo dem CHINH cua luong nay dem theo EMAIL va nam trong controller (xem
// passwordResetController.js) - do moi la cai chan do ma va chan bom thu. Ba
// tran duoi day dem theo IP, chan mot thu khac han: mot may quet HANG NGHIN
// dia chi email khac nhau. Tran theo email khong thay gi trong truong hop do
// vi moi dia chi la mot bo dem moi tinh - dung bai hoc cua khoa `dangnhap:ip:`
// trong middlewares/loginRateLimit.js.
//
// Nguong dat rong, vi ca mot truong hoc hay van phong co the ra ngoai chung
// mot IP qua NAT.
const forgotPasswordLimit = limit({
    ten: 'quenmk',
    hits: 20,
    windowMs: 60 * 60 * 1000, // 1 gio
    thongBao: 'Quá nhiều yêu cầu từ địa chỉ này. Vui lòng thử lại sau.',
});

// Duong nhap ma cho nguong cao hon: nguoi dung that go nham vai lan la
// chuyen binh thuong, va lop chan do ma that su nam o bo dem theo email.
const codeCheckLimit = limit({
    ten: 'quenmk-kiemma',
    hits: 60,
    windowMs: 60 * 60 * 1000,
    thongBao: 'Quá nhiều yêu cầu từ địa chỉ này. Vui lòng thử lại sau.',
});

const {
    requestCode,
    verifyCode,
    resetPassword,
} = require('../controllers/passwordResetController');

const { getMyProfile, getMyActivity } = require('../controllers/activityController');

router.get('/instructors', protect, admin, getInstructorsByProvider);

router.route('/').get(protect, admin, getUsers).post(registerLimit, registerUser);
router.post('/login', loginRateLimit, loginUser);

// Quen mat khau. Ba duong nay deu KHONG can dang nhap - do la ca van de: xem
// hai nguyen tac o dau controllers/passwordResetController.js.
router.post('/quen-mat-khau', forgotPasswordLimit, requestCode);
router.post('/quen-mat-khau/kiem-ma', codeCheckLimit, verifyCode);
router.post('/quen-mat-khau/dat-lai', codeCheckLimit, resetPassword);
router.post('/logout', logoutUser);
router.get('/profile', protect, getMyProfile);
router.put('/profile', protect, updateUserProfile);

// ---------------------------------------------------------------------------
// Anh dai dien tai tu may len
//
// Multer rieng, khong dung chung `uploadCloud` o utils: cai do dat tran 100MB
// cho video bai hoc, qua rong cho mot tam anh dai dien.
// ---------------------------------------------------------------------------
const MAX_AVATAR_MB = 5;
const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const uploadImage = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_AVATAR_MB * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        if (!IMAGE_MIMES.includes(file.mimetype)) {
            return cb(new Error('Chỉ nhận ảnh JPG, PNG, WEBP hoặc GIF'));
        }
        cb(null, true);
    },
});

// Multer nem loi ngoai luong try/catch cua controller. Khong bat o day thi
// nguoi dung nhan 500 khong ro nguyen nhan thay vi "anh qua nang".
const imageUpload = (req, res, next) => {
    uploadImage.single('avatar')(req, res, (err) => {
        if (!err) return next();
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ message: `Ảnh tối đa ${MAX_AVATAR_MB}MB` });
        }
        return res.status(400).json({ message: err.message || 'Không đọc được ảnh tải lên' });
    });
};

router.post('/profile/avatar', protect, imageUpload, uploadAvatar);

router.put('/deactivate', protect, deactivateMyAccount);
router.get('/activity', protect, getMyActivity);
router.put('/:id/role', protect, admin, updateUserAdmin);
router.delete('/:id', protect, admin, deleteUserAdmin);
router.post('/google', googleLimit, googleLogin);

module.exports = router;
