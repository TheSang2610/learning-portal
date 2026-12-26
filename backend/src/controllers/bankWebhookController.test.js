const test = require('node:test');
const assert = require('node:assert');

process.env.CASSO_WEBHOOK_SECRET = 'khoa-gia-cho-test';

const BankTransaction = require('../models/BankTransaction');
const { processBankCredit, receiveBankCredit } = require('./bankWebhookController');

// Cac nhanh duoi day tra ve TRUOC khi dung toi CSDL nen chay duoc khong can Mongo.
const credit = (over) => ({ maGiaoDich: 'FT1', soTien: 100000, incoming: true, noiDung: '', soTaiKhoan: '', ...over });

test('tien ra thi bo qua', async () => {
    const r = await processBankCredit(credit({ incoming: false }));
    assert.strictEqual(r.xuLy, 'bo_qua');
});

test('tien vao tai khoan khac thi bo qua', async () => {
    const r = await processBankCredit(credit({ soTaiKhoan: '0000000000', noiDung: 'DH7K3M' }));
    assert.strictEqual(r.xuLy, 'bo_qua');
});

test('tien don hang cua infinity-store (ma HA + 10 hex) thi bo qua, khong bao chua khop', async () => {
    const r = await processBankCredit(credit({ noiDung: 'CK DON HANG HA1B2C3D4E5F' }));
    assert.strictEqual(r.xuLy, 'bo_qua');
});

test('khong co ma don nao thi de quan tri xem tay', async () => {
    const r = await processBankCredit(credit({ noiDung: 'chuyen tien hoc phi' }));
    assert.strictEqual(r.xuLy, 'chua_khop');
});

test('tien vao tai khoan ao SePay (VA) hay so chinh deu khong bi bo qua', async () => {
    for (const soTaiKhoan of ['96247SANG2610', '1810408755']) {
        const r = await processBankCredit(credit({ soTaiKhoan, noiDung: 'chuyen tien hoc phi' }));
        assert.strictEqual(r.xuLy, 'chua_khop', soTaiKhoan);
    }
});

test('bao co phat lai sau lan xu ly hong thi lam tiep, lan da xong thi bo qua', async () => {
    const saved = [];
    BankTransaction.create = async () => { throw Object.assign(new Error('trung khoa'), { code: 11000 }); };
    BankTransaction.updateOne = async (filter, { $set }) => { saved.push([filter, $set.xuLy]); };
    const send = async () => {
        const res = { status: () => res, json: (body) => { res.body = body; return res; } };
        await receiveBankCredit({
            headers: { 'secure-token': 'khoa-gia-cho-test' },
            body: { id: 1, content: 'hoc phi', transferType: 'in', transferAmount: 100000 }
        }, res);
        return res.body;
    };

    // Lan truoc tra 500 giua chung: con dong nhat ky, ghiChu rong.
    BankTransaction.findOne = async ({ ghiChu }) => (ghiChu === '' ? { _id: 'dong-1' } : null);
    await send();
    assert.deepStrictEqual(saved, [[{ _id: 'dong-1', ghiChu: '' }, 'chua_khop']]);

    // Lan truoc da xu ly xong.
    BankTransaction.findOne = async () => null;
    assert.strictEqual((await send()).ketQua[0].xuLy, 'trung');
    assert.strictEqual(saved.length, 1, 'khong duoc ghi de ket qua cu');
});
