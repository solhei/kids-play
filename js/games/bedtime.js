// おやすみ：パジャマに きがえる → えほんを よむ → ベッドに はいる → でんきを けす → こもりうた。
// あさに なったら まどを さわって「おはよう」
import { ROUND_FACE_ANIMALS, findAnimal } from '../assets/animals.js';
import { figure, pants, shirt } from '../assets/bodies.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { SUN } from '../assets/sun.js';
import { playTap, speak, stopSpeaking, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt } from '../core/effects.js';
import { pick, pickDifferent } from '../core/random.js';
import { createSequence } from '../core/sequence.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const DAY_SHIRT_COLORS = ['#ff6f86', '#22b66a', '#ffb21f', '#2f8cff'];
const DAY_PANTS_COLORS = ['#2b3442', '#56708a', '#b5733a'];
const PAJAMA_COLOR = '#8fb8ff';
const PAJAMA_DOTS = `
  <g fill="#fff" opacity=".9">
    <circle cx="80" cy="200" r="5"/><circle cx="116" cy="214" r="5"/><circle cx="90" cy="240" r="5"/>
    <circle cx="124" cy="250" r="5"/>
  </g>`;

// こもりうた（オリジナル）。[ドレミの高さ(Hz), 長さ(びょう)]
const LULLABY = [
  [659, 0.6], [784, 0.6], [880, 1.2],
  [784, 0.6], [659, 0.6], [587, 1.2],
  [523, 0.6], [587, 0.6], [659, 0.6], [784, 0.6],
  [659, 0.6], [587, 0.6], [523, 1.8],
];
const LULLABY_LENGTH = LULLABY.reduce((sum, [, length]) => sum + length, 0);

// えほん（オリジナルの みじかい おはなし）。1ページずつ 絵と ぶん
const STORY = [
  {
    text: 'よるの おそらで、 ほしの こどもたちが あそんでいました',
    picture: `
      <g fill="#ffd21f"><path d="M150 80 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2Z"/>
      <path d="M200 62 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2Z"/>
      <path d="M250 84 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2Z"/></g>`,
  },
  {
    text: 'おつきさまが いいました。 もう ねる じかんだよ',
    picture: `
      <path d="M212 56 A40 40 0 1 0 236 128 A32 32 0 1 1 212 56Z" fill="#ffe680"/>
      <path d="M150 110 l5 10 11 2 -8 8 2 11 -10 -6 -10 6 2 -11 -8 -8 11 -2Z" fill="#ffd21f"/>`,
  },
  {
    text: 'ほしの こどもたちは、 くもの おふとんで すやすや。 おやすみなさい',
    picture: `
      <path d="M140 120 Q130 96 156 94 Q164 74 190 80 Q210 66 230 82 Q262 80 260 104 Q274 120 254 128 H150 Q132 128 140 120Z" fill="#fff" stroke="#c4d2e4" stroke-width="3"/>
      <g fill="#ffd21f"><circle cx="176" cy="100" r="9"/><circle cx="204" cy="96" r="9"/><circle cx="232" cy="102" r="9"/></g>
      <text x="246" y="72" font-size="18" fill="#8fb8ff">z z</text>`,
  },
];
const PAGE_TIME = 4600; // 1ページを よみおわるまで（ミリ秒）

// ---- へや（400 x 320）。どうぶつの位置は css/games/bedtime.css の .kid の transform で決める ----

const WINDOW = `
  <g class="window">
    <rect x="24" y="28" width="104" height="88" rx="8" fill="#22306b" stroke="#fff" stroke-width="8"/>
    <g class="night-sky">
      <path d="M96 46 A18 18 0 1 0 108 78 A14 14 0 1 1 96 46Z" fill="#ffe680"/>
      <g fill="#fff"><circle cx="44" cy="52" r="2.5"/><circle cx="62" cy="90" r="2"/><circle cx="110" cy="100" r="2.5"/></g>
    </g>
    <g class="day-sky">
      <rect x="24" y="28" width="104" height="88" rx="8" fill="#9fdcff"/>
      ${SUN.replace('<svg ', '<svg x="48" y="44" width="56" height="56" ')}
    </g>
    <path d="M76 28 V116 M24 72 H128" stroke="#fff" stroke-width="6"/>
  </g>`;

