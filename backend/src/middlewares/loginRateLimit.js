// Gioi han so lan dang nhap sai - chan do mat khau.
//
// Dem theo BA khoa cung luc, vi co ba kieu tan cong khac han nhau:
//
//   ip|email  Do mat khau cua MOT tai khoan tu MOT may. Nguong thap (5 lan).
//
//   ip        Thu MOT mat khau pho bien tren HANG NGHIN email khac nhau
//             (credential stuffing). Ban dau chi dem theo ip|email nen moi
//             email la mot bo dem moi tinh: kieu tan cong nay di qua tu do,
//             khong lan nao cham nguong. Nguong theo ip de cao hon nhieu, vi
//             ca mot truong hoc / van phong co the dung chung mot IP qua NAT.
//
//   email     Do mat khau cua MOT tai khoan tu NHIEU may. LO HONG DA VA: khoa
//             `ip|email` cap cho moi dia chi IP mot han muc 5 lan RIENG, nen
//             ke tan cong co proxy hay botnet chi viec doi IP sau moi 4 lan
//             thu - vinh vien khong cham nguong nao, trong khi van do dung
//             mot nan nhan. Khoa nay dem tren rieng email, bat ke IP.
//
// DANH DOI cua khoa thu ba, ghi ro de nguoi doc sau khong tuong la sot: ke
// tan cong co the co tinh nhap sai 20 lan de khoa mot tai khoan trong 15 phut.
// Do la cai gia quen thuoc cua moi he thong co khoa theo tai khoan. Chon nhu
// vay vi mot lan khoa 15 phut la phien, con de mo cua cho do mat khau phan tan
// thi mat han tai khoan. Nguong 20 dat cao hon han muc mot IP (5) de nguoi
// dung that go nham vai lan khong the tu khoa minh.
//
// Bo dem KHONG con nam trong bo nho tien trinh nua - xem models/RateLimitCounter.js
// de biet vi sao Map trong RAM gan nhu vo tac dung tren Vercel.

const { stillLocked, claimAttempt, giveBack, unlock } = require('../utils/rateLimitStore');

const WINDOW_MS = 15 * 60 * 1000; // 15 phut
const MAX_FAILS_EMAIL = 5;        // sai qua 5 lan tren CUNG mot email, tu CUNG mot IP
const MAX_FAILS_IP = 30;          // sai qua 30 lan tu CUNG mot IP, moi email
const MAX_ACCOUNT_FAILS = 20;   // sai qua 20 lan tren CUNG mot email, moi IP

// req.ip chi dung khi index.js da dat app.set('trust proxy', 1).
// Thieu dong do thi day la IP cua proxy, va moi khach chung mot o dem.
const ipOf = (req) => req.ip || req.socket?.remoteAddress || 'unknown';

/**
 * Khoa dem theo RIENG mot tai khoan.
 *
 * Tach ra thanh ham xuat khau vi tu khi dang nhap nhan CA ten tai khoan ngan
 * (xem utils/loginIdentifier.js), middleware nay khong con biet chac nguoi
 * dung dang noi den tai khoan nao: no chi thay chuoi ho go.
 *
 * LO HONG NEU KHONG CO HAM NAY: "thesang" va "thesang@gmail.com" la hai chuoi
 * khac nhau, nen chung sinh ra hai bo dem RIENG. Ke do mat khau chi viec doi
 * qua lai giua hai cach go la co gap doi han muc tren cung mot nan nhan -
 * dung kieu di vong ma khoa `dangnhap:email:` duoc dat ra de chan (doc ghi
 * chu dau file). Controller giai ma xong dia chi that thi ghi nhan them mot
 * lan vao khoa nay.
 */
const accountKey = (email) =>
    `dangnhap:email:${String(email || '').trim().toLowerCase()}`;

// Tien to 'dangnhap:' vi kho dem la kho DUNG CHUNG: dang ky va doi mat khau
// cung ghi vao do. Thieu tien to thi mot IP bi khoa o duong dang ky se keo
// theo khoa luon duong dang nhap.
const keysOf = (req) => {
    const ip = ipOf(req);
    const email = String(req.body?.email || '').trim().toLowerCase();
    return {
        theoEmail: `dangnhap:${ip}|${email}`,
        byIp: `dangnhap:ip:${ip}`,
        byAccount: `dangnhap:email:${email}`,
    };
};

// Cau tra loi chung cho moi cho chan vi nhap sai mat khau qua nhieu lan.
const tooManyAttempts = (res, secondsLeft) => {
    res.set('Retry-After', String(secondsLeft));
    return res.status(429).json({
        message: `Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${Math.ceil(secondsLeft / 60)} phút.`,
        retryAfter: secondsLeft,
    });
};

// Dang bi khoa thi tu choi ngay va KHONG dem them: nguoi dang bi khoa thu lai
// vai lan khong duoc tu keo dai thoi gian khoa cua minh.
const loginRateLimit = async (req, res, next) => {
    const keys = keysOf(req);

    // Mot luot doc duy nhat cho ca ba khoa.
    const secondsLeft = await stillLocked([keys.theoEmail, keys.byIp, keys.byAccount]);
    if (secondsLeft > 0) return tooManyAttempts(res, secondsLeft);

    // Cho controller dem luot thu va xoa bo dem khi dang nhap dung.
    req.loginAttemptKey = keys;
    next();
};

/**
 * Goi NGAY TRUOC khi so mat khau. Tra ve so giay phai cho, 0 = duoc so.
 * Vi sao dem truoc chu khong dem sau khi biet sai: xem claimAttempt.
 *
 * `realKey` la khoa cua dia chi that khi nguoi dung go ten ngan - xem loginUser.
 */
const claimLoginAttempt = (keys, realKey = null) =>
    claimAttempt(
        [
            [keys.theoEmail, MAX_FAILS_EMAIL],
            [keys.byIp, MAX_FAILS_IP],
            [keys.byAccount, MAX_ACCOUNT_FAILS],
            ...(realKey ? [[realKey, MAX_ACCOUNT_FAILS]] : []),
        ],
        WINDOW_MS,
    );

// Goi khi dang nhap DUNG.
//
// Xoa bo dem cua email do - ca khoa theo IP lan khoa theo rieng tai khoan. Muon
// xoa duoc khoa theo tai khoan thi phai dang nhap dung vao chinh tai khoan do,
// nen ke tan cong khong loi dung duoc.
//
// Bo dem theo IP chi tra lai DUNG luot nay, khong xoa: ke tan cong do trung mot
// tai khoan bat ky ma duoc lam moi han muc IP thi nguong kia thanh vo dung. Con
// khong tra lai thi 30 hoc vien chung mot mang truong dang nhap DUNG la khoa ca
// truong.
const clearLoginAttempts = (keys, realKey = null) =>
    Promise.all([
        unlock(keys.theoEmail),
        unlock(keys.byAccount),
        giveBack(keys.byIp),
        realKey ? unlock(realKey) : null,
    ]);

module.exports = {
    loginRateLimit,
    tooManyAttempts,
    claimLoginAttempt,
    clearLoginAttempts,
    accountKey,
    WINDOW_MS,
    MAX_FAILS_EMAIL,
    MAX_FAILS_IP,
    MAX_ACCOUNT_FAILS,
};
