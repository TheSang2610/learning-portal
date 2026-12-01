"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { FileText, Loader2, Upload, X } from "lucide-react";

import RichTextEditor from "@/src/components/common/RichTextEditor";
import { getErrorMessage } from "@/src/services/apiHelper";
import {
  documentService,
  type DocumentSubject,
  type DocumentUniversity,
} from "@/src/services/document";
import SchoolMajorSubjectPicker from "./SchoolMajorSubjectPicker";
import {
  ALLOWED_EXTENSIONS,
  CONTENT_LIMIT,
  MAX_MB,
  MAX_FILES,
  setPageSize,
} from "@/src/lib/document/file-info";

import styles from "./ShareDocumentClient.module.scss";

/** Cho trang cha day file vao form - vd. file tha o dai dau trang. */
export interface DocumentUploadFormHandle {
  themFile: (files: File[]) => void;
  /** Cuon toi form. */
  scrollTo: () => void;
}

const fileExtensionOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

/**
 * Form dang tai lieu: tieu de, truong -> nganh -> 1-5 mon, noi dung (TipTap),
 * 0-1 file (kieu Studocu: mot tai lieu mot file).
 *
 * Dung chung o trang chu khu tai lieu (/share-document - mo khi tha file vao
 * dai dau trang) va trang tat ca tai lieu (/share-document/all-document - nut "Dang
 * tai lieu"). Chi hien cho nguoi DA dang nhap - trang cha tu kiem.
 */
