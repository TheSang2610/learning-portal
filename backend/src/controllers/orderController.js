const mongoose = require('mongoose');

const Order = require('../models/Order');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { activeFilter } = require('../utils/accessPeriod');
const { transferInfo } = require('../config/payment');
const { reserveUsage, refundVoucherUsage } = require('./voucherController');
const { normalizeCode } = require('../utils/calcDiscount');
const { filterCourseIds } = require('../utils/orderCourses');
const { phanTrang: paginate } = require('../utils/queryParams');

const COURSE_FIELDS = 'title slug thumbnail price';

const courseSummary = (k) => ({
    _id: k._id,
    title: k.title,
    slug: k.slug,
    thumbnail: k.thumbnail || '',
    price: k.price
});

const { generateCode, ORDER_HOLD_MS } = Order;

// Sinh ma don, thu lai neu trung.
//
// Ma chi co 31^4 to hop nen trung la chuyen se xay ra, khong phai kha nang ly
// thuyet. Bat dung loi trung khoa cua Mongo (11000) roi thu ma khac, thay vi
// tu kiem tra truoc bang findOne - kiem tra truoc van dinh cuoc dua khi hai
// nguoi dat don cung mot phan nghin giay.
const MAX_RETRIES = 5;

const createOrderWithUniqueCode = async (data) => {
    for (let i = 0; i < MAX_RETRIES; i += 1) {
        try {
            return await Order.create({ ...data, code: generateCode() });
        } catch (err) {
            const codeTaken = err?.code === 11000 && err?.keyPattern?.code;
            if (!codeTaken) throw err;
        }
    }
    throw new Error('Không sinh được mã đơn, vui lòng thử lại');
};

/** Gom phan hoi cua mot don, dung chung cho moi noi tra don ve. */
const orderShape = (order, course) => ({
    code: order.code,
    status: order.status,
    amount: order.amount,
    // Ba truong nay de trang thanh toan hien duoc "500.000d -> 400.000d".
    // giaGoc rong (don cu, truoc khi co ma giam gia) thi lay luon amount, de
    // giao dien khong phai xu ly rieng truong hop null.
    giaGoc: order.giaGoc ?? order.amount,
    maGiamGia: order.maGiamGia || null,
    soTienGiam: order.soTienGiam || 0,
    // Don gio hang: khoa duoc giam. Giao dien gui lai khi lay ma moi cho don het han.
    courseIdGiam: order.discountedCourse || null,
    expiresAt: order.expiresAt,
    // Giay con lai, tinh o may chu. De giao dien tu tru theo dong ho may nguoi
    // dung thi lech mui gio hay dong ho sai la dem sai.
    secondsLeft: Math.max(0, Math.floor((order.expiresAt.getTime() - Date.now()) / 1000)),
    paidAt: order.paidAt || null,
    createdAt: order.createdAt,
    course: course ? courseSummary(course) : null,
    // Don gio hang: du moi khoa de trang thanh toan liet ke. Don mua le de
    // rong, giao dien khi do chi hien `course`. Chi lay ban da populate - ban
    // con la ObjectId tran thi khong co ten de hien.
    courses: (order.courses || []).filter((k) => k && k.title).map(courseSummary),
    chuyenKhoan: order.status === 'pending'
        ? transferInfo({ soTien: order.amount, noiDung: order.code })
        : null
});

/**
 * Dong mot don DANG CHO (het han hoac huy) va tra lai luot ma giam gia: don do
 * khong bao gio duoc tra tien, giu luot lai la vua tieu mot luot cua chien dich
 * vua khoa luon nguoi dung do khong dung lai duoc ma.
 *
 * Dieu kien 'pending' nam ngay trong lenh ghi. LO HONG DA VA: ban cu doc don,
 * kiem trang thai roi moi save() - bao co ngan hang ve dung vao giua thi 'paid'
 * bi ghi de thanh 'expired', hoc vien da tra tien ma don bao het han.
 *
 * Tra ve false khi don khong con cho (vua duoc tra tien, hoac da dong).
 */
