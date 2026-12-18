// おそうじ：そうじきで ゴミを すいとって、おもちゃを おもちゃばこに おかたづけする
import { ROUND_FACE_ANIMALS, animalSvg, findAnimal } from '../assets/animals.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playFit, playMiss, playPickUp, playSuccess, speak, tone } from '../core/audio.js';
import { isPointerOver, restartAnimation } from '../core/dom.js';
import { enableDragging } from '../core/drag.js';
import { popConfettiAt } from '../core/effects.js';
import { pickDifferent, randomBetween, shuffle } from '../core/random.js';
import { enableRubbing } from '../core/rub.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const DUST_COUNT = 7;
const VACUUM_SOUND_INTERVAL = 120; // ミリ秒

/** ゴミとおもちゃを置ける場所（床の上）。範囲の幅・高さに対する割合（0〜1） */
const FLOOR_PLACES = [0.6, 0.75, 0.9].flatMap((y) =>
  [0.12, 0.31, 0.5, 0.69, 0.88].map((x) => ({ x, y })),
);
const TOY_BOX_PLACE = { x: 0.2, y: 0.84 };
/** おもちゃばこの近くには、おもちゃを置かない */
const TOY_PLACES = FLOOR_PLACES.filter(({ x, y }) => !(x < 0.35 && y > 0.7));

// ---- 絵（100 x 100） ----

const DUST = `
  <svg viewBox="0 0 100 100">
    <path d="M18 66 Q10 48 26 42 Q30 26 48 32 Q62 20 72 36 Q90 36 86 56 Q94 72 76 76 Q66 90 50 80 Q32 90 26 78 Q12 78 18 66Z" fill="#b9b3a8" stroke="#8f887c" stroke-width="3"/>
    <g fill="#8f887c"><circle cx="40" cy="56" r="4"/><circle cx="60" cy="50" r="3"/><circle cx="56" cy="66" r="3.5"/></g>
    <circle cx="8" cy="88" r="4" fill="#c9a26b"/><circle cx="92" cy="90" r="3" fill="#c9a26b"/>
  </svg>`;

const VACUUM = `
  <svg viewBox="0 0 100 140">
    <path d="M44 120 L66 44" stroke="#8d99a6" stroke-width="7" stroke-linecap="round"/>
    <rect x="54" y="8" width="38" height="46" rx="14" fill="#ff6fae"/>
    <rect x="62" y="16" width="22" height="16" rx="6" fill="#ffd1e6"/>
    <path d="M86 12 Q98 -4 98 20" fill="none" stroke="#2b3442" stroke-width="5" stroke-linecap="round"/>
    <rect x="12" y="116" width="58" height="18" rx="9" fill="#2b3442"/>
    <rect x="16" y="130" width="50" height="6" rx="3" fill="#56708a"/>
  </svg>`;

const TOY_BOX = `
  <svg viewBox="0 0 120 100">
    <rect x="4" y="30" width="112" height="66" rx="10" fill="#ff9a1f" stroke="#c96a00" stroke-width="4"/>
    <path d="M4 30 L18 6 L102 6 L116 30Z" fill="#ffc46b" stroke="#c96a00" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="36" cy="62" r="9" fill="#ffd21f"/><path d="M60 54 L70 72 L50 72Z" fill="#22b66a"/><rect x="78" y="54" width="18" height="18" rx="3" fill="#2f8cff"/>
  </svg>`;

