const test = require('node:test');
const assert = require('node:assert');

const { postSort, tagLimit, tagCloudPipeline, TAG_LIMIT } = require('./postQuery');

test('khong truyen sort thi giu moi nhat truoc nhu cu', () => {
    assert.deepStrictEqual(postSort(undefined), { createdAt: -1 });
    assert.deepStrictEqual(postSort(''), { createdAt: -1 });
});

test('sort=views: luot xem giam dan, bang luot thi bai moi hon truoc', () => {
    const sort = postSort('views');
    assert.deepStrictEqual(sort, { views: -1, createdAt: -1 });
    // Thu tu khoa quyet dinh uu tien cua Mongo: views phai dung truoc.
    assert.deepStrictEqual(Object.keys(sort), ['views', 'createdAt']);
});

test('sort la (hoac mang do ?sort=a&sort=b) thi ve mac dinh, khong nem loi', () => {
    assert.deepStrictEqual(postSort('title'), { createdAt: -1 });
    assert.deepStrictEqual(postSort(['views', 'x']), { createdAt: -1 });
    assert.deepStrictEqual(postSort({ $gt: '' }), { createdAt: -1 });
});

test('limit cua /tags: mac dinh 10', () => {
    assert.strictEqual(tagLimit(undefined), TAG_LIMIT.defaults);
    assert.strictEqual(tagLimit('abc'), TAG_LIMIT.defaults);
    assert.strictEqual(tagLimit('0'), TAG_LIMIT.defaults);
});

test('limit cua /tags: chan tran 30, so am ve 1, so le lam tron xuong', () => {
    assert.strictEqual(tagLimit('100000'), TAG_LIMIT.max);
    assert.strictEqual(tagLimit('-5'), 1);
    assert.strictEqual(tagLimit('7.9'), 7);
    assert.strictEqual(tagLimit('30'), 30);
});

test('pipeline chi dem bai da dang va tra ve dang { tag, count }', () => {
    const p = tagCloudPipeline(12);
    assert.deepStrictEqual(p[0], { $match: { isPublished: true } });
    assert.deepStrictEqual(p[1], { $unwind: '$tags' });
    assert.deepStrictEqual(
        p.find((s) => s.$sort).$sort,
        { count: -1, _id: 1 }
    );
    assert.strictEqual(p.find((s) => s.$limit).$limit, 12);
    assert.deepStrictEqual(p.at(-1), { $project: { _id: 0, tag: '$_id', count: 1 } });
});

test('pipeline: $limit dung SAU $sort, neu khong se cat bua truoc khi xep', () => {
    const p = tagCloudPipeline(5);
    const sortAt = p.findIndex((s) => s.$sort);
    const limitAt = p.findIndex((s) => s.$limit);
    assert.ok(sortAt >= 0 && limitAt > sortAt);
});
