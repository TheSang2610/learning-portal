"use client";

import { useEffect, useState } from "react";

import CourseRow from "@/src/components/common/CourseRow";
import { getCourseSuggestions, type SuggestedCourse } from "@/src/services/course";

interface Props {
  soLuong?: number;
  /** Co gia tri -> goi y KHOA LIEN QUAN voi khoa nay, dung o trang chi tiet. */
  courseId?: string;
}

export default function CourseSuggestions({ soLuong: count = 6, courseId }: Props) {
  const [list, setList] = useState<SuggestedCourse[]>([]);
  const [personalized, setPersonalized] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let stillMounted = true;

    getCourseSuggestions(count, courseId)
      .then((outcome) => {
        if (!stillMounted) return;
        setList(outcome.danhSach);
        setPersonalized(outcome.caNhanHoa);
      })
      // Nuot loi co chu dich: day la muc PHU o cuoi trang. Hong thi an han di,
      // khong day mot khung bao loi do vao giua trang chu vi mot muc goi y.
      .catch(() => {})
      .finally(() => {
        if (stillMounted) setDone(true);
      });

    return () => {
      stillMounted = false;
    };
  }, [count, courseId]);

  // Khong ve gi ca khi chua xong hoac khong co goi y nao.
  //
  // Khong dung khung xuong: muc nay khong phai noi dung chinh, mot khung xuong
  // o day chi lam trang nhay len mot cai roi thoi. Con muc rong kem dong chu
  // "chua co goi y" thi to ra he thong dang thieu du lieu - khong ai can biet.
  if (!done || list.length === 0) return null;

  return (
    <CourseRow
      title={
        courseId
          ? "Khóa học liên quan"
          : personalized
            ? "Gợi ý cho bạn"
            : "Đang được quan tâm"
      }
      courses={list}
    />
  );
}
