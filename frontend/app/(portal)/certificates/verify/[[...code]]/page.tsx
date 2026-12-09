import type { Metadata } from "next";

import { fetchFromServer } from "@/src/services/serverFetch";
import type { VerifyCertificateResponse } from "@/src/services/certificate";

// Trang tra cuu chung nhan CONG KHAI. Truoc 09/12/2026 trang nay khong ton tai:
// link "chia se" trong hop chung nhan (/certificates/verify/<ma>) va dong "Tra
// cuu tai ..." in tren PDF (/certificates/verify, khong kem ma) deu ra 404.
// [[...code]] de nhan ca hai dang link da phat ra.
export const metadata: Metadata = { title: "Tra cứu chứng nhận" };

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString("vi-VN") : "—";

export default async function VerifyCertificatePage({
  params,
  searchParams,
}: {
  params: Promise<{ code?: string[] }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const code = ((await params).code?.[0] ?? (await searchParams).code ?? "").trim();
  const result = /^[a-f0-9]{8,64}$/i.test(code)
    ? await fetchFromServer<VerifyCertificateResponse | null>(
        `/api/certificates/verify/${code}`,
        null,
        0,
      )
    : null;
  const cert = result?.certificate;

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-12">
      <h1 className="text-2xl font-bold">Tra cứu chứng nhận</h1>

      <form method="get" action="/certificates/verify" className="mt-6 flex gap-2">
        <label htmlFor="code" className="sr-only">
          Mã xác minh
        </label>
        <input
          id="code"
          name="code"
          defaultValue={code}
          placeholder="Nhập mã xác minh in trên chứng nhận"
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2"
          required
        />
        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white"
        >
          Tra cứu
        </button>
      </form>

      {code && !cert && (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
          Không tìm thấy chứng nhận hợp lệ với mã này. Mã có thể sai, chứng nhận đã bị thu
          hồi hoặc đã hết hạn.
        </p>
      )}

      {cert && (
        <section className="mt-6 rounded-lg border border-green-200 bg-green-50 p-5">
          <p className="font-semibold text-green-700">Chứng nhận hợp lệ</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-gray-600">Học viên</dt>
            <dd className="font-medium">{cert.student}</dd>
            <dt className="text-gray-600">Khóa học</dt>
            <dd className="font-medium">{cert.course}</dd>
            <dt className="text-gray-600">Hoàn thành</dt>
            <dd>{formatDate(cert.completionDate)}</dd>
            <dt className="text-gray-600">Giảng viên</dt>
            <dd>{cert.instructorName}</dd>
            <dt className="text-gray-600">Số chứng nhận</dt>
            <dd className="font-mono">{cert.certificateNumber}</dd>
          </dl>
        </section>
      )}
    </main>
  );
}
