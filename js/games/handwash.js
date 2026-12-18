// てあらい：おみず → せっけん → ごしごし（てのひら・てのこう）→ ながす → ふく
// ごしごし こするたびに「きらきらぼし」が1音ずつ鳴るので、こすると歌になる
import { placedGerm } from '../assets/germ.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playSuccess, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { floatSoapBubble, popConfettiAt } from '../core/effects.js';
import { enableRubbing } from '../core/rub.js';
import { createSequence } from '../core/sequence.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const RUBS_PER_GERM = 4;
const NOTE_INTERVAL = 220; // こすって鳴らす音の、いちばん短い間かく（ミリ秒）

// きらきらぼし（ドレミファソラシド の番号）
const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
// prettier-ignore
const MELODY = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0, 4, 4, 3, 3, 2, 2, 1, 4, 4, 3, 3, 2, 2, 1];

// ---- 絵（手は 300 x 300） ----

const SKIN = '#ffd9b8';
const FINGERS = [
  [86, 56, 118],
  [120, 36, 132],
  [154, 46, 124],
  [188, 74, 100],
]; // [x, y, 長さ]

const handShape = (isBack) => `
  <rect x="70" y="146" width="32" height="104" rx="16" fill="${SKIN}" transform="rotate(-40 86 240)"/>
  ${FINGERS.map(([x, y, length]) => `<rect x="${x}" y="${y}" width="30" height="${length}" rx="15" fill="${SKIN}"/>`).join('')}
  <rect x="82" y="128" width="140" height="146" rx="54" fill="${SKIN}"/>
  ${
    isBack
      ? FINGERS.map(([x, y]) => `<rect x="${x + 6}" y="${y + 6}" width="18" height="20" rx="8" fill="#fff0f2" stroke="#f2b8c0" stroke-width="2"/>`).join('')
      : '<path d="M112 196 Q150 214 190 190 M118 230 Q150 244 182 228" fill="none" stroke="#f0b48c" stroke-width="3" stroke-linecap="round"/>'
  }`;

const PALM_GERMS = [
  [128, 208],
  [184, 186],
  [101, 92],
  [168, 118],
];
const BACK_GERMS = [
  [101, 66],
  [135, 46],
  [203, 84],
  [150, 214],
];

const foam = `
  <g class="foam" fill="#fff" stroke="#dbe8f5" stroke-width="2">
    ${[
      [110, 180, 16],
      [140, 160, 20],
      [176, 200, 18],
      [150, 236, 16],
      [196, 160, 12],
      [102, 120, 12],
      [136, 90, 13],
    ]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)
      .join('')}
  </g>`;

const drops = `
  <g class="drops" fill="#56b4f5">
    ${[
      [96, 150],
      [190, 230],
      [214, 140],
      [130, 70],
    ]
      .map(([x, y]) => `<path d="M${x} ${y} q-6 10 0 13 q6 -3 0 -13Z"/>`)
      .join('')}
  </g>`;

const handSvg = (isBack, germs) => `
  <svg viewBox="0 0 300 300">
    <g class="hand-shape">${handShape(isBack)}</g>
    ${drops}
    ${foam}
    ${germs.map(([x, y]) => placedGerm(x, y, 1.15)).join('')}
    <g class="shine" fill="#fff8b0">
      <path d="M220 60 l6 16 16 6 -16 6 -6 16 -6 -16 -16 -6 16 -6Z"/>
      <path d="M70 110 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/>
    </g>
  </svg>`;

const FAUCET = `
  <svg viewBox="0 0 100 100">
    <rect x="6" y="20" width="22" height="30" rx="4" fill="#8d99a6"/>
    <path d="M24 30 H70 Q86 30 86 46 V56" fill="none" stroke="#a9b4c0" stroke-width="14" stroke-linecap="round"/>
    <rect x="34" y="10" width="26" height="10" rx="5" fill="#2f8cff"/>
    <path class="faucet-water" d="M86 62 V100" stroke="#56b4f5" stroke-width="10" stroke-linecap="round"/>
  </svg>`;

const SOAP = `
  <svg viewBox="0 0 100 100">
    <path d="M44 8 H70 V16 H58 V28" fill="none" stroke="#ff6fae" stroke-width="8" stroke-linejoin="round"/>
    <rect x="46" y="26" width="24" height="12" fill="#ff6fae"/>
    <rect x="30" y="38" width="56" height="58" rx="14" fill="#ffd1e6" stroke="#ff6fae" stroke-width="4"/>
    <circle cx="48" cy="62" r="6" fill="#fff"/><circle cx="64" cy="74" r="8" fill="#fff"/>
  </svg>`;

const TOWEL = `
  <svg viewBox="0 0 100 100">
    <rect x="8" y="10" width="84" height="10" rx="5" fill="#8d99a6"/>
    <path d="M18 16 H82 V90 Q50 96 18 90Z" fill="#7fd3a5"/>
    <path d="M18 76 H82 M18 82 H82" stroke="#fff" stroke-width="4" opacity=".8"/>
  </svg>`;

