import assert from "node:assert/strict";
import test from "node:test";

import { isSeek } from "./seekGuard.ts";

test("phat binh thuong khong bi coi la tua, ke ca khi tab chay nen", () => {
  assert.equal(isSeek(10.5, 10, 0.5, 2), false);
  assert.equal(isSeek(70, 10, 60, 2), false);
});

test("tua toi va tua lui deu bi bat", () => {
  assert.equal(isSeek(15, 10, 0.5, 2), true);
  assert.equal(isSeek(5, 10, 0.5, 2), true);
});
