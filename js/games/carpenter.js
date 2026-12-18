// だいくさん：のこぎりで ぎこぎこ → かなづちで くぎを とんとん → ペンキで ぬりぬり → ことりの おうちが できた
import { findAnimal } from '../assets/animals.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playSuccess, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt } from '../core/effects.js';
import { pickDifferent } from '../core/random.js';
import { enableRubbing } from '../core/rub.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const SAW_RUBS = 8;
const HITS_PER_NAIL = 3;
const NAIL_HEIGHT = 18; // くぎが でている ながさ（へやの座標）。css の .nail-head と合わせる
const PAINT_RUBS = 4;
const SOUND_INTERVAL = 180; // ミリ秒

const PAINT_COLORS = ['#ff6f86', '#2f8cff', '#22b66a', '#ffb21f', '#9a5cf6'];
const BIRD = findAnimal('chick');

// ---- 絵（300 x 300） ----

const WOOD = '#e8c48a';
const WOOD_DARK = '#c9a06a';

const BOARD = `
  <g class="saw-board">
    <rect x="20" y="176" width="190" height="44" rx="4" fill="${WOOD}" stroke="${WOOD_DARK}" stroke-width="3"/>
    <g class="board-end">
      <rect x="210" y="176" width="70" height="44" rx="4" fill="${WOOD}" stroke="${WOOD_DARK}" stroke-width="3"/>
    </g>
    <path d="M60 190 Q110 186 170 196 M40 208 Q100 204 150 212" stroke="${WOOD_DARK}" stroke-width="2" fill="none"/>
    <g class="saw-line">
      <rect x="190" y="150" width="40" height="96" fill="#0000"/>
      <path d="M210 168 V228" stroke="#ff5a4e" stroke-width="4" stroke-dasharray="8 6"/>
    </g>
    <rect x="10" y="220" width="200" height="20" fill="#8a5a3c"/>
  </g>`;

const NAILS = [
  [92, 140],
  [208, 140],
  [96, 252],
  [204, 252],
];

const birdhouse = (color) => `
  <g class="birdhouse">
    <path d="M150 146 V286" stroke="#8a5a3c" stroke-width="12"/>
    <rect x="84" y="132" width="132" height="128" rx="6" fill="${WOOD}" stroke="${WOOD_DARK}" stroke-width="3"/>
    <rect class="paint-zone" x="84" y="132" width="66" height="128" fill="${color}" style="--paint:0"/>
    <rect class="paint-zone" x="150" y="132" width="66" height="128" fill="${color}" style="--paint:0"/>
    <path d="M60 142 L150 66 L240 142Z" fill="${WOOD}" stroke="${WOOD_DARK}" stroke-width="3" stroke-linejoin="round"/>
    <path class="paint-zone" d="M60 142 L150 66 L240 142Z" fill="#c0392b" style="--paint:0"/>
    <circle cx="150" cy="186" r="24" fill="#5a3a22"/>
    <g class="bird"><g transform="translate(130 164) scale(.2)">${BIRD.face}</g></g>
    <rect x="138" y="222" width="24" height="7" rx="3" fill="#8a5a3c"/>
    ${NAILS.map(
      ([x, y]) => `
      <g class="nail" style="--sink:0">
        <rect x="${x - 10}" y="${y - 10}" width="20" height="26" fill="#0000"/>
        <rect class="nail-shaft" x="${x - 2}" y="${y - NAIL_HEIGHT}" width="4" height="${NAIL_HEIGHT}" fill="#8d99a6"/>
        <rect class="nail-head" x="${x - 7}" y="${y - NAIL_HEIGHT - 4}" width="14" height="5" rx="2" fill="#56708a"/>
      </g>`,
    ).join('')}
  </g>`;

const TOOLS = {
  saw: `
    <svg viewBox="0 0 100 100">
      <path d="M10 30 L80 30 L80 54 L10 54Z" fill="#c9d1da"/>
      <path d="M10 54 ${Array.from({ length: 7 }, (_, i) => `L${15 + i * 10} 62 L${20 + i * 10} 54`).join(' ')}" fill="#c9d1da"/>
      <rect x="76" y="24" width="20" height="36" rx="6" fill="#c96a2b"/>
    </svg>`,
  hammer: `
    <svg viewBox="0 0 100 100">
      <g class="hammer-swing">
        <rect x="46" y="30" width="12" height="66" rx="5" fill="#c96a2b"/>
        <rect x="22" y="12" width="60" height="24" rx="5" fill="#56708a"/>
      </g>
    </svg>`,
  paint: `
    <svg viewBox="0 0 100 100">
      <rect x="40" y="56" width="14" height="40" rx="5" fill="#c96a2b"/>
      <rect x="34" y="40" width="26" height="18" fill="#a9b4c0"/>
      <path d="M32 12 H62 V42 H32Z" fill="var(--brush-color)"/>
    </svg>`,
};

const PHASES = {
  saw: { guide: 'のこぎりで ぎこぎこ', voice: 'だいくさんに なって、 ことりの おうちを つくろう。 まずは あかい せんを のこぎりで ぎこぎこ' },
  hammer: { guide: 'くぎを とんとん', voice: 'かなづちで、 くぎを とんとん うとう' },
  paint: { guide: 'ペンキで ぬりぬり', voice: 'ペンキで ぬりぬり しよう' },
};

