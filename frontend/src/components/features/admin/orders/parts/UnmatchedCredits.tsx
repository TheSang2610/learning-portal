import { ADMIN_ORDERS as C } from "@/src/constants/admin/orders-page";
import { clockDate } from "@/src/lib/time";
import { formatMoney, type UnmatchedCredit } from "@/src/services/order";

import styles from "../AdminOrders.module.scss";

/**
 * Tien da vao tai khoan ma khoa chua mo: go sai ma, chuyen thieu, may chu loi.
 * Truoc day chi nam trong CSDL, hoc vien tu nhan tin thi quan tri moi biet.
 *
 * shortcut: khong co nut "da xu ly", nen khoan go sai ma van con o day sau khi
 * quan tri mo khoa tay; them nut khi danh sach dai den muc kho nhin.
 */
export default function UnmatchedCredits({ items }: { items: UnmatchedCredit[] }) {
  const T = C.unmatched;

  return (
    <section className={styles.unmatched}>
      <h2 className={styles.unmatchedTitle}>{T.title(items.length)}</h2>
      <p className={styles.unmatchedHint}>{T.hint}</p>
      <ul className={styles.unmatchedList}>
        {items.map((c) => (
          <li key={c._id} className={styles.unmatchedRow}>
            <div>
              <span className={styles.unmatchedAmount}>{formatMoney(c.soTien)}</span>
              {" · "}
              {clockDate(c.thoiGianNganHang ?? c.createdAt)}
              {c.order && ` · ${T.order(c.order.code)}`}
            </div>
            <div className={styles.unmatchedContent}>{c.noiDung || T.noContent}</div>
            <div>{c.ghiChu || T.retrying}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}
