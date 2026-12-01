const test = require('node:test');
const assert = require('node:assert');
const { summarizeCourses } = require('./teachingStats');

test('summarizeCourses: rong -> 0 khoa, chua co diem', () => {
    assert.deepStrictEqual(summarizeCourses([]), { courses: 0, learners: 0, ratings: 0, rating: null });
    assert.deepStrictEqual(summarizeCourses(), { courses: 0, learners: 0, ratings: 0, rating: null });
});

test('summarizeCourses: diem co trong so theo so danh gia', () => {
    const s = summarizeCourses([
        { studentsCount: 10, rating: 5, reviewsCount: 3 },
        { studentsCount: 4, rating: 3, reviewsCount: 1 },
        { studentsCount: 2, rating: 0, reviewsCount: 0 },
    ]);
    assert.deepStrictEqual(s, { courses: 3, learners: 16, ratings: 4, rating: 4.5 });
});

test('summarizeCourses: so thieu / am / chuoi khong lam hong ket qua', () => {
    const s = summarizeCourses([
        { studentsCount: -5, rating: 4, reviewsCount: '2' },
        { studentsCount: undefined, rating: null, reviewsCount: undefined },
    ]);
    assert.deepStrictEqual(s, { courses: 2, learners: 0, ratings: 2, rating: 4 });
});
