// Ham thuan cho nganh dao tao (models/DocumentMajor.js) - khong CSDL, test duoc o CI.
const { normalizeSubject } = require('./rankDocuments');

const MAX_MAJOR_NAME = 120;

/**
 * Ten nganh admin go -> { ten, key } hoac { loi }.
 * Gop khoang trang thua; khoa tinh nhu khoa mon (bo dau, chu thuong).
 */
const validateMajorName = (tho) => {
    const ten = String(tho || '').replace(/\s+/g, ' ').trim();
    if (!ten) return { loi: 'Vui lòng nhập tên ngành' };
    if (ten.length > MAX_MAJOR_NAME) return { loi: `Tên ngành tối đa ${MAX_MAJOR_NAME} ký tự` };
    const key = normalizeSubject(ten);
    if (!key) return { loi: 'Tên ngành phải có chữ hoặc số' };
    return { ten, key };
};

/**
 * Thu tu admin gui len -> so nguyen. Khong gui thi 0. Tra null neu sai.
 */
const parseOrder = (v) => {
    if (v === undefined) return 0;
    const n = Number(v);
    return Number.isInteger(n) ? n : null;
};

module.exports = { validateMajorName, parseOrder, MAX_MAJOR_NAME };
