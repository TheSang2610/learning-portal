import { PAYMENT as P } from "@/src/constants/portal/payment-page";
import { clockFormat } from "@/src/lib/time";

import styles from "../Payment.module.scss";

/** Dong ho giu don o dau trang. */
export default function HoldClock({ conLai: remaining }: { conLai: number }) {
  const T = P.clock;
  const timeUp = remaining <= 0;

  return (
    <div
      aria-live="polite"
      className={`${styles.row5} ${timeUp ? styles.box5 : styles.box6}`}
    >
      {timeUp ? (
        <span>
          <strong>{T.expiredStrong}</strong>
          {T.expiredRest}
        </span>
      ) : (
        <span>
          {T.holding}
          <strong className={styles.strong}>{clockFormat(remaining)}</strong>
        </span>
      )}
    </div>
  );
}
