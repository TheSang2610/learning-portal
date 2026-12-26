const test = require('node:test');
const assert = require('node:assert/strict');

const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Lesson = require('../models/Lesson');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const { getEnrollmentByCourse, markLessonComplete } = require('./enrollmentController');
const { getCourseQuizzes, getQuizById, submitQuizAttempt } = require('./quizController');

const LESSON = '650000000000000000000001';
const COURSE = '650000000000000000000002';
const USER = '650000000000000000000003';
const TEACHER = '650000000000000000000004';
const QUIZ = '650000000000000000000005';
const ENROLLMENT = '650000000000000000000006';

const learner = { _id: USER, role: 'student' };
const teacher = { _id: TEACHER, role: 'instructor' };

const fakeRes = () => {
    const res = { code: 200 };
    res.status = (c) => { res.code = c; return res; };
    res.json = (b) => { res.body = b; return res; };
    return res;
};

// Truy van gia: vua await duoc, vua noi duoc .select().populate().sort().lean().
const query = (value) => {
    const q = { then: (ok, fail) => Promise.resolve(value).then(ok, fail) };
    for (const name of ['select', 'populate', 'sort', 'lean']) q[name] = () => q;
    return q;
};

// Ghi danh la ban ghi mongoose THAT (hydrate), de quen khai truong trong model la
// test bao ngay.
const enroll = (progress) => Enrollment.hydrate({
    _id: ENROLLMENT, course: COURSE, student: USER, status: 'active',
    lessonProgress: progress ? [{ lesson: LESSON, ...progress }] : [],
});

const setup = (t, { video = { videoUrl: 'https://a.vn/bai.mp4' }, progress, enrolled = true } = {}) => {
    const enrollment = enrolled ? enroll(progress) : null;
    if (enrollment) {
        t.mock.method(enrollment, 'save', async () => enrollment);
        t.mock.method(enrollment, 'populate', async () => enrollment);
    }
    const quiz = () => query({
        _id: QUIZ, course: COURSE, lesson: LESSON, isPublished: true,
        attempts: 3, passingScore: 60, totalPoints: 1, questions: [],
    });
    t.mock.method(Quiz, 'findById', quiz);
    t.mock.method(Quiz, 'findOne', quiz);
    t.mock.method(Course, 'findById', () => query({ _id: COURSE, instructor: TEACHER, price: 0, lessons: [LESSON] }));
    t.mock.method(Lesson, 'findById', () => query({ _id: LESSON, courseId: COURSE, ...video }));
    t.mock.method(Enrollment, 'exists', () => query(enrollment && { _id: ENROLLMENT }));
    t.mock.method(Enrollment, 'findOne', () => query(enrollment));
    t.mock.method(QuizAttempt, 'findOne', () => query(null));
    t.mock.method(QuizAttempt, 'countDocuments', () => query(0));
    return t.mock.method(QuizAttempt.prototype, 'save', async function save() { return this; });
};

/** Mo de roi nop bai, tra ve hai ma trang thai. */
const openAndSubmit = async (user) => {
    const open = fakeRes();
    await getQuizById({ params: { id: QUIZ }, user }, open);
    const submit = fakeRes();
    await submitQuizAttempt({ params: { id: QUIZ }, body: { answers: [] }, user }, submit);
    return [open.code, submit.code];
};

const BLOCKED = [403, 403];
const ALLOWED = [200, 201];

for (const [name, options, expected] of [
    ['chua xem video', {}, BLOCKED],
    ['moi xem mot phan', { progress: { status: 'in_progress', watchedDuration: 900 } }, BLOCKED],
    ['da xem het video', { progress: { status: 'in_progress', videoWatched: true } }, ALLOWED],
    ['bai da xong tu truoc khi co luat nay', { progress: { status: 'completed' } }, ALLOWED],
    ['video kho kin', { video: { videoPublicId: 'learning-portal/bai-giang/x' } }, BLOCKED],
    ['video YouTube', { video: { videoUrl: 'https://youtu.be/dQw4w9WgXcQ' } }, BLOCKED],
    ['video Vimeo khong do duoc', { video: { videoUrl: 'https://vimeo.com/76979871' } }, ALLOWED],
    ['bai khong co video', { video: {} }, ALLOWED],
]) {
    test(`${name}: ${expected === ALLOWED ? 'lam duoc' : 'khong mo de, khong nhan bai'}`, async (t) => {
        const save = setup(t, options);
        assert.deepEqual(await openAndSubmit(learner), expected);
        assert.equal(save.mock.callCount(), expected === ALLOWED ? 1 : 0);
    });
}

test('giang vien cua khoa khong ghi danh van mo xem thu duoc', async (t) => {
    setup(t, { enrolled: false });
    assert.deepEqual(await openAndSubmit(teacher), ALLOWED);
});

for (const progress of [undefined, { status: 'in_progress', watchedDuration: 5 }]) {
    test(`video chay het la mo bai kiem tra (${progress ? 'da' : 'chua'} co muc tien do)`, async (t) => {
        setup(t, { progress });
        assert.deepEqual(await openAndSubmit(learner), BLOCKED);

        const res = fakeRes();
        await markLessonComplete(
            { params: { courseId: COURSE }, body: { lessonId: LESSON, watchedDuration: 60 }, user: learner },
            res,
        );
        // Chua dat bai kiem tra thi bai van chua xong.
        assert.equal(res.body.status, 'in_progress');
        assert.deepEqual(await openAndSubmit(learner), ALLOWED);

        // Trang hoc doc co nay de mo nut "Lam bai kiem tra".
        const page = fakeRes();
        await getEnrollmentByCourse({ params: { courseId: COURSE }, user: learner }, page);
        assert.equal(page.body.lessonProgress[0].videoWatched, true);
    });
}

test('danh sach quiz cua khoa: hoc vien khong nhan cau hoi, giang vien thi co', async (t) => {
    setup(t);
    const list = query([]);
    const select = t.mock.method(list, 'select', () => list);
    t.mock.method(Quiz, 'find', () => list);
    for (const user of [learner, teacher]) {
        await getCourseQuizzes({ params: { courseId: COURSE }, query: {}, user }, fakeRes());
    }
    assert.deepEqual(select.mock.calls.map((c) => c.arguments[0]), ['-questions', '']);
});

test('ban ghi cu khong bi ghi them truong videoWatched', () => {
    const [old] = enroll({ status: 'in_progress', watchedDuration: 9 }).toObject().lessonProgress;
    assert.equal('videoWatched' in old, false);
});
