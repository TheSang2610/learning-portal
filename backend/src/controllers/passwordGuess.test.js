// Chay:  npm test
//
// Ban song song mot loat lan doan, lan DUNG nam cuoi. Ban cu so mat khau truoc
// roi moi dem lan sai nen ca loat deu duoc so - lan dung lot qua. Test nay goi
// thang controller vi cho sai nam o THU TU hai buoc do, khong phai o bo dem.
//
// Ham thuan: thay cac ham cua model bang ban gia, bo dem tu lui ve bo nho.

const test = require('node:test');
const assert = require('node:assert');
const bcrypt = require('bcryptjs');

process.env.JWT_SECRET ||= 'khoa-gia-cho-test';

const User = require('../models/User');
const { loginRateLimit, MAX_FAILS_EMAIL } = require('../middlewares/loginRateLimit');
const { _resetForTest } = require('../utils/rateLimitStore');
const { loginUser, updateUserProfile, attachGoogle } = require('./userController');
const { verifyCode } = require('./passwordResetController');

// Bam 4 vong cho nhanh - so vong khong lien quan toi thu dang kiem.
const hash = (v) => bcrypt.hashSync(v, 4);

const fakeRes = () => {
    const res = { statusCode: 200, set: () => res, cookie: () => res };
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (body) => { res.body = body; return res; };
    return res;
};

/** Ban ca loat cung luc, tra ve danh sach phan hoi theo dung thu tu. */
const fireAll = (guesses, send) => Promise.all(guesses.map(async (g) => {
    const res = fakeRes();
    await send(g, res);
    return res;
}));

const GUESSES = [...Array.from({ length: 19 }, (_, i) => `doan-sai-${i}`), 'mat-khau-that'];
const count = (list, code) => list.filter((r) => r.statusCode === code).length;

test('dang nhap: 20 lan doan cung luc chi co 5 lan duoc so', async () => {
    _resetForTest();
    const user = { _id: 'u1', email: 'an@vidu.com', password: hash('mat-khau-that') };
    User.find = () => ({ limit: async () => [user] });

    const all = await fireAll(GUESSES, async (password, res) => {
        const req = { ip: '1.2.3.4', body: { email: 'an@vidu.com', password } };
        let allowed = false;
        await loginRateLimit(req, res, () => { allowed = true; });
        if (allowed) await loginUser(req, res);
    });

    assert.strictEqual(count(all, 401), MAX_FAILS_EMAIL);
    assert.strictEqual(count(all, 429), GUESSES.length - MAX_FAILS_EMAIL);
});

test('doi mat khau: do mat khau hien tai cung luc cung chi duoc 5 lan', async () => {
    _resetForTest();
    User.findById = async () => ({ _id: 'u2', password: hash('mat-khau-that') });

    const all = await fireAll(GUESSES, (currentPassword, res) =>
        updateUserProfile({ user: { _id: 'u2' }, body: { password: 'MatKhauMoi123', currentPassword } }, res));

    assert.strictEqual(count(all, 401), 5);
    assert.strictEqual(count(all, 429), GUESSES.length - 5);
});

test('ma quen mat khau: ban song song thi ma dung nam sau lan thu 3 khong duoc nhan', async () => {
    _resetForTest();
    const resetOtpHash = hash('123456');
    // Moi request doc ra mot ban ghi RIENG, nhu that.
    const freshUser = () => ({
        email: 'an@vidu.com',
        resetOtpHash,
        resetOtpExp: new Date(Date.now() + 60_000),
        save: async () => {},
    });
    User.find = () => ({ limit: async () => [freshUser()] });

    const codes = ['000001', '000002', '000003', '000004', '123456'];
    const all = await fireAll(codes, (ma, res) => verifyCode({ body: { email: 'an@vidu.com', ma } }, res));

    assert.strictEqual(count(all, 400), codes.length);
    assert.ok(all.every((r) => !r.body.phieu), 'khong duoc cap phieu dat lai');
});

test('gan Google vao tai khoan co san: mat khau va phien cu het hieu luc', () => {
    // Ke xau dang ky truoc bang email nan nhan. Nan nhan vao bang Google thi mat
    // khau cua ke do phai chet, khong thi hai nguoi cung dung mot tai khoan.
    const user = { email: 'nan-nhan@gmail.com', password: hash('cua-ke-xau'), emailVerified: true };
    attachGoogle(user, 'google-sub-1');

    assert.strictEqual(user.googleId, 'google-sub-1');
    assert.strictEqual(user.password, '');
    assert.ok(user.passwordChangedAt.getTime() < Date.now(), 'phien moi cap ngay sau do van phai dung duoc');
});