const closePending = async (orderId, status) => {
    const { modifiedCount } = await Order.updateOne(
        { _id: orderId, status: 'pending' },
        { $set: { status } }
    );
    if (!modifiedCount) return false;
    await refundVoucherUsage(orderId);
    return true;
};

// Danh dau don qua han. Goi truoc khi tra don ve, thay vi chay mot tac vu nen:
// he thong nay chay tren serverless nen khong co tien trinh song lau de dat
// lich quet.
const expireIfDue = async (order) => {
    if (!order.expired()) return order;

    if (await closePending(order._id, 'expired')) {
        order.status = 'expired';
    } else {
        const current = await Order.findById(order._id).select('status paidAt').lean();
        if (current) Object.assign(order, { status: current.status, paidAt: current.paidAt });
    }
    return order;
};

// Don dang cho KHAC co chua mot trong cac khoa nay khong. Noi goi da tra ve
// (hoac da cho het han) don khop y het truoc khi goi ham nay. Don gio hang chi dat `course` = khoa dau, nen truoc
// day: gio [A,B] dang cho ma mua le A thi tra nham don gio (tong tien A+B, chi
// hien ten A); mua le A dang cho ma dat gio [B,A] thi bi chi muc duy nhat
// (student, course) chan -> loi 500; con mua le B khi gio [A,B] dang cho thi
// lot qua, tra hai lan cho B.
//
// `replaced` la don sap bi thay vi nguoi dung doi ma giam gia - khong tinh la trung.
const findOverlappingPending = async (studentId, ids, replaced) => {
    const list = await Order.find({
        student: studentId,
        status: 'pending',
        $or: [{ course: { $in: ids } }, { courses: { $in: ids } }],
        ...(replaced ? { _id: { $ne: replaced._id } } : {})
    });
    for (const o of list) {
        await expireIfDue(o);
        if (o.status === 'pending') return o;
    }
    return null;
};

const overlapMessage = (o) =>
    `Khóa này đang nằm trong đơn ${o.code} chờ thanh toán. Bạn thanh toán hoặc hủy đơn đó trước nhé.`;

// Don dang cho co dung ma giam gia nguoi dung vua gui khong. Khong gui ma thi giu
// nguyen don cu. Don gio hang con phai trung khoa duoc giam: cung mot ma, ap vao
// khoa khac thi so tien khac.
const hasSameVoucher = (order, rawCode, discountedCourse) => {
    const code = normalizeCode(rawCode);
    if (!code) return true;
    return code === order.maGiamGia
        && (!discountedCourse || String(order.discountedCourse) === discountedCourse);
};

/**
 * Giu luot ma giam gia (neu co) roi tao don. Tra ve { order } hoac { cau } khi ma
 * khong dung duoc / don cu vua doi trang thai.
 *
 * reserveUsage() TRU LUOT NGAY o day chu khong doi toi luc xac nhan don, va do
 * la co chu dich: neu doi, thi mot ma con dung mot luot se duoc mười nguoi dat
 * don cung luc, ca mười deu thay gia da giam, roi chin nguoi bi tu choi luc
 * quan tri xac nhan - tuc la sau khi ho da chuyen tien. Doi lai, luot bi tru
 * phai duoc HOAN khi don huy hoac het han - xem closePending.
 *
 * _id cua don sinh TRUOC de luot dung gan voi don ngay luc giu. Ban cu tao don
 * xong moi gan va nuot loi: gan hong thi luot do mat luon khi don huy.
 *
 * `replaced` la don dang cho bi thay vi nguoi dung vua nhap ma giam gia khac.
 * Dong no SAU khi giu duoc luot: ma khong dung duoc thi don cu van nguyen.
 */