const TOYS = [
  {
    name: 'ボール',
    picture: `
      <circle cx="50" cy="52" r="42" fill="#ff4d4d"/>
      <path d="M50 10 Q30 52 50 94 Q70 52 50 10Z" fill="#fff"/>
      <path d="M50 10 Q40 52 50 94 Q60 52 50 10Z" fill="#2f8cff"/>
      <ellipse cx="32" cy="34" rx="7" ry="10" fill="#fff" opacity=".5" transform="rotate(30 32 34)"/>`,
  },
  {
    name: 'つみき',
    picture: `
      <rect x="8" y="52" width="40" height="40" rx="4" fill="#2f8cff"/>
      <rect x="52" y="52" width="40" height="40" rx="4" fill="#ffd21f"/>
      <path d="M28 50 L50 12 L72 50Z" fill="#22b66a" stroke-linejoin="round"/>`,
  },
  {
    name: 'くまさん',
    picture: `<g transform="translate(0 2) scale(.5)">${findAnimal('bear').face}</g>`,
  },
  {
    name: 'あひる',
    picture: `
      <path d="M10 60 Q10 90 50 90 Q90 90 90 62 Q74 70 62 58 Z" fill="#ffd21f"/>
      <circle cx="42" cy="36" r="22" fill="#ffd21f"/>
      <path d="M14 36 Q4 42 14 46 L26 42Z" fill="#ff8a1f"/>
      <circle cx="36" cy="30" r="4" fill="#2b1d0e"/>
      <path d="M50 66 Q62 58 72 68" fill="none" stroke="#e0b000" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    name: 'くるま',
    picture: `
      <path d="M8 66 L8 52 Q8 46 16 46 L26 46 L36 28 L66 28 L78 46 L86 46 Q94 46 94 54 L94 66Z" fill="#ff4d4d"/>
      <path d="M40 33 L50 33 L50 46 L32 46Z M56 33 L64 33 L72 46 L56 46Z" fill="#cfeeff"/>
      <circle cx="28" cy="70" r="12" fill="#2b2b33"/><circle cx="28" cy="70" r="5" fill="#c9c9d2"/>
      <circle cx="74" cy="70" r="12" fill="#2b2b33"/><circle cx="74" cy="70" r="5" fill="#c9c9d2"/>`,
  },
];

const WALL_DECORATION = `
  <svg class="room-window" viewBox="0 0 200 120">
    <rect x="40" y="8" width="120" height="90" rx="8" fill="#bfe8ff" stroke="#fff" stroke-width="8"/>
    <path d="M100 8 V98 M40 53 H160" stroke="#fff" stroke-width="6"/>
    <circle cx="136" cy="30" r="10" fill="#ffe15a"/>
    <path d="M30 4 Q46 50 34 104 L18 104 Q24 50 18 4Z M170 4 Q154 50 166 104 L182 104 Q176 50 182 4Z" fill="#ff8fb3"/>
  </svg>`;

const placeStyle = ({ x, y }) => `left: ${x * 100}%; top: ${y * 100}%`;
const jitter = ({ x, y }) => ({ x: x + randomBetween(-0.04, 0.04), y: y + randomBetween(-0.03, 0.03) });

let guideText;
let room;
let vacuum;
let visitorElement;
let rubbing;
let dragging;
let guide = '';

let phase = 'vacuum'; // vacuum → tidy → done
let visitor = null;
let lastSoundTime = 0;

export const cleaning = {
  id: 'souji',
  title: 'おそうじ',
  color: '#e0708f',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(70 10) scale(.95)">${VACUUM.replace(/<\/?svg[^>]*>/g, '')}</g>
      <g transform="translate(14 96) scale(.5)">${DUST.replace(/<\/?svg[^>]*>/g, '')}</g>
      <g fill="#fff"><path d="M30 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/><path d="M170 100 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z"/></g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="room">
        ${WALL_DECORATION}
        <div class="room-items"></div>
        <div class="room-visitor" hidden></div>
        <div class="vacuum">${VACUUM}</div>
      </div>`;
    guideText = section.querySelector('.question-text');
    room = section.querySelector('.room');
    vacuum = section.querySelector('.vacuum');
    visitorElement = section.querySelector('.room-visitor');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    rubbing = enableRubbing(room, {
      selector: '.dust',
      rubsNeeded: 1,
      margin: 0.3,
      cursor: vacuum,
      onStroke: vacuumSound,
      onDone: suckUpDust,
    });
    dragging = enableDragging(room, {
      selector: '.toy:not(.put)',
      onPickUp: playPickUp,
      onDrop: dropToy,
    });
  },
  enter: startVacuum,
  leave() {
    rubbing.setEnabled(false);
    dragging.cancel();
  },
};

