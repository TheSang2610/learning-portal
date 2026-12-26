const test = require('node:test');
const assert = require('node:assert');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { countCompletedLessons, createEnrollment } = require('./enrollment');

test('chi dem bai xong con nam trong khoa', () => {
    const progress = [
        { lesson: 'a', status: 'completed' },
        { lesson: 'xoa', status: 'completed' },
        { lesson: { _id: 'b' }, status: 'completed' },
        { lesson: 'c', status: 'in_progress' },
        { lesson: null, status: 'completed' }
    ];
    assert.strictEqual(countCompletedLessons(progress, ['a', 'b', 'c']), 2);
    assert.strictEqual(countCompletedLessons(progress, undefined), 0);
});

test('bam ghi danh hai lan cung luc: lan sau nhan ban ghi cua lan truoc, khong bao loi', async (t) => {
    const existing = { status: 'active' };
    let reads = 0;
    t.mock.method(Enrollment, 'findOne', async () => (reads++ ? existing : null));
    t.mock.method(Course, 'findById', () => ({ select: async () => ({ lessons: [] }) }));
    t.mock.method(Enrollment, 'create', async () => {
        throw Object.assign(new Error('E11000'), { code: 11000 });
    });
    assert.deepStrictEqual(await createEnrollment('c', 's'), { enrollment: existing, created: false });
});