const placeOrder = async ({ user, rawCode, discountedCourse, replaced, ...data }) => {
    const _id = new mongoose.Types.ObjectId();
    let place = { soTienGiam: 0, ma: null };

    if (rawCode) {
        place = await reserveUsage({
            rawCode,
            courseId: discountedCourse || data.course,
            nguoiDung: user,
            donHang: _id
        });
        if (!place.ok) return { cau: place.cau };
    }

    try {
        if (replaced && !(await closePending(replaced._id, 'cancelled'))) {
            await refundVoucherUsage(_id);
            return { cau: `Đơn ${replaced.code} vừa đổi trạng thái, bạn tải lại trang giúp mình nhé.` };
        }
        const order = await createOrderWithUniqueCode({
            ...data,
            _id,
            student: user._id,
            // Gia da giam la gia THAT phai chuyen khoan: ma QR sinh theo `amount`,
            // nen ghi gia goc vao day la nguoi dung chuyen thua tien.
            amount: Math.max(0, data.giaGoc - place.soTienGiam),
            maGiamGia: place.ma,
            soTienGiam: place.soTienGiam,
            discountedCourse,
            expiresAt: new Date(Date.now() + ORDER_HOLD_MS)
        });
        return { order };
    } catch (error) {
        await refundVoucherUsage(_id);
        throw error;
    }
};

/**
 * Tra don dang cho ve cho trang thanh toan.
 *
 * Don 0d (ma giam het tien) thi mo khoa luon: khong co khoan chuyen tien nao de
 * cho, de 'pending' la hoc vien ngoi nhin ma QR 0d cho toi khi don het han.
 */
const sendOrder = async (res, httpStatus, order, course) => {
    if (order.amount === 0) {
        // Nap tre: adminOrderController require nguoc lai file nay.
        const { unlockOrder } = require('./adminOrderController');
        const outcome = await unlockOrder(order._id, {
            note: 'Đơn 0đ, tự mở khóa',
            confirmerName: 'Tự động: mã giảm giá trừ hết tiền'
        });
        if (outcome.ok) Object.assign(order, { status: 'paid', paidAt: outcome.don.paidAt });
    }
    return res.status(httpStatus).json({ order: orderShape(order, course) });
};

// @desc    Tao don hang cho mot khoa hoc co phi
// @route   POST /api/orders
// @access  Dang nhap
const createOrder = async (req, res) => {
    try {
        const { courseId } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(courseId)) {
            return res.status(400).json({ message: 'Thiếu hoặc sai mã khóa học' });
        }

        // Khoa da an thi khong ban nua, ke ca khi no con nam trong gio hang cu.
        const course = await Course.findOne({ _id: courseId, isPublished: true }).select(COURSE_FIELDS);
        if (!course) {
            return res.status(404).json({ message: 'Không tìm thấy khóa học' });
        }

        // Khoa mien phi khong di duong nay - ghi danh thang.
        if (!course.price || course.price <= 0) {
            return res.status(400).json({ message: 'Khóa học này miễn phí, bạn có thể học ngay' });
        }

        const learned = await Enrollment.findOne({
            course: courseId,
            student: req.user._id,
            status: { $ne: 'dropped' },
            // Het han hoc thi duoc mua lai de gia han (utils/accessPeriod.js).
            ...activeFilter()
        });
        if (learned) {
            return res.status(400).json({ message: 'Bạn đã có khóa học này rồi' });
        }

        // Con don dang cho thi tra lai chinh no, khong tao don moi.
        //
        // Nguoi dung bam Mua hai lan (hoac tai lai trang thanh toan) rat de
        // xay ra. Tao don moi moi lan thi ho co hai ma khac nhau cho cung mot
        // khoa hoc, chuyen tien theo ma cu thi don moi vinh vien khong khop.
        const oldOrder = await Order.findOne({
            course: courseId,
            student: req.user._id,
            status: 'pending',
            'courses.1': { $exists: false }
        });

        // Tru khi ho vua nhap mot ma giam gia khac: tra lai don cu luc nay la lo di
        // ma do va bat ho tra gia chua giam.
        const rawCode = req.body?.maGiamGia;
        let replaced = null;
        if (oldOrder) {
            await expireIfDue(oldOrder);
            if (oldOrder.status === 'pending') {
                if (hasSameVoucher(oldOrder, rawCode)) return await sendOrder(res, 200, oldOrder, course);
                replaced = oldOrder;
            }
        }

        const overlap = await findOverlappingPending(req.user._id, [courseId], replaced);
        if (overlap) {
            return res.status(409).json({ message: overlapMessage(overlap), code: overlap.code });
        }

        const { order, cau } = await placeOrder({
            user: req.user,
            rawCode,
            replaced,
            course: courseId,
            giaGoc: course.price
        });
        if (cau) return res.status(400).json({ message: cau });

        return await sendOrder(res, 201, order, course);
    } catch (error) {
        console.error('createOrder:', error.message);
        return res.status(500).json({ message: 'Không tạo được đơn hàng' });
    }
};