export default function DocumentUploadForm({
  subjectList,
  onClose,
  onPosted,
  defaultSchool = "",
  ref,
}: {
  subjectList: DocumentSubject[];
  onClose: () => void;
  /** Dang xong - trang cha tai lai danh sach / so dem neu can. */
  onPosted?: () => void;
  /** KHOA truong chon san - vd. dang tu trang cua mot truong. */
  defaultSchool?: string;
  ref?: Ref<DocumentUploadFormHandle>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [title, setTitle] = useState("");
  // KHOA cac mon da chon (1-5).
  const [subject, setSubject] = useState<string[]>([]);
  const [content, setContent] = useState("");
  // 0 hoac 1 file - giu dang mang cho khop createDocument.
  const [dsFile, setDsFile] = useState<File[]>([]);
  // Truong dai hoc - khong bat buoc. KHOA truong, "" = khong chon.
  const [schoolList, setSchoolList] = useState<DocumentUniversity[]>([]);
  const [school, setSchool] = useState(defaultSchool);
  // Nganh cua truong tren - _id, "" = khong chon.
  const [major, setMajor] = useState("");

  useEffect(() => {
    let cancel = false;
    documentService
      .getUniversities()
      .then((items) => {
        if (!cancel) setSchoolList(items);
      })
      // Khong tai duoc danh sach truong thi o chon an di - truong khong bat buoc.
      .catch(() => {});
    return () => {
      cancel = true;
    };
  }, []);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  // Bao nhe (khong phai loi): tha nhieu file thi chi lay file dau.
  const [notice, setNotice] = useState("");

  /**
   * Chon file cho tai lieu. Moi tai lieu chi MOT file (MAX_FILES = 1): chon /
   * tha nhieu file thi lay file hop le dau tien va bao nhe; chon lai thi thay
   * file cu. File sai dinh dang / qua nang bi bo va noi ro ten.
   */
  const themFile = (recent: File[]) => {
    setFormError("");
    setSuccess("");
    setNotice("");
    const errorMessage: string[] = [];
    const isValid = recent.filter((f) => {
      if (!ALLOWED_EXTENSIONS.includes(fileExtensionOf(f.name))) {
        errorMessage.push(`"${f.name}" không phải PDF, DOC hoặc DOCX`);
        return false;
      }
      if (f.size > MAX_MB * 1024 * 1024) {
        errorMessage.push(`"${f.name}" nặng ${setPageSize(f.size)} (tối đa ${MAX_MB}MB)`);
        return false;
      }
      return true;
    });

    if (isValid.length) {
      setDsFile(isValid.slice(0, MAX_FILES));
      if (recent.length > MAX_FILES) {
        setNotice(`Mỗi tài liệu chỉ nhận một file — đã lấy "${isValid[0].name}".`);
      }
    }
    if (errorMessage.length) setFormError(`Không thêm được: ${errorMessage.join("; ")}.`);
  };

  useImperativeHandle(ref, () => ({
    themFile,
    scrollTo: () =>
      // Doi mot khung hinh: form co the vua duoc bat, chua ve xong.
      requestAnimationFrame(() =>
        formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      ),
  }));

  const removeFile = (i: number) => setDsFile((old) => old.filter((_, j) => j !== i));

  const submitDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSuccess("");

    // Kiem CHU chu khong kiem chuoi HTML: o soan TipTap de trong van tra ve
    // "<p></p>", tuc la chuoi khong rong - kiem noiDung.trim() thi o trong van
    // lot qua, toi may chu moi bi chan.
    const fontSize = content
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();
    if (!title.trim() || !fontSize) {
      return setFormError("Vui lòng nhập đầy đủ tiêu đề và nội dung.");
    }
    if (!subject.length) return setFormError("Vui lòng chọn ít nhất một môn học.");

    setSending(true);
    try {
      await documentService.createDocument({
        title: title.trim(),
        description: content.trim(),
        monHoc: subject,
        files: dsFile,
        truong: school,
        nganh: major,
      });
      setTitle("");
      setSubject([]);
      setContent("");
      setDsFile([]);
      setSchool("");
      setMajor("");
      setSuccess("Đã đăng tài liệu. Cảm ơn bạn đã chia sẻ!");
      onPosted?.();
    } catch (err) {
      // Bai bi bo loc chan cung ve day - thong bao tu may chu noi ro ly do.
      setFormError(getErrorMessage(err, "Không đăng được tài liệu."));
    } finally {
      setSending(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={submitDocument} className={styles.form}>
      <div className={styles.row3}>
        <div>
          <h2 className={styles.heading}>Đăng tài liệu của bạn</h2>
          <p className={styles.text4}>
            Mọi người xem trước được tài liệu bạn chia sẻ; thành viên đã đăng nhập tải về
            được.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng biểu mẫu"
          className={styles.button2}
        >
          <X size={18} />
        </button>
      </div>

      <div className={styles.stack}>
        <div>
          <label htmlFor="tieu-de" className={styles.fieldLabel}>
            Tiêu đề <span className={styles.label}>*</span>
          </label>
          <input
            id="tieu-de"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="VD: Đề cương ôn tập Cấu trúc dữ liệu và giải thuật"
            className={styles.input}
          />
          <p className={styles.text5}>{title.length}/200</p>
        </div>

        <SchoolMajorSubjectPicker
          subjectList={subjectList}
          schoolList={schoolList}
          school={school}
          setSchool={setSchool}
          major={major}
          setMajor={setMajor}
          subjects={subject}
          setSubjects={setSubject}
          idPrefix="dang"
          classes={{
            label: styles.fieldLabel,
            subLabel: styles.subLabel,
            input: styles.input,
            required: styles.label,
          }}
        />

        <div>
          <label htmlFor="noi-dung" className={styles.fieldLabel}>
            Nội dung <span className={styles.label}>*</span>
          </label>
          <RichTextEditor
            giaTri={content}
            setValue={setContent}
            toiDa={CONTENT_LIMIT}
            uploadImage={documentService.uploadImage}
            placeholder="Mô tả tài liệu, hoặc viết một bài hướng dẫn: Bước 1… (bấm nút ảnh để chèn ảnh chụp màn hình)…"
          />
          <p className={styles.suggest}>
            Viết bài hướng dẫn như blog: dùng <strong>Tiêu đề nhỏ</strong> cho từng bước
            và nút <strong>chèn ảnh</strong> để thêm ảnh chụp màn hình ngay dưới bước đó.
          </p>
        </div>

        <div>
          <span className={styles.fieldLabel}>
            File đính kèm
            <span className={styles.subLabel}>
              {" "}
              — không bắt buộc, một file cho mỗi tài liệu
            </span>
          </span>

          {/* File da chon (toi da mot). */}
          {dsFile.length > 0 && (
            <ol className={styles.dsFile}>
              {dsFile.map((f, i) => (
                <li key={`${f.name}-${f.size}`} className={styles.card2}>
                  <FileText size={20} className={styles.box3} />
                  <div className={styles.box4}>
                    <p className={styles.text8}>{f.name}</p>
                    <p className={styles.text9}>{setPageSize(f.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
                    aria-label={`Bỏ file ${f.name}`}
                    className={styles.button3}
                  >
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ol>
          )}

          {dsFile.length < MAX_FILES && (
            <label htmlFor="file-tai-lieu" className={styles.fieldLabel2}>
              <Upload size={24} className={styles.box5} />
              <span className={styles.label2}>Bấm để chọn file</span>
              <span className={styles.label3}>
                Một file PDF, DOC hoặc DOCX &middot; tối đa {MAX_MB}MB
              </span>
            </label>
          )}
          <input
            id="file-tai-lieu"
            type="file"
            accept=".pdf,.doc,.docx"
            className={styles.input2}
            onChange={(e) => {
              themFile(Array.from(e.target.files ?? []));
              // Xoa gia tri: chon lai dung file vua bo van ban su kien change.
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {formError && (
        <p role="alert" className={styles.text10}>
          {formError}
        </p>
      )}
      {notice && (
        <p role="status" className={styles.suggest}>
          {notice}
        </p>
      )}
      {success && (
        <p role="status" className={styles.text11}>
          {success}
        </p>
      )}

      <button type="submit" disabled={sending} className={styles.button4}>
        {sending ? (
          <Loader2 size={16} className={styles.spinner} />
        ) : (
          <Upload size={16} />
        )}
        {sending ? "Đang đăng..." : "Đăng tài liệu"}
      </button>
    </form>
  );
}
