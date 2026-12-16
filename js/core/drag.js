// ものを指でつかんで動かす操作（パズル・いろわけ で使う）
// 動かすものは area の中に position: absolute で置き、まんなかを left / top で指定しておく

/**
 * @param {HTMLElement} area 動かせる範囲
 * @param {object} options
 * @param {string} options.selector つかめるもの
 * @param {(item: HTMLElement) => void} options.onPickUp
 * @param {(item: HTMLElement, event: PointerEvent) => void} options.onDrop
 */
export function enableDragging(area, { selector, onPickUp, onDrop }) {
  let dragging = null; // { item, pointerId }

  const isDragging = (event) => dragging?.pointerId === event.pointerId;

  const moveToPointer = (event) => {
    const rect = area.getBoundingClientRect();
    dragging.item.style.left = `${event.clientX - rect.left}px`;
    dragging.item.style.top = `${event.clientY - rect.top}px`;
  };

  area.addEventListener('pointerdown', (event) => {
    const item = event.target.closest(selector);
    if (!item || dragging) return; // 一度に動かせるのは1つだけ

    event.preventDefault();
    try {
      item.setPointerCapture(event.pointerId);
    } catch {
      // つかめなくても、area の上なら動かせる
    }
    dragging = { item, pointerId: event.pointerId };
    item.classList.add('drag');
    moveToPointer(event);
    onPickUp(item);
  });

  area.addEventListener('pointermove', (event) => {
    if (isDragging(event)) moveToPointer(event);
  });

  const drop = (event) => {
    if (!isDragging(event)) return;
    const { item } = dragging;
    dragging = null;
    item.classList.remove('drag');
    onDrop(item, event);
  };
  area.addEventListener('pointerup', drop);
  area.addEventListener('pointercancel', drop);

  return {
    /** つかんでいる途中でも、なかったことにする */
    cancel() {
      dragging = null;
    },
  };
}
