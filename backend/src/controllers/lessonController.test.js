const test = require('node:test');
const assert = require('node:assert/strict');

const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const { addLesson } = require('./lessonController');

const TEACHER = '650000000000000000000004';

for (const [sent, saved] of [['15:00', '15:00'], ['900', undefined], [undefined, undefined]]) {
    test(`tao bai voi thoi luong ${sent}: luu ${saved}`, async (t) => {
        t.mock.method(Course, 'findById', async () => ({ instructor: TEACHER }));
        t.mock.method(Course, 'findByIdAndUpdate', async () => ({}));
        const create = t.mock.method(Lesson, 'create', async (doc) => Lesson.hydrate(doc));

        const res = { status: (code) => { res.code = code; return res; }, json: () => res };
        const body = { courseId: 'k1', title: 'Bài 1', duration: sent };
        await addLesson({ body, user: { _id: TEACHER, role: 'instructor' } }, res);

        assert.equal(res.code, 201);
        assert.equal(create.mock.calls[0].arguments[0].duration, saved);
    });
}
