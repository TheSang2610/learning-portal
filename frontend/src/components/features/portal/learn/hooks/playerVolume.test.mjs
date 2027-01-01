import assert from "node:assert/strict";
import { test } from "node:test";

import { videoControl, youTubeVolume } from "./useYouTubePlayer.ts";

test("the <video>: keo ve 0 la tat tieng, keo len lai la co tieng", () => {
  const v = { muted: false, volume: 1 };
  const c = videoControl(v);
  c.setVolume(0);
  assert.equal(v.muted, true);
  assert.equal(c.volume(), 0);
  c.setVolume(50);
  assert.equal(v.muted, false);
  assert.equal(c.volume(), 50);
});

test("YouTube: dang tat tieng ma keo len thi phai co tieng lai", () => {
  // YouTube giu rieng co tat tieng va muc am luong, setVolume khong go co nay.
  let muted = true;
  let level = 80;
  const c = youTubeVolume({
    isMuted: () => muted,
    unMute: () => void (muted = false),
    getVolume: () => level,
    setVolume: (n) => void (level = n),
  });
  assert.equal(c.volume(), 0);
  c.setVolume(50);
  assert.equal(muted, false);
  assert.equal(c.volume(), 50);
  c.setVolume(0);
  assert.equal(c.volume(), 0);
});
