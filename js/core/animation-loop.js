// 毎フレーム描画するゲーム用のくり返し。ゲームを開いている間だけ動かす

/**
 * @param {(time: number, deltaSeconds: number) => void} onFrame
 */
export function createAnimationLoop(onFrame) {
  let requestId = null;
  let previousTime = 0;

  const tick = (time) => {
    requestId = requestAnimationFrame(tick);
    // 画面を離れて戻ったときに一気に進まないよう、1フレームの長さに上限をつける
    const deltaSeconds = Math.min(0.05, (time - previousTime) / 1000);
    previousTime = time;
    onFrame(time, deltaSeconds);
  };

  return {
    start() {
      if (requestId !== null) return;
      previousTime = performance.now();
      requestId = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(requestId);
      requestId = null;
    },
  };
}
