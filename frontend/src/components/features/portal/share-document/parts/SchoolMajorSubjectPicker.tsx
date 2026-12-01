"use client";

import { useEffect, useState } from "react";

import {
  documentService,
  type DocumentMajor,
  type DocumentSubject,
  type DocumentUniversity,
} from "@/src/services/document";
import SubjectPicker from "./SubjectPicker";

import styles from "./SchoolMajorSubjectPicker.module.scss";

/**
 * Chon Truong -> Nganh -> Mon cho mot tai lieu. Dung chung o form dang
 * (DocumentUploadForm) va form sua (DocumentEditForm).
 *
 * - Truong va nganh KHONG bat buoc. Nganh chi hien khi truong da chon co nganh.
 * - Chon nganh thi danh sach mon chi con mon cua nganh do (kem cac mon da chon),
 *   co nut mo lai toan bo danh muc - admin co the chua nhap du mon cho nganh.
 * - Mon la danh muc CHUNG cua kho: gia tri la KHOA mon.
 *
 * Trang cha giu state va tu tai danh sach truong; o day chi tai nganh cua
 * truong dang chon. `classes` la class nhan / o nhap cua form cha, de hai form
 * giu dung giao dien rieng cua minh.
 */
export default function SchoolMajorSubjectPicker({
  subjectList,
  schoolList,
  school,
  setSchool,
  major,
  setMajor,
  subjects,
  setSubjects,
  idPrefix,
  classes,
}: {
  subjectList: DocumentSubject[];
  schoolList: DocumentUniversity[];
  /** KHOA truong, "" = khong chon. */
  school: string;
  setSchool: (key: string) => void;
  /** _id nganh, "" = khong chon. */
  major: string;
  setMajor: (id: string) => void;
  /** KHOA cac mon da chon. */
  subjects: string[];
  setSubjects: (keys: string[]) => void;
  /** Tien to id cho cac o (hai form co the cung nam tren mot trang). */
  idPrefix: string;
  classes: { label: string; subLabel?: string; input: string; required?: string };
}) {
  // Nganh tai theo truong. Giu kem khoa truong da tai: doi truong thi danh
  // sach cu tu het hieu luc ma khong phai setState dong bo trong effect.
  const [loaded, setLoaded] = useState<{ school: string; items: DocumentMajor[] }>({
    school: "",
    items: [],
  });
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!school) return;
    let cancelled = false;
    documentService
      .getMajors(school)
      .then((items) => {
        if (!cancelled) setLoaded({ school, items });
      })
      // Khong tai duoc thi o chon nganh an di - nganh khong bat buoc.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [school]);

  const majorList = school && loaded.school === school ? loaded.items : [];
  const picked = majorList.find((n) => n._id === major);
  const byMajor = Boolean(picked && picked.monHoc.length > 0 && !showAll);
  const shownSubjects =
    byMajor && picked
      ? subjectList.filter(
          (m) => picked.monHoc.includes(m.key) || subjects.includes(m.key),
        )
      : subjectList;

  return (
    <>
      {schoolList.length > 0 && (
        <div>
          <label htmlFor={`${idPrefix}-truong`} className={classes.label}>
            Trường đại học
            <span className={classes.subLabel}> — không bắt buộc</span>
          </label>
          <select
            id={`${idPrefix}-truong`}
            value={school}
            onChange={(e) => {
              setSchool(e.target.value);
              // Nganh thuoc rieng tung truong - doi truong thi bo nganh cu.
              setMajor("");
              setShowAll(false);
            }}
            className={classes.input}
          >
            <option value="">— Không chọn trường —</option>
            {schoolList.map((t) => (
              <option key={t.key} value={t.key}>
                {t.ten}
              </option>
            ))}
          </select>
        </div>
      )}

      {majorList.length > 0 && (
        <div>
          <label htmlFor={`${idPrefix}-nganh`} className={classes.label}>
            Ngành
            <span className={classes.subLabel}>
              {" "}
              — không bắt buộc, giúp lọc môn của ngành
            </span>
          </label>
          <select
            id={`${idPrefix}-nganh`}
            value={major}
            onChange={(e) => {
              setMajor(e.target.value);
              setShowAll(false);
            }}
            className={classes.input}
          >
            <option value="">— Không chọn ngành —</option>
            {majorList.map((n) => (
              <option key={n._id} value={n._id}>
                {n.ten}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <div className={styles.row}>
          <span id={`${idPrefix}-mon`} className={classes.label}>
            Môn học <span className={classes.required}>*</span>
            <span className={classes.subLabel}>
              {" "}
              —{" "}
              {byMajor && picked ? `môn của ngành ${picked.ten}` : "chọn một hoặc nhiều"},
              tối đa 5
            </span>
          </span>
          {picked && picked.monHoc.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAll((x) => !x)}
              className={styles.showAllButton}
            >
              {showAll ? "Chỉ môn của ngành" : `Xem tất cả ${subjectList.length} môn`}
            </button>
          )}
        </div>
        {/* CHON trong danh sach admin quan ly, khong go tu do: go tu do thi mot
            mon ra nhieu cach viet va bo loc theo mon thanh vo dung. */}
        <SubjectPicker
          subjectList={shownSubjects}
          chon={subjects}
          toggleSelect={setSubjects}
          labelId={`${idPrefix}-mon`}
        />
      </div>
    </>
  );
}
