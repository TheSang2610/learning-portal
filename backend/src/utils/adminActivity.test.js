const test = require('node:test');
const assert = require('node:assert/strict');

const {
    SECTION_KEYS,
    DEFAULT_WINDOW_MS,
    sinceFor,
    keysToMark,
    nameOf,
    actorIdOf,
    avatarOf,
    toItem,
} = require('./adminActivity');

const NOW = new Date('2026-11-30T10:00:00Z');

test('sinceFor: chua mo muc lan nao thi dem tu 7 ngay truoc', () => {
    assert.equal(sinceFor({}, 'posts', NOW).getTime(), NOW.getTime() - DEFAULT_WINDOW_MS);
    assert.equal(sinceFor(undefined, 'posts', NOW).getTime(), NOW.getTime() - DEFAULT_WINDOW_MS);
});

test('sinceFor: da mo thi dem tu lan mo cuoi', () => {
    const at = new Date('2026-11-29T08:00:00Z');
    assert.equal(sinceFor({ posts: at }, 'posts', NOW).getTime(), at.getTime());
    assert.equal(sinceFor({ posts: at.toISOString() }, 'posts', NOW).getTime(), at.getTime());
});

test('sinceFor: moc hong thi quay ve 7 ngay', () => {
    assert.equal(sinceFor({ posts: 'xyz' }, 'posts', NOW).getTime(), NOW.getTime() - DEFAULT_WINDOW_MS);
});

test('keysToMark: tat-ca = moi muc, muc la = rong', () => {
    assert.deepEqual(keysToMark('tat-ca'), SECTION_KEYS);
    assert.deepEqual(keysToMark('orders'), ['orders']);
    assert.deepEqual(keysToMark('khong-co'), []);
    assert.deepEqual(keysToMark(undefined), []);
    assert.deepEqual(keysToMark('__proto__'), []);
});

test('nameOf: ten, khong co thi phan truoc @, nguoi da xoa van co chu', () => {
    assert.equal(nameOf({ name: '  An  ', email: 'an@x.vn' }), 'An');
    assert.equal(nameOf({ name: '', email: 'binh@x.vn' }), 'binh');
    assert.equal(nameOf(null), 'Người dùng đã xoá');
});

test('toItem: tai lieu ghi ai dang va ten tai lieu', () => {
    const at = new Date('2026-11-30T09:55:00Z');
    const item = toItem('documents', {
        _id: 'd1',
        title: 'Đề thi Giải tích 1',
        uploader: { name: 'Nguyễn Văn A' },
        createdAt: at,
    });
    assert.deepEqual(item, {
        _id: 'd1',
        luc: at,
        ai: 'Nguyễn Văn A',
        tieuDe: 'Đề thi Giải tích 1',
        moTa: '',
        anh: '',
        moi: false,
        cuaBan: false,
    });
});

test('toItem: don hang ghi ma, so tien va trang thai', () => {
    const item = toItem('orders', {
        _id: 'o1',
        code: 'DH123',
        amount: 499000,
        status: 'pending',
        student: { name: 'Lan' },
        createdAt: NOW,
    });
    assert.equal(item.ai, 'Lan');
    assert.equal(item.tieuDe, 'DH123');
    assert.match(item.moTa, /499\.000đ · chờ thanh toán/);
});

test('toItem: danh gia ghi so sao va binh luan rut gon; khoa da xoa van hien', () => {
    const item = toItem('reviews', {
        _id: 'r1',
        rating: 5,
        comment: 'x'.repeat(200),
        student: { name: 'Minh' },
        course: null,
        createdAt: NOW,
    });
    assert.equal(item.tieuDe, 'Khóa học đã xoá');
    assert.ok(item.moTa.startsWith('5★ · '));
    assert.ok(item.moTa.length <= 5 + 80);
});

test('toItem: nguoi dung moi ghi vai tro', () => {
    assert.equal(toItem('users', { _id: 'u1', name: 'Hoa', role: 'instructor', createdAt: NOW }).tieuDe, 'Giảng viên');
});

test('moi muc deu co cach doc', () => {
    for (const key of SECTION_KEYS) {
        assert.doesNotThrow(() => toItem(key, { _id: 'x', createdAt: NOW }));
    }
});

test('toItem: moi = tao SAU moc da xem; dung bang moc hoac truoc moc la cu', () => {
    const since = new Date('2026-11-30T09:00:00Z');
    const doc = (iso) => ({ _id: 'p', title: 'Bài', author: { name: 'A' }, createdAt: new Date(iso) });
    assert.equal(toItem('posts', doc('2026-11-30T09:30:00Z'), { since }).moi, true);
    assert.equal(toItem('posts', doc('2026-11-30T09:00:00Z'), { since }).moi, false);
    assert.equal(toItem('posts', doc('2026-11-29T09:00:00Z'), { since }).moi, false);
    // Khong co moc thi khong to noi gi.
    assert.equal(toItem('posts', doc('2026-11-30T09:30:00Z')).moi, false);
});

test('toItem: cuaBan khi nguoi lam la chinh quan tri vien dang xem', () => {
    const me = '64b000000000000000000001';
    const mine = { _id: 'p1', title: 'Bài', author: { _id: me, name: 'SANG' }, createdAt: NOW };
    const other = { _id: 'p2', title: 'Bài', author: { _id: '64b000000000000000000002', name: 'B' }, createdAt: NOW };
    assert.equal(toItem('posts', mine, { me }).cuaBan, true);
    // Ten that van giu nguyen trong `ai`; giao dien tu doi thanh "Ban".
    assert.equal(toItem('posts', mine, { me }).ai, 'SANG');
    assert.equal(toItem('posts', other, { me }).cuaBan, false);
    // Nguoi da xoa (populate ra null) khong bao gio la "Ban".
    assert.equal(toItem('posts', { ...mine, author: null }, { me }).cuaBan, false);
    assert.equal(toItem('posts', mine).cuaBan, false);
});

test('actorIdOf: doc dung truong theo muc, ca khi chua populate', () => {
    assert.equal(actorIdOf('documents', { uploader: { _id: 'u1' } }), 'u1');
    assert.equal(actorIdOf('orders', { student: 'u2' }), 'u2');
    assert.equal(actorIdOf('users', { _id: 'u3' }), 'u3');
    assert.equal(actorIdOf('reviews', { student: null }), null);
});

test('avatarOf / toItem.anh: anh cua nguoi lam theo muc, khong co thi chuoi rong', () => {
    assert.equal(avatarOf('posts', { author: { avatar: ' https://x/a.png ' } }), 'https://x/a.png');
    assert.equal(avatarOf('users', { avatar: 'https://x/u.png' }), 'https://x/u.png');
    assert.equal(avatarOf('orders', { student: null }), '');
    assert.equal(avatarOf('reviews', { student: { name: 'M' } }), '');
    const item = toItem('enrollments', {
        _id: 'e1',
        student: { name: 'Lan', avatar: 'https://x/l.png' },
        course: { title: 'K' },
        createdAt: NOW,
    });
    assert.equal(item.anh, 'https://x/l.png');
});