function showGuide(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(voice);
}

// ---- 1. そうじき ----

function startVacuum() {
  phase = 'vacuum';
  room.classList.remove('clean');
  visitorElement.hidden = true;
  vacuum.hidden = false;
  vacuum.style.left = '84%';
  vacuum.style.top = '80%';

  const dustPlaces = shuffle(FLOOR_PLACES).slice(0, DUST_COUNT).map(jitter);
  room.querySelector('.room-items').innerHTML = dustPlaces
    .map((place) => `<div class="dust" style="${placeStyle(place)}">${DUST}</div>`)
    .join('');
  rubbing.setEnabled(true);
  guideText.textContent = 'ゴミを すいとろう';
  later(() => showGuide('ゴミを すいとろう', 'おへやが よごれてる。 そうじきで ゴミを すいとろう'), 300);
}

function vacuumSound() {
  if (phase !== 'vacuum') return;
  const now = performance.now();
  if (now - lastSoundTime < VACUUM_SOUND_INTERVAL) return;
  lastSoundTime = now;
  noise({ duration: 0.16, volume: 0.09, cutoff: 1400 }); // ぶおー
}

function suckUpDust() {
  tone(300, { duration: 0.2, type: 'triangle', volume: 0.15, slide: 3 }); // しゅぽっ
  const remaining = room.querySelectorAll('.dust:not(.rubbed)').length;
  if (remaining === 0) later(startTidy, 700);
  else if (remaining === 2) speak('あと すこし！');
}

// ---- 2. おかたづけ ----

function startTidy() {
  phase = 'tidy';
  rubbing.setEnabled(false);
  vacuum.hidden = true;
  playSuccess();

  const toyPlaces = shuffle(TOY_PLACES).slice(0, TOYS.length).map(jitter);
  room.querySelector('.room-items').innerHTML = `
    <div class="toy-box" style="${placeStyle(TOY_BOX_PLACE)}">${TOY_BOX}</div>
    ${shuffle(TOYS)
      .map(
        (toy, index) => `
          <div class="toy" data-name="${toy.name}" data-x="${toyPlaces[index].x}" data-y="${toyPlaces[index].y}"
            style="${placeStyle(toyPlaces[index])}"><svg viewBox="0 0 100 100">${toy.picture}</svg></div>`,
      )
      .join('')}`;
  showGuide('おかたづけ しよう', 'ぴかぴか！ つぎは おもちゃを おもちゃばこに おかたづけ しよう');
}

/** おもちゃばこまで動かしても、さわるだけでも、かたづけられる */
function dropToy(toy, event, isTap) {
  if (phase !== 'tidy') return;
  const box = room.querySelector('.toy-box');
  if (!isTap && !isPointerOver(box, event)) {
    toy.style.left = `${toy.dataset.x * 100}%`;
    toy.style.top = `${toy.dataset.y * 100}%`;
    playMiss();
    return;
  }

  toy.style.left = `${TOY_BOX_PLACE.x * 100}%`;
  toy.style.top = `${(TOY_BOX_PLACE.y - 0.04) * 100}%`;
  toy.classList.add('put');
  playFit();
  restartAnimation(box, 'bounce');

  if (room.querySelector('.toy:not(.put)')) speak(`${toy.dataset.name}、 ないない`);
  else later(finishRound, 600);
}

// ---- きれいになった！ ----

function finishRound() {
  phase = 'done';
  visitor = pickDifferent(ROUND_FACE_ANIMALS, visitor);
  visitorElement.innerHTML = animalSvg(visitor);
  visitorElement.hidden = false;
  room.classList.add('clean');
  restartAnimation(visitorElement, 'bounce');
  popConfettiAt(room, 30);
  playSuccess();
  guideText.textContent = 'ぴかぴか！';
  later(() => visitor.playSound(), 400);
  later(() => speak(`わあ、 ぴかぴか！ おそうじ ありがとう！`), 700);
  later(giveSticker, 3400);
  later(startVacuum, 6000);
}
