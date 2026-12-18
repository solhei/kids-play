// 画面の要素を扱う小さな道具

/** CSSアニメーションを最初から再生し直す */
export function restartAnimation(element, className) {
  element.classList.remove(className);
  void element.getBoundingClientRect(); // レイアウトを計算させて、クラスを外したことを反映する（SVG の要素でも効く）
  element.classList.add(className);
}

/** 指（event の位置）が element の上にあるか */
export function isPointerOver(element, { clientX, clientY }) {
  const rect = element.getBoundingClientRect();
  return clientX > rect.left && clientX < rect.right && clientY > rect.top && clientY < rect.bottom;
}

/** 長押しで動くボタンにする。押している間は hold クラスがつく */
export function onLongPress(button, action, milliseconds = 1000) {
  let timer = null;

  const cancel = () => {
    clearTimeout(timer);
    button.classList.remove('hold');
  };

  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.classList.add('hold');
    timer = setTimeout(() => {
      cancel();
      action();
    }, milliseconds);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
    button.addEventListener(type, cancel);
  }
}
