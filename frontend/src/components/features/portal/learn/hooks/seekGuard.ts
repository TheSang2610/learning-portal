// Phep so cua vong chan tua (useCourseLearn). De rieng, khong import gi, de
// `npm test` chay thang duoc bang node.

/** Vi tri nhay xa hon thoi gian that da troi qua, hoac lui lai: nguoi hoc vua tua. */
export const isSeek = (t: number, last: number, elapsed: number, slack: number) =>
  t > last + elapsed + slack || t < last - slack;
