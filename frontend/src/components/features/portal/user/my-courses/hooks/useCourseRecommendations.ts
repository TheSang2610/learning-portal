"use client";

import { useEffect, useState } from "react";

import { MY_COURSES } from "@/src/constants/portal/my-courses-page";
import {
  getCourseSuggestions,
  getHomeSections,
  type Course,
} from "@/src/services/course";

const R = MY_COURSES.recommend;

export interface RecommendRow {
  id: "suggest" | "new";
  title: string;
  courses: Course[];
}

/**
 * Hai hang goi y cho trang khoa hoc cua toi:
 *   1. /courses/goi-y - theo lich su hoc (khach / chua hoc gi thi la khoa pho bien).
 *   2. /courses/home-sections -> newReleases (het thi mostPopular).
 *
 * Bo khoa da ghi danh (may chu cung da bo o /goi-y, nhung home-sections thi
 * khong) va bo khoa trung giua hai hang. Loi o hang nao thi hang do bien mat;
 * hong ca hai thi khu goi y an han - day la muc phu, khong duoc lam hong trang.
 *
 * @param enrolledIds  id khoa da ghi danh
 * @param ready        false khi danh sach ghi danh con dang tai - chua biet
 *                     can bo khoa nao nen chua goi.
 */
export function useCourseRecommendations(enrolledIds: string[], ready: boolean) {
  const [rows, setRows] = useState<RecommendRow[] | null>(null);
  // Chuoi on dinh cho effect: mang moi moi lan ve se goi lai API lien tuc.
  const excludeKey = [...enrolledIds].sort().join(",");

  useEffect(() => {
    if (!ready) return;
    let stillMounted = true;
    const taken = new Set(excludeKey ? excludeKey.split(",") : []);
    const pick = (list: Course[] | undefined) => {
      const out: Course[] = [];
      for (const c of list ?? []) {
        if (out.length >= R.perRow) break;
        if (!c?._id || taken.has(c._id)) continue;
        taken.add(c._id);
        out.push(c);
      }
      return out;
    };

    Promise.allSettled([getCourseSuggestions(R.fetchCount), getHomeSections()]).then(
      ([suggest, home]) => {
        if (!stillMounted) return;
        const out: RecommendRow[] = [];
        if (suggest.status === "fulfilled") {
          out.push({
            id: "suggest",
            title: suggest.value.caNhanHoa ? R.personal : R.popular,
            courses: pick(suggest.value.danhSach),
          });
        }
        if (home.status === "fulfilled") {
          const d = home.value?.data;
          out.push({
            id: "new",
            title: R.newReleases,
            courses: pick(d?.newReleases?.length ? d.newReleases : d?.mostPopular),
          });
        }
        setRows(out.filter((r) => r.courses.length > 0));
      },
    );

    return () => {
      stillMounted = false;
    };
  }, [ready, excludeKey]);

  return { rows, loading: rows === null };
}