let guideText;
let sink;
let handElement;
let sequence;
let rubbing;
let guide = '';

let phase = 'start'; // start → palm → back → finish
let noteIndex = 0;
let lastNoteTime = 0;

export const handwash = {
  id: 'tearai',
  title: 'てあらい',
  color: '#2bb8e0',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(36 0) scale(.54)">${handShape(false)}</g>
      <g fill="#fff"><circle cx="70" cy="110" r="14"/><circle cx="104" cy="96" r="18"/><circle cx="132" cy="116" r="12"/><circle cx="150" cy="40" r="8"/></g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="wash-sink">
        <div class="faucet">${FAUCET}</div>
        <div class="soap">${SOAP}</div>
        <div class="towel">${TOWEL}</div>
        <div class="hand"></div>
      </div>`;
    guideText = section.querySelector('.question-text');
    sink = section.querySelector('.wash-sink');
    handElement = section.querySelector('.hand');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    sequence = createSequence(sink, { say, onFinish: () => (phase === 'start' ? startScrub() : finishRound()) });
    rubbing = enableRubbing(handElement, {
      selector: '.germ',
      rubsNeeded: RUBS_PER_GERM,
      margin: 0.6,
      onStroke: scrubSound,
      onRub: (germ) => restartAnimation(germ, 'hit'),
      onDone: removeGerm,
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

const setHand = (isBack, germs, states = '') => {
  handElement.innerHTML = handSvg(isBack, germs);
  handElement.className = `hand ${states}`;
};

// ---- おみず と せっけん ----

function startRound() {
  phase = 'start';
  noteIndex = 0;
  rubbing.setEnabled(false);
  sink.classList.remove('water-on');
  setHand(false, PALM_GERMS);
  sequence.start([
    {
      target: '.faucet',
      guide: 'おみずを だそう',
      voice: 'てに ばいきんが いっぱい。 じゃぐちを さわって、 おみずを だそう',
      action() {
        sink.classList.add('water-on');
        noise({ duration: 1.2, volume: 0.12, cutoff: 3000 });
        later(() => {
          handElement.classList.add('wet');
          sink.classList.remove('water-on');
        }, 1100);
        return 1500;
      },
    },
    {
      target: '.soap',
      guide: 'せっけんを つけよう',
      action() {
        tone(700, { duration: 0.15, volume: 0.15, slide: 0.6 });
        tone(500, { duration: 0.15, volume: 0.15, slide: 0.6, delay: 0.18 }); // ぷしゅっ
        handElement.classList.add('soapy');
        return 900;
      },
    },
  ]);
}

// ---- ごしごし ----

function startScrub() {
  phase = 'palm';
  rubbing.setEnabled(true);
  say('ごしごし あらおう', 'てのひらを ごしごし。 ばいきんを やっつけよう');
}

function scrubSound(event) {
  const now = performance.now();
  if (now - lastNoteTime < NOTE_INTERVAL) return;
  lastNoteTime = now;
  tone(SCALE[MELODY[noteIndex % MELODY.length]], { duration: 0.3, type: 'triangle', volume: 0.18 });
  noteIndex++;
  floatSoapBubble(event.clientX, event.clientY);
}

function removeGerm() {
  noise({ duration: 0.15, volume: 0.12, cutoff: 4000 });
  if (handElement.querySelector('.germ:not(.rubbed)')) return;

  if (phase === 'palm') {
    phase = 'back';
    rubbing.setEnabled(false);
    later(() => {
      setHand(true, BACK_GERMS, 'wet soapy');
      restartAnimation(handElement, 'flip');
      rubbing.setEnabled(true);
      say('てのこうも', 'くるっと ひっくりかえして、 てのこうと つめも ごしごし');
    }, 600);
    return;
  }

  phase = 'finish';
  rubbing.setEnabled(false);
  sequence.start([
    {
      target: '.faucet',
      guide: 'おみずで ながそう',
      action() {
        sink.classList.add('water-on');
        noise({ duration: 1.4, volume: 0.12, cutoff: 3000 });
        later(() => {
          handElement.className = 'hand wet';
          sink.classList.remove('water-on');
        }, 1200);
        return 1600;
      },
    },
    {
      target: '.towel',
      guide: 'タオルで ふこう',
      action() {
        noise({ duration: 0.5, volume: 0.08, cutoff: 1200 });
        handElement.className = 'hand clean';
        return 700;
      },
    },
  ]);
}

function finishRound() {
  restartAnimation(handElement, 'bounce');
  popConfettiAt(handElement, 30);
  playSuccess();
  say('ぴかぴか！', 'ぴかぴかに なったね！ ばいきん ばいばい！');
  later(giveSticker, 3000);
  later(startRound, 5600);
}
