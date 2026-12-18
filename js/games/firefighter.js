// しょうぼうし：おうちの ひを ホースの おみずで けす。
// 指を おいた ところに おみずが とぶ。ひを こすると だんだん ちいさくなって きえる
import { ROUND_FACE_ANIMALS } from '../assets/animals.js';
import { findVehicle } from '../assets/vehicles.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playSuccess, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt } from '../core/effects.js';
import { pickDifferent, shuffle } from '../core/random.js';
import { enableRubbing } from '../core/rub.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const RUBS_PER_FLAME = 6;
const FLAMES_PER_ROUND = 4;
const SPRAY_SOUND_INTERVAL = 200; // ミリ秒
const NOZZLE = { x: 108, y: 196 }; // ホースの でぐち（へやの座標）

const FIRE_TRUCK = findVehicle('fire');

// ひが でる ばしょ（おうちの まど・やね）
const FLAME_SPOTS = [
  [246, 150],
  [334, 150],
  [246, 236],
  [334, 236],
  [290, 66],
  [370, 92],
];

const FLAME = `
  <g class="flame-shape">
    <path d="M0 0 Q-30 -4 -26 -34 Q-22 -52 -8 -64 Q-10 -44 2 -40 Q0 -64 18 -80 Q16 -56 28 -42 Q34 -22 24 -6 Q16 2 0 0Z" fill="#ff5a1f"/>
    <path d="M0 -4 Q-16 -6 -14 -22 Q-10 -36 0 -42 Q0 -28 8 -24 Q16 -16 10 -6 Q6 -2 0 -4Z" fill="#ffd21f"/>
  </g>`;

const flameSvg = ([x, y]) => `
  <g transform="translate(${x} ${y + 26})"><g class="flame"><g class="flame-scale">${FLAME}</g></g></g>`;

const HOUSE = `
  <path d="M200 112 L290 36 L380 112Z" fill="#c0392b"/>
  <rect x="210" y="108" width="160" height="182" fill="#f2e2c4"/>
  ${[
    [222, 128],
    [310, 128],
    [222, 214],
  ]
    .map(([x, y]) => `<rect x="${x}" y="${y}" width="48" height="44" rx="4" fill="#5a6b80" stroke="#fff" stroke-width="5"/>`)
    .join('')}
  <rect x="312" y="206" width="44" height="84" rx="4" fill="#b5733a"/>
  <g class="soot" fill="#5a5a5a" opacity=".35">
    <ellipse cx="246" cy="128" rx="22" ry="8"/><ellipse cx="334" cy="128" rx="22" ry="8"/>
  </g>`;

const sceneSvg = (rescued, flameSpots) => `
  <svg class="fire-scene" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet">
    <rect x="0" y="270" width="400" height="30" fill="#9aa1ab"/>
    ${HOUSE}
    <g class="rescued"><g transform="translate(298 196) scale(.3)">${rescued.face}</g></g>
    <g class="flames">${flameSpots.map(flameSvg).join('')}</g>
    <g class="smoke" fill="#d9dde3">
      ${flameSpots.map(([x, y]) => `<circle cx="${x}" cy="${y - 20}" r="16"/>`).join('')}
    </g>
    <g transform="translate(-6 168) scale(.72)">${FIRE_TRUCK.picture}</g>
    <g class="firefighter">
      <circle cx="${NOZZLE.x - 18}" cy="${NOZZLE.y + 6}" r="13" fill="#ffd9b8"/>
      <path d="M${NOZZLE.x - 34} ${NOZZLE.y - 2} Q${NOZZLE.x - 18} ${NOZZLE.y - 20} ${NOZZLE.x - 2} ${NOZZLE.y - 2}Z" fill="#ffd21f"/>
      <rect x="${NOZZLE.x - 14}" y="${NOZZLE.y - 3}" width="16" height="8" rx="3" fill="#56708a"/>
    </g>
    <path class="water-stream" d="" fill="none" stroke="#56b4f5" stroke-width="10" stroke-linecap="round" stroke-dasharray="14 8"/>
  </svg>`;

let guideText;
let yard;
let rubbing;
let guide = '';

