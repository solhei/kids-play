// いないいないばあ：タップすると「ばあ！」とどうぶつが顔を出す
import { ROUND_FACE_ANIMALS, findAnimal } from '../assets/animals.js';
import { speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt } from '../core/effects.js';
import { pickDifferent } from '../core/random.js';
import { later } from '../core/timers.js';

const BACKGROUNDS = ['#ffd0e0', '#cdeeff', '#fff0a8', '#d8f5c8', '#e6dcff', '#ffe0c2'];
const MIN_TAP_INTERVAL = 450; // 連打しても動きが見えるように、少し間をあける（ミリ秒）
const HANDS_CLOSE_TIME = 380; // 手で顔がかくれるまでの時間（ミリ秒）

const handSvg = (x) => `
  ${[-20, 0, 20]
    .map(
      (offset) =>
        `<ellipse cx="${x + offset}" cy="74" rx="10" ry="12" fill="#ffd9b0" stroke="#d9a26b" stroke-width="4"/>`,
    )
    .join('')}
  <ellipse cx="${x}" cy="102" rx="36" ry="32" fill="#ffd9b0" stroke="#d9a26b" stroke-width="4"/>
  <ellipse cx="${x}" cy="108" rx="16" ry="12" fill="#ffb3a7"/>`;

const HANDS = `
  <g class="paw paw-left">${handSvg(68)}</g>
  <g class="paw paw-right">${handSvg(132)}</g>`;

let screen;
let picture;
let face;
let text;

let animal = null;
let isOpen = false;
let lastTapTime = 0;
let backgroundIndex = 0;

export const peekaboo = {
  id: 'peek',
  title: 'いないいないばあ',
  titleHtml: 'いないいない<wbr>ばあ',
  color: 'var(--pink)',
  icon: `<svg class="peek-icon" viewBox="0 0 200 200">${findAnimal('bear').face}${HANDS}</svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <svg class="peek-animal" viewBox="0 0 200 200"><g class="peek-face"></g>${HANDS}</svg>
      <div class="peek-text"></div>
      <p class="hint">どこでも タップしてね</p>`;
    screen = section;
    picture = section.querySelector('.peek-animal');
    face = section.querySelector('.peek-face');
    text = section.querySelector('.peek-text');

    section.addEventListener('pointerdown', () => {
      const now = Date.now();
      if (now - lastTapTime < MIN_TAP_INTERVAL) return;
      lastTapTime = now;
      if (isOpen) hide(HANDS_CLOSE_TIME);
      else show();
    });
  },
  enter() {
    lastTapTime = 0;
    hide(0);
  },
};

/** いないいない… 手で顔がかくれてから、次のどうぶつに入れかえる */
function hide(changeDelay) {
  isOpen = false;
  animal = pickDifferent(ROUND_FACE_ANIMALS, animal);
  screen.classList.remove('open');
  text.textContent = 'いないいない…';
  speak('いないいない');
  tone(500, { duration: 0.3, volume: 0.12, slide: 0.7 });

  later(() => {
    face.innerHTML = animal.face;
    backgroundIndex = (backgroundIndex + 1) % BACKGROUNDS.length;
    screen.style.background = BACKGROUNDS[backgroundIndex];
  }, changeDelay);
}

/** ばあ！ */
function show() {
  isOpen = true;
  screen.classList.add('open');
  text.textContent = 'ばあ！';
  tone(400, { duration: 0.25, volume: 0.2, slide: 2.2 });
  later(() => speak(`ばあ！ ${animal.name}`), 150);
  later(() => animal.playSound(), 250);
  restartAnimation(picture, 'bounce');
  popConfettiAt(picture, 18);
}
