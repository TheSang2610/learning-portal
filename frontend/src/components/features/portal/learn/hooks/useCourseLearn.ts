"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { updateUrl, loginUrl } from "@/src/components/features/portal/auth/loginUrl";
import { LEARN } from "@/src/constants/portal/learn-page";
import { useUserLoading, useStoredUser } from "@/src/hooks/userStore";
import { registered, getLessonId, getProgress } from "@/src/lib/enrollment";
import { getCourseBySlug, type Course } from "@/src/services/course";
import {
  completeCourse,
  completeLesson,
  getEnrollmentByCourse,
  getProgressStats,
  startLesson,
  updateWatchTime,
  type EnrollmentByCourseResponse,
  type ProgressStats,
} from "@/src/services/enrollment.api";
import type { Lesson } from "@/src/services/lesson.api";
import { getCourseQuizzes, type Quiz } from "@/src/services/quizService";
import { getEmbedUrl } from "@/src/services/videoEmbed";

import { isSeek } from "./seekGuard";
import { useLessonVideo } from "./useLessonVideo";
import {
  isYouTubeEmbed,
  useYouTubePlayer,
  videoControl,
  type PlayerControl,
} from "./useYouTubePlayer";

// Xep danh sach quiz tho thanh bang tra theo id bai hoc. Quiz khong gan bai
// nao (lesson rong) la bai kiem tra cuoi khoa - khong thuoc bai nao nen bo
// qua o day, dung voi cach cu la loc theo dung lessonId.
const groupQuizzesByLesson = (items: Quiz[]): Record<string, Quiz> => {
  const table: Record<string, Quiz> = {};
  for (const q of items) {
    const lessonIdParam = typeof q.lesson === "string" ? q.lesson : q.lesson?._id;
    // Giu cai DAU tien: may chu sap xep createdAt giam dan, ma cach cu lay
    // res[0] - tuc la ban moi nhat. Phai giu dung thu tu do.
    if (lessonIdParam && !table[lessonIdParam]) table[lessonIdParam] = q;
  }
  return table;
};

