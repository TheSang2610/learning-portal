"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle,
  Loader2,
  Network,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { PageHeader } from "@/src/components/admin-ui";
import SubjectPicker from "@/src/components/features/portal/share-document/parts/SubjectPicker";
import { ADMIN_DOCUMENT_MAJORS as C } from "@/src/constants/admin/document-majors-page";
import { getErrorMessage } from "@/src/services/apiHelper";
import {
  documentService,
  type DocumentMajor,
  type DocumentSubject,
  type DocumentUniversity,
} from "@/src/services/document";

import catalog from "../document-subjects/AdminDocumentSubjects.module.scss";
import styles from "./AdminDocumentMajors.module.scss";

/** Gia tri trong form. `id` rong = them moi. */
interface MajorForm {
  id: string;
  ten: string;
  thuTu: string;
  monHoc: string[];
}

const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((k) => b.includes(k));

/**
 * NGANH cua tung truong. Nganh thuoc rieng mot truong (CNTT cua PTIT khac CNTT
 * cua FPT); mon cua nganh chon tu danh muc mon CHUNG.
 *
 * Truong dang xem nam tren dia chi (?truong=<_id>) de trang Truong dan thang
 * vao dung truong.
 */
export default function AdminDocumentMajors() {
  return (
    <Suspense>
      <MajorsPage />
    </Suspense>
  );
}

function MajorsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const schoolIdInUrl = useSearchParams().get("truong") ?? "";

  const [schoolList, setSchoolList] = useState<DocumentUniversity[]>([]);
  const [subjectList, setSubjectList] = useState<DocumentSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  // Nganh cua truong dang chon. Giu kem _id truong da tai - doi truong thi
  // danh sach cu het hieu luc ngay, khong phai xoa bang setState trong effect.
  const [loaded, setLoaded] = useState<{ school: string; items: DocumentMajor[] }>({
    school: "",
    items: [],
  });

  const [form, setForm] = useState<MajorForm | null>(null);
  const [original, setOriginal] = useState<MajorForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [schools, subjects] = await Promise.all([
        documentService.getUniversities(),
        documentService.getSubjects(),
      ]);
      setSchoolList(schools);
      setSubjectList(subjects);
    } catch (err) {
      setError(getErrorMessage(err, C.messages.loadFailed));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  // Chua chon truong tren dia chi thi lay truong dau tien.
  const school =
    schoolList.find((t) => t._id === schoolIdInUrl) ??
    (schoolIdInUrl ? undefined : schoolList[0]);

  useEffect(() => {
    if (!school) return;
    let cancelled = false;
    documentService
      .getMajors(school.key)
      .then((items) => {
        if (!cancelled) setLoaded({ school: school._id, items });
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, C.messages.majorsFailed));
      });
    return () => {
      cancelled = true;
    };
  }, [school]);

  const majorList = school && loaded.school === school._id ? loaded.items : [];
  const loadingMajors = Boolean(school && loaded.school !== school._id);
  const subjectName = new Map(subjectList.map((m) => [m.key, m.ten]));

  const openForm = (n?: DocumentMajor) => {
    const f: MajorForm = n
      ? { id: n._id, ten: n.ten, thuTu: String(n.thuTu ?? 0), monHoc: n.monHoc }
      : { id: "", ten: "", thuTu: String(majorList.length), monHoc: [] };
    setForm(f);
    setOriginal(f);
    setFormError(null);
  };

  const changed =
    !!form &&
    !!form.ten.trim() &&
    (!original ||
      form.ten.trim() !== original.ten ||
      form.thuTu !== original.thuTu ||
      !sameList(form.monHoc, original.monHoc));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !original || !school) return;
    const thuTu = Number(form.thuTu);
    if (!Number.isInteger(thuTu)) return setFormError(C.form.orderInvalid);
    try {
      setSaving(true);
      setFormError(null);
      if (!form.id) {
        const n = await documentService.createMajor({
          ten: form.ten.trim(),
          truong: school._id,
          monHoc: form.monHoc,
          thuTu,
        });
        setLoaded((old) => ({
          ...old,
          items: [...old.items, n].sort((a, b) => a.thuTu - b.thuTu),
        }));
        setOk(C.messages.added(n.ten, n.monHoc.length, school.ten));
      } else {
        const data: { ten?: string; thuTu?: number; monHoc?: string[] } = {};
        if (form.ten.trim() !== original.ten) data.ten = form.ten.trim();
        if (form.thuTu !== original.thuTu) data.thuTu = thuTu;
        if (!sameList(form.monHoc, original.monHoc)) data.monHoc = form.monHoc;
        const updated = await documentService.updateMajor(form.id, data);
        setLoaded((old) => ({
          ...old,
          items: old.items
            .map((x) =>
              x._id === form.id
                ? {
                    ...x,
                    ten: updated.ten,
                    key: updated.key,
                    thuTu: updated.thuTu,
                    monHoc: updated.monHoc,
                  }
                : x,
            )
            .sort((a, b) => a.thuTu - b.thuTu),
        }));
        setOk(
          updated.soTaiLieuDaCapNhat > 0
            ? C.messages.updatedDocs(updated.ten, updated.soTaiLieuDaCapNhat)
            : C.messages.updated(updated.ten, updated.monHoc.length),
        );
      }
      setForm(null);
    } catch (err) {
      setFormError(getErrorMessage(err, C.messages.saveFailed));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (n: DocumentMajor) => {
    if (!confirm(C.messages.confirmDelete(n.ten, n.soTaiLieu))) return;
    try {
      setError(null);
      await documentService.deleteMajor(n._id);
      setLoaded((old) => ({ ...old, items: old.items.filter((x) => x._id !== n._id) }));
      setOk(C.messages.deleted(n.ten));
    } catch (err) {
      setError(getErrorMessage(err, C.messages.deleteFailed));
    }
  };

  return (
    <div className={catalog.page}>
      <PageHeader
        title={C.title}
        description={C.intro}
        actions={
          school && (
            <button
              type="button"
              onClick={() => openForm()}
              className={catalog.primaryButton}
            >
              <Plus size={15} />
              {C.add}
            </button>
          )
        }
      />

      {error && (
        <div className={catalog.errorTable} role="alert">
          <AlertCircle size={16} />
          {error}
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label={C.closeAria}
            className={catalog.rows}
          >
            <X size={14} />
          </button>
        </div>
      )}
      {ok && (
        <div className={catalog.bangOk} role="status">
          <CheckCircle size={16} />
          {ok}
          <button
            type="button"
            onClick={() => setOk(null)}
            aria-label={C.closeAria}
            className={catalog.rows}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {loading ? (
        <div className={catalog.trong}>
          <Loader2 size={20} className={catalog.quay} />
          {C.loading}
        </div>
      ) : schoolList.length === 0 ? (
        <div className={catalog.trong}>
          <Network size={22} />
          {C.noSchool}
          <Link href="/admin/document-universities" className={styles.textButton}>
            {C.schoolsLink}
          </Link>
        </div>
      ) : (
        <>
          <div className={styles.filter}>
            <label htmlFor="chon-truong">{C.schoolLabel}</label>
            <select
              id="chon-truong"
              value={school?._id ?? ""}
              onChange={(e) => {
                setForm(null);
                router.replace(`${pathname}?truong=${e.target.value}`);
              }}
              className={styles.select}
            >
              {!school && <option value="">{C.pickSchool}</option>}
              {schoolList.map((t) => (
                <option key={t._id} value={t._id}>
                  {C.schoolOption(t.ten, t.soNganh)}
                </option>
              ))}
            </select>
          </div>

          {form && school && (
            <form onSubmit={save} className={styles.panel}>
              <h2 className={styles.panelTitle}>
                {form.id ? C.form.editTitle(original?.ten ?? "") : C.form.addTitle}
              </h2>

              <label className={styles.field}>
                <span className={styles.label}>{C.form.school}</span>
                {/* Nganh thuoc rieng truong - khong chuyen sang truong khac duoc. */}
                <input value={school.ten} disabled className={catalog.o} />
              </label>

              <label className={styles.field}>
                <span className={styles.label}>{C.form.name} *</span>
                <input
                  value={form.ten}
                  onChange={(e) => setForm({ ...form, ten: e.target.value })}
                  maxLength={C.maxLength}
                  autoFocus
                  placeholder={C.form.namePlaceholder}
                  className={catalog.o}
                />
                {form.id && <span className={styles.hint}>{C.form.nameHint}</span>}
              </label>

              <label className={styles.field}>
                <span className={styles.label}>{C.form.order}</span>
                <input
                  type="number"
                  step={1}
                  value={form.thuTu}
                  onChange={(e) => setForm({ ...form, thuTu: e.target.value })}
                  className={catalog.o}
                />
                <span className={styles.hint}>{C.form.orderHint}</span>
              </label>

              <div className={styles.field}>
                <span className={styles.label}>
                  {C.form.subjects(form.monHoc.length)}
                </span>
                <span className={styles.hint}>{C.form.subjectsHint}</span>
                {subjectList.length === 0 ? (
                  <p className={styles.hint}>
                    {C.form.noSubjects}{" "}
                    <Link href="/admin/document-subjects" className={styles.textButton}>
                      {C.form.subjectsLink}
                    </Link>
                  </p>
                ) : (
                  <SubjectPicker
                    subjectList={subjectList}
                    chon={form.monHoc}
                    toggleSelect={(monHoc) => setForm({ ...form, monHoc })}
                    toiDa={C.maxSubjects}
                  />
                )}
              </div>

              {formError && (
                <p role="alert" className={styles.formError}>
                  {formError}
                </p>
              )}

              <div className={styles.panelActions}>
                <button
                  type="button"
                  onClick={() => setForm(null)}
                  className={styles.cancelButton}
                >
                  {C.form.cancel}
                </button>
                <button
                  type="submit"
                  disabled={!changed || saving}
                  className={catalog.primaryButton}
                >
                  {saving && <Loader2 size={15} className={catalog.quay} />}
                  {form.id ? C.form.save : C.form.create}
                </button>
              </div>
            </form>
          )}

          {loadingMajors ? (
            <div className={catalog.trong}>
              <Loader2 size={20} className={catalog.quay} />
              {C.loadingMajors}
            </div>
          ) : school && majorList.length === 0 ? (
            <div className={catalog.trong}>
              <Network size={22} />
              {C.noMajor(school.ten)}
              <button
                type="button"
                onClick={() => openForm()}
                className={styles.textButton}
              >
                {C.addFirst}
              </button>
            </div>
          ) : (
            <ul className={catalog.ds}>
              {majorList.map((n) => (
                <li key={n._id} className={catalog.dong1}>
                  <span className={catalog.ten}>{n.ten}</span>
                  <span
                    className={catalog.so}
                    title={n.monHoc.map((k) => subjectName.get(k) ?? k).join(", ")}
                  >
                    {C.count(n.monHoc.length, n.soTaiLieu)}
                  </span>
                  <div className={catalog.actions}>
                    <button
                      type="button"
                      onClick={() => openForm(n)}
                      className={catalog.iconButton}
                      title={C.editTitle}
                      aria-label={C.editAria(n.ten)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(n)}
                      className={catalog.deleteButton}
                      title={C.deleteTitle}
                      aria-label={C.deleteAria(n.ten)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