let guideText;
let workshop;
let sceneElement;
let toolElement;
let sawRubbing;
let hammerRubbing;
let paintRubbing;
let guide = '';

let phase = 'saw';
let paintColor = null;
let lastSoundTime = 0;

export const carpenter = {
  id: 'daiku',
  title: 'だいくさん',
  color: '#c96a2b',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(-40 -20) scale(.62)">${birdhouse('#ffb21f').replace(/style="--paint:0"/g, '').replace('class="bird"', 'class="bird-icon"')}</g>
      <g transform="translate(118 40) scale(.8) rotate(-30 50 50)">${TOOLS.hammer.replace(/<\/?svg[^>]*>/g, '')}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="workshop">
        <svg class="work-scene" viewBox="0 40 300 260"></svg>
        <div class="work-tool"></div>
      </div>`;
    guideText = section.querySelector('.question-text');
    workshop = section.querySelector('.workshop');
    sceneElement = section.querySelector('.work-scene');
    toolElement = section.querySelector('.work-tool');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));

    const common = { cursor: toolElement, onEnd: resetTool };
    sawRubbing = enableRubbing(workshop, {
      ...common,
      selector: '.saw-line',
      rubsNeeded: SAW_RUBS,
      margin: 0.4,
      onStroke: sawSound,
      onRub: (line, rubs) => sceneElement.querySelector('.board-end').style.setProperty('--cut', rubs / SAW_RUBS),
      onDone: finishSawing,
    });
    hammerRubbing = enableRubbing(workshop, {
      ...common,
      selector: '.nail',
      rubsNeeded: HITS_PER_NAIL,
      margin: 0.5,
      onRub: hitNail,
      onDone: finishNail,
    });
    paintRubbing = enableRubbing(workshop, {
      ...common,
      selector: '.paint-zone',
      rubsNeeded: PAINT_RUBS,
      margin: 0.05,
      onStroke: paintSound,
      onRub: (zone, rubs) => zone.style.setProperty('--paint', rubs / PAINT_RUBS),
      onDone: finishPaintZone,
    });
  },
  enter: startRound,
  leave: () => setPhase(null),
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

function startRound() {
  paintColor = pickDifferent(PAINT_COLORS, paintColor);
  sceneElement.innerHTML = BOARD;
  sceneElement.classList.remove('done');
  workshop.style.setProperty('--brush-color', paintColor);
  setPhase('saw');
}

function setPhase(newPhase) {
  phase = newPhase;
  sawRubbing.setEnabled(phase === 'saw');
  hammerRubbing.setEnabled(phase === 'hammer');
  paintRubbing.setEnabled(phase === 'paint');
  toolElement.innerHTML = TOOLS[phase] ?? '';
  resetTool();
  if (PHASES[phase]) say(PHASES[phase].guide, PHASES[phase].voice);
}

/** 道具を もとの場所（css の .work-tool）に もどす */
function resetTool() {
  toolElement.classList.remove('active');
  toolElement.style.left = toolElement.style.top = '';
}

const isQuietNow = () => {
  const now = performance.now();
  if (now - lastSoundTime < SOUND_INTERVAL) return true;
  lastSoundTime = now;
  return false;
};

// ---- のこぎり ----

function sawSound() {
  if (!isQuietNow()) noise({ duration: 0.18, volume: 0.12, cutoff: 1800 });
}

function finishSawing() {
  sawRubbing.setEnabled(false);
  sceneElement.querySelector('.saw-board').classList.add('cut');
  tone(200, { duration: 0.3, type: 'triangle', volume: 0.2, delay: 0.5 }); // ごとん
  later(() => {
    sceneElement.innerHTML = birdhouse(paintColor);
    restartAnimation(sceneElement.querySelector('.birdhouse'), 'appear');
    setPhase('hammer');
  }, 1400);
}

// ---- かなづち ----

function hitNail(nail, hits) {
  nail.style.setProperty('--sink', Math.min(hits / HITS_PER_NAIL, 1));
  tone(1600, { duration: 0.06, type: 'square', volume: 0.1 }); // かん
  restartAnimation(toolElement, 'swing');
}

function finishNail() {
  if (!sceneElement.querySelector('.nail:not(.rubbed)')) {
    hammerRubbing.setEnabled(false);
    later(() => setPhase('paint'), 700);
  }
}

// ---- ペンキ ----

function paintSound() {
  if (!isQuietNow()) noise({ duration: 0.15, volume: 0.05, cutoff: 900 });
}

function finishPaintZone() {
  tone(880, { duration: 0.12, volume: 0.1 });
  if (sceneElement.querySelector('.paint-zone:not(.rubbed)')) return;
  paintRubbing.setEnabled(false);
  setPhase(null);
  later(finishRound, 600);
}

function finishRound() {
  sceneElement.classList.add('done');
  say('できた！', 'ことりの おうちが できたね！ あっ、 ひよこさんが きたよ');
  popConfettiAt(sceneElement, 30);
  playSuccess();
  later(() => BIRD.playSound(), 1600);
  later(giveSticker, 3600);
  later(startRound, 6600);
}
