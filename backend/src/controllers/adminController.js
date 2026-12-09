const bcrypt = require('bcryptjs');
const { BCRYPT_ROUNDS } = require('../utils/password');
const User = require('../models/User');

// Dung CHUNG bo kiem cua userController, khong chep lai.
//
// Truoc day file nay giu ban sao thu ba cua normalizeEmail/isValidEmail, va ban
// sao thu ba cua buoc kiem do dai mat khau. Ba ban sao thi khong bao gio khop
// nhau lau: ban o day khong ep kieu password, nen than request
// {"password":{"$ne":null}} qua duoc `password.length < 8` - vi `undefined < 8`
// la FALSE - roi di thang toi bcrypt.hash. Va khong ban nao co tran do dai,
// trong khi bcrypt bo lang moi byte tu 73 tro di.
const {
    normalizeEmail,
    isValidEmail,
    newPasswordError,
    validateName,
} = require('../utils/validateInput');
const { normalizePhone } = require('../utils/phoneNumber');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Certificate = require('../models/Certificate');
const { phanTrang: paginate, fuzzyRegex } = require('../utils/queryParams');
const Review = require('../models/Review');
const Quiz = require('../models/Quiz');
const { buildDailySeries, compareWindows, vnDateKey } = require('../utils/dailySeries');
const LoginActivity = require('../models/LoginActivity');

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard/statistics
// @desc    So lieu theo ngay + ghi danh gan day cho dashboard admin
// @route   GET /api/admin/dashboard/activity?days=90
//
// Bieu do can chuoi theo ngay (nguoi dung moi, ghi danh moi, luot dang nhap -
// xem models/LoginActivity.js); the so lieu can
// so sanh 30 ngay gan nhat voi 30 ngay truoc - nen luon lay it nhat 60 ngay.
const getDashboardActivity = async (req, res) => {
    try {
        const days = Math.min(Math.max(parseInt(req.query.days, 10) || 90, 7), 180);
        const span = Math.max(days, 60);
        const since = new Date(Date.now() - span * 24 * 60 * 60 * 1000);
        const byDay = [
            { $match: { createdAt: { $gte: since } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Ho_Chi_Minh' } },
                    count: { $sum: 1 },
                },
            },
        ];

        const [users, enrollments, certificates, logins, recent, recentLogins] = await Promise.all([
            User.aggregate(byDay),
            Enrollment.aggregate(byDay),
            Certificate.aggregate(byDay),
            // Luot dang nhap: cong `count` cua moi nguoi trong ngay. Truong `day`
            // da la ngay gio VN nen gom thang, khong can doi mui gio nhu tren.
            LoginActivity.aggregate([
                { $match: { day: { $gte: vnDateKey(since) } } },
                { $group: { _id: '$day', count: { $sum: '$count' } } },
            ]),
            Enrollment.find()
                .sort({ createdAt: -1 })
                .limit(8)
                .populate('student', 'name email')
                .populate('course', 'title slug price')
                .select('student course totalProgress status createdAt')
                .lean(),
            LoginActivity.find()
                .sort({ lastAt: -1 })
                .limit(8)
                .populate('user', 'name email role')
                .select('user method count lastAt day')
                .lean(),
        ]);

        const all = buildDailySeries({ users, enrollments, certificates, logins }, span);

        res.json({
            days: all.slice(-days),
            compare: {
                users: compareWindows(all, 'users'),
                enrollments: compareWindows(all, 'enrollments'),
                certificates: compareWindows(all, 'certificates'),
                logins: compareWindows(all, 'logins'),
            },
            recent: recent.map((e) => ({
                _id: e._id,
                student: e.student ? { name: e.student.name, email: e.student.email } : null,
                course: e.course ? { title: e.course.title, slug: e.course.slug, price: e.course.price } : null,
                progress: e.totalProgress || 0,
                status: e.status,
                createdAt: e.createdAt,
            })),
            // Nguoi dang nhap gan nhat. `count` = so lan dang nhap trong
            // ngay `day` cua nguoi do.
            recentLogins: recentLogins.map((l) => ({
                _id: l._id,
                user: l.user ? { name: l.user.name, email: l.user.email, role: l.user.role } : null,
                method: l.method,
                count: l.count || 0,
                day: l.day,
                lastAt: l.lastAt,
            })),
        });
    } catch (error) {
        console.error('[dashboard/activity]', error.message);
        res.status(500).json({ message: 'Không lấy được số liệu theo ngày.' });
    }
};

