const test = require('node:test');
const assert = require('node:assert');
const { validateMajorName, parseOrder, MAX_MAJOR_NAME } = require('./documentMajor');

test('validateMajorName: gop khoang trang, khoa bo dau', () => {
    assert.deepStrictEqual(validateMajorName('  Công nghệ   thông tin '), {
        ten: 'Công nghệ thông tin',
        key: 'cong nghe thong tin',
    });
});

test('validateMajorName: rong, qua dai, chi ky hieu -> loi', () => {
    assert.ok(validateMajorName('').loi);
    assert.ok(validateMajorName(undefined).loi);
    assert.ok(validateMajorName('a'.repeat(MAX_MAJOR_NAME + 1)).loi);
    assert.ok(validateMajorName('---').loi);
});

test('parseOrder: khong gui = 0, so nguyen giu nguyen, sai -> null', () => {
    assert.strictEqual(parseOrder(undefined), 0);
    assert.strictEqual(parseOrder('3'), 3);
    assert.strictEqual(parseOrder(1.5), null);
    assert.strictEqual(parseOrder('abc'), null);
});
