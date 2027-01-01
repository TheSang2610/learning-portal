"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Mot giao dien chung cho ca the <video> lan trinh phat YouTube, de phan
 *  chan tua / ghi tien do chi viet mot lan. */
export interface PlayerControl {
  time: () => number;
  duration: () => number;
  seek: (t: number) => void;
  /** Dat san cho bat dau ma KHONG phat. */
  cue: (t: number) => void;
  /** Nguoi hoc da bam phat lan nao chua. */
  started: () => boolean;
  rate: () => number;
  setRate: (r: number) => void;
  playing: () => boolean;
  toggle: () => void;
  /** 0-100. Dang tat tieng thi tinh la 0. */
  volume: () => number;
  setVolume: (level: number) => void;
}

export const videoControl = (v: HTMLVideoElement): PlayerControl => ({
  time: () => v.currentTime,
  duration: () => v.duration || 0,
  seek: (t) => {
    v.currentTime = t;
  },
  cue: (t) => {
    v.currentTime = t;
  },
  // the <video> bao dung vi tri ngay ca khi chua phat.
  started: () => true,
  rate: () => v.playbackRate,
  setRate: (r) => {
    v.playbackRate = r;
  },
  playing: () => !v.paused,
  toggle: () => void (v.paused ? v.play() : v.pause()),
  volume: () => (v.muted ? 0 : v.volume * 100),
  setVolume: (level) => {
    v.muted = level === 0;
    v.volume = level / 100;
  },
});

// Chi khai bao phan API YouTube ma trang nay dung toi.
interface YTPlayer {
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (t: number, allowSeekAhead: boolean) => void;
  getPlaybackRate: () => number;
  setPlaybackRate: (r: number) => void;
  getPlayerState: () => number;
  cueVideoById: (opts: { videoId: string; startSeconds: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  getVolume: () => number;
  setVolume: (level: number) => void;
  isMuted: () => boolean;
  unMute: () => void;
}

// Tach khoi hook de kiem thu duoc ma khong can trinh duyet.
export const youTubeVolume = (
  p: Pick<YTPlayer, "getVolume" | "setVolume" | "isMuted" | "unMute">,
): Pick<PlayerControl, "volume" | "setVolume"> => ({
  volume: () => (p.isMuted() ? 0 : p.getVolume()),
  setVolume: (level) => {
    // Dang tat tieng thi rieng setVolume khong lam keu lai.
    if (level > 0) p.unMute();
    p.setVolume(level);
  },
});

interface YTNamespace {
  Player: new (
    el: HTMLIFrameElement,
    opts: { events: Record<string, (e: { data: number }) => void> },
  ) => YTPlayer;
}
type YTWindow = Window & { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void };

const YT_PLAYING = 1;
const YT_ENDED = 0;
const YT_UNSTARTED = -1;
const YT_CUED = 5;

let apiPromise: Promise<YTNamespace> | null = null;
// Nap iframe_api dung MOT lan cho ca trang; doi bai chi tao Player moi.
function loadYouTubeApi(): Promise<YTNamespace> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    const w = window as YTWindow;
    if (w.YT?.Player) return resolve(w.YT);
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(w.YT as YTNamespace);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return apiPromise;
}

export const isYouTubeEmbed = (url: string | null) =>
  !!url && url.startsWith("https://www.youtube.com/embed/");

/**
 * Gan YouTube IFrame API vao iframe dang co. Khong co no thi trang khong biet
 * nguoi hoc dang o giay thu may, khong biet video het chua - truoc day bai
 * YouTube chi xong duoc bang nut "Danh dau da hoc xong", bam la qua.
 */
export function useYouTubePlayer(
  iframeRef: RefObject<HTMLIFrameElement | null>,
  embedVideo: string | null,
  lessonId: string | undefined,
  onReady: (p: PlayerControl) => void,
  onEnded: () => void,
) {
  // Giu ban callback moi nhat: Player chi tao mot lan moi bai, goi ham cu se
  // doc state cu.
  const cb = useRef({ onReady, onEnded });
  useEffect(() => {
    cb.current = { onReady, onEnded };
  });

  useEffect(() => {
    const el = iframeRef.current;
    if (!el || !isYouTubeEmbed(embedVideo)) return;
    let player: YTPlayer | null = null;
    let cancelled = false;

    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      player = new YT.Player(el, {
        events: {
          onReady: () => {
            const p = player as YTPlayer;
            if (cancelled) return;
            cb.current.onReady({
              time: () => p.getCurrentTime() || 0,
              duration: () => p.getDuration() || 0,
              seek: (t) => p.seekTo(t, true),
              // seekTo tren video chua phat se lam no TU CHAY, cue thi khong.
              cue: (t) =>
                p.cueVideoById({
                  videoId: new URL(embedVideo as string).pathname.split("/").pop() ?? "",
                  startSeconds: t,
                }),
              started: () => ![YT_UNSTARTED, YT_CUED].includes(p.getPlayerState()),
              rate: () => p.getPlaybackRate(),
              setRate: (r) => p.setPlaybackRate(r),
              playing: () => p.getPlayerState() === YT_PLAYING,
              toggle: () =>
                p.getPlayerState() === YT_PLAYING ? p.pauseVideo() : p.playVideo(),
              ...youTubeVolume(p),
            });
          },
          onStateChange: (e) => {
            if (!cancelled && e.data === YT_ENDED) cb.current.onEnded();
          },
        },
      });
    });

    // KHONG goi player.destroy(): no xoa luon the iframe khoi DOM, roi React
    // (iframe mang key=bai hoc) xoa lai lan nua khi doi bai -> loi removeChild.
    // iframe cu bi React go thi Player cu chet theo.
    return () => {
      cancelled = true;
    };
  }, [iframeRef, embedVideo, lessonId]);
}
