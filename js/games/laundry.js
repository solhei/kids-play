// おせんたく：よごれた ふくを せんたくきに いれて、ボタンを ピッ。あらえたら ものほしに ほす
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { SUN } from '../assets/sun.js';
import { noise, playFit, playMiss, playPickUp, playSuccess, speak, tone } from '../core/audio.js';
import { isPointerOver, restartAnimation } from '../core/dom.js';
import { enableDragging } from '../core/drag.js';
import { floatSoapBubble, popConfettiAt } from '../core/effects.js';
import { randomBetween, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const CLOTHES_COUNT = 3;
const WASH_MILLISECONDS = 3600;

// 置き場所。範囲の幅・高さに対する割合（0〜1）。css/games/laundry.css の .washer などと合わせる
const PILE_PLACES = [0.42, 0.62, 0.82].map((y) => ({ x: 0.8, y }));
const WASHER_DOOR = { x: 0.32, y: 0.68 };
const LINE_Y = 0.22; // ものほしざおの高さ（.clothesline の top + ロープの位置）
const LINE_PLACES = [0.2, 0.5, 0.8];
const LINE_AREA_BOTTOM = 0.45; // ここより上で離したら、ほしたことにする

const CLOTH_COLORS = ['#ff6f86', '#2f8cff', '#22b66a', '#ffb21f', '#9a5cf6'];

// ---- 絵（ふくは 100 x 100） ----
// shape はふくの形。COLOR のところに色が入る

const CLOTHES = [
  {
    name: 'シャツ',
    shape: `<path d="M30 14 L42 10 Q50 20 58 10 L70 14 L92 32 L80 46 L72 40 L72 92 L28 92 L28 40 L20 46 L8 32Z" fill="COLOR"/>
      <path d="M42 10 Q50 20 58 10" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`,
  },
  {
    name: 'ズボン',
    shape: `<path d="M24 10 L76 10 L82 92 L58 92 L50 42 L42 92 L18 92Z" fill="COLOR"/>
      <rect x="24" y="10" width="52" height="8" fill="#fff" opacity=".35"/>`,
  },
  {
    name: 'タオル',
    shape: `<rect x="16" y="10" width="68" height="82" rx="4" fill="COLOR"/>
      <path d="M16 74 H84 M16 82 H84" stroke="#fff" stroke-width="4" opacity=".7"/>`,
  },
  {
    name: 'ワンピース',
    shape: `<path d="M38 10 L62 10 L64 30 L86 92 L14 92 L36 30Z" fill="COLOR"/>
      <g fill="#fff" opacity=".6"><circle cx="44" cy="58" r="4"/><circle cx="58" cy="70" r="4"/><circle cx="40" cy="80" r="4"/><circle cx="62" cy="46" r="3"/></g>`,
  },
  {
    name: 'くつした',
    shape: `<path d="M22 10 L40 10 L40 62 L52 74 Q56 86 44 88 L24 82 Q16 78 20 70 L22 66Z" fill="COLOR"/>
      <path d="M58 10 L76 10 L76 62 L88 74 Q92 86 80 88 L60 82 Q52 78 56 70 L58 66Z" fill="COLOR"/>
      <path d="M22 18 H40 M58 18 H76" stroke="#fff" stroke-width="4" opacity=".7"/>`,
  },
];

const MUD = `
  <g class="mud" fill="#7a4a1f" opacity=".85">
    <ellipse cx="40" cy="50" rx="11" ry="8"/><ellipse cx="62" cy="70" rx="9" ry="7"/>
    <circle cx="56" cy="40" r="5"/><circle cx="34" cy="76" r="6"/>
  </g>`;

const PIN = `
  <g class="pin"><rect x="44" y="0" width="12" height="22" rx="3" fill="#ffd21f" stroke="#c99a00" stroke-width="2"/></g>`;

const clothSvg = (cloth, color) =>
  `<svg viewBox="0 0 100 100">${cloth.shape.replaceAll('COLOR', color)}${MUD}${PIN}</svg>`;

const WASHER = `
  <svg viewBox="0 0 200 240">
    <rect x="6" y="6" width="188" height="228" rx="22" fill="#f4f7fb" stroke="#c4d2e4" stroke-width="5"/>
    <path d="M8 52 H192" stroke="#c4d2e4" stroke-width="4"/>
    <rect x="22" y="18" width="70" height="20" rx="6" fill="#2b3442"/>
    <circle class="washer-button" cx="160" cy="29" r="15" fill="#22b66a" stroke="#fff" stroke-width="4"/>
    <circle cx="100" cy="142" r="76" fill="#c4d2e4"/>
    <circle cx="100" cy="142" r="62" fill="#dff4ff"/>
    <circle class="washer-water" cx="100" cy="142" r="62" fill="#56b4f5"/>
    <g class="drum"></g>
    <path d="M60 110 Q76 92 98 88" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>
  </svg>`;

/** せんたくきの中で回る ふく */
const drumClothes = (colors) =>
  colors
    .map((color, index) => {
      const angle = (index * 2 * Math.PI) / colors.length;
      const x = 100 + Math.cos(angle) * 30;
      const y = 142 + Math.sin(angle) * 30;
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="24" ry="16" fill="${color}" transform="rotate(${index * 60} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    })
    .join('');

const CLOTHESLINE = `
  <svg viewBox="0 0 300 100" preserveAspectRatio="none">
    <path d="M6 100 V4 M294 100 V4" stroke="#8a5a3c" stroke-width="8" vector-effect="non-scaling-stroke"/>
    <path d="M6 10 Q150 22 294 10" fill="none" stroke="#56708a" stroke-width="4" vector-effect="non-scaling-stroke"/>
  </svg>`;

const placeStyle = ({ x, y }) => `left: ${x * 100}%; top: ${y * 100}%`;

let guideText;
let yard;
let washer;
let dragging;
let guide = '';

let phase = 'load'; // load → start → washing → hang → done
let clothColors = [];

export const laundry = {
  id: 'sentaku',
  title: 'おせんたく',
  color: '#4f9fd6',
  icon: `
    <svg viewBox="0 0 200 160">
      <path d="M10 22 Q100 34 190 22" fill="none" stroke="#fff" stroke-width="5"/>
      <g transform="translate(22 14) scale(.6)">${clothSvg(CLOTHES[0], '#ff6f86').replace(/<\/?svg[^>]*>/g, '').replace('class="pin"', '')}</g>
      <g transform="translate(118 14) scale(.6)">${clothSvg(CLOTHES[1], '#ffd21f').replace(/<\/?svg[^>]*>/g, '').replace('class="pin"', '')}</g>
      <g transform="translate(72 70) scale(.36)">${WASHER.replace(/<\/?svg[^>]*>/g, '')}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="yard">
        <div class="clothesline">${CLOTHESLINE}</div>
        <div class="sun">${SUN}</div>
        <div class="washer">${WASHER}</div>
        <div class="clothes"></div>
      </div>`;
    guideText = section.querySelector('.question-text');
    yard = section.querySelector('.yard');
    washer = section.querySelector('.washer');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    washer.addEventListener('pointerdown', startWashing);
    dragging = enableDragging(yard, {
      selector: '.cloth:not(.in):not(.hung)',
      onPickUp: playPickUp,
      onDrop: dropCloth,
    });
  },
  enter: startRound,
  leave() {
    dragging.cancel();
  },
};

function showGuide(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(voice);
}

// ---- 1. せんたくきに いれる ----

function startRound() {
  phase = 'load';
  const clothes = shuffle(CLOTHES).slice(0, CLOTHES_COUNT);
  clothColors = shuffle(CLOTH_COLORS).slice(0, CLOTHES_COUNT);

  yard.classList.remove('sunny');
  washer.className = 'washer';
  washer.querySelector('.drum').innerHTML = '';
  yard.querySelector('.clothes').innerHTML = clothes
    .map(
      (cloth, index) => `
        <div class="cloth dirty" data-index="${index}" data-name="${cloth.name}" style="${placeStyle(PILE_PLACES[index])}">
          ${clothSvg(cloth, clothColors[index])}
        </div>`,
    )
    .join('');
  guideText.textContent = 'せんたくきに いれよう';
  later(
    () =>
      showGuide('せんたくきに いれよう', 'ふくが どろんこ。 せんたくきに いれて あらおう'),
    300,
  );
}

function dropCloth(cloth, event, isTap) {
  if (phase === 'load') loadCloth(cloth, event, isTap);
  else if (phase === 'hang') hangCloth(cloth, event, isTap);
  else returnCloth(cloth);
}

function returnCloth(cloth) {
  const place = PILE_PLACES[cloth.dataset.index];
  cloth.style.left = `${place.x * 100}%`;
  cloth.style.top = `${place.y * 100}%`;
}

/** せんたくきまで動かしても、さわるだけでも、いれられる */
function loadCloth(cloth, event, isTap) {
  if (!isTap && !isPointerOver(washer, event)) {
    returnCloth(cloth);
    playMiss();
    return;
  }
  cloth.style.left = `${WASHER_DOOR.x * 100}%`;
  cloth.style.top = `${WASHER_DOOR.y * 100}%`;
  cloth.classList.add('in');
  playFit();

  const loaded = [...yard.querySelectorAll('.cloth.in')].map((element) => clothColors[element.dataset.index]);
  washer.querySelector('.drum').innerHTML = drumClothes(loaded);
  if (loaded.length < CLOTHES_COUNT) {
    speak(`${cloth.dataset.name}、 ぽいっ`);
    return;
  }
  phase = 'start';
  washer.classList.add('ready');
  later(() => showGuide('ボタンを ピッ', 'みどりの ボタンを ピッ と おしてね'), 500);
}

// ---- 2. あらう ----

function startWashing() {
  if (phase !== 'start') return;
  phase = 'washing';
  tone(1500, { duration: 0.12, type: 'square', volume: 0.1 }); // ピッ
  washer.classList.remove('ready');
  washer.classList.add('washing');
  showGuide('ぐるぐる じゃぶじゃぶ');

  const rect = washer.getBoundingClientRect();
  for (let time = 300; time < WASH_MILLISECONDS; time += 400) {
    later(() => {
      noise({ duration: 0.35, volume: 0.12, cutoff: 500 }); // ごうん
      for (let i = 0; i < 3; i++) {
        floatSoapBubble(
          randomBetween(rect.left + rect.width * 0.25, rect.right - rect.width * 0.25),
          randomBetween(rect.top + rect.height * 0.4, rect.bottom - rect.height * 0.15),
        );
      }
    }, time);
  }
  later(finishWashing, WASH_MILLISECONDS);
}

function finishWashing() {
  phase = 'hang';
  washer.classList.remove('washing');
  washer.querySelector('.drum').innerHTML = '';
  [0, 0.3, 0.6].forEach((delay) => tone(1300, { duration: 0.18, volume: 0.15, delay })); // ピーピーピー

  for (const cloth of yard.querySelectorAll('.cloth')) {
    cloth.classList.remove('in', 'dirty');
    returnCloth(cloth);
  }
  later(() => showGuide('ほそう', 'きれいに なったね！ ものほしに ほそう'), 900);
}

// ---- 3. ほす ----

/** ものほしまで動かしても、さわるだけでも、ほせる */
function hangCloth(cloth, event, isTap) {
  const rect = yard.getBoundingClientRect();
  const isOnLine = event.clientY < rect.top + rect.height * LINE_AREA_BOTTOM;
  if (!isTap && !isOnLine) {
    returnCloth(cloth);
    playMiss();
    return;
  }

  const hungCount = yard.querySelectorAll('.cloth.hung').length;
  cloth.style.left = `${LINE_PLACES[hungCount] * 100}%`;
  cloth.style.top = `${LINE_Y * 100}%`;
  cloth.classList.add('hung');
  tone(1400, { duration: 0.05, type: 'square', volume: 0.12 }); // パチン
  tone(900, { duration: 0.08, type: 'square', volume: 0.08, delay: 0.05 });

  if (hungCount + 1 < CLOTHES_COUNT) speak(`${cloth.dataset.name}、 パチン`);
  else later(finishRound, 600);
}

// ---- かわいた！ ----

function finishRound() {
  phase = 'done';
  yard.classList.add('sunny');
  restartAnimation(yard.querySelector('.sun'), 'bounce');
  popConfettiAt(yard.querySelector('.clothesline'), 30);
  playSuccess();
  showGuide('ふかふか！', 'おひさまで かわいたね。 ふかふか！');
  later(giveSticker, 3200);
  later(startRound, 5800);
}
