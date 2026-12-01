"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

import Avatar from "@/src/components/ui/Avatar";
import {
  ADMIN_ACTIVITY,
  ADMIN_BELL as C,
  ADMIN_BELL_TABS,
} from "@/src/constants/admin/activity";
import { clockDate } from "@/src/lib/time";
import type {
  AdminActivity,
  AdminActivityItem,
  AdminActivityKey,
} from "@/src/services/adminActivity";

import styles from "./AdminActivityBell.module.scss";

interface Props {
  data: AdminActivity | null;
  error: boolean;
  /** Mo chuong thi tai lai, khoi cho lan hoi dinh ky. */
  onOpen: () => void;
  onMarkAll: () => void;
}

type Tab = "all" | AdminActivityKey;
type Row = AdminActivityItem & { key: AdminActivityKey };

const capped = (n: number) => (n > 99 ? "99+" : String(n));

/** Cau chinh va dong phu cua mot dong, ghep theo `target` cua muc. */
const describe = (row: Row) => {
  const cfg = ADMIN_ACTIVITY[row.key];
  const who = row.cuaBan ? C.you : row.ai;
  if (cfg.target === "plain") {
    const target = [row.tieuDe, row.moTa].filter(Boolean).join(" · ");
    return { who, rest: `${cfg.hanhDong} ${target}`, sub: cfg.label };
  }
  if (cfg.target === "none") {
    return {
      who,
      rest: cfg.hanhDong,
      sub: [cfg.label, row.tieuDe].filter(Boolean).join(" · "),
    };
  }
  return {
    who,
    rest: `${cfg.hanhDong} ${C.quote(row.tieuDe)}`,
    sub: [cfg.label, row.moTa].filter(Boolean).join(" · "),
  };
};

/**
 * Chuong tren thanh dau trang quan tri, kieu bang thong bao co tab: "Tat ca"
 * gop moi muc theo thoi gian moi nhat truoc, cac tab con lai loc theo muc.
 * Dong moi (tao sau lan cuoi mo muc) to nen nhat. Bam mot dong la sang trang
 * cua muc do - mo trang la tu danh dau da xem (useAdminActivity).
 */
export default function AdminActivityBell({ data, error, onOpen, onMarkAll }: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  const box = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    const clickOutside = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", clickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", clickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const total = data?.tong ?? 0;

  const rows = useMemo<Row[]>(() => {
    if (!data) return [];
    const keys = tab === "all" ? ADMIN_BELL_TABS : [tab];
    return keys
      .flatMap((key) => (data.muc[key]?.ganDay ?? []).map((it) => ({ ...it, key })))
      .sort((a, b) => new Date(b.luc).getTime() - new Date(a.luc).getTime());
  }, [data, tab]);

  const tabs: { id: Tab; label: string; moi: number }[] = [
    { id: "all", label: C.all, moi: total },
    ...ADMIN_BELL_TABS.map((k) => ({
      id: k,
      label: ADMIN_ACTIVITY[k].label,
      moi: data?.muc[k]?.moi ?? 0,
    })),
  ];
  const close = () => setOpen(false);

  return (
    <div className={styles.box} ref={box}>
      <button
        type="button"
        className={styles.trigger}
        aria-label={total ? `${C.aria} (${total} ${C.newCount})` : C.aria}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        title={C.aria}
        onClick={() => {
          if (!open) onOpen();
          setOpen(!open);
        }}
      >
        <Bell size={16} aria-hidden />
        {total > 0 && <span className={styles.count}>{capped(total)}</span>}
      </button>

      {open && (
        <div id={panelId} className={styles.panel} role="dialog" aria-label={C.aria}>
          <div className={styles.head}>
            <span className={styles.title}>{C.title}</span>
            {total > 0 && (
              <button type="button" className={styles.markAll} onClick={onMarkAll}>
                {C.markAll}
              </button>
            )}
          </div>

          <div className={styles.tabs} role="tablist" aria-label={C.tabsAria}>
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                aria-controls={`${panelId}-list`}
                className={`${styles.tab} ${tab === t.id ? styles.tabActive : ""}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                {t.moi > 0 && (
                  <span className={styles.tabCount} aria-label={`${t.moi} ${C.newCount}`}>
                    {capped(t.moi)}
                  </span>
                )}
              </button>
            ))}
          </div>

          <ul id={`${panelId}-list`} className={styles.list} role="tabpanel">
            {!data && error ? (
              <li className={styles.empty}>{C.error}</li>
            ) : rows.length === 0 ? (
              <li className={styles.empty}>{C.empty}</li>
            ) : (
              rows.map((row) => {
                const d = describe(row);
                return (
                  <li key={`${row.key}-${row._id}`}>
                    <Link
                      href={ADMIN_ACTIVITY[row.key].href}
                      className={`${styles.item} ${row.moi ? styles.unread : ""}`}
                      onClick={close}
                    >
                      <Avatar
                        src={row.anh || null}
                        ten={row.cuaBan ? row.ai : d.who}
                        size={36}
                        letterBackground={styles.avatarBg}
                      />
                      <span className={styles.body}>
                        {row.moi && <span className={styles.srOnly}>{C.newRow} </span>}
                        <span className={styles.message}>
                          <strong>{d.who}</strong> {d.rest}
                        </span>
                        <span className={styles.source}>{d.sub}</span>
                        <time className={styles.time} dateTime={row.luc}>
                          {clockDate(row.luc)}
                        </time>
                      </span>
                    </Link>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
