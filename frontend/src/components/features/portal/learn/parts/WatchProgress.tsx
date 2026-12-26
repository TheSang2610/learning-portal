import { Maximize, Pause, Play } from "lucide-react";

import { LEARN } from "@/src/constants/portal/learn-page";

import { formatTimestamp } from "./LessonNotes";
import styles from "../CourseLearn.module.scss";

const W = LEARN.watch;

export interface WatchProgressData {
  percent: number;
  seconds: number;
  total: number;
  playing: boolean;
}

interface WatchProgressProps {
  data: WatchProgressData;
  done: boolean;
  onTogglePlay?: () => void;
  onFullscreen?: () => void;
}

/* Thanh "% da xem" duoi video. Chi de NHIN, co y khong bam / keo duoc. */
export default function WatchProgress({
  data,
  done,
  onTogglePlay,
  onFullscreen,
}: WatchProgressProps) {
  const playLabel = data.playing ? W.pause : W.play;

  return (
    <div className={`${styles.watch} ${done ? styles.watchDone : ""}`}>
      {onTogglePlay && (
        <button
          type="button"
          onClick={onTogglePlay}
          className={styles.watchButton}
          aria-label={playLabel}
          title={playLabel}
        >
          {data.playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
      )}
      <div className={styles.watchBody}>
        <div className={styles.watchTop}>
          <span className={styles.watchPercent}>{W.percent(data.percent)}</span>
          {data.total > 0 && (
            <span className={styles.watchTime}>
              {W.time(formatTimestamp(data.seconds), formatTimestamp(data.total))}
            </span>
          )}
        </div>
        <div
          role="progressbar"
          aria-label={W.label}
          aria-valuenow={data.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className={styles.watchTrack}
        >
          <div className={styles.watchFill} style={{ width: `${data.percent}%` }} />
        </div>
        <p className={styles.watchHint}>{done ? W.doneHint : W.hint}</p>
      </div>
      {onFullscreen && (
        <button
          type="button"
          onClick={onFullscreen}
          className={styles.watchButton}
          aria-label={W.fullscreen}
          title={W.fullscreen}
        >
          <Maximize size={18} />
        </button>
      )}
    </div>
  );
}
