// Chay:  npm test
//
// Chay voi gio UTC nhu tren Vercel: chay theo gio may nha (VN) thi loi khong lo ra.
process.env.TZ = 'UTC';

const test = require('node:test');
const assert = require('node:assert');

const Enrollment = require('../models/Enrollment');
const QuizAttempt = require('../models/QuizAttempt');
const Review = require('../models/Review');
const Achievement = require('../models/Achievement');
const { getMyActivity } = require('./activityController');
const { vnDate } = require('../utils/certificatePdf');
const { vnDateKey } = require('../utils/dailySeries');

const DAY_MS = 24 * 60 * 60 * 1000;

test('hoc luc 6h sang van tinh cho dung ngay do, chuoi ngay hoc khong dut', async () => {
    const today = vnDateKey(new Date());
    const sixAm = new Date(`${today}T06:00:00+07:00`).getTime();
    // Hom nay hoc 6h sang, hom qua hoc 20h toi: hai ngay lien nhau.
    Enrollment.aggregate = async () => [{ at: new Date(sixAm) }, { at: new Date(sixAm - 10 * 60 * 60 * 1000) }];
    for (const Model of [QuizAttempt, Review, Achievement]) {
        Model.find = () => ({ select: () => ({ lean: async () => [] }) });
    }

    let body;
    await getMyActivity({ user: { _id: '64b000000000000000000001' } }, { json: (b) => { body = b; } });

    assert.deepStrictEqual(body.days.map((d) => d.date), [vnDateKey(sixAm - DAY_MS), today]);
    assert.strictEqual(body.currentStreak, 2);
    assert.strictEqual(body.longestStreak, 2);
    assert.strictEqual(body.to, today);
    assert.ok([365, 366].includes((new Date(body.to) - new Date(body.from)) / DAY_MS), body.from);
});

test('ngay in tren chung nhan theo gio Viet Nam', () => {
    assert.strictEqual(vnDate('2026-12-31T23:30:00Z'), '01/01/2027');
    assert.strictEqual(vnDate('hong'), '—');
});
