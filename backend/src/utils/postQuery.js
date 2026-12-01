// Tham so sap xep va dem the cua /api/posts.
//
// Tach khoi postController vi nap controller keo theo model -> mongoose -> ket
// noi CSDL, khong test duoc (cung ly do voi textUtils.js).

// ?sort=views -> bai doc nhieu nhat truoc. Bang luot xem thi bai moi hon len
// truoc, de thu tu on dinh giua cac lan goi (khong thi Mongo tra cac bai cung
// so luot theo thu tu tuy y, sang trang 2 co the gap lai bai cua trang 1).
//
// Gia tri la (hoac khong truyen) giu mac dinh moi nhat truoc chu khong tra 400:
// day la tham so phu, sai thi van nen ra mot danh sach dung duoc.
const postSort = (sort) =>
    sort === 'views' ? { views: -1, createdAt: -1 } : { createdAt: -1 };

// So the tra ve cua /api/posts/tags. Co tran vi khong co no thi ?limit=100000
// bat Mongo dem va gui ve ca bang the.
const TAG_LIMIT = { defaults: 10, max: 30 };

// `|| defaults` bat ca NaN ("abc") lan 0; so am thi Math.max keo ve 1.
const tagLimit = (raw) =>
    Math.min(
        TAG_LIMIT.max,
        Math.max(1, Math.floor(Number(raw)) || TAG_LIMIT.defaults)
    );

// Dem the cua bai DA DANG, nhieu bai nhat truoc. Bang so bai thi xep theo ten
// de danh sach khong nhay qua lai giua hai lan tai trang.
//
// Dem dung nguyen chuoi the (phan biet hoa thuong) vi /api/posts?tag= cung loc
// dung nguyen chuoi: gop "React" voi "react" o day thi bam vao the se ra it bai
// hon con so dang hien.
const tagCloudPipeline = (limit) => [
    { $match: { isPublished: true } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: limit },
    { $project: { _id: 0, tag: '$_id', count: 1 } },
];

module.exports = { postSort, tagLimit, tagCloudPipeline, TAG_LIMIT };
