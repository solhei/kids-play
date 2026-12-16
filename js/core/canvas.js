// canvas の大きさを、画面の大きさと解像度に合わせる

const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);

/**
 * canvas を表示サイズに合わせ、以後も大きさの変化に追従させる。
 * 描画は CSS ピクセル単位（width, height の範囲）で行える。
 * @param {HTMLCanvasElement} canvas
 * @param {object} [options]
 * @param {string} [options.paper] 紙の色。指定すると、大きさが変わっても描いた絵を残す
 */
export function createSurface(canvas, { paper } = {}) {
  const context = canvas.getContext('2d');

  const surface = {
    context,
    get width() {
      return canvas.clientWidth;
    },
    get height() {
      return canvas.clientHeight;
    },
    /** 指やマウスの位置を canvas の中の座標にする */
    positionOf(event) {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    },
    fill(color) {
      context.fillStyle = color;
      context.fillRect(0, 0, surface.width, surface.height);
    },
    resize() {
      const { width, height } = surface;
      if (!width || !height) return; // 画面に出ていない

      const ratio = pixelRatio();
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      if (canvas.width === pixelWidth && canvas.height === pixelHeight) return;

      // canvas は大きさを変えると中身が消えるので、残したい絵は先に写しておく
      const copy = paper ? copyCanvas(canvas) : null;
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (paper) {
        surface.fill(paper);
        context.drawImage(copy, 0, 0, copy.width / ratio, copy.height / ratio);
      }
    },
  };

  new ResizeObserver(surface.resize).observe(canvas);
  return surface;
}

function copyCanvas(source) {
  const copy = document.createElement('canvas');
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext('2d').drawImage(source, 0, 0);
  return copy;
}