let rescued = null;
let isDone = false;
let lastSprayTime = 0;

export const firefighter = {
  id: 'shobo',
  title: 'しょうぼうし',
  color: '#ffb21f',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(60 18) scale(.5)">${FLAME}</g>
      <g transform="translate(92 6) scale(.36) translate(0 60)">${FLAME}</g>
      <g transform="translate(-6 66) scale(.84)">${FIRE_TRUCK.picture}</g>
      <path d="M150 60 Q120 20 80 40" fill="none" stroke="#56b4f5" stroke-width="8" stroke-linecap="round" stroke-dasharray="12 6"/>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="fire-yard"></div>`;
    guideText = section.querySelector('.question-text');
    yard = section.querySelector('.fire-yard');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));

    rubbing = enableRubbing(yard, {
      selector: '.flame:not(.out)',
      rubsNeeded: RUBS_PER_FLAME,
      margin: 0.3,
      onStroke: spray,
      onRub: shrinkFlame,
      onDone: putOutFlame,
      onEnd: () => yard.querySelector('.water-stream')?.setAttribute('d', ''),
    });
  },
  enter: startRound,
  leave() {
    rubbing.setEnabled(false);
  },
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

function startRound() {
  rescued = pickDifferent(ROUND_FACE_ANIMALS, rescued);
  isDone = false;
  yard.innerHTML = sceneSvg(rescued, shuffle(FLAME_SPOTS).slice(0, FLAMES_PER_ROUND));
  rubbing.setEnabled(true);
  FIRE_TRUCK.playSound();
  later(() => say('ひを けそう！', 'かじだ！ しょうぼうしゃが きたよ。 ひを さわって、 おみずで けそう'), 1600);
}

// ---- おみず ----

/** 画面の 指の位置を、へや（svg）の座標に なおす */
function toScenePoint({ clientX, clientY }) {
  const svg = yard.querySelector('svg');
  return new DOMPoint(clientX, clientY).matrixTransform(svg.getScreenCTM().inverse());
}

function spray(event) {
  const { x, y } = toScenePoint(event);
  // おみずは 上に ふくらんで とぶ
  const controlX = (NOZZLE.x + x) / 2;
  const controlY = Math.min(NOZZLE.y, y) - 60;
  yard.querySelector('.water-stream').setAttribute('d', `M${NOZZLE.x} ${NOZZLE.y} Q${controlX} ${controlY} ${x} ${y}`);

  const now = performance.now();
  if (now - lastSprayTime < SPRAY_SOUND_INTERVAL) return;
  lastSprayTime = now;
  noise({ duration: 0.3, volume: 0.1, cutoff: 2600 });
}

function shrinkFlame(flame, rubs) {
  flame.style.setProperty('--size', 1 - (rubs / RUBS_PER_FLAME) * 0.7);
  noise({ duration: 0.12, volume: 0.08, cutoff: 5000 }); // じゅっ
}

function putOutFlame(flame) {
  flame.classList.add('out');
  const index = [...yard.querySelectorAll('.flame')].indexOf(flame);
  yard.querySelectorAll('.smoke circle')[index]?.classList.add('puff');
  tone(300, { duration: 0.4, volume: 0.12, slide: 0.5 });

  const left = yard.querySelectorAll('.flame:not(.out)').length;
  if (left > 0) {
    if (left === 1) speak('あと ひとつ！');
    return;
  }
  if (isDone) return;
  isDone = true;
  rubbing.setEnabled(false);
  yard.querySelector('.water-stream').setAttribute('d', '');
  later(finishRound, 800);
}

function finishRound() {
  yard.querySelector('.fire-scene').classList.add('saved');
  restartAnimation(yard.querySelector('.rescued'), 'jump');
  popConfettiAt(yard, 30);
  playSuccess();
  later(() => rescued.playSound(), 500);
  say('ひが きえた！', `ひが きえた！ ${rescued.name}さんが 「しょうぼうしさん、 ありがとう！」`);
  later(() => FIRE_TRUCK.playSound(), 3400);
  later(giveSticker, 3400);
  later(startRound, 7000);
}
