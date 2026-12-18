// 指でこする操作（はみがき・おそうじ・はたけ・おりょうり で使う）
// こするものは area の中に置く。指がその上を通るたびに数えて、決まった回数こすったら onDone を呼ぶ。
// さわるだけでも1回と数えるので、こするのがむずかしい小さい子は、たたいても進められる

/** 指がこれだけ動くごとに、1回こすったと数える（px） */
const RUB_DISTANCE = 16;

/**
 * @param {HTMLElement} area こする範囲
 * @param {object} options
 * @param {string} options.selector こするもの（HTML でも SVG の要素でもよい）
 * @param {number} [options.rubsNeeded] 何回こすったら終わりか
 * @param {number} [options.margin] 当たりを、ものの大きさのこの割合だけ広げる（指は太いので）
 * @param {(target: Element, rubs: number, event: PointerEvent) => void} [options.onRub] 1回こすったとき
 * @param {(target: Element, event: PointerEvent) => void} [options.onDone] こすり終わったとき
 * @param {(event: PointerEvent) => void} [options.onStroke] 指が動いたとき（何もこすっていなくても）。音を出すのに使う
 * @param {() => void} [options.onEnd] 指が全部はなれたとき
 * @param {HTMLElement} [options.cursor] 指についてくる道具（歯ブラシなど）。area の中に position: absolute で置く
 */
export function enableRubbing(
  area,
  { selector, rubsNeeded = 6, margin = 0.25, onRub, onDone, onStroke, onEnd, cursor },
) {
  const lastPoints = new Map(); // pointerId → 前に数えたときの指の位置
  let enabled = true;

  const moveCursor = (event) => {
    if (!cursor) return;
    const rect = area.getBoundingClientRect();
    cursor.style.left = `${event.clientX - rect.left}px`;
    cursor.style.top = `${event.clientY - rect.top}px`;
  };

  const rubAt = (event) => {
    onStroke?.(event);
    for (const target of area.querySelectorAll(selector)) {
      if (target.classList.contains('rubbed') || !isHit(target, event, margin)) continue;
      const rubs = Number(target.dataset.rubs ?? 0) + 1;
      target.dataset.rubs = rubs;
      onRub?.(target, rubs, event);
      if (rubs >= rubsNeeded) {
        target.classList.add('rubbed');
        onDone?.(target, event);
      }
    }
  };

  area.addEventListener('pointerdown', (event) => {
    if (!enabled) return;
    event.preventDefault();
    try {
      area.setPointerCapture(event.pointerId);
    } catch {
      // つかめなくても、area の上ならこすれる
    }
    lastPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
    cursor?.classList.add('active');
    moveCursor(event);
    rubAt(event);
  });

  area.addEventListener('pointermove', (event) => {
    const last = lastPoints.get(event.pointerId);
    if (!last) return;
    moveCursor(event);
    if (Math.hypot(event.clientX - last.x, event.clientY - last.y) < RUB_DISTANCE) return;
    lastPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
    rubAt(event);
  });

  const end = (event) => {
    if (!lastPoints.delete(event.pointerId) || lastPoints.size > 0) return;
    cursor?.classList.remove('active');
    onEnd?.();
  };
  area.addEventListener('pointerup', end);
  area.addEventListener('pointercancel', end);

  return {
    /** false にすると、こするのをやめて、ほかの操作（ドラッグなど）にゆずる */
    setEnabled(value) {
      enabled = value;
      if (!value && lastPoints.size > 0) {
        lastPoints.clear();
        cursor?.classList.remove('active');
        onEnd?.();
      }
    },
  };
}

function isHit(target, { clientX, clientY }, margin) {
  const rect = target.getBoundingClientRect();
  const marginX = rect.width * margin;
  const marginY = rect.height * margin;
  return (
    clientX > rect.left - marginX &&
    clientX < rect.right + marginX &&
    clientY > rect.top - marginY &&
    clientY < rect.bottom + marginY
  );
}
