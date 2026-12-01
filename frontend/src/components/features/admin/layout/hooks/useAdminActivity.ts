"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { ADMIN_ACTIVITY, ADMIN_ACTIVITY_ORDER } from "@/src/constants/admin/activity";
import {
  getAdminActivity,
  markAdminActivitySeen,
  type AdminActivity,
  type AdminActivityKey,
} from "@/src/services/adminActivity";

// Mot phut mot lan. apiRequest giu GET 30 giay nen hoi day hon cung khong moi hon.
const POLL_MS = 60_000;

/**
 * Cac muc vua danh dau da xem: xoa so moi va bo to noi, GIU danh sach gan day
 * (khong cho lan tai sau). Truoc day xoa ca ganDay nen muc bien mat khoi chuong.
 */
const clearSections = (data: AdminActivity, keys: AdminActivityKey[]): AdminActivity => {
  const muc = { ...data.muc };
  for (const k of keys) {
    const s = muc[k];
    if (s) muc[k] = { moi: 0, ganDay: s.ganDay.map((it) => ({ ...it, moi: false })) };
  }
  return {
    muc,
    tong: ADMIN_ACTIVITY_ORDER.reduce((sum, k) => sum + (muc[k]?.moi ?? 0), 0),
  };
};

/**
 * So moi cua tung muc cho chuong quan tri va thanh ben.
 *
 * - Hoi lai moi phut (tab dang an thi thoi).
 * - Mo trang cua muc nao thi muc do tu thanh da xem.
 *
 * @param enabled  false khi chua chac la quan tri vien - khong goi API.
 */
export function useAdminActivity(pathname: string, enabled: boolean) {
  const [data, setData] = useState<AdminActivity | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await getAdminActivity());
      setError(false);
    } catch {
      // Im lang: chuong hong khong dang che man hinh quan tri.
      setError(true);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    // Day sang microtask: goi thang trong than effect la mot vong ve lai noi
    // tiep (react-hooks/set-state-in-effect) - xem NotificationBell.
    queueMicrotask(load);
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [enabled, load]);

  const markSeen = useCallback(async (muc: AdminActivityKey | "tat-ca") => {
    try {
      const { daXem } = await markAdminActivitySeen(muc);
      setData((d) => (d ? clearSections(d, daXem) : d));
    } catch {
      // Lan tai sau se hien lai con so dung.
    }
  }, []);

  // Dang o trang cua muc co so moi -> danh dau da xem.
  const current = ADMIN_ACTIVITY_ORDER.find((k) => ADMIN_ACTIVITY[k].href === pathname);
  const pending = current && (data?.muc[current]?.moi ?? 0) > 0 ? current : null;
  useEffect(() => {
    // queueMicrotask: cung ly do voi lan tai dau o tren.
    if (pending) queueMicrotask(() => markSeen(pending));
  }, [pending, markSeen]);

  // So moi theo href, cho thanh ben.
  const badges = useMemo(() => {
    const out: Record<string, number> = {};
    if (data) {
      for (const k of ADMIN_ACTIVITY_ORDER)
        out[ADMIN_ACTIVITY[k].href] = data.muc[k]?.moi ?? 0;
    }
    return out;
  }, [data]);

  return { data, error, badges, reload: load, markAllSeen: () => markSeen("tat-ca") };
}