// @desc    Tao MOT don cho ca gio hang, tra bang mot ma QR
// @route   POST /api/orders/gio-hang
// @access  Dang nhap
//
// Truoc 04/10/2026 gio hang chi tra duoc bang coin, vi ma QR khop tien theo
// TUNG don: chuyen mot lan cho ba khoa thi khong doi chieu duoc voi ba don.
// Gom ca gio vao mot don (mot ma, mot so tien) la giai dung cho do - quan tri
// van doi chieu dung mot dong sao ke voi mot ma don nhu don mua le.
const createCartOrder = async (req, res) => {
    try {
        const query = filterCourseIds(req.body?.courseIds, (x) => mongoose.Types.ObjectId.isValid(x));
        if (query.loi) {
            return res.status(400).json({ message: query.loi });
        }
        const ids = query.ds;

        const courseList = await Course.find({ _id: { $in: ids }, isPublished: true }).select(COURSE_FIELDS);
        const theoId = new Map(courseList.map((k) => [String(k._id), k]));
        if (theoId.size !== ids.length) {
            return res.status(404).json({ message: 'Có khóa học trong giỏ không còn tồn tại, bạn bỏ nó ra rồi thử lại' });
        }
        const coursesInOrder = ids.map((id) => theoId.get(id));

        // Tu choi ca don thay vi lang lang bo khoa loi ra: nguoi dung thay tong
        // tien o gio va so tien tren QR khac nhau la nghi ngay - va ho dung.
        const isFree = coursesInOrder.find((k) => !k.price || k.price <= 0);
        if (isFree) {
            return res.status(400).json({ message: `"${isFree.title}" miễn phí, bạn bỏ khỏi giỏ và vào học ngay` });
        }

        const learned = await Enrollment.findOne({
            course: { $in: ids },
            student: req.user._id,
            status: { $ne: 'dropped' },
            ...activeFilter()
        }).select('course');
        if (learned) {
            const name = theoId.get(String(learned.course))?.title || 'một khóa trong giỏ';
            return res.status(400).json({ message: `Bạn đã có khóa "${name}", hãy bỏ khỏi giỏ rồi thanh toán` });
        }

        // Ma giam gia an vao DUNG MOT khoa trong gio, giong o nhap ma tren
        // trang gio hang.
        const rawCode = req.body?.maGiamGia;
        const discountedCourse = rawCode ? String(req.body.courseIdGiam || '') : null;
        if (rawCode && !ids.includes(discountedCourse)) {
            return res.status(400).json({ message: 'Mã giảm giá phải áp vào một khóa có trong giỏ' });
        }

        // Cung mot gio dang cho thi tra lai don cu, tru khi doi ma giam gia -
        // cung ly do nhu createOrder: bam hai lan ra hai ma, chuyen theo ma cu
        // thi don moi khong bao gio khop.
        const oldOrder = await Order.findOne({
            student: req.user._id,
            status: 'pending',
            courses: { $size: ids.length, $all: ids }
        });
        let replaced = null;
        if (oldOrder) {
            await expireIfDue(oldOrder);
            if (oldOrder.status === 'pending') {
                if (hasSameVoucher(oldOrder, rawCode, discountedCourse)) {
                    await oldOrder.populate('courses', COURSE_FIELDS);
                    return await sendOrder(res, 200, oldOrder, coursesInOrder[0]);
                }
                replaced = oldOrder;
            }
        }

        const overlap = await findOverlappingPending(req.user._id, ids, replaced);
        if (overlap) {
            return res.status(409).json({ message: overlapMessage(overlap), code: overlap.code });
        }

        const { order, cau } = await placeOrder({
            user: req.user,
            rawCode,
            discountedCourse,
            replaced,
            course: ids[0],
            courses: ids,
            giaGoc: coursesInOrder.reduce((t, k) => t + k.price, 0)
        });
        if (cau) return res.status(400).json({ message: cau });

        await order.populate('courses', COURSE_FIELDS);
        return await sendOrder(res, 201, order, coursesInOrder[0]);
    } catch (error) {
        console.error('createCartOrder:', error.message);
        return res.status(500).json({ message: 'Không tạo được đơn hàng cho giỏ' });
    }
};

