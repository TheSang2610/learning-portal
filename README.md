# Learning Portal

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Sass](https://img.shields.io/badge/Sass-CSS_Modules-CC6699?logo=sass&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Mongoose](https://img.shields.io/badge/Mongoose-9-880000?logo=mongoose&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Media-3448C5?logo=cloudinary&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)

Nền tảng học trực tuyến full-stack: học viên mua và học khoá học, làm bài kiểm
tra và nhận chứng chỉ; giảng viên soạn bài; quản trị duyệt nội dung và theo dõi
đơn hàng. Phân quyền ba vai, thanh toán chuyển khoản tự mở khoá học khi tiền về,
đăng nhập Google OAuth 2.0, phiên đăng nhập bằng cookie `httpOnly`.

**Demo:** [learning-portal-sang.vercel.app](https://learning-portal-sang.vercel.app)

**Tài liệu API:** [thesang2610.github.io/learning-portal](https://thesang2610.github.io/learning-portal/)

---

## Tính năng

### Học viên

- Duyệt khoá học theo danh mục, tìm theo từ khoá
- Ghi danh khoá miễn phí; khoá có phí mua lẻ hoặc gộp trong **giỏ hàng**, dùng được mã giảm giá
- Trả bằng **chuyển khoản ngân hàng** qua mã VietQR riêng của từng đơn; tiền về là khoá học tự mở
- Học bài: video, tài liệu đính kèm, ghi chú, hỏi giảng viên, **trợ giảng AI**, theo dõi tiến độ
- Làm **bài trắc nghiệm** (mở sau khi xem hết video của bài), xem lại bài đã nộp
- Nhận **chứng chỉ** PDF khi hoàn thành khoá, ai cũng tra cứu được bằng mã
- Đánh giá khoá học, bình chọn đánh giá hữu ích
- Chia sẻ tài liệu (PDF/DOC/DOCX, tối đa 4 MB) theo trường, ngành, môn học
- Luyện đề trắc nghiệm, đọc blog, câu hỏi thường gặp
- Công cụ tính GPA, quy đổi thang 10 sang thang 4

### Giảng viên

- Tạo và sửa khoá học, bài học của mình
- Soạn bài trắc nghiệm, xem thống kê kết quả
- Trả lời câu hỏi của học viên

### Quản trị

- Bảng điều khiển thống kê
- Duyệt và **xuất bản** khoá học (chỉ quản trị mới có quyền này)
- Quản lý người dùng, ghi danh, đánh giá, chứng chỉ; tặng khoá học
- Quản lý **đơn hàng**: xác nhận hoặc từ chối bằng tay, xem khoản tiền về chưa khớp đơn nào
- Mã giảm giá, thông báo hệ thống
- Sắp xếp trang chủ: khoá phổ biến, khoá mới, đang thịnh hành
- Quản lý danh mục, đơn vị đào tạo, bài viết, tài liệu, câu hỏi thường gặp

---

## Tech Stack

### Frontend

|            |                                                       |
| ---------- | ----------------------------------------------------- |
| Framework  | Next.js 16 — App Router, Turbopack                    |
| UI         | React 19, TypeScript 5                                |
| Styling    | CSS Module SCSS (Sass)                                |
| Chất lượng | ESLint, Prettier, `tsc --noEmit`, husky + lint-staged |

### Backend

|              |                                                             |
| ------------ | ----------------------------------------------------------- |
| Máy chủ      | Express 5 (CommonJS)                                        |
| CSDL         | MongoDB Atlas qua Mongoose 9                                |
| Xác thực     | JWT trong cookie `httpOnly`, Google OAuth 2.0               |
| Thanh toán   | Mã VietQR, webhook báo tiền về của SePay hoặc Casso         |
| Lưu trữ      | Cloudinary (ảnh, video, tài liệu)                           |
| Mail         | Nodemailer qua Gmail app password                           |
| Trợ giảng AI | Gemini, Groq, OpenAI hoặc Claude, chọn bằng biến môi trường |
| Kiểm thử     | `node:test`, khoảng 600 test                                |

### Hạ tầng

|              |                                    |
| ------------ | ---------------------------------- |
| Triển khai   | Vercel (hai project riêng)         |
| CI           | GitHub Actions — hai job song song |
| Tài liệu API | Swagger UI trên GitHub Pages       |

---

## Kiến trúc hệ thống

```
                    ┌────────────────────────────┐
   Trình duyệt ───► │  Next.js  (Vercel)         │
                    │  learning-portal-sang      │
                    │  SSR + tĩnh hoá tại biên   │
                    └───────────┬────────────────┘
                                │ /api/* chuyển tiếp bằng rewrites()
                                ▼
                    ┌────────────────────────────┐
                    │  Express 5  (Vercel)       │   ◄── Google OAuth 2.0
                    │  learning-portal-sang-api  │   ◄── Webhook SePay / Casso
                    │  serverless function       │   ──► Gmail SMTP, mô hình AI
                    └───┬────────────────────┬───┘
                        │                    │
                        ▼                    ▼
              ┌──────────────────┐    ┌──────────────┐
              │  MongoDB Atlas   │    │  Cloudinary  │
              │  36 collection   │    │  media, tệp  │
              └──────────────────┘    └──────────────┘
```

Trình duyệt chỉ gọi `/api/...` **cùng địa chỉ với trang web**, rồi Next chuyển
tiếp sang backend. Nhờ vậy cookie phiên là cookie bên thứ nhất: đặt được
`sameSite: lax` và Safari không chặn. Middleware `chongCsrf` vẫn xét `Origin` ở
mọi lệnh ghi, để phiên vẫn an toàn khi phải đổi sang `sameSite: none`.

Video tải lên nằm ở kho kín của Cloudinary. API kiểm quyền rồi trả danh sách
phát, còn từng đoạn video trình duyệt tải thẳng từ Cloudinary, không đi qua
Vercel.

---

## Cấu trúc dự án

```
learning-portal/
├── frontend/                        # Next.js 16 — giao diện
├── backend/                         # Express 5 — REST API
├── docs/                            # Swagger UI + openapi.json (GitHub Pages)
├── .github/workflows/               # CI hai job song song
└── README.md
```

`docs/` **phải** ở gốc kho — GitHub Pages chỉ đọc thư mục gốc hoặc `/docs` ở
gốc, để nó trong thư mục con là trang tài liệu chết.

### Frontend

```
frontend/
├── public/                          # Ảnh tĩnh, favicon, api-docs.html
├── app/                             # App Router — 75 trang, 3 khu
│   ├── api/auth/google/             # Đổi mã Google OAuth lấy phiên
│   │
│   ├── (portal)/                    # KHU HỌC VIÊN — 31 trang
│   │   ├── page.tsx                 # Trang chủ
│   │   ├── courses · course/        # Danh sách và chi tiết khoá học
│   │   ├── learn/                   # Phòng học: video, ghi chú, trắc nghiệm
│   │   ├── cart · payment/          # Giỏ hàng, mã VietQR
│   │   ├── practice/                # Luyện đề trắc nghiệm
│   │   ├── certificates/verify/     # Tra cứu chứng chỉ bằng mã
│   │   ├── share-document/          # Kho tài liệu theo trường, ngành, môn
│   │   ├── blog · help · terms · privacy/
│   │   ├── gpa-calculator · convert-10-to-4 · calc-point/
│   │   └── user/                    # Hồ sơ, khoá của tôi, cài đặt
│   │
│   ├── instructor/                  # KHU GIẢNG VIÊN — 11 trang
│   └── admin/                       # KHU QUẢN TRỊ — 33 trang
│
└── src/
    ├── components/
    │   ├── features/                # Mỗi trang một thư mục, chia theo khu
    │   └── common · ui · layout/    # Phần dùng chung nhiều trang
    ├── constants/                   # Chữ hiển thị của từng trang
    ├── services/                    # Gọi API, mỗi tệp một miền dữ liệu
    └── hooks · lib · types/
```

Component **không tự gọi `fetch`** — luôn đi qua `services/`, để khi đổi cách
xác thực chỉ phải sửa một chỗ. Quy ước chi tiết ở
[frontend/README.md](frontend/README.md).

### Backend

```
backend/
├── index.js                         # Điểm vào: CORS, CSRF, gắn route
├── vercel.json                      # Cấu hình hàm serverless
├── scripts/                         # Script nạp dữ liệu, chạy tay
│
└── src/
    ├── config/
    │   ├── db.js                    # Kết nối MongoDB, dùng lại giữa các lần gọi
    │   ├── cloudinary.js            # Ưu tiên CLOUDINARY_URL, lùi về ba biến rời
    │   ├── mail.js                  # Thiếu cấu hình thì bỏ qua, KHÔNG ném lỗi
    │   ├── payment.js               # Sinh mã VietQR theo từng đơn
    │   └── bankWebhook.js           # Kiểm khoá bí mật của SePay, Casso
    │
    ├── middlewares/
    │   ├── authMiddleware.js        # protect · instructor · admin
    │   ├── csrf.js                  # Xét Origin, lùi về Referer
    │   ├── loginRateLimit.js        # Chống dò mật khẩu, đếm theo ba khoá
    │   ├── rateLimit.js             # Giới hạn tần suất của từng đường
    │   ├── globalRateLimit.js       # Trần chung cho cả API
    │   ├── cacheControl.js          # Đặt no-store cho dữ liệu riêng tư
    │   └── validObjectId.js         # Chặn ObjectId sai dạng trước khi truy vấn
    │
    ├── models/                      # 36 lược đồ Mongoose
    ├── routes/                      # 25 tệp, 197 endpoint
    ├── controllers/                 # Logic nghiệp vụ
    ├── docs/                        # Đặc tả OpenAPI, trả ở /api/docs.json
    │
    └── utils/                       # Công cụ dùng chung + tệp *.test.js
        ├── contentAccess.js         # CỬA DUY NHẤT gác nội dung có phí
        ├── matchBankTransfer.js     # So khoản tiền về với đơn hàng
        ├── rateLimitStore.js        # Bộ đếm chung cho mọi bản máy chủ
        ├── cookieToken.js           # NƠI DUY NHẤT đặt cookie phiên
        ├── postHtml.js              # Lọc HTML chặn XSS lưu trữ
        ├── contentFilter.js         # Lọc từ ngữ vi phạm
        └── checkDb · checkMail · checkCloudinary · adminResetPassword
                                     # Script chạy tay, không phải route
```

Tệp test đặt **ngay cạnh** tệp được kiểm, tên `*.test.js` — sửa một hàm thì
thấy ngay bài test của nó, không phải đi tìm ở cây thư mục khác.

---

## Cài đặt và chạy

### Yêu cầu

- **Node >= 20.9** (yêu cầu tối thiểu của Next 16)
- Một cụm MongoDB có replica set (Atlas có sẵn) — bước mở khoá đơn hàng dùng transaction
- Tài khoản Cloudinary

### 1. Tải mã nguồn

```bash
git clone https://github.com/TheSang2610/learning-portal.git
cd learning-portal
```

### 2. Chạy Backend

```bash
cd backend
npm install
cp .env.example .env      # rồi điền giá trị thật
npm run dev               # http://localhost:5000
```

Biến môi trường trong `backend/.env` (chú thích đầy đủ nằm trong `.env.example`):

| Biến                                            | Bắt buộc                  | Ý nghĩa                                                                                                  |
| ----------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `MONGO_URI`                                     | có                        | Chuỗi kết nối MongoDB                                                                                    |
| `JWT_SECRET`                                    | có                        | Khoá ký token phiên                                                                                      |
| `FRONTEND_ORIGINS`                              | **có trên bản chạy thật** | Origin được phép gọi API, cách nhau dấu phẩy. Để trống thì mọi thao tác ghi bị 403                       |
| `FRONTEND_URL`                                  | không                     | Địa chỉ giao diện, dùng cho link tra cứu in trên chứng chỉ                                               |
| `CLOUDINARY_URL`                                | có                        | Dạng gộp `cloudinary://key:secret@cloud`                                                                 |
| `GOOGLE_CLIENT_ID`                              | không                     | Bật đăng nhập Google. Phải trùng `GOOGLE_CLIENT_ID` bên frontend, bên đó cần thêm `GOOGLE_CLIENT_SECRET` |
| `MAIL_USER` · `MAIL_APP_PASSWORD`               | không                     | Gửi mã đặt lại mật khẩu và mail báo đơn đã trả. Thiếu thì không dùng được "Quên mật khẩu"                |
| `MAIL_ADMIN`                                    | không                     | Địa chỉ nhận thông báo quản trị. Trống thì gửi về `MAIL_USER`                                            |
| `NGAN_HANG` · `SO_TAI_KHOAN` · `TEN_TAI_KHOAN`  | không                     | Tài khoản nhận tiền, dùng để sinh mã VietQR                                                              |
| `WEBHOOK_NGAN_HANG_SECRET`                      | không                     | Khoá bí mật của webhook SePay hoặc Casso. Thiếu thì quản trị phải xác nhận đơn bằng tay                  |
| `AI_NHA_CUNG_CAP` · `AI_API_KEY` · `AI_MO_HINH` | không                     | Trợ giảng AI. Thiếu `AI_API_KEY` thì chức năng này tự tắt                                                |

Kiểm tra kết nối bên ngoài:

```bash
npm run check:db          # thử kết nối MongoDB
npm run check:cloudinary  # thử tải ảnh lên
npm run check:mail        # gửi thử một mail thật
npm run check:ratelimit   # kiểm bộ đếm chống dò mật khẩu trên CSDL thật
```

### 3. Chạy Frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # mặc định trỏ sẵn về http://localhost:5000
npm run dev                  # http://localhost:3000
```

Biến `NEXT_PUBLIC_*` bị nhúng thẳng vào JavaScript gửi xuống trình duyệt —
**không đặt bí mật nào vào đó**. Chúng cũng được cố định **lúc build**, nên đổi
giá trị trên Vercel xong phải deploy lại mới có tác dụng.

---

## API Endpoints

**197 endpoint / 25 nhóm.** Các nhóm chính:

| Nhóm                                                       | Số lượng | Ví dụ                                         |
| ---------------------------------------------------------- | -------- | --------------------------------------------- |
| Tài liệu                                                   | 39       | `POST /api/documents/:id/download`            |
| Quản trị                                                   | 20       | `GET /api/admin/dashboard/statistics`         |
| Người dùng                                                 | 15       | `POST /api/users/login`                       |
| Khoá học                                                   | 13       | `GET /api/courses/slug/:slug`                 |
| Trắc nghiệm                                                | 12       | `POST /api/quizzes/:id/submit`                |
| Bài viết                                                   | 10       | `GET /api/posts/:slug`                        |
| Đánh giá                                                   | 9        | `POST /api/reviews/:id/helpful`               |
| Ghi danh                                                   | 8        | `PUT /api/enrollments/:courseId/start-lesson` |
| Chứng chỉ                                                  | 7        | `GET /api/certificates/verify/:code`          |
| Mã giảm giá · Câu hỏi thường gặp                           | 12       | `POST /api/ma-giam-gia/kiem`                  |
| Bài học · Đơn hàng · Hỏi đáp · Đã lưu · Thông báo hệ thống | 25       | `PUT /api/orders/:code/cancel`                |
| Danh mục · Đơn vị đào tạo · Thông báo · Ghi chú            | 16       | `GET /api/categories`                         |
| Trợ giảng AI · Luyện tập · Ngân hàng · Cài đặt · Video     | 11       | `POST /api/ngan-hang/webhook`                 |

Bản đọc trên web: [Swagger UI](https://thesang2610.github.io/learning-portal/).
Bản bấm thử được: chạy dự án ở máy rồi mở `http://localhost:3000/api-docs.html`.

Trang trên GitHub Pages đọc bản chụp `docs/openapi.json`. Sửa
`backend/src/docs/` xong thì chụp lại:

```bash
cd backend
node -e "console.log(JSON.stringify(require('./src/docs/openapi')))" > ../frontend/public/openapi.json
cd ../frontend
npx prettier --write public/openapi.json && cp public/openapi.json ../docs/
```

Ba lớp bảo vệ trong `middlewares/authMiddleware.js`:

|              | Cho qua ai                                    |
| ------------ | --------------------------------------------- |
| `protect`    | đã đăng nhập (đọc token từ cookie `httpOnly`) |
| `instructor` | **giảng viên và quản trị**                    |
| `admin`      | chỉ quản trị                                  |

---

## Vài quyết định kỹ thuật đáng chú ý

Ghi lại những chỗ nhìn qua tưởng làm phức tạp thừa, nhưng bỏ đi là mở lại một lỗ
hổng đã từng có thật.

**Nội dung có phí đi qua đúng một cửa.** `backend/src/utils/contentAccess.js`
xuất ra `canViewContent(course, user)`, và mọi đường trả nội dung bài học đều
phải gọi nó. Trước đây cổng 402 chỉ đặt ở đường ghi danh, đường đọc bài không
kiểm gì — mở một tài khoản miễn phí rồi gọi thẳng `GET /api/lessons/:id` là lấy
được video của khoá có phí.

**Tiền về và khoá học mở trong cùng một giao dịch.** `unlockOrder` là cửa duy
nhất mở khoá đơn hàng, dùng cho cả webhook ngân hàng lẫn quản trị bấm tay. Điều
kiện "đơn chưa trả" nằm **bên trong** lệnh `findOneAndUpdate`, nên hai bên bấm
cùng lúc thì chỉ một bên thắng. Đổi trạng thái đơn và ghi danh từng khoá nằm
chung một transaction: đơn ba khoá hỏng ở khoá thứ hai thì không có gì thay đổi,
ngân hàng gửi lại là làm lại từ đầu.

**Chặn dò mật khẩu: đếm trước, so mật khẩu sau.** `loginRateLimit` đếm theo ba
khoá: cặp IP và email, riêng IP, riêng email. Chỉ đếm theo cặp thì kẻ tấn công
đổi email hoặc đổi IP là bộ đếm về 0. Bộ đếm được cộng **trước** khi so mật
khẩu, vì cộng sau thì gửi 60 lần cùng một lúc là cả 60 đều được thử.

**Lọc HTML theo dấu hiệu, không theo hình dạng.** Bộ lọc từng chỉ chạy khi chuỗi
trông giống bài viết, mà danh sách nhận diện không có thẻ `script` — nên nội
dung chỉ gồm một thẻ script bị xếp là văn bản thường và lưu nguyên vẹn. Giờ nó
lọc khi thấy dấu hiệu nguy hiểm, bất kể chuỗi trông giống gì.

---

## Kiểm thử và CI

```bash
cd frontend && npm run verify    # format + lint + typecheck + test + build
cd backend  && npm test          # khoảng 600 test
```

CI chạy đúng các bước đó, tách thành **hai job song song** — frontend hỏng thì
vẫn biết backend còn xanh hay không.

Test của backend **không mở kết nối CSDL, không gọi Cloudinary**: CI không có
secret nào, và `MONGO_URI` trỏ tới cụm dữ liệu thật đang chạy. CI còn chạy
`node --check` trên mọi tệp `.js` — backend chưa có linter nên đó là lưới an
toàn duy nhất bắt lỗi cú pháp ở tệp không test nào chạm tới.

---

## Triển khai

Hai project Vercel riêng, mỗi cái build một thư mục:

| Thư mục     | Project                    | Địa chỉ                             |
| ----------- | -------------------------- | ----------------------------------- |
| `backend/`  | `learning-portal-sang-api` | learning-portal-sang-api.vercel.app |
| `frontend/` | `learning-portal-sang`     | learning-portal-sang.vercel.app     |

Hiện deploy bằng tay, chạy `npx vercel --prod` **trong đúng thư mục con**,
backend trước vì giao diện mới gọi đường API mới. Khi nối Git integration thì
mỗi project phải đặt **Root Directory** trỏ vào thư mục con của nó — bỏ bước đó
thì Vercel build từ gốc và không thấy `package.json` nào.

Vercel chặn mọi yêu cầu nặng hơn 4,5 MB, nên mọi tệp tải lên qua API bị giới hạn
ở **4 MB** (`backend/src/utils/uploadCloud.js`). Video bài giảng tải thẳng từ
trình duyệt lên Cloudinary nên không dính giới hạn này.

> **Không bao giờ commit tệp `.env`.** Kho này chỉ chứa `.env.example` với giá
> trị mẫu. Mật khẩu máy chủ, chuỗi kết nối CSDL, khoá SMTP không được đặt trong
> README hay bất kỳ tệp nào được commit — kho công khai thì cả thế giới đọc
> được, và xoá đi cũng không cứu được vì lịch sử Git vẫn giữ lại.

---

## Tác giả

**Nguyễn Thế Sang** — [github.com/TheSang2610](https://github.com/TheSang2610)

Toàn bộ frontend và backend.
