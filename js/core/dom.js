// 画面の要素を扱う小さな道具

/** CSSアニメーションを最初から再生し直す */
export function restartAnimation(element, className) {
  element.classList.remove(className);
  void element.offsetWidth; // レイアウトを計算させて、クラスを外したことを反映する
  element.classList.add(className);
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