const PAJAMAS = `
  <g class="pajamas">
    <rect x="150" y="30" width="80" height="96" fill="#0000"/>
    <path d="M190 34 V44" stroke="#8d99a6" stroke-width="4"/>
    <path d="M164 56 Q190 40 216 56" fill="none" stroke="#8d99a6" stroke-width="4"/>
    <g transform="translate(154 30) scale(.36)">${shirt(PAJAMA_COLOR, PAJAMA_DOTS)}</g>
  </g>`;

const LIGHT_SWITCH = `
  <g class="light-switch">
    <rect x="226" y="120" width="44" height="56" fill="#0000"/>
    <rect x="234" y="128" width="28" height="40" rx="5" fill="#fff" stroke="#c9d1da" stroke-width="3"/>
    <rect class="switch-knob" x="243" y="134" width="10" height="14" rx="3" fill="#ffb21f"/>
  </g>`;

const BOOK = `
  <g class="book">
    <rect x="150" y="248" width="62" height="50" fill="#0000"/>
    <rect x="156" y="258" width="50" height="38" rx="4" fill="#ff8a65" transform="rotate(-8 181 277)"/>
    <path d="M176 266 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1Z" fill="#fff6c2" transform="rotate(-8 181 277)"/>
  </g>`;

const BED_BACK = `
  <g class="bed">
    <rect x="270" y="140" width="16" height="160" rx="6" fill="#b5733a"/>
    <rect x="276" y="150" width="114" height="80" rx="14" fill="#c98a55"/>
    <ellipse cx="330" cy="202" rx="46" ry="16" fill="#fff"/>
  </g>`;

const BED_FRONT = `
  <g class="bed">
    <path d="M262 218 Q330 206 396 218 V290 H262Z" fill="#ffb7c6"/>
    <path d="M262 236 H396" stroke="#fff" stroke-width="5" opacity=".7"/>
    <rect x="260" y="286" width="140" height="34" rx="5" fill="#b5733a"/>
  </g>`;

const sceneSvg = (animal) => `
  <svg class="bedtime-scene" viewBox="0 0 400 320" preserveAspectRatio="xMidYMax meet">
    <rect x="0" y="292" width="400" height="28" fill="#c9a27a"/>
    ${WINDOW}
    ${PAJAMAS}
    ${LIGHT_SWITCH}
    ${BOOK}
    ${BED_BACK}
    <g class="kid"><g class="kid-body"><g transform="scale(.62)">
      ${figure(animal, {
        clothes: `
          <g class="day-clothes">${pants(pick(DAY_PANTS_COLORS))}${shirt(pick(DAY_SHIRT_COLORS))}</g>
          <g class="pajama-clothes">${pants(PAJAMA_COLOR)}${shirt(PAJAMA_COLOR, PAJAMA_DOTS)}</g>`,
      })}
    </g></g></g>
    ${BED_FRONT}
    <rect class="darkness" x="-1000" y="-1000" width="2400" height="2320" fill="#0b1640"/>
    <g class="story">
      <path d="M96 40 Q200 26 200 46 Q200 26 304 40 V188 Q200 174 200 196 Q200 174 96 188Z" fill="#fff" stroke="#c98a55" stroke-width="6"/>
      <path d="M200 46 V196" stroke="#e8dccb" stroke-width="3"/>
      <g class="story-picture"></g>
    </g>
    <g class="zzz" fill="#fff">
      <text x="300" y="150" font-size="26">z</text>
      <text x="320" y="124" font-size="32">z</text>
      <text x="344" y="94" font-size="40">Z</text>
    </g>
  </svg>`;

let guideText;
let room;
let sequence;
let guide = '';
let kid = null;
const states = new Set();

