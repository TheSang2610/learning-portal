// Chay:  npm test
//
// Ham thuan: cac lenh CSDL duoc thay bang ban gia.

const test = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');

require('../config/db');
const Order = require('../models/Order');
const VoucherUsage = require('../models/VoucherUsage');
const { expireIfDue, hasSameVoucher } = require('./orderController');

const overdueOrder = () => new Order({
    code: 'DHTEST', amount: 100, status: 'pending', expiresAt: new Date(Date.now() - 1000)
});

test('don vua duoc tra tien thi khong bi dong het han de len', async () => {
    // Bao co ngan hang ve dung vao giua luc doc don va luc dong han.
    Order.updateOne = async (filter) => {
        assert.strictEqual(filter.status, 'pending', 'dieu kien phai nam trong lenh ghi');
        return { modifiedCount: 0 };
    };
    const paidAt = new Date();
    Order.findById = () => ({ select: () => ({ lean: async () => ({ status: 'paid', paidAt }) }) });
    VoucherUsage.findOneAndDelete = async () => assert.fail('don da tra tien thi khong tra luot ma');

    const order = await expireIfDue(overdueOrder());
    assert.strictEqual(order.status, 'paid');
    assert.strictEqual(order.paidAt, paidAt);
});

test('don het han that thi dong lai va tra luot ma giam gia', async () => {
    let refunded = null;
    Order.updateOne = async () => ({ modifiedCount: 1 });
    VoucherUsage.findOneAndDelete = async ({ donHang }) => { refunded = donHang; return null; };

    const order = overdueOrder();
    await expireIfDue(order);
    assert.strictEqual(order.status, 'expired');
    assert.strictEqual(String(refunded), String(order._id));
});

test('dang co don cho ma nhap ma giam gia khac thi phai lam don moi', () => {
    const plain = { maGiamGia: null };
    assert.strictEqual(hasSameVoucher(plain, undefined), true, 'khong gui ma: giu don cu');
    assert.strictEqual(hasSameVoucher(plain, 'giam10'), false);

    const cart = { maGiamGia: 'GIAM10', discountedCourse: 'k1' };
    assert.strictEqual(hasSameVoucher(cart, ' giam10 ', 'k1'), true);
    assert.strictEqual(hasSameVoucher(cart, 'GIAM10', 'k2'), false, 'cung ma nhung ap khoa khac');
});

test('lenh ghi trong giao dich phai tu nhan phien', () => {
    // Tat co nay thi mo khoa van chay binh thuong, chi la khong con hoan lai duoc
    // khi hong giua chung - khong co dau hieu nao khac de nhan ra.
    assert.strictEqual(mongoose.get('transactionAsyncLocalStorage'), true);
});
