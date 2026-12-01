"use client";

import CourseRow from "@/src/components/common/CourseRow";
import { MY_COURSES } from "@/src/constants/portal/my-courses-page";

import { useCourseRecommendations } from "../hooks/useCourseRecommendations";

const R = MY_COURSES.recommend;

/**
 * Cac hang goi y duoi danh sach khoa da ghi danh. Dung lai CourseRow - dung
 * hang "Khoa hoc lien quan" cua trang /course - nen the va cach xep giong het.
 * Dang tai: mot hang khung xuong. Khong co goi y nao (hoac API hong): an han.
 */
export default function CourseRecommendations({
  enrolledIds,
  ready,
}: {
  enrolledIds: string[];
  ready: boolean;
}) {
  const { rows, loading } = useCourseRecommendations(enrolledIds, ready);
  const viewAll = { href: MY_COURSES.coursesHref, label: R.viewAll };

  if (loading) {
    return (
      <CourseRow
        title={R.heading}
        courses={[]}
        loading
        loadingLabel={R.loading}
        skeletonCount={R.perRow}
        contained={false}
      />
    );
  }

  return (
    <>
      {rows!.map((row) => (
        <CourseRow
          key={row.id}
          title={row.title}
          courses={row.courses}
          viewAll={viewAll}
          contained={false}
        />
      ))}
    </>
  );
}
