// おきがえ：きょうの おてんき（はれ・あめ・ゆき）に あう ふくを えらんで、どうぶつに きせる
import { ROUND_FACE_ANIMALS, findAnimal } from '../assets/animals.js';
import { figure } from '../assets/bodies.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { SUN } from '../assets/sun.js';
import { playFit, playMiss, playPickUp, playSuccess, playWrong, speak } from '../core/audio.js';
import { isPointerOver, restartAnimation } from '../core/dom.js';
import { enableDragging } from '../core/drag.js';
import { popConfettiAt } from '../core/effects.js';
import { pickDifferent, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const WARDROBE_SIZE = 6;

// ---- ふく ----
// wear は からだの絵（200 x 320）の座標で描く。layer が hat なら顔の上に重ねる
// box は、たんすに出すときに 絵のどこを切りとるか（viewBox）

const CLOTHES = {
  tshirt: {
    name: 'Tシャツ',
    box: '24 160 152 110',
    wear: `
      <path d="M64 182 L32 212 L46 228 L66 210Z M136 182 L168 212 L154 228 L134 210Z" fill="#ff6f86"/>
      <path d="M62 172 Q48 236 56 262 H144 Q152 236 138 172 Q100 188 62 172Z" fill="#ff6f86"/>
      <circle cx="100" cy="222" r="14" fill="#fff" opacity=".8"/>`,
  },
  sandals: {
    name: 'サンダル',
    box: '40 276 120 44',
    wear: `
      <g fill="none" stroke="#ff9a1f" stroke-width="6" stroke-linecap="round">
        <path d="M62 300 Q78 286 94 300"/><path d="M106 300 Q122 286 138 300"/>
      </g>
      <rect x="54" y="306" width="48" height="8" rx="4" fill="#ff9a1f"/>
      <rect x="98" y="306" width="48" height="8" rx="4" fill="#ff9a1f"/>`,
  },
  strawHat: {
    name: 'むぎわらぼうし',
    box: '8 4 184 76',
    layer: 'hat',
    wear: `
      <ellipse cx="100" cy="60" rx="86" ry="16" fill="#f2d48a" stroke="#c9a24a" stroke-width="3"/>
      <path d="M56 60 Q58 14 100 14 Q142 14 144 60Z" fill="#f2d48a" stroke="#c9a24a" stroke-width="3"/>
      <rect x="57" y="44" width="86" height="10" fill="#ff5a4e"/>`,
  },
  raincoat: {
    name: 'レインコート',
    box: '20 156 160 144',
    wear: `
      <path d="M64 182 L30 222 L46 238 L68 214Z M136 182 L170 222 L154 238 L132 214Z" fill="#ffd21f"/>
      <path d="M60 166 Q38 272 48 294 H152 Q162 272 140 166 Q100 184 60 166Z" fill="#ffd21f"/>
      <path d="M100 182 V292" stroke="#e0b000" stroke-width="3"/>
      <g fill="#e0b000"><circle cx="108" cy="206" r="4"/><circle cx="108" cy="236" r="4"/><circle cx="108" cy="266" r="4"/></g>`,
  },
  boots: {
    name: 'ながぐつ',
    box: '40 266 120 52',
    wear: `
      <path d="M56 270 H98 V314 H48 Q46 296 56 270Z" fill="#22b66a"/>
      <path d="M102 270 H144 Q154 296 152 314 H102Z" fill="#22b66a"/>
      <path d="M56 278 H98 M102 278 H144" stroke="#fff" stroke-width="4" opacity=".6"/>`,
  },
  umbrella: {
    name: 'かさ',
    box: '44 -56 212 300',
    layer: 'hat',
    wear: `
      <path d="M160 30 V232 Q160 246 148 246 Q138 246 138 236" fill="none" stroke="#8a5a3c" stroke-width="6" stroke-linecap="round"/>
      <path d="M64 34 Q160 -64 256 34 Q232 20 208 34 Q184 20 160 34 Q136 20 112 34 Q88 20 64 34Z" fill="#2f8cff"/>
      <path d="M160 -24 Q140 6 136 28 M160 -24 Q180 6 184 28" stroke="#1f6fd6" stroke-width="3" fill="none"/>`,
  },
  sweater: {
    name: 'セーター',
    box: '20 158 160 112',
    wear: `
      <path d="M64 180 L28 228 L44 244 L68 214Z M136 180 L172 228 L156 244 L132 214Z" fill="#c2185b"/>
      <path d="M60 170 Q46 236 54 264 H146 Q154 236 140 170 Q100 186 60 170Z" fill="#c2185b"/>
      <path d="M56 228 H144 M54 246 H146" stroke="#fff" stroke-width="6" opacity=".7"/>`,
  },
  scarf: {
    name: 'マフラー',
    box: '40 150 120 90',
    layer: 'hat',
    wear: `
      <path d="M56 166 Q100 192 144 166 L146 186 Q100 210 54 186Z" fill="#22b66a"/>
      <rect x="116" y="182" width="20" height="50" rx="5" fill="#22b66a"/>
      <path d="M116 222 H136" stroke="#fff" stroke-width="4"/>`,
  },
  knitHat: {
    name: 'ニットぼう',
    box: '36 -14 128 96',
    layer: 'hat',
    wear: `
      <path d="M50 72 Q50 8 100 8 Q150 8 150 72Z" fill="#ff5a4e"/>
      <path d="M70 20 V68 M100 10 V68 M130 20 V68" stroke="#e03b30" stroke-width="4"/>
      <rect x="44" y="60" width="112" height="20" rx="9" fill="#fff"/>
      <circle cx="100" cy="4" r="13" fill="#fff"/>`,
  },
};

const WEATHERS = [
  {
    id: 'sunny',
    name: 'はれ',
    voice: 'きょうは はれ。 おひさまが ぽかぽか、 あついよ',
    clothes: ['tshirt', 'sandals', 'strawHat'],
    picture: SUN,
  },
  {
    id: 'rainy',
    name: 'あめ',
    voice: 'きょうは あめ。 ざあざあ ふってるよ',
    clothes: ['raincoat', 'boots', 'umbrella'],
    picture: `
      <svg viewBox="0 0 100 100">
        <path d="M22 56 Q8 56 10 42 Q12 30 26 32 Q30 14 50 16 Q66 16 70 30 Q90 28 90 44 Q90 56 76 56Z" fill="#8d99a6"/>
        <g stroke="#2f8cff" stroke-width="5" stroke-linecap="round"><path d="M30 66 L26 78"/><path d="M50 66 L46 82"/><path d="M70 66 L66 78"/></g>
      </svg>`,
  },
  {
    id: 'snowy',
    name: 'ゆき',
    voice: 'きょうは ゆき。 さむい さむい',
    clothes: ['sweater', 'scarf', 'knitHat'],
    picture: `
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="68" r="24" fill="#fff" stroke="#c4d2e4" stroke-width="3"/>
        <circle cx="50" cy="34" r="17" fill="#fff" stroke="#c4d2e4" stroke-width="3"/>
        <circle cx="44" cy="31" r="2.5" fill="#2b3442"/><circle cx="56" cy="31" r="2.5" fill="#2b3442"/>
        <path d="M50 36 L60 39 L50 41Z" fill="#ff8a1f"/>
        <g fill="#bfe6ff"><circle cx="14" cy="20" r="4"/><circle cx="86" cy="14" r="5"/><circle cx="84" cy="52" r="3"/><circle cx="16" cy="60" r="3"/></g>
      </svg>`,
  },
];

const clothesSvg = (id) => `<svg viewBox="${CLOTHES[id].box}">${CLOTHES[id].wear}</svg>`;

let guideText;
let room;
let figureElement;
let weatherElement;
let dragging;
let guide = '';

let weather = null;
let animal = null;
let worn = [];
let wardrobe = []; // たんすに出す ふくの id
let isDone = false;

export const dressup = {
  id: 'kigae',
  title: 'おきがえ',
  color: '#ff8a65',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(46 -2) scale(.5)">${figure(findAnimal('cat'), {
        clothes: CLOTHES.raincoat.wear + CLOTHES.boots.wear,
        hat: CLOTHES.umbrella.wear,
      })}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="dress-room">
        <div class="weather-card"></div>
        <div class="dress-figure"></div>
        <div class="wardrobe"></div>
        <div class="dress-items"></div>
      </div>`;
    guideText = section.querySelector('.question-text');
    room = section.querySelector('.dress-room');
    figureElement = section.querySelector('.dress-figure');
    weatherElement = section.querySelector('.weather-card');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    new ResizeObserver(layoutItems).observe(room);
    dragging = enableDragging(room, {
      selector: '.dress-item:not(.worn)',
      onPickUp: playPickUp,
      onDrop: dropItem,
    });
  },
  enter: startRound,
  leave() {
    dragging.cancel();
  },
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

function startRound() {
  weather = pickDifferent(WEATHERS, weather);
  animal = pickDifferent(ROUND_FACE_ANIMALS, animal);
  worn = [];
  isDone = false;
  const others = Object.keys(CLOTHES).filter((id) => !weather.clothes.includes(id));
  wardrobe = shuffle([...weather.clothes, ...shuffle(others).slice(0, WARDROBE_SIZE - weather.clothes.length)]);

  room.dataset.weather = weather.id;
  weatherElement.innerHTML = `${weather.picture}<span>${weather.name}</span>`;
  drawFigure();
  room.querySelector('.dress-items').innerHTML = wardrobe
    .map((id, index) => `<div class="dress-item" data-id="${id}" data-index="${index}" aria-label="${CLOTHES[id].name}">${clothesSvg(id)}</div>`)
    .join('');
  layoutItems();
  later(() => say(`${weather.name}の ふくは どれ？`, `${weather.voice}。 ${animal.name}さんに なにを きせる？`), 300);
}

function drawFigure() {
  const layer = (name) =>
    worn
      .filter((id) => (CLOTHES[id].layer ?? 'clothes') === name)
      .map((id) => CLOTHES[id].wear)
      .join('');
  figureElement.innerHTML = `<svg viewBox="0 -60 260 390">${figure(animal, { clothes: layer('clothes'), hat: layer('hat') })}</svg>`;
}

// ---- たんす ----

const isWide = () => room.clientWidth > room.clientHeight;

/** ふくの置き場所。範囲の幅・高さに対する割合（0〜1）。css の .wardrobe と合わせる */
function itemPlace(index) {
  if (isWide()) return { x: [0.66, 0.88][index % 2], y: [0.2, 0.5, 0.8][Math.floor(index / 2)] };
  return { x: [0.18, 0.5, 0.82][index % 3], y: [0.7, 0.88][Math.floor(index / 3)] };
}

function layoutItems() {
  room.classList.toggle('wide', isWide());
  room.querySelectorAll('.dress-item:not(.worn)').forEach(returnItem);
}

function returnItem(item) {
  const { x, y } = itemPlace(Number(item.dataset.index));
  item.style.left = `${x * 100}%`;
  item.style.top = `${y * 100}%`;
}

/** どうぶつまで うごかしても、さわるだけでも きせられる */
function dropItem(item, event, isTap) {
  if (isDone || (!isTap && !isPointerOver(figureElement, event))) {
    returnItem(item);
    if (!isTap) playMiss();
    return;
  }
  const { id } = item.dataset;
  if (!weather.clothes.includes(id)) {
    returnItem(item);
    playWrong();
    restartAnimation(item.querySelector('svg'), 'wrong');
    speak(`${CLOTHES[id].name}？ ${weather.name}の ひには ちがうかな`);
    return;
  }

  worn.push(id);
  item.classList.add('worn');
  drawFigure();
  restartAnimation(figureElement, 'bounce');
  playFit();
  if (worn.length < weather.clothes.length) speak(`${CLOTHES[id].name}、 ぴったり！`);
  else finishRound();
}

function finishRound() {
  isDone = true;
  later(() => {
    popConfettiAt(figureElement, 30);
    playSuccess();
    animal.playSound();
    say('いってきます！', `${CLOTHES[weather.clothes.at(-1)].name}、 ぴったり！ じゅんび できたね。 いってきます！`);
  }, 400);
  later(giveSticker, 3400);
  later(startRound, 6000);
}
