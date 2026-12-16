// おふろ：どろんこのどうぶつを、指でごしごしこすって洗う
import { ROUND_FACE_ANIMALS } from '../assets/animals.js';
import { playSuccess, speak, tone } from '../core/audio.js';
import { floatSoapBubble, popConfettiAt } from '../core/effects.js';
import { pick, pickDifferent, randomBetween } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const MUD_COLORS = ['#8a5a2b', '#7a4a1f', '#9b6a35', '#6e4320'];
const CLEAN_RATIO = 0.12; // 残ったどろがこの割合より少なくなったら、きれいになったことにする
const CHECK_EVERY_MOVES = 12; // どろの量を調べるのは重いので、ときどきにする
const SCRUB_SOUND_INTERVAL = 110; // ミリ秒
const FULL_CIRCLE = Math.PI * 2;

let tub;
let face;
let text;
let mudCanvas;
let mud; // どろを描く canvas の context

let animal = null;
let isClean = true;
let initialMud = 1;
let moveCount = 0;
let lastSoundTime = 0;
const scrubbingPointers = new Set();

export const bath = {
  id: 'ofuro',
  title: 'おふろ',
  color: 'var(--aqua)',
  icon: `
    <svg viewBox="0 0 200 160">
      <g fill="rgba(255,255,255,.6)" stroke="#fff" stroke-width="4">
        <circle cx="70" cy="40" r="16"/>
        <circle cx="104" cy="24" r="10"/>
        <circle cx="132" cy="46" r="20"/>
      </g>
      <g fill="#fff">
        <path d="M14 74 L186 74 Q186 140 130 140 L70 140 Q14 140 14 74Z"/>
        <rect x="8" y="66" width="184" height="14" rx="7"/>
        <circle cx="60" cy="70" r="14"/>
        <circle cx="84" cy="64" r="16"/>
        <circle cx="112" cy="68" r="14"/>
        <circle cx="140" cy="64" r="15"/>
      </g>
      <path d="M50 140 L42 154 M150 140 L158 154" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="tub"><svg viewBox="0 0 200 200"></svg><canvas></canvas></div>
      <div class="bath-text"></div>`;
    tub = section.querySelector('.tub');
    face = tub.querySelector('svg');
    text = section.querySelector('.bath-text');
    mudCanvas = tub.querySelector('canvas');
    mud = mudCanvas.getContext('2d', { willReadFrequently: true });

    tub.addEventListener('pointerdown', (event) => {
      scrubbingPointers.add(event.pointerId);
      try {
        tub.setPointerCapture(event.pointerId);
      } catch {
        // つかめなくても、その場をこすることはできる
      }
      scrub(event);
    });
    tub.addEventListener('pointermove', (event) => {
      if (scrubbingPointers.has(event.pointerId)) scrub(event);
    });
    for (const type of ['pointerup', 'pointercancel']) {
      tub.addEventListener(type, (event) => scrubbingPointers.delete(event.pointerId));
    }
  },
  enter: startRound,
  leave() {
    scrubbingPointers.clear();
  },
};

function startRound() {
  animal = pickDifferent(ROUND_FACE_ANIMALS, animal);
  face.innerHTML = animal.face;
  tub.classList.remove('clean');
  text.textContent = 'ごしごし してね';

  paintMud();
  initialMud = measureMud() || 1;
  moveCount = 0;
  isClean = false;
  later(() => speak(`${animal.name}が どろんこ。 ごしごし あらって あげてね`), 300);
}

// ---- どろ ----

function paintMud() {
  const size = tub.clientWidth;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  mudCanvas.width = mudCanvas.height = Math.round(size * pixelRatio); // 前のどろも消える
  mud.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const centerX = size / 2;
  const centerY = size * 0.55;

  // 顔をおおう大きなどろ
  for (let i = 0; i < 70; i++) {
    const angle = randomBetween(0, FULL_CIRCLE);
    const distance = Math.sqrt(Math.random()) * size * 0.36; // sqrt で、まんべんなく散らす
    const x = centerX + Math.cos(angle) * distance;
    const y = centerY + Math.sin(angle) * distance;
    paintDot(x, y, randomBetween(size * 0.06, size * 0.13), pick(MUD_COLORS));
  }
  // 小さなはね
  for (let i = 0; i < 30; i++) {
    const x = centerX + randomBetween(-0.35, 0.35) * size;
    const y = centerY + randomBetween(-0.35, 0.35) * size;
    paintDot(x, y, randomBetween(3, 9), 'rgba(60, 35, 10, .5)');
  }
}

function paintDot(x, y, radius, color) {
  mud.fillStyle = color;
  mud.beginPath();
  mud.arc(x, y, radius, 0, FULL_CIRCLE);
  mud.fill();
}

/** 残っているどろの量。全部の点は調べず、とびとびに数える */
function measureMud() {
  const { width, height } = mudCanvas;
  if (!width) return 0;
  const { data } = mud.getImageData(0, 0, width, height);
  const step = Math.max(4, Math.floor(width / 40));

  let count = 0;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 40) count++;
    }
  }
  return count;
}

// ---- 洗う ----

function scrub(event) {
  if (isClean) return;

  const rect = mudCanvas.getBoundingClientRect();
  mud.globalCompositeOperation = 'destination-out'; // 描いたところを消す
  paintDot(event.clientX - rect.left, event.clientY - rect.top, rect.width * 0.09, '#000');
  mud.globalCompositeOperation = 'source-over';

  const now = performance.now();
  if (now - lastSoundTime > SCRUB_SOUND_INTERVAL) {
    lastSoundTime = now;
    tone(randomBetween(1100, 1700), { duration: 0.07, volume: 0.08, slide: 1.35 });
    floatSoapBubble(event.clientX, event.clientY);
  }

  moveCount++;
  if (moveCount % CHECK_EVERY_MOVES === 0 && measureMud() < initialMud * CLEAN_RATIO) finishRound();
}

function finishRound() {
  isClean = true;
  mud.clearRect(0, 0, mudCanvas.width, mudCanvas.height);
  tub.classList.add('clean');
  text.textContent = 'ぴかぴか！';
  popConfettiAt(tub, 30);
  playSuccess();

  for (let i = 0; i < 14; i++) {
    later(() => {
      const { left, right, top, bottom } = tub.getBoundingClientRect();
      floatSoapBubble(randomBetween(left, right), randomBetween(top, bottom));
    }, i * 60);
  }
  later(() => animal.playSound(), 400);
  later(() => speak(`ぴかぴか！ ${animal.name}、 きれいに なったね`), 700);
  later(giveSticker, 3000);
  later(startRound, 5400);
}
