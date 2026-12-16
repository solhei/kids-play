// おえかき：指で絵をかく。にじいろペンとスタンプつき
import { HEART_PATH, starVertices } from '../assets/shapes.js';
import { PENTATONIC, tone } from '../core/audio.js';
import { createSurface } from '../core/canvas.js';
import { pick, randomBetween } from '../core/random.js';

const PAPER_COLOR = '#fff';
const PEN_WIDTH = 20;
const PEN_COLORS = [
  '#ff4d4d',
  '#ff9a1f',
  '#ffd21f',
  '#22b66a',
  '#2f8cff',
  '#a056ff',
  '#7a4a24',
  '#222',
];
const STAMP_COLORS = PEN_COLORS.slice(0, 6); // 茶色と黒は使わない
const FLOWER_CENTER_COLOR = '#ffd21f';

// スタンプの形（100 x 100 の座標）
const STAMPS = {
  star: { path: starPath(), iconColor: '#ffc400' },
  heart: { path: HEART_PATH, iconColor: '#ff4d6d' },
  flower: { path: flowerPath(), iconColor: '#ff7ab6', hasCenter: true },
};

let surface;
let tool = { type: 'pen', color: PEN_COLORS[0] }; // type は pen / rainbow / stamp
let rainbowHue = 0;
const lastPositions = new Map(); // 指ごとに、線をかいている最後の位置

export const drawing = {
  id: 'draw',
  title: 'おえかき',
  color: 'var(--red)',
  icon: `
    <svg viewBox="0 0 200 160">
      <path d="M20 120 C50 40 80 140 110 70 S160 40 180 100" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"/>
      <g transform="rotate(35 150 50)">
        <rect x="135" y="10" width="30" height="80" rx="6" fill="#ffe15a"/>
        <path d="M135 90 L150 118 L165 90Z" fill="#f4c98a"/>
        <path d="M144 107 L150 118 L156 107Z" fill="#3a2410"/>
      </g>
    </svg>`,

  mount(section) {
    section.innerHTML = `<canvas></canvas><div class="palette">${paletteHtml()}</div>`;

    const canvas = section.querySelector('canvas');
    surface = createSurface(canvas, { paper: PAPER_COLOR });
    canvas.addEventListener('pointerdown', startDrawing);
    canvas.addEventListener('pointermove', continueDrawing);
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
      canvas.addEventListener(type, (event) => lastPositions.delete(event.pointerId));
    }

    const palette = section.querySelector('.palette');
    palette.addEventListener('click', (event) => {
      const button = event.target.closest('.swatch');
      if (!button) return;
      if (button.dataset.type === 'clear') clearPaper();
      else selectTool(palette, button);
    });
  },
  enter() {
    surface.resize();
  },
  leave() {
    lastPositions.clear();
  },
};

// ---- 道具えらび ----

function paletteHtml() {
  const pens = PEN_COLORS.map(
    (color, index) => `
      <button class="swatch ${index === 0 ? 'on' : ''}" data-type="pen" data-color="${color}" style="background: ${color}" aria-label="いろ"></button>`,
  );
  const stamps = Object.entries(STAMPS).map(
    ([name, { path, iconColor, hasCenter }]) => `
      <button class="swatch stamp" data-type="stamp" data-stamp="${name}" aria-label="スタンプ">
        <svg viewBox="0 0 100 100">
          <path d="${path}" fill="${iconColor}"/>
          ${hasCenter ? `<circle cx="50" cy="50" r="14" fill="${FLOWER_CENTER_COLOR}"/>` : ''}
        </svg>
      </button>`,
  );
  return [
    ...pens,
    '<button class="swatch rainbow" data-type="rainbow" aria-label="にじいろ"></button>',
    ...stamps,
    '<button class="swatch clear" data-type="clear" aria-label="けす">✕</button>',
  ].join('');
}

function selectTool(palette, button) {
  tool = { ...button.dataset };
  for (const swatch of palette.children) swatch.classList.toggle('on', swatch === button);
  tone(700, { duration: 0.12, volume: 0.2, slide: 1.4 });
}

function clearPaper() {
  surface.fill(PAPER_COLOR);
  tone(900, { duration: 0.3, volume: 0.2, slide: 0.4 });
}

// ---- かく ----

const penColor = () => (tool.type === 'rainbow' ? `hsl(${rainbowHue}, 90%, 55%)` : tool.color);

function startDrawing(event) {
  const position = surface.positionOf(event);
  if (tool.type === 'stamp') {
    putStamp(position);
    return;
  }

  // 動かさなくても点がつくようにする
  const { context } = surface;
  context.fillStyle = penColor();
  context.beginPath();
  context.arc(position.x, position.y, PEN_WIDTH / 2, 0, Math.PI * 2);
  context.fill();
  lastPositions.set(event.pointerId, position);
  tone(pick(PENTATONIC.slice(0, 5)), { duration: 0.25, volume: 0.08 });
}

function continueDrawing(event) {
  const from = lastPositions.get(event.pointerId);
  if (!from) return;
  const to = surface.positionOf(event);
  rainbowHue = (rainbowHue + 3) % 360;

  const { context } = surface;
  context.strokeStyle = penColor();
  context.lineWidth = PEN_WIDTH;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.stroke();
  lastPositions.set(event.pointerId, to);
}

/** 大きさ・向き・色を少しずつ変えてスタンプを押す */
function putStamp({ x, y }) {
  const { path, hasCenter } = STAMPS[tool.stamp];
  const { context, width } = surface;
  const maxSize = Math.min(130, Math.max(90, width / 6));
  const scale = (randomBetween(0.6, 1) * maxSize) / 100;

  context.save();
  context.translate(x, y);
  context.rotate(randomBetween(-0.4, 0.4));
  context.scale(scale, scale);
  context.translate(-50, -50);
  context.fillStyle = pick(STAMP_COLORS);
  context.fill(new Path2D(path));
  if (hasCenter) {
    context.fillStyle = FLOWER_CENTER_COLOR;
    context.beginPath();
    context.arc(50, 50, 14, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  tone(pick(PENTATONIC), { duration: 0.2, type: 'triangle', volume: 0.18, slide: 1.6 });
}

// ---- スタンプの形 ----

function starPath() {
  const points = starVertices(50, 54, 48, 21).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`);
  return `M${points.join(' L')}Z`;
}

/** 花びら（丸）を5つならべる */
function flowerPath() {
  const petalRadius = 20;
  return Array.from({ length: 5 }, (_, index) => {
    const angle = (index * Math.PI * 2) / 5 - Math.PI / 2;
    const left = (50 + Math.cos(angle) * 26 - petalRadius).toFixed(1);
    const middle = (50 + Math.sin(angle) * 26).toFixed(1);
    const halfCircle = `a${petalRadius} ${petalRadius} 0 0 1`;
    return `M${left} ${middle} ${halfCircle} 40 0 ${halfCircle} -40 0Z`;
  }).join(' ');
}
