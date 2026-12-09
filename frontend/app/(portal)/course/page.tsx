import type { Metadata } from "next";

import { CourseDetail } from "@/src/components/features/portal/course";
import { fetchFromServer } from "@/src/services/serverFetch";

// Trang nay truoc day khong co <title>: tab trinh duyet hien URL va link chia
// se khoa hoc len mang xa hoi khong co tieu de lan mo ta.
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}): Promise<Metadata> {
  const { slug } = await searchParams;
  if (!slug) return {};
  const course = await fetchFromServer<{ title?: string; description?: string } | null>(
    `/api/courses/slug/${encodeURIComponent(slug)}`,
    null,
  );
  if (!course?.title) return {};
  return { title: course.title, description: course.description?.slice(0, 160) };
}

export default function CourseDetailPage() {
  return <CourseDetail />;
}
