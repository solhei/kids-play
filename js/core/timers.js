// 「あとで実行する」処理の管理
// 画面を切りかえると全部取り消すので、前のゲームの声や出題が次の画面で動くことがない

let timers = [];

/** milliseconds ミリ秒後に action を実行する */
export function later(action, milliseconds) {
  timers.push(setTimeout(action, milliseconds));
}

/** 予約した処理を全部取り消す */
export function cancelLater() {
  timers.forEach(clearTimeout);
  timers = [];
}