// @desc    Xem mot don theo ma (trang thanh toan)
// @route   GET /api/orders/:code
// @access  Dang nhap, va phai la chu don
const getOrderByCode = async (req, res) => {
    try {
        const code = String(req.params.code || '').toUpperCase().trim();

        const order = await Order.findOne({ code: code })
            .populate('course', COURSE_FIELDS)
            .populate('courses', COURSE_FIELDS);
        if (!order) {
            return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
        }

        // Khong lo don cua nguoi khac. Tra 404 chu khong phai 403: 403 xac nhan
        // ma don nay co that, du de mo doan ma nguoi khac.
        const isOrderOwner = String(order.student) === String(req.user._id);
        if (!isOrderOwner && req.user.role !== 'admin') {
            return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
        }

        await expireIfDue(order);

        return res.status(200).json({ order: orderShape(order, order.course) });
    } catch (error) {
        console.error('getOrderByCode:', error.message);
        return res.status(500).json({ message: 'Không đọc được đơn hàng' });
    }
};

// @desc    Danh sach don cua chinh minh
// @route   GET /api/orders/my
// @access  Dang nhap
//
// Giao dien khong goi, giu lai vi hai bao cao da nop co ghi API nay.
const getMyOrders = async (req, res) => {
    try {
        const { trang: page, soDong: pageSize, skip } = paginate(req.query);

        const query = { student: req.user._id };
        if (req.query.status) query.status = req.query.status;

        const [items, total] = await Promise.all([
            Order.find(query)
                .populate('course', COURSE_FIELDS)
                .populate('courses', COURSE_FIELDS)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(pageSize),
            Order.countDocuments(query)
        ]);

        return res.status(200).json({
            orders: items.map((d) => orderShape(d, d.course)),
            page: page,
            limit: pageSize,
            total: total
        });
    } catch (error) {
        console.error('getMyOrders:', error.message);
        return res.status(500).json({ message: 'Không đọc được danh sách đơn' });
    }
};

// @desc    Huy don cua chinh minh
// @route   PUT /api/orders/:code/cancel
// @access  Dang nhap, va phai la chu don
const cancelOrder = async (req, res) => {
    try {
        const code = String(req.params.code || '').toUpperCase().trim();
        const order = await Order.exists({ code, student: req.user._id });
        if (!order) {
            return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
        }

        if (!(await closePending(order._id, 'cancelled'))) {
            return res.status(400).json({ message: 'Đơn này không còn ở trạng thái chờ thanh toán' });
        }

        return res.status(200).json({ message: 'Đã hủy đơn hàng' });
    } catch (error) {
        console.error('cancelOrder:', error.message);
        return res.status(500).json({ message: 'Không hủy được đơn hàng' });
    }
};

module.exports = { createOrder, createCartOrder, getOrderByCode, getMyOrders, cancelOrder, orderShape, expireIfDue, hasSameVoucher };
