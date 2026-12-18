// トイレ：もじもじしている どうぶつを トイレに つれていく。
// ズボンを おろす → すわる → でた！ → ながす → ズボンを はく → てを あらう
import { ROUND_FACE_ANIMALS, findAnimal } from '../assets/animals.js';
import { figure, pants, shirt } from '../assets/bodies.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playSuccess, playTap, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { floatSoapBubble, popConfettiAt } from '../core/effects.js';
import { pick, pickDifferent, randomBetween } from '../core/random.js';
import { createSequence } from '../core/sequence.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const SHIRT_COLORS = ['#2f8cff', '#ff6f86', '#22b66a', '#ffb21f', '#9a5cf6'];
const PANTS_COLORS = ['#2b3442', '#56708a', '#b5733a', '#4f5bd5'];

// ---- 絵（400 x 320 の へや。どうぶつは からだ つきの絵を 0.62 倍にして置く） ----
// どうぶつの位置は css/games/toilet.css の .kid の transform で決める

const TOILET_BACK = `
  <g class="toilet">
    <rect x="290" y="106" width="84" height="74" rx="10" fill="#fff" stroke="#c9d1da" stroke-width="4"/>
    <ellipse cx="300" cy="205" rx="64" ry="17" fill="#fff" stroke="#c9d1da" stroke-width="4"/>
    <ellipse cx="300" cy="206" rx="44" ry="10" fill="#bfe8ff"/>
    <path class="swirl" d="M276 206 Q300 196 322 206 Q300 214 286 206" fill="none" stroke="#2f8cff" stroke-width="3"/>
  </g>
  <g class="flush-lever">
    <rect x="340" y="104" width="56" height="40" fill="#0000"/>
    <rect x="346" y="118" width="34" height="10" rx="5" fill="#8d99a6"/>
  </g>`;

const TOILET_FRONT = `
  <g class="toilet">
    <path d="M236 205 Q242 262 276 272 L270 304 H330 L324 272 Q358 262 364 205Z" fill="#fff" stroke="#c9d1da" stroke-width="4" stroke-linejoin="round"/>
  </g>`;

const SINK = `
  <g class="toilet-sink">
    <rect x="52" y="186" width="26" height="118" fill="#e8eef5"/>
    <path d="M14 166 H116 Q116 196 65 198 Q14 196 14 166Z" fill="#fff" stroke="#c9d1da" stroke-width="4"/>
    <path d="M60 166 V146 Q60 138 70 138 H84" fill="none" stroke="#8d99a6" stroke-width="8" stroke-linecap="round"/>
    <path class="sink-water" d="M84 142 V168" stroke="#56b4f5" stroke-width="6" stroke-linecap="round"/>
  </g>`;

const sceneSvg = (animal) => `
  <svg class="toilet-scene" viewBox="0 0 400 320" preserveAspectRatio="xMidYMax meet">
    <rect x="0" y="292" width="400" height="28" fill="#d9c3a0"/>
    <rect x="160" y="40" width="70" height="56" rx="6" fill="#bfe8ff" stroke="#fff" stroke-width="6"/>
    ${SINK}
    ${TOILET_BACK}
    <g class="kid"><g class="kid-body"><g transform="scale(.62)">
      ${figure(animal, {
        clothes: `<g class="kid-pants">${pants(pick(PANTS_COLORS))}</g>${shirt(pick(SHIRT_COLORS))}`,
      })}
    </g></g></g>
    ${TOILET_FRONT}
  </svg>`;

let guideText;
let room;
let sequence;
let guide = '';
let kid = null;

export const toilet = {
  id: 'toilet',
  title: 'トイレ',
  color: '#5aa9d6',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(-100 -67) scale(.72)">${TOILET_BACK.replace('class="swirl"', 'opacity="0"')}${TOILET_FRONT}</g>
      <g transform="translate(6 40) scale(.46)">${findAnimal('rabbit').face}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="toilet-room"></div>`;
    guideText = section.querySelector('.question-text');
    room = section.querySelector('.toilet-room');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    sequence = createSequence(room, { say, onFinish: finishRound });
  },
  enter: startRound,
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

/** シーンの状態を class で切りかえる（css が どうぶつを うごかす） */
const setState = (...states) => room.querySelector('.toilet-scene').setAttribute('class', `toilet-scene ${states.join(' ')}`);

function startRound() {
  kid = pickDifferent(ROUND_FACE_ANIMALS, kid);
  room.innerHTML = sceneSvg(kid);
  setState('fidget');
  sequence.start(steps());
}

const footsteps = () =>
  [0, 0.25, 0.5].forEach((delay) => tone(300, { duration: 0.08, type: 'triangle', volume: 0.15, delay }));

function steps() {
  return [
    {
      target: '.toilet',
      guide: 'トイレに いこう',
      voice: `${kid.name}さんが もじもじ。 おしっこ したいって。 トイレに つれていこう`,
      action() {
        setState('at-toilet');
        footsteps();
        return 1000;
      },
    },
    {
      target: '.kid',
      guide: 'ズボンを おろそう',
      voice: `${kid.name}さんを さわって、 ズボンを おろそう`,
      action() {
        setState('at-toilet', 'pants-down');
        tone(500, { duration: 0.2, volume: 0.15, slide: 0.6 });
        return 800;
      },
    },
    {
      target: '.toilet',
      guide: 'すわろう',
      voice: 'トイレに すわろう',
      action() {
        setState('sitting', 'pants-down');
        later(() => speak('うーん'), 600);
        for (let i = 0; i < 10; i++) {
          tone(randomBetween(1400, 2000), { duration: 0.08, volume: 0.08, delay: 1.6 + i * 0.09 }); // ちょろちょろ
        }
        later(() => speak('でた！ じょうずに できたね！'), 2700);
        later(() => tone(1046, { duration: 0.4, type: 'triangle', volume: 0.15 }), 2700);
        return 4200;
      },
    },
    {
      target: '.flush-lever',
      guide: 'ながそう',
      voice: 'レバーを さわって、 ジャーって ながそう',
      action() {
        setState('sitting', 'pants-down', 'flushing');
        noise({ duration: 1.4, volume: 0.25, cutoff: 1800 }); // ジャー
        return 1800;
      },
    },
    {
      target: '.kid',
      guide: 'ズボンを はこう',
      voice: `${kid.name}さんを さわって、 ズボンを はこう`,
      action() {
        setState('at-toilet');
        playTap();
        return 900;
      },
    },
    {
      target: '.toilet-sink',
      guide: 'てを あらおう',
      voice: 'さいごに てを あらおう',
      action() {
        setState('at-sink', 'washing');
        footsteps();
        noise({ duration: 1.8, volume: 0.1, cutoff: 3000, delay: 0.6 });
        const rect = room.querySelector('.toilet-sink').getBoundingClientRect();
        for (let i = 0; i < 12; i++) {
          later(() => floatSoapBubble(randomBetween(rect.left, rect.right), rect.top + rect.height * 0.25), 700 + i * 110);
        }
        return 2400;
      },
    },
  ];
}

function finishRound() {
  setState('at-sink', 'happy');
  restartAnimation(room.querySelector('.kid-body'), 'jump');
  popConfettiAt(room, 30);
  playSuccess();
  later(() => kid.playSound(), 400);
  say('ぜんぶ できた！', 'すごい！ ひとりで トイレ できたね！');
  later(giveSticker, 3200);
  later(startRound, 5800);
}
