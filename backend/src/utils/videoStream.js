/**
 * Phat video kho kin: danh sach phat di QUA MAY CHU, doan video di thang Cloudinary.
 *
 * Truoc day trinh duyet nhan thang link HLS co chu ky cua Cloudinary. Goi mien phi
 * khong cho chu ky het han, nen hoc vien da mua chep link gui ban la ban xem mai.
 *
 * Gio trinh duyet chi nhan link cua CHINH MINH: /api/video/<idBai>/master.m3u8?t=<ve>.
 *   - `t` la ve ky HMAC gom id bai + id nguoi xem + han dung (2 gio).
 *   - Moi lan lay DANH SACH PHAT phai kem cookie dang nhap cua DUNG nguoi trong
 *     ve. Link gui sang may khac: khong co cookie -> 401.
 *     Gui kem ca cookie (tuc la dua mat khau) thi van het han sau 2 gio.
 *   - Danh sach phat lay tu Cloudinary o phia may chu roi viet lai: moi dong tro
 *     toi DANH SACH CON bi doi thanh link cua minh. Tu 03/11/2026 cac DOAN video
 *     tro thang link ky cua Cloudinary (chuyen qua may chu dot het CPU mien phi
 *     cua Vercel).
 *
 * GIOI HAN DA BIET: chu ky Cloudinary goi mien phi khong het han, ma nguoi duoc
 * xem thi thay link ky cua moi doan (va cua danh sach con, trong ?u=). Ho luu
 * danh sach phat thanh tep .m3u8 gui di thi nguoi khac xem duoc ca bai, khong can
 * dang nhap. Cach nay chi chan viec chep link phat; muon chan han phai co link
 * het han (Cloudinary goi tra phi hoac kho khac).
 *
 * Khong chan duoc quay man hinh - viec do can DRM (Widevine...) co phi. Thay vao
 * do khung phat hien watermark email nguoi xem (frontend).
 */
const crypto = require('crypto');

const STREAM_TTL_MS = 2 * 60 * 60 * 1000;

const secret = () => process.env.VIDEO_STREAM_SECRET || process.env.JWT_SECRET || '';

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const hmac = (data) => b64(crypto.createHmac('sha256', secret()).update(data).digest());

/** Ve phat: "<idBai>.<idNguoi>.<hanMs>.<chuKy>". */
function signStreamToken(lessonId, userId, now = Date.now()) {
    const body = `${lessonId}.${userId}.${now + STREAM_TTL_MS}`;
    return `${body}.${hmac(body)}`;
}

/** Tra { lessonId, userId } khi ve dung chu ky va con han, khong thi null. */
function verifyStreamToken(token, now = Date.now()) {
    if (typeof token !== 'string' || !secret()) return null;
    const parts = token.split('.');
    if (parts.length !== 4) return null;
    const [lessonId, userId, exp, sig] = parts;
    const expected = hmac(`${lessonId}.${userId}.${exp}`);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    if (!(Number(exp) > now)) return null;
    return { lessonId, userId };
}

/** Link phat dua cho trinh duyet (tuong doi, di qua /api cua chinh trang). */
const streamPath = (lessonId, userId, now) =>
    `/api/video/${lessonId}/master.m3u8?t=${encodeURIComponent(signStreamToken(String(lessonId), String(userId), now))}`;

/**
 * Chi cho may chu tai ve tu kho video kin cua CHINH tai khoan Cloudinary nay.
 * Khong co cho chan nay thi ?u= thanh cua cho ai cung bat may chu tai bat ky
 * dia chi nao (SSRF).
 */
function isAllowedUpstream(rawUrl, cloudName) {
    let u;
    try { u = new URL(rawUrl); } catch { return false; }
    return u.protocol === 'https:'
        && u.hostname === 'res.cloudinary.com'
        && Boolean(cloudName)
        && u.pathname.startsWith(`/${cloudName}/video/authenticated/`);
}

/**
 * Viet lai mot danh sach phat HLS: moi URI (dong khong bat dau bang # va
 * thuoc tinh URI="..." trong the #EXT-X-...) duoc giai theo link goc roi doi
 * qua `makeUrl(linkTuyetDoi, laDanhSachCon)`.
 */
function rewritePlaylist(text, upstreamUrl, makeUrl) {
    const abs = (x) => new URL(x, upstreamUrl).toString();
    const isList = (x) => /\.m3u8(\?|$)/i.test(new URL(x, upstreamUrl).pathname);

    return String(text).split(/\r?\n/).map((line) => {
        if (!line || line.startsWith('#')) {
            return line.replace(/URI="([^"]+)"/g, (_, x) => `URI="${makeUrl(abs(x), isList(x))}"`);
        }
        return makeUrl(abs(line.trim()), isList(line.trim()));
    }).join('\n');
}

module.exports = {
    STREAM_TTL_MS, signStreamToken, verifyStreamToken, streamPath, isAllowedUpstream, rewritePlaylist,
};
