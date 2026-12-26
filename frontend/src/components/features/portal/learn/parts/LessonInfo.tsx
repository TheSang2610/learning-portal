import { CheckCircle, FileText, Lock } from "lucide-react";

import { LEARN } from "@/src/constants/portal/learn-page";
import type { Lesson } from "@/src/services/lesson.api";

import type { CourseLearnState } from "../hooks/useCourseLearn";
import { isYouTubeEmbed } from "../hooks/useYouTubePlayer";
import styles from "../CourseLearn.module.scss";

const I = LEARN.info;

/* Chi tiết bài học dưới Video (Nền Trắng) */
export default function LessonInfo({
  s,
  lesson,
}: {
  s: CourseLearnState;
  lesson: Lesson;
}) {
  const done = s.checkLessonCompleted(lesson._id);

  return (
    <div className={styles.card6}>
      <div className={styles.stack5}>
        <div className={styles.row5}>
          <span className={styles.card7}>{I.ongoing}</span>
          {done && <span className={styles.card8}>{I.completed}</span>}
        </div>
        <h2 className={styles.heading}>{lesson.title}</h2>
        <p className={styles.text8}>{I.description}</p>
      </div>

      <div className={styles.col6}>
        {/* Chi con cho video nhung KHONG doc duoc tien do (Vimeo) va bai
            khong video. YouTube da doc duoc qua IFrame API nen phai xem het
            moi xong - de nut nay la bam mot cai bo qua ca video. */}
        {((s.embedVideo && !isYouTubeEmbed(s.embedVideo)) || !lesson.videoUrl) &&
          !done && (
            <button onClick={s.handleVideoEnded} className={styles.button4}>
              <CheckCircle size={16} />
              {I.markDone}
            </button>
          )}
        {s.currentQuiz && (
          <button
            onClick={() => s.setIsDoingQuiz(true)}
            disabled={s.quizLocked}
            className={styles.button5}
          >
            {s.quizLocked ? <Lock size={16} /> : <FileText size={16} />}
            {s.quizLocked ? I.quizLocked : I.takeQuiz(s.currentQuiz.passingScore)}
          </button>
        )}
      </div>
    </div>
  );
}
