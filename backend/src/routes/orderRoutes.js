const express = require('express');
const router = express.Router();
const { guardObjectIds } = require('../middlewares/validObjectId');

// Chan id sai dinh dang -> 404 thay vi 500. Xem middlewares/validObjectId.js
guardObjectIds(router);

const {
    createOrder,
    createCartOrder,
    getOrderByCode,
    getMyOrders,
    cancelOrder
} = require('../controllers/orderController');

const { protect } = require('../middlewares/authMiddleware');

// Moi duong o day deu can dang nhap: don hang gan voi mot nguoi cu the.
router.use(protect);

// @route   POST /api/orders
// @desc    Tao don cho mot khoa hoc co phi
router.post('/', createOrder);

// Ca gio hang mot ma QR. Dat TRUOC '/:code' cho de doc, du hai duong khac phuong thuc.
router.post('/gio-hang', createCartOrder);

// '/my' phai dat TRUOC '/:code'. Express khop theo thu tu khai bao, dat sau thi
// 'my' bi hieu la mot ma don va tra ve 404.
router.get('/my', getMyOrders);

// @route   GET /api/orders/:code
// @desc    Xem don theo ma, dung cho trang thanh toan
router.get('/:code', getOrderByCode);

// @route   PUT /api/orders/:code/cancel
// @desc    Huy don cua chinh minh
router.put('/:code/cancel', cancelOrder);

module.exports = router;
