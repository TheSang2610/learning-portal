// So lieu tom tat cua mot giang vien / don vi tren trang khoa hoc (the
// "Giang vien" va "Don vi cung cap"): so khoa, tong hoc vien, diem trung binh.
//
// Diem la trung binh co trong so theo so danh gia cua tung khoa - khoa 100
// danh gia phai nang ky hon khoa 1 danh gia. Chua khoa nao co danh gia thi
// rating = null (trang an phan diem), khong phai 0 (nhin nhu bi cham 0 sao).
const summarizeCourses = (rows = []) => {
    let learners = 0;
    let ratings = 0;
    let weighted = 0;
    for (const r of rows) {
        learners += Math.max(0, Number(r.studentsCount) || 0);
        const n = Math.max(0, Number(r.reviewsCount) || 0);
        ratings += n;
        weighted += n * (Number(r.rating) || 0);
    }
    return {
        courses: rows.length,
        learners,
        ratings,
        rating: ratings > 0 ? Math.round((weighted / ratings) * 10) / 10 : null,
    };
};

module.exports = { summarizeCourses };