const getDashboardStatistics = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalStudents = await User.countDocuments({ role: 'student' });
        const totalInstructors = await User.countDocuments({ role: 'instructor' });
        const totalAdmins = await User.countDocuments({ role: 'admin' });

        const totalCourses = await Course.countDocuments();
        const publishedCourses = await Course.countDocuments({ isPublished: true });
        const draftCourses = await Course.countDocuments({ isPublished: false });

        const totalEnrollments = await Enrollment.countDocuments();
        const activeEnrollments = await Enrollment.countDocuments({ status: 'active' });
        const completedEnrollments = await Enrollment.countDocuments({ status: 'completed' });

        const totalCertificates = await Certificate.countDocuments();
        const validCertificates = await Certificate.countDocuments({ isValid: true });

        const totalReviews = await Review.countDocuments();
        const averageRating = await Review.aggregate([
            { $group: { _id: null, avgRating: { $avg: '$rating' } } }
        ]);

        const totalQuizzes = await Quiz.countDocuments();

        res.json({
            users: {
                total: totalUsers,
                students: totalStudents,
                instructors: totalInstructors,
                admins: totalAdmins
            },
            courses: {
                total: totalCourses,
                published: publishedCourses,
                draft: draftCourses
            },
            enrollments: {
                total: totalEnrollments,
                active: activeEnrollments,
                completed: completedEnrollments
            },
            certificates: {
                total: totalCertificates,
                valid: validCertificates
            },
            reviews: {
                total: totalReviews,
                averageRating: averageRating[0]?.avgRating || 0
            },
            quizzes: {
                total: totalQuizzes
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all users with filtering
// @route   GET /api/admin/users
const getAllUsers = async (req, res) => {
    try {
        const { role, status, search } = req.query;
        const { trang: page, soDong: pageSize, skip } = paginate(req.query);

        const filter = {};
        if (role) filter.role = role;
        if (status !== undefined) filter.status = status === 'true';
        if (search) {
            filter.$or = [
                { name: fuzzyRegex(search) },
                { email: fuzzyRegex(search) },
                { userId: fuzzyRegex(search) }
            ];
        }

        const users = await User.find(filter)
            .select('-password')
            .limit(pageSize)
            .skip(skip)
            .sort({ createdAt: -1 });

        const total = await User.countDocuments(filter);

        res.json({
            users,
            pagination: {
                total,
                page: page,
                pages: Math.ceil(total / pageSize),
                limit: pageSize
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get user details
// @route   GET /api/admin/users/:id
const getUserDetails = async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('-password')
            .populate('enrolledCourses', 'title price')
            .populate('createdCourses', 'title isPublished');

        if (!user) {
            return res.status(404).json({ message: 'User không tìm thấy' });
        }

        // Get enrollment stats
        const enrollmentStats = await Enrollment.aggregate([
            { $match: { student: user._id } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Get certificates count
        const certificatesCount = await Certificate.countDocuments({ student: user._id });

        res.json({
            ...user.toObject(),
            enrollmentStats,
            certificatesCount
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Ban/Unban user
// @route   PUT /api/admin/users/:id/status
const updateUserStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (status === undefined) {
            return res.status(400).json({ message: 'Status là bắt buộc' });
        }

        // Chan tu khoa chinh minh -> tranh mat quyen truy cap admin
        if (req.params.id === req.user._id.toString()) {
            return res.status(400).json({ message: 'Không thể tự khóa tài khoản của chính bạn' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User không tìm thấy' });
        }

        user.status = status;
        const updatedUser = await user.save();

        res.json({
            message: status ? 'User đã được kích hoạt' : 'User đã bị khóa',
            user: {
                _id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
                status: updatedUser.status
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
const deleteUserAdmin = async (req, res) => {
    try {
        // Chan tu xoa chinh minh
        if (req.params.id === req.user._id.toString()) {
            return res.status(400).json({ message: 'Không thể tự xóa tài khoản của chính bạn' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User không tìm thấy' });
        }

        // Giang vien con khoa thi CHAN, khong xoa kem. Nhanh cu doc
        // user.createdCourses - truong khong noi nao ghi vao nen luon rong: khoa
        // o lai voi giang vien da mat. Con neu chay duoc thi Course.deleteMany xoa
        // khoa cua hoc vien da tra tien ma bo lai bai hoc, quiz, ghi danh mo coi.
        // Chuyen khoa bang PUT /api/courses/:id { instructorId } roi xoa.
        const ownedCourses = await Course.countDocuments({ instructor: user._id });
        if (ownedCourses > 0) {
            return res.status(400).json({
                message: `Người này còn phụ trách ${ownedCourses} khóa học. Hãy chuyển khóa cho giảng viên khác trước khi xóa.`
            });
        }

        // Don du lieu RIENG cua nguoi bi xoa. Truoc 09/12/2026 chi xoa ghi danh:
        // chung nhan con lai lam trang tra cuu chung nhan 500 (student null), luot
        // lam bai mo coi tung lam trang thong ke quiz 500. Don hang va bao co ngan
        // hang GIU lai - do la so sach tien.
        const uid = user._id;
        const reviewedCourses = await Review.distinct('course', { student: uid });
        await Promise.all([
            Enrollment.deleteMany({ student: uid }),
            Certificate.deleteMany({ student: uid }),
            Review.deleteMany({ student: uid }),
            require('../models/Achievement').deleteMany({ student: uid }),
            require('../models/QuizAttempt').deleteMany({ student: uid }),
            require('../models/PracticeAttempt').deleteMany({ user: uid }),
            require('../models/Notification').deleteMany({ user: uid }),
            require('../models/LessonNote').deleteMany({ user: uid }),
            require('../models/SavedItem').deleteMany({ user: uid })
        ]);
        const { updateCourseRating } = require('./reviewController');
        await Promise.all(reviewedCourses.map((c) => updateCourseRating(c)));

        await user.deleteOne();
        res.json({ message: 'User đã bị xóa' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Admin tao user moi (dat duoc ca role, khac voi /api/users dang ky cong khai)
// @route   POST /api/admin/users
const createUserAdmin = async (req, res) => {
    try {
        const { password, role = 'student', status = true, phone, fullname, bio } = req.body;
        const email = normalizeEmail(req.body?.email);

        if (req.body?.name === undefined || !email || password === undefined) {
            return res.status(400).json({ message: 'Name, email và password là bắt buộc' });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: 'Email không hợp lệ' });
        }
        const passwordError = newPasswordError(password);
        if (passwordError) {
            return res.status(400).json({ message: passwordError });
        }
        const nameResult = validateName(req.body.name);
        if (nameResult.loi) {
            return res.status(400).json({ message: nameResult.loi });
        }
        const name = nameResult.ten;
        if (!['student', 'instructor', 'admin'].includes(role)) {
            return res.status(400).json({ message: 'Role không hợp lệ' });
        }

        // So dien thoai la tuy chon o duong quan tri (khac duong dang ky cong
        // khai, noi no bat buoc): quan tri co the tao tai khoan cho mot nguoi
        // ma minh chua biet so.
        //
        // Nhung DA NHAP thi phai doc ra duoc, va phai luu dang chuan.
        const normalizedPhone = normalizePhone(phone);

        if (phone && !normalizedPhone) {
            return res.status(400).json({ message: 'Số điện thoại không hợp lệ' });
        }

        // Hoi ca hai truong trong mot luot. Chi hoi phone khi that su co -
        // khong loc ra thi { phone: undefined } se khop moi tai khoan chua co
        // so dien thoai.
        const conditions = [{ email }];
        if (normalizedPhone) conditions.push({ phone: normalizedPhone });

        const exists = await User.findOne({ $or: conditions }).select('email phone').lean();
        if (exists) {
            return res.status(400).json({
                message:
                    exists.email === email
                        ? 'Email đã tồn tại'
                        : 'Số điện thoại đã tồn tại',
            });
        }

        const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(BCRYPT_ROUNDS));

        const user = await User.create({
            // Admin tu tay tao tai khoan thi khong phai qua buoc xac minh email:
            // nguoi tao da chiu trach nhiem cho dia chi do roi. Ghi ro `true`
            // chu khong de trong - de trong thi tai khoan chi vao duoc nho luat
            // "undefined la tai khoan cu", ma luat do co the bi sua sau nay.
            emailVerified: true,
            name, email, password: hashedPassword, role, status,
            // Chuan hoa TRUOC khi luu - xem utils/phoneNumber.js. Luu tho
            // thi quan tri go '+84901234567' va nguoi do khong dang nhap duoc
            // bang so, vi tra cuu luon quy ve dang 0XXXXXXXXX.
            ...(normalizedPhone ? { phone: normalizedPhone } : {}),
            ...(fullname ? { fullname } : {}),
            ...(bio ? { bio } : {}),
        });

        const { password: _, ...safe } = user.toObject();
        res.status(201).json({ message: 'Tạo user thành công', user: safe });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Email hoặc số điện thoại đã tồn tại' });
        }
        res.status(500).json({ message: error.message });
    }
};

// @desc    Admin sua thong tin user (ten, email, role, trang thai, mat khau)
// @route   PUT /api/admin/users/:id
const updateUserAdmin = async (req, res) => {
    try {
        const { name, role, status, password, phone, fullname, bio } = req.body;
        const email = req.body?.email === undefined ? undefined : normalizeEmail(req.body.email);

        if (email !== undefined && !isValidEmail(email)) {
            return res.status(400).json({ message: 'Email không hợp lệ' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User không tìm thấy' });
        }

        const isSelf = req.params.id === req.user._id.toString();

        // Chan tu ha quyen / tu khoa chinh minh -> tranh mat quyen admin
        if (isSelf && role && role !== user.role) {
            return res.status(400).json({ message: 'Không thể tự đổi quyền của chính bạn' });
        }
        if (isSelf && status === false) {
            return res.status(400).json({ message: 'Không thể tự khóa tài khoản của chính bạn' });
        }

        if (email && email !== user.email) {
            const dup = await User.findOne({ email });
            if (dup) return res.status(400).json({ message: 'Email đã được dùng bởi user khác' });
            user.email = email;
        }

        if (role) {
            if (!['student', 'instructor', 'admin'].includes(role)) {
                return res.status(400).json({ message: 'Role không hợp lệ' });
            }
            user.role = role;
        }

        if (password) {
            const passwordError = newPasswordError(password);
            if (passwordError) {
                return res.status(400).json({ message: passwordError });
            }
            user.password = await bcrypt.hash(password, await bcrypt.genSalt(BCRYPT_ROUNDS));
            // Admin dat lai mat khau cho nguoi khac thuong la vi tai khoan do
            // co van de - cac phien dang mo phai bi cat, khong thi viec dat lai
            // gan nhu vo nghia. Xem ghi chu o model User.
            user.passwordChangedAt = new Date(Date.now() - 1000);
        }

        if (name !== undefined) {
            const nameResult = validateName(name);
            if (nameResult.loi) {
                return res.status(400).json({ message: nameResult.loi });
            }
            user.name = nameResult.ten;
        }
        if (status !== undefined) user.status = status;
        if (phone !== undefined) {
            // Cung ly do voi luc tao: chuan hoa truoc khi luu. Chuoi rong hay
            // doc khong ra so thi xoa han truong di (undefined chu KHONG phai
            // '' hay null - chi muc sparse chi bo qua ban ghi THIEU truong).
            const normalizedPhone = normalizePhone(phone);

            if (phone && !normalizedPhone) {
                return res.status(400).json({ message: 'So dien thoai khong hop le' });
            }

            user.phone = normalizedPhone || undefined;
        }
        if (fullname !== undefined) user.fullname = fullname;
        if (bio !== undefined) user.bio = bio;

        const updated = await user.save();
        const { password: _, ...safe } = updated.toObject();
        res.json({ message: 'Cập nhật user thành công', user: safe });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Email hoặc số điện thoại đã tồn tại' });
        }
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all courses
// @route   GET /api/admin/courses
const getAllCourses = async (req, res) => {
    try {
        const { isPublished, search } = req.query;
        const { trang: page, soDong: pageSize, skip } = paginate(req.query);

        const filter = {};
        if (isPublished !== undefined) filter.isPublished = isPublished === 'true';
        if (search) {
            filter.$or = [
                { title: fuzzyRegex(search) },
                { description: fuzzyRegex(search) }
            ];
        }

        const courses = await Course.find(filter)
            .populate('instructor', 'name email')
            .populate('category', 'name')
            .limit(pageSize)
            .skip(skip)
            .sort({ createdAt: -1 });

        const total = await Course.countDocuments(filter);

        res.json({
            courses,
            pagination: {
                total,
                page: page,
                pages: Math.ceil(total / pageSize),
                limit: pageSize
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get course details
// @route   GET /api/admin/courses/:id
const getCourseDetailsAdmin = async (req, res) => {
    try {
        // KHONG populate 'students': Course khong he co truong do (chi co
        // `studentsCount`), nen dong ay lam duong nay nem loi voi MOI khoa hoc.
        // So nguoi hoc lay tu Enrollment o duoi, dung nguon that.
        const course = await Course.findById(req.params.id)
            .populate('instructor', 'name email')
            .populate('category', 'name')
            .populate('lessons');

        if (!course) {
            return res.status(404).json({ message: 'Khóa học không tìm thấy' });
        }

        const enrollmentsCount = await Enrollment.countDocuments({ course: course._id });
        const completedCount = await Enrollment.countDocuments({
            course: course._id,
            status: 'completed'
        });

        res.json({
            ...course.toObject(),
            enrollmentsCount,
            completedCount
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Publish/Unpublish course
// @route   PUT /api/admin/courses/:id/publish
const updateCoursePublishStatus = async (req, res) => {
    try {
        const { isPublished } = req.body;

        if (isPublished === undefined) {
            return res.status(400).json({ message: 'isPublished là bắt buộc' });
        }

        const course = await Course.findById(req.params.id);
        if (!course) {
            return res.status(404).json({ message: 'Khóa học không tìm thấy' });
        }

        course.isPublished = isPublished;
        const updatedCourse = await course.save();

        res.json({
            message: isPublished ? 'Khóa học đã được công bố' : 'Khóa học đã bị rút khỏi công bố',
            course: {
                _id: updatedCourse._id,
                title: updatedCourse.title,
                isPublished: updatedCourse.isPublished
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete course
// @route   DELETE /api/admin/courses/:id
const deleteCourseAdmin = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) {
            return res.status(404).json({ message: 'Khóa học không tìm thấy' });
        }

        // 🚀 CÁCH 1: XÓA SẠCH BÀI HỌC THUỘC KHÓA HỌC NÀY TRƯỚC
        const Lesson = require('../models/Lesson'); // Import trực tiếp model Lesson vào đây
        await Lesson.deleteMany({ courseId: course._id });

        // Delete enrollments liên quan đến khóa học
        await Enrollment.deleteMany({ course: course._id });

        // Delete certificates liên quan đến khóa học
        await Certificate.deleteMany({ course: course._id });

        // Tiến hành xóa khóa học khỏi DB
        await course.deleteOne();
        
        res.json({ message: 'Khóa học và toàn bộ bài học liên quan đã bị xóa thành công' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all enrollments
// @route   GET /api/admin/enrollments
const getAllEnrollments = async (req, res) => {
    try {
        const { status, courseId, studentId } = req.query;
        const { trang: page, soDong: pageSize, skip } = paginate(req.query);

        const filter = {};
        if (status) filter.status = status;
        if (courseId) filter.course = courseId;
        if (studentId) filter.student = studentId;

        const enrollments = await Enrollment.find(filter)
            .populate('course', 'title')
            .populate('student', 'name email avatar')
            .limit(pageSize)
            .skip(skip)
            .sort({ createdAt: -1 });

        const total = await Enrollment.countDocuments(filter);

        res.json({
            enrollments,
            pagination: {
                total,
                page: page,
                pages: Math.ceil(total / pageSize),
                limit: pageSize
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get enrollment details
// @route   GET /api/admin/enrollments/:id
const getEnrollmentDetailsAdmin = async (req, res) => {
    try {
        // Hai loi o ban cu, ca hai deu o ngay day:
        //
        //   .populate('student')          -> khong gioi han truong nen keo ve
        //     CA chuoi bam mat khau (User khong dat select:false cho password).
        //     Chua lo ra ngoai bao gio vi dong duoi day lam ca ham nem loi truoc.
        //   .populate('completedLessons') -> Enrollment khong co truong nay
        //     (ten that la `lessonProgress`), nen duong nay tra 500 voi MOI ban ghi.
        const enrollment = await Enrollment.findById(req.params.id)
            .populate('course')
            .populate('student', 'name email avatar')
            .populate('lessonProgress.lesson', 'title');

        if (!enrollment) {
            return res.status(404).json({ message: 'Enrollment không tìm thấy' });
        }

        res.json(enrollment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update enrollment status
// @route   PUT /api/admin/enrollments/:id/status
const updateEnrollmentStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const allowedStatus = ['active', 'completed', 'dropped'];

        if (!status || !allowedStatus.includes(status)) {
            return res.status(400).json({ message: 'Status không hợp lệ' });
        }

        const enrollment = await Enrollment.findById(req.params.id);
        if (!enrollment) {
            return res.status(404).json({ message: 'Enrollment không tìm thấy' });
        }

        enrollment.status = status;
        if (status === 'completed') {
            enrollment.completedAt = new Date();
        }

        const updatedEnrollment = await enrollment.save();
        res.json(updatedEnrollment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all certificates
// @route   GET /api/admin/certificates
const getAllCertificates = async (req, res) => {
    try {
        const { isValid, studentId, courseId } = req.query;
        const { trang: page, soDong: pageSize, skip } = paginate(req.query);

        const filter = {};
        if (isValid !== undefined) filter.isValid = isValid === 'true';
        if (studentId) filter.student = studentId;
        if (courseId) filter.course = courseId;

        const certificates = await Certificate.find(filter)
            .populate('student', 'name email')
            .populate('course', 'title')
            .limit(pageSize)
            .skip(skip)
            .sort({ issuedAt: -1 });

        const total = await Certificate.countDocuments(filter);

        res.json({
            certificates,
            pagination: {
                total,
                page: page,
                pages: Math.ceil(total / pageSize),
                limit: pageSize
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Verify certificate
// @route   POST /api/admin/certificates/:verificationCode/verify
const verifyCertificate = async (req, res) => {
    try {
        const certificate = await Certificate.findOne({
            verificationCode: req.params.verificationCode
        }).populate('student', 'name email').populate('course', 'title');

        if (!certificate) {
            return res.status(404).json({ message: 'Chứng chỉ không tìm thấy' });
        }

        res.json({
            isValid: certificate.isValid,
            certificate
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Revoke certificate
// @route   PUT /api/admin/certificates/:id/revoke
const revokeCertificate = async (req, res) => {
    try {
        const certificate = await Certificate.findById(req.params.id);
        if (!certificate) {
            return res.status(404).json({ message: 'Chứng chỉ không tìm thấy' });
        }

        certificate.isValid = false;
        const updatedCert = await certificate.save();

        res.json({
            message: 'Chứng chỉ đã bị thu hồi',
            certificate: updatedCert
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all reviews
// @route   GET /api/admin/reviews
const getAllReviews = async (req, res) => {
    try {
        const { courseId, studentId, rating } = req.query;
        const { trang: page, soDong: pageSize, skip } = paginate(req.query);

        const filter = {};
        if (courseId) filter.course = courseId;
        if (studentId) filter.student = studentId;
        // parseInt('abc') ra NaN, ma Mongo tu choi NaN o truong so -> 500.
        // Chi loc khi that su la mot diem hop le 1..5.
        const score = Number.parseInt(rating, 10);
        if (Number.isInteger(score) && score >= 1 && score <= 5) filter.rating = score;

        const reviews = await Review.find(filter)
            .populate('course', 'title')
            .populate('student', 'name email avatar')
            .limit(pageSize)
            .skip(skip)
            .sort({ createdAt: -1 });

        const total = await Review.countDocuments(filter);

        res.json({
            reviews,
            pagination: {
                total,
                page: page,
                pages: Math.ceil(total / pageSize),
                limit: pageSize
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete review
// @route   DELETE /api/admin/reviews/:id
const deleteReviewAdmin = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) {
            return res.status(404).json({ message: 'Review không tìm thấy' });
        }

        await review.deleteOne();
        res.json({ message: 'Review đã bị xóa' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getDashboardActivity,
    getDashboardStatistics,
    getAllUsers,
    getUserDetails,
    createUserAdmin,
    updateUserAdmin,
    updateUserStatus,
    deleteUserAdmin,
    getAllCourses,
    getCourseDetailsAdmin,
    updateCoursePublishStatus,
    deleteCourseAdmin,
    getAllEnrollments,
    getEnrollmentDetailsAdmin,
    updateEnrollmentStatus,
    getAllCertificates,
    verifyCertificate,
    revokeCertificate,
    getAllReviews,
    deleteReviewAdmin
};
