// Chay:  npm test
//
// Ham thuan: cac lenh CSDL duoc thay bang ban gia.

const test = require('node:test');
const assert = require('node:assert');

const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Certificate = require('../models/Certificate');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Order = require('../models/Order');
const { deleteCourseAdmin } = require('./adminController');

const deleteCourse = async ({ learner = null, order = null }) => {
    const deleted = [];
    Course.findById = async () => ({ _id: 'k1', deleteOne: async () => { deleted.push('Course'); } });
    Enrollment.exists = async () => learner;
    Order.exists = async () => order;
    Quiz.distinct = async () => ['q1'];
    for (const Model of [Lesson, Enrollment, Certificate, Quiz, QuizAttempt]) {
        Model.deleteMany = async () => { deleted.push(Model.modelName); };
    }
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; } };
    await deleteCourseAdmin({ params: { id: 'k1' } }, res);
    return { status: res.statusCode, deleted: deleted.sort() };
};

test('khoa da co nguoi hoc hoac nguoi mua thi khong xoa gi ca', async () => {
    assert.deepStrictEqual(await deleteCourse({ learner: { _id: 'g1' } }), { status: 409, deleted: [] });
    assert.deepStrictEqual(await deleteCourse({ order: { _id: 'd1' } }), { status: 409, deleted: [] });
});

test('khoa chua ai hoc thi xoa sach, ke ca de thi va luot lam bai', async () => {
    assert.deepStrictEqual(await deleteCourse({}), {
        status: 200,
        deleted: ['Certificate', 'Course', 'Enrollment', 'Lesson', 'Quiz', 'QuizAttempt'],
    });
});