/** Phong hoc: tai khoa + ghi danh + quiz, chon bai, ghi tien do, hoan thanh bai / khoa. */
export function useCourseLearn() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Lay slug tu query string: ?slug=ten-khoa-hoc
  const courseSlug = searchParams.get("slug") || "";
  const path = usePathname();
  const user = useStoredUser();
  const loadingUser = useUserLoading();
  const isGuest = !loadingUser && !user;
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  // Trinh phat dang chay (the <video> hoac YouTube), null khi chua san sang.
  const playerRef = useRef<PlayerControl | null>(null);
  // Giay xa nhat da xem THAT cua bai dang mo - de tinh % va tinh xong bai.
  const maxWatched = useRef(0);
  // Vi tri o nhip hoi truoc - moc de nhan ra cu tua.
  const lastTime = useRef(0);
  // Truoc moc nay thi dang cho chinh lenh tua cua trang chay xong.
  const settleUntil = useRef(0);
  // Bai da xem trong lan mo trang nay: enrollment chi nap mot lan, khong nho
  // rieng thi doi bai roi quay lai la mat cho dang xem.
  const watchedByLesson = useRef<Record<string, number>>({});
  const [watched, setWatched] = useState({
    lessonId: "",
    seconds: 0,
    total: 0,
    playing: false,
  });
  const [seekNotice, setSeekNotice] = useState("");
  const [volume, setVolume] = useState(100);
  // Muc am luong cua trinh phat vua dung. YouTube khong nho muc dat bang API nen
  // khong giu lai thi cu doi bai la tieng lai bat len 100.
  const lastVolume = useRef<number | null>(null);

  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<EnrollmentByCourseResponse | null>(null);
  const [progress, setProgress] = useState<ProgressStats | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  // Bo cau hoi cua CA khoa hoc, tra cuu theo id bai hoc.
  //
  // Truoc day moi lan doi bai la mot loi goi
  // GET /quizzes/course/:id?lessonId=... - bam qua lai giua hai bai la goi lai
  // tu dau, khong he nho. Ca khoa hoc thuong chi co vai bai kiem tra, nen nap
  // mot lan cung voi trang roi tra cuu tai cho thi re hon han, va doi bai
  // khong con phai cho mang nua.
  const [quizByLesson, setQuizByLesson] = useState<Record<string, Quiz>>({});
  const [isDoingQuiz, setIsDoingQuiz] = useState<boolean>(false);
  const [showCertificate, setShowCertificate] = useState<boolean>(false);
  // Khung phat chi ton tai khi da tai xong va khong lam quiz; doi mot trong ba
  // thu la trinh phat cu da bi go, phai cho cai moi bao san sang.
  const playerKey = !loading && !isDoingQuiz ? activeLesson?._id : undefined;
  const { videoError, setVideoError } = useLessonVideo(
    activeLesson?.videoUrl,
    videoRef,
    playerKey,
  );

  const currentQuiz = activeLesson ? (quizByLesson[activeLesson._id] ?? null) : null;

  // Khac null nghia la bai nay dung video cua YouTube/Vimeo: phai nhung bang
  // iframe, the <video> khong doc duoc trang xem cua ho.
  const baseEmbed = activeLesson?.videoUrl ? getEmbedUrl(activeLesson.videoUrl) : null;

  const progressOf = (lessonId: string) =>
    getProgress(enrollment).find((lp) => getLessonId(lp.lesson) === lessonId);

  function checkLessonCompleted(lessonId: string) {
    return progressOf(lessonId)?.status === "completed";
  }

  // Khach vang lai mo thang /learn: hien hop dang nhap ngay.
  //
  // Trang VAN nap binh thuong o duoi - may chu tu cat video va bai viet cua
  // nguoi chua ghi danh (xem backend/src/utils/contentAccess.js), nen khong co
  // gi de lo. Cho tai la de dang nhap xong ho o dung bai dang mo, khong phai
  // di lai tu trang chu.
  //
  // CHI mo MOT lan cho moi lan tai trang.
  //
  // Khong co cai co nay thi hop dang nhap khong tat duoc: bam dong la
  // AuthModalGate xoa tham so `auth` khoi dia chi, hieu ung nay thay tham so
  // bien mat va khach van chua dang nhap, nen no dat lai ngay lap tuc. Nut
  // dong tro thanh vo dung.
  //
  // useRef chu khong phai useState: doi gia tri nay khong duoc ve lai gi ca.
  const promptedLogin = useRef(false);

  useEffect(() => {
    if (!isGuest || promptedLogin.current) return;
    promptedLogin.current = true;
    updateUrl(loginUrl(path, searchParams, "hoc"), true);
  }, [isGuest, searchParams, path]);

  useEffect(() => {
    if (!courseSlug) return;

    const initLearnPage = async () => {
      try {
        setLoading(true);
        // getCourseBySlug tra ve Course HOAC { error }, nen phai loai truong
        // hop loi ra truoc thi phan con lai moi chac chan la Course.
        const result = await getCourseBySlug(courseSlug);
        if (!result || "error" in result) {
          setCourse(null);
          setLoading(false);
          return;
        }
        const courseData = result;
        setCourse(courseData);

        const realCourseId = courseData._id;

        // Ba loi goi nay khong phu thuoc nhau, chi cung can courseId - nen goi
        // song song. Truoc day chung xep hang cho nhau, cong them
        // getCourseBySlug o tren va startLesson o duoi la NAM luot di-ve noi
        // tiep truoc khi khung xuong tat. Gio con hai.
        //
        // getProgressStats tra 404 khi chua ghi danh (khoa co phi chua duyet),
        // va quiz thi khong phai khoa nao cung co - bat rieng tung cai de mot
        // loi binh thuong o hai nhanh phu khong keo do ca man hinh hoc.
        const [enrollData, stats, dsQuiz] = await Promise.all([
          getEnrollmentByCourse(realCourseId),
          getProgressStats(realCourseId).catch(() => null),
          getCourseQuizzes(realCourseId).catch(() => [] as Quiz[]),
        ]);
        setEnrollment(enrollData);
        setProgress(stats);
        setQuizByLesson(groupQuizzesByLesson(dsQuiz));

        if (courseData?.lessons && courseData.lessons.length > 0) {
          // /courses/slug/:slug populate day du bai hoc, khac voi /courses chi
          // tra ve mang ObjectId - nen o day moi ep sang Lesson duoc.
          const sortedLessons = [...(courseData.lessons as Lesson[])].sort(
            (a, b) => (a.order || 0) - (b.order || 0),
          );

          let defaultLesson: Lesson | undefined;

          if (registered(enrollData) && enrollData.lessonProgress.length > 0) {
            const nextIncompleteProgress = enrollData.lessonProgress.find(
              (lp) => lp.status !== "completed",
            );

            if (nextIncompleteProgress) {
              const targetLessonId = getLessonId(nextIncompleteProgress.lesson);
              defaultLesson = sortedLessons.find((l) => l._id === targetLessonId);
            }
          }

          // Truoc day nhanh du phong doc enrollData.currentLessonId, ma model
          // Enrollment khong he co truong do - luon undefined, nen cai goi la
          // "hoc tiep tu cho dang do" that ra chua bao gio chay: no roi thang
          // xuong bai dau tien. Bo han cho khoi hieu nham, vi truong hop nay chi
          // xay ra khi moi bai deu da hoc xong.
          if (!defaultLesson) defaultLesson = sortedLessons[0];

          setActiveLesson(defaultLesson);

          // Bai bi khoa thi khong ghi tien do - xem ghi chu o handleSelectLesson.
          if (!defaultLesson.biKhoa) {
            // KHONG await: day la mot lenh GHI tien do, tren man hinh khong co
            // gi cho no ca. Truoc day no nam trong duong chay chinh nen khung
            // xuong phai doi them mot luot di-ve nua moi chiu tat.
            startLesson(realCourseId, defaultLesson._id).catch((err) =>
              console.error("Lỗi kích hoạt bài học mặc định:", err),
            );
          }
          // Cho nay truoc kia con gan videoRef.current.currentTime de hoc tiep
          // tu cho dang do. No chua bao gio chay: luc nay loading van la true
          // nen the <video> chua duoc dung, videoRef.current con null. Viec
          // tua da chuyen xuong onLoadedMetadata cua the <video>, la cho duy
          // nhat biet chac video da san sang de tua.
        }
      } catch (error) {
        console.error("Lỗi khi khởi tạo màn hình học tập:", error);
      } finally {
        setLoading(false);
      }
    };

    initLearnPage();
  }, [courseSlug]);

  const current = watched.lessonId === activeLesson?._id ? watched : null;
  // Xem het video la duoc tua, KHONG doi bai "completed": bai co kiem tra chi
  // completed khi da dat, ma nguoi vua truot chinh la nguoi can xem lai.
  // Doc co cua MAY CHU, cung co no dung de mo bai kiem tra, chu khong tu doan tu so
  // giay da xem: hai ben lech nhau thi nut mo ma bam vao bi tu choi.
  const activeProgress = activeLesson ? progressOf(activeLesson._id) : undefined;
  const canSeek =
    activeProgress?.status === "completed" || activeProgress?.videoWatched === true;
  // Chua xem het: controls=0 bo han thanh tua cua YouTube. Xem het thi tra lai
  // trinh phat day du de xem lai tu do.
  const embedVideo =
    baseEmbed && isYouTubeEmbed(baseEmbed) && !canSeek
      ? `${baseEmbed}&controls=0`
      : baseEmbed;

  useEffect(() => {
    playerRef.current = null;
  }, [playerKey]);

  useEffect(() => {
    if (!seekNotice) return;
    const t = setTimeout(() => setSeekNotice(""), LEARN.guard.noticeMs);
    return () => clearTimeout(t);
  }, [seekNotice]);

  // Tua bang lenh cua trang (hoc tiep, keo lai, bam moc ghi chu).
  const seekTo = (p: PlayerControl, t: number) => {
    lastTime.current = t;
    settleUntil.current = Date.now() + LEARN.guard.settleMs;
    p.seek(t);
  };

  const trackWatched = (lessonId: string, p: PlayerControl) => {
    watchedByLesson.current[lessonId] = maxWatched.current;
    const next = {
      lessonId,
      seconds: Math.floor(maxWatched.current),
      total: Math.floor(p.duration()),
      playing: p.playing(),
    };
    // Giu nguyen doi tuong cu khi khong co gi doi de khoi ve lai moi nua giay.
    setWatched((old) => {
      const same = old.lessonId === next.lessonId;
      // YouTube bao do dai 0 sau khi dat cho bat dau: giu so da biet.
      const total = next.total || (same ? old.total : 0);
      return same &&
        old.seconds === next.seconds &&
        old.total === total &&
        old.playing === next.playing
        ? old
        : { ...next, total };
    });
  };

  // Chan tua CA HAI chieu + ghi vi tri. Hoi trinh phat moi nua giay thay vi nghe su kien
  // "seeking": YouTube trong iframe khong phat su kien tua, nen mot vong hoi
  // dung chung cho ca hai loai.
  useEffect(() => {
    if (!playerKey || !course?._id) return;
    const courseId = course._id;
    let lastSave = Date.now();
    let lastPoll = Date.now();

    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      lastVolume.current = p.volume();
      const t = p.time();
      const now = Date.now();
      // Tab chay nen bi trinh duyet gian nhip hoi, nen so voi thoi gian THAT da
      // troi qua chu khong coi moi nhip la nua giay.
      const elapsed = (now - lastPoll) / 1000;
      lastPoll = now;
      // Chua bam phat thi YouTube bao vi tri 0 du da dat cho bat dau: chua co gi
      // de so, va lenh dat cho chi xong khi video that su chay.
      if (!p.started()) {
        settleUntil.current = now + LEARN.guard.settleMs;
        trackWatched(playerKey, p);
        return;
      }
      // Da xem het thi cho xem lai tu do, tua thoai mai.
      if (!canSeek) {
        if (isSeek(t, lastTime.current, elapsed, LEARN.guard.slackSec)) {
          if (now < settleUntil.current) return;
          // Lenh tua cua chinh trang chua xong (mang cham) thi dung trach nguoi hoc.
          const ownSeek = settleUntil.current > 0;
          seekTo(p, lastTime.current);
          if (!ownSeek) setSeekNotice(LEARN.guard.seekBlocked);
          return;
        }
        settleUntil.current = 0;
        if (p.rate() > 1) {
          p.setRate(1);
          setSeekNotice(LEARN.guard.rateBlocked);
        }
      }
      lastTime.current = t;
      maxWatched.current = Math.max(maxWatched.current, t);
      trackWatched(playerKey, p);

      if (!canSeek && p.playing() && now - lastSave >= LEARN.watchTimeMs) {
        lastSave = now;
        // Ghi cho xa nhat, khong ghi vi tri hien tai: bam moc ghi chu de xem lai
        // doan dau thi % da xem khong duoc tut.
        updateWatchTime(courseId, playerKey, Math.floor(maxWatched.current)).catch(
          (err) => console.error("Lỗi lưu watch time cập nhật ngầm:", err),
        );
      }
    }, LEARN.guard.pollMs);

    return () => clearInterval(id);
  }, [playerKey, course?._id, canSeek]);

  // Trinh phat san sang: tua ve cho dang xem do va dat moc chan tua.
  const attachPlayer = (p: PlayerControl) => {
    if (!activeLesson) return;
    const id = activeLesson._id;
    const saved = Math.max(
      progressOf(id)?.watchedDuration || 0,
      watchedByLesson.current[id] || 0,
    );
    const total = p.duration();
    // Da xem het thi luon mo tu dau: vi tri luu nam o cuoi video hoac o cho vua tua
    // thu. Vi tri dai hon HAN ca video la du lieu cu sai (video da bi thay); hon vai
    // giay thi chi la sai so lam tron, nguoi do da xem toi cuoi.
    const pos =
      canSeek || (total > 0 && saved > total + LEARN.guard.endSlackSec) ? 0 : saved;
    maxWatched.current = pos;
    lastTime.current = pos;
    settleUntil.current = pos ? Date.now() + LEARN.guard.settleMs : 0;
    playerRef.current = p;
    if (lastVolume.current !== null) p.setVolume(lastVolume.current);
    setVolume(lastVolume.current ?? p.volume());
    // Truoc cue(): sau do YouTube tam bao do dai la 0.
    trackWatched(id, p);
    if (pos) p.cue(pos);
  };

  const handleSelectLesson = (lesson: Lesson) => {
    if (!course?._id) return;
    setActiveLesson(lesson);
    setVideoError("");
    // Dong bai kiem tra cua bai truoc. Truoc day viec nay nam trong mot hieu
    // ung chay moi lan doi bai, va hieu ung do keo theo mot loi goi mang di tim
    // quiz cua bai moi. Gio bang quiz da nam san trong bo nho nen dat co ngay
    // tai cho bam la du - doi bai khong cham mang nua.
    setIsDoingQuiz(false);

    // Bai bi khoa thi khong ghi tien do: nguoi nay chua duoc mo khoa hoc, may
    // chu se tu choi, goi vao chi de lai mot dong loi do trong console.
    if (lesson.biKhoa) return;

    // KHONG await: bai moi da hien ra o dong tren roi, khong co gi phai cho
    // lenh ghi tien do nay ca.
    //
    // Truoc day sau await con gan videoRef.current.currentTime de tua ve cho
    // dang do. Cung chua bao gio chay dung: the <video> mang key={_id} nen doi
    // bai la React dung mot the MOI, roi hieu ung nap video goi load() - ca hai
    // deu dua currentTime ve 0 sau khi cau lenh do chay xong. Viec tua da
    // chuyen xuong onLoadedMetadata.
    startLesson(course._id, lesson._id).catch((err) =>
      console.error("Lỗi khi kích hoạt startLesson:", err),
    );
  };

  // Tua ve dung cho da xem do. Chi o day moi chac chan the <video> da co va da
  // biet thoi luong - gan currentTime truoc thoi diem nay thi bi load() xoa.
  const handleLoadedMetadata = () => {
    if (videoRef.current) attachPlayer(videoControl(videoRef.current));
  };

  const handleVideoEnded = async () => {
    if (!activeLesson || !course?._id) return;
    const p = playerRef.current;
    // "Het video" do tua thang xuong cuoi thi khong tinh: vong chan tua hoi
    // moi nua giay, the <video> co the bao ended truoc khi no kip keo lai.
    if (p && !canSeek && maxWatched.current < p.duration() - LEARN.guard.endSlackSec)
      return;
    try {
      const duration = p ? Math.floor(p.duration()) : 0;
      const response = await completeLesson(course._id, activeLesson._id, duration);

      // Hai lenh doc lai nay doc lap nhau - goi song song. Chung phai chay SAU
      // completeLesson, neu khong se doc ra tien do cu.
      const [updatedEnroll, newStats] = await Promise.all([
        getEnrollmentByCourse(course._id),
        getProgressStats(course._id),
      ]);
      setEnrollment(updatedEnroll);
      setProgress(newStats);

      if (
        // Truoc day ve phai viet la newStats?.completedCount, ma ProgressStats
        // khong co truong do (ten that la completedLessons) - so undefined voi
        // mot con so thi luon sai, nen ca ve nay chua bao gio dung toi.
        newStats?.progressPercentage === 100 ||
        newStats?.completedLessons === course?.lessons?.length
      ) {
        await completeCourse(course._id);
        setShowCertificate(true);
      } else {
        alert(response?.message || LEARN.messages.lessonDone(activeLesson.title));
      }
    } catch (error) {
      console.error("Lỗi khi gửi kết quả hoàn thành bài học:", error);
      // Khong bao thi nguoi hoc xem het roi ma nut kiem tra van khoa, khong ro vi sao.
      alert(LEARN.messages.videoNotSaved);
    }
  };

  const handleQuizSuccess = async () => {
    if (!activeLesson || !course?._id) return;
    try {
      const duration = playerRef.current ? Math.floor(playerRef.current.duration()) : 0;
      await completeLesson(course._id, activeLesson._id, duration);

      const [updatedEnroll, newStats] = await Promise.all([
        getEnrollmentByCourse(course._id),
        getProgressStats(course._id),
      ]);
      setEnrollment(updatedEnroll);
      setProgress(newStats);

      if (newStats?.progressPercentage === 100) {
        await completeCourse(course._id);
        setShowCertificate(true);
      }
    } catch (error) {
      console.error("Lỗi đồng bộ tiến độ sau khi hoàn thành bài học:", error);
    }
  };

  // Truyen HAM chu khong truyen con so cho ghi chu: con so chup mot thoi
  // diem, ma thoi diem can biet la luc bam nut Luu, khong phai luc ve lai
  // component.
  const getVideoPosition = () =>
    playerRef.current ? Math.floor(playerRef.current.time()) : null;

  const jumpTo = (seconds: number) => {
    if (!playerRef.current) return;
    // Chua xem het: moc ghi chu chi dua ve doan da xem, khong nhay qua.
    seekTo(playerRef.current, canSeek ? seconds : Math.min(seconds, maxWatched.current));
    // Cuon video vao tam nhin: ghi chu nam duoi man hinh nen bam
    // xong ma khong cuon thi nguoi dung khong thay gi xay ra.
    (videoRef.current ?? iframeRef.current)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const togglePlay = () => playerRef.current?.toggle();

  const changeVolume = (level: number) => {
    setVolume(level);
    // Keo truoc khi trinh phat san sang: attachPlayer se dat lai muc nay.
    lastVolume.current = level;
    playerRef.current?.setVolume(level);
  };

  // Vimeo khong doc duoc vi tri nen khong co thanh tien do.
  const watchProgress =
    activeLesson?.videoUrl && (!embedVideo || isYouTubeEmbed(embedVideo))
      ? {
          percent: canSeek
            ? 100
            : current?.total
              ? Math.min(100, Math.floor((current.seconds / current.total) * 100))
              : 0,
          seconds: canSeek ? (current?.total ?? 0) : (current?.seconds ?? 0),
          total: current?.total ?? 0,
          playing: current?.playing ?? false,
        }
      : null;

  // Cung luat voi may chu (videoNotFinished trong quizController): da ghi danh thi
  // phai xem het video. Khong co watchProgress la video khong do duoc -> khong khoa.
  const quizLocked = registered(enrollment) && watchProgress !== null && !canSeek;

  useYouTubePlayer(iframeRef, embedVideo, playerKey, attachPlayer, handleVideoEnded);

  return {
    user,
    router,
    courseSlug,
    videoRef,
    iframeRef,
    seekNotice,
    canSeek,
    watchProgress,
    togglePlay,
    volume,
    changeVolume,
    course,
    enrollment,
    progress,
    activeLesson,
    loading,
    currentQuiz,
    quizLocked,
    isDoingQuiz,
    setIsDoingQuiz,
    showCertificate,
    setShowCertificate,
    videoError,
    setVideoError,
    embedVideo,
    handleSelectLesson,
    handleLoadedMetadata,
    handleVideoEnded,
    handleQuizSuccess,
    checkLessonCompleted,
    getVideoPosition,
    jumpTo,
  };
}

export type CourseLearnState = ReturnType<typeof useCourseLearn>;