export const bedtime = {
  id: 'oyasumi',
  title: 'おやすみ',
  color: '#5b5fc7',
  icon: `
    <svg viewBox="0 0 200 160">
      <rect x="10" y="14" width="180" height="132" rx="20" fill="#22306b"/>
      <path d="M150 30 A20 20 0 1 0 164 66 A16 16 0 1 1 150 30Z" fill="#ffe680"/>
      <g transform="translate(-180 -70) scale(.82)">${BED_BACK}</g>
      <g transform="translate(52 50) scale(.4)">${findAnimal('bear').face}</g>
      <g transform="translate(-180 -70) scale(.82)">${BED_FRONT}</g>
      <g fill="#fff"><text x="112" y="62" font-size="20">z</text><text x="126" y="44" font-size="26">z</text></g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="bedtime-room"></div>`;
    guideText = section.querySelector('.question-text');
    room = section.querySelector('.bedtime-room');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    sequence = createSequence(room, { say, onFinish: startRound });
  },
  enter: startRound,
  leave: stopSpeaking,
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

/** シーンの状態を class で切りかえる（css が うごかす） */
function setState(add = [], remove = []) {
  add.forEach((state) => states.add(state));
  remove.forEach((state) => states.delete(state));
  room.querySelector('.bedtime-scene').setAttribute('class', `bedtime-scene ${[...states].join(' ')}`);
}

function startRound() {
  kid = pickDifferent(ROUND_FACE_ANIMALS, kid);
  room.innerHTML = sceneSvg(kid);
  states.clear();
  setState(['evening']);
  sequence.start(steps());
}

const footsteps = () =>
  [0, 0.25, 0.5].forEach((delay) => tone(300, { duration: 0.08, type: 'triangle', volume: 0.12, delay }));

function showPage(index) {
  room.querySelector('.story-picture').innerHTML = STORY[index].picture;
  guideText.textContent = STORY[index].text;
  guide = STORY[index].text;
  speak(guide);
  tone(880, { duration: 0.15, volume: 0.08, slide: 1.3 }); // ぺらっ
}

function playLullaby() {
  let time = 0;
  for (const [frequency, length] of LULLABY) {
    tone(frequency, { duration: length * 1.1, type: 'sine', volume: 0.14, delay: time });
    tone(frequency / 2, { duration: length * 1.1, type: 'sine', volume: 0.06, delay: time });
    time += length;
  }
}

function steps() {
  const turnPage = (index) => ({
    target: '.story',
    guide: 'ページを めくろう',
    voice: 'えほんを さわって、 ページを めくろう',
    action() {
      showPage(index);
      return PAGE_TIME;
    },
  });

  return [
    {
      target: '.pajamas',
      guide: 'パジャマに きがえよう',
      voice: `もう よるだね。 ${kid.name}さん、 パジャマに きがえよう`,
      action() {
        setState(['pajama'], ['evening']);
        restartAnimation(room.querySelector('.kid-body'), 'jump');
        playTap();
        return 1000;
      },
    },
    {
      target: '.book',
      guide: 'えほんを よもう',
      voice: 'ねるまえに えほんを よもう',
      action() {
        setState(['reading']);
        showPage(0);
        return PAGE_TIME;
      },
    },
    turnPage(1),
    turnPage(2),
    {
      target: '.bed',
      guide: 'ベッドに はいろう',
      voice: 'えほん おしまい。 ベッドに はいろう',
      action() {
        setState(['in-bed'], ['reading']);
        footsteps();
        return 1200;
      },
    },
    {
      target: '.light-switch',
      guide: 'でんきを けそう',
      voice: 'でんきを けそう',
      action() {
        setState(['dark', 'sleeping']);
        tone(1200, { duration: 0.05, volume: 0.15 }); // カチッ
        later(() => say('おやすみなさい'), 400);
        later(playLullaby, 2000);
        return 2000 + LULLABY_LENGTH * 1000 + 600;
      },
    },
    {
      target: '.window',
      guide: 'あさだよ！ まどを あけよう',
      voice: 'ちゅんちゅん。 あさに なったよ。 まどを さわってね',
      action() {
        setState(['morning'], ['dark', 'sleeping', 'in-bed']);
        [1568, 1760, 1568].forEach((frequency, i) => tone(frequency, { duration: 0.12, volume: 0.1, delay: i * 0.14 })); // ちゅんちゅん
        later(() => {
          say('おはよう！', `${kid.name}さん、 おはよう！ よく ねたね`);
          restartAnimation(room.querySelector('.kid-body'), 'jump');
          popConfettiAt(room, 24);
          kid.playSound();
        }, 600);
        later(giveSticker, 3200);
        return 5800;
      },
    },
  ];
}
