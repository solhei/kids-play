// 乱数まわりの小さな道具

/** min 以上 max 未満の小数 */
export const randomBetween = (min, max) => min + Math.random() * (max - min);

/** 0 以上 max 未満の整数 */
export const randomIndex = (max) => Math.floor(Math.random() * max);

/** 配列から1つ選ぶ */
export const pick = (list) => list[randomIndex(list.length)];

/** 並べかえた新しい配列を返す（元の配列は変えない） */
export function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** 配列から1つ選ぶ。previous と同じものは選ばない（同じ問題が続かないように） */
export function pickDifferent(list, previous) {
  let picked;
  do {
    picked = pick(list);
  } while (picked === previous);
  return picked;
}
