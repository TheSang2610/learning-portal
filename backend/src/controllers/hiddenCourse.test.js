const test = require('node:test');
const assert = require('node:assert/strict');

const Course = require('../models/Course');
const CourseView = require('../models/CourseView');
const Enrollment = require('../models/Enrollment');
const courses = require('./courseController');
const { enrollInCourse } = require('./enrollmentController');
const { createCartOrder, createOrder } = require('./orderController');

const ID = '650000000000000000000002';
const LEARNER = '650000000000000000000003';

const run = async (handler, req) => {
    const res = { code: 200 };
    res.status = (c) => { res.code = c; return res; };
    res.json = () => res;
    await handler({ params: { id: ID, courseId: ID, slug: 'khoa' }, body: {}, ...req }, res);
    return res.code;
};

// Truy van gia: vua await duoc, vua noi duoc .select().populate().lean().
const query = (value) => {
    const q = { then: (ok, fail) => Promise.resolve(value).then(ok, fail) };
    for (const name of ['select', 'populate', 'lean']) q[name] = () => q;
    return q;
};

/** CSDL gia chi co MOT khoa da an, va mot nguoi da ghi danh khoa do. */
const setup = (t, price) => {
    const hidden = Course.hydrate({ _id: ID, slug: 'khoa', price, isPublished: false, lessons: [] });
    const matching = (filter) => (filter.isPublished === true ? null : hidden);
    t.mock.method(Course, 'findOne', (f) => query(matching(f)));
    t.mock.method(Course, 'findById', () => query(hidden));
    t.mock.method(Course, 'find', (f) => query([matching(f)].filter(Boolean)));
    t.mock.method(Course, 'updateOne', async () => ({}));
    t.mock.method(CourseView, 'updateOne', async () => ({}));
    t.mock.method(Enrollment, 'exists', async ({ student }) => (String(student) === LEARNER ? { _id: '1' } : null));
};

test('khoa da an: nguoi da mua va quan tri van mo duoc, nguoi la thi khong', async (t) => {
    setup(t, 1000);
    for (const open of [courses.getCourseBySlug, courses.getCourseById]) {
        assert.equal(await run(open, { user: { _id: LEARNER, role: 'student' } }), 200);
        assert.equal(await run(open, { user: { _id: 'qt', role: 'admin' } }), 200);
        assert.equal(await run(open, { user: { _id: 'nguoi-la', role: 'student' } }), 404);
        assert.equal(await run(open, {}), 404);
    }
});

test('khoa da an: khong mua, khong ghi danh moi duoc', async (t) => {
    const user = { _id: 'nguoi-la', role: 'student' };
    setup(t, 1000);
    assert.equal(await run(createOrder, { user, body: { courseId: ID } }), 404);
    assert.equal(await run(createCartOrder, { user, body: { courseIds: [ID] } }), 404);

    t.mock.restoreAll();
    setup(t, 0);
    assert.equal(await run(enrollInCourse, { user }), 404);
    assert.equal(await run(courses.enrollInCourse, { user }), 404);
});
