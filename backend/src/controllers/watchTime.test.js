const test = require('node:test');
const assert = require('node:assert/strict');

const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Lesson = require('../models/Lesson');
const { updateWatchTime } = require('./enrollmentController');
const { updateLesson } = require('./lessonController');

const LESSON = '650000000000000000000001';
const COURSE = '650000000000000000000002';
const USER = '650000000000000000000003';

const fakeRes = () => {
    const res = { code: 200 };
    res.status = (c) => { res.code = c; return res; };
    res.json = (b) => { res.body = b; return res; };
    return res;
};

test('so giay da xem chi tang: tab cu gui so nho hon khong keo tut', async (t) => {
    const lp = { lesson: LESSON, watchedDuration: 900 };
    const enrollment = { lessonProgress: [lp], save: async () => enrollment };
    t.mock.method(Enrollment, 'findOne', async () => enrollment);
    const send = (watchedDuration) => updateWatchTime(
        { params: { courseId: COURSE }, body: { lessonId: LESSON, watchedDuration }, user: { _id: USER } },
        fakeRes(),
    );
    await send(20);
    assert.equal(lp.watchedDuration, 900);
    await send(950);
    assert.equal(lp.watchedDuration, 950);
});

test('thay video thi phai xem lai tu dau, chi sua chu thi khong', async (t) => {
    const lesson = Lesson.hydrate({
        _id: LESSON, courseId: COURSE, title: 'Bai 1', slug: 'bai-1', videoUrl: 'https://a.vn/cu.mp4',
    });
    t.mock.method(lesson, 'save', async () => lesson);
    t.mock.method(Lesson, 'findById', async () => lesson);
    t.mock.method(Course, 'findById', async () => ({ instructor: USER }));
    const reset = t.mock.method(Enrollment, 'updateMany', async () => ({}));
    const put = async (body) => {
        const res = fakeRes();
        await updateLesson({ params: { id: LESSON }, body, user: { _id: USER, role: 'instructor' } }, res);
        assert.equal(res.code, 200);
    };

    // Form sua bai luon gui kem link cu.
    await put({ title: 'Bai 1 moi', videoUrl: 'https://a.vn/cu.mp4' });
    assert.equal(reset.mock.callCount(), 0);

    await put({ videoUrl: 'https://a.vn/moi.mp4' });
    assert.equal(reset.mock.callCount(), 1);
    const [filter, update, options] = reset.mock.calls[0].arguments;
    assert.equal(String(filter['lessonProgress.lesson']), LESSON);
    assert.deepEqual(update.$set, {
        'lessonProgress.$[lp].watchedDuration': 0,
        'lessonProgress.$[lp].videoWatched': false,
    });
    assert.deepEqual(options.arrayFilters[0]['lp.status'], { $ne: 'completed' });
});
