const test = require('node:test');
const assert = require('node:assert');
const { countCompletedLessons } = require('./enrollment');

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
