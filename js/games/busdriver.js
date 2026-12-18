// バスのうんてんしゅ：ペダルを おして はしる → バスていで とまる → ドアを あけて のりおり → しめて しゅっぱつ。
// 3つの バスていの あと、しゅうてんで みんな おりたら おしまい
import { ROUND_FACE_ANIMALS } from '../assets/animals.js';
import { findVehicle } from '../assets/vehicles.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playSuccess, playTap, speak, tone } from '../core/audio.js';
import { createAnimationLoop } from '../core/animation-loop.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt } from '../core/effects.js';
import { randomIndex, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

// きょりは「どうろの はば」を 1 とする
const MAX_SPEED = 0.32; // 1びょうに すすむ きょり
const ACCELERATION = 0.4;
const FRICTION = 0.12; // ペダルを はなすと、ゆっくり おそくなる
const STOP_GAP = 1.6; // バスてい どうしの きょり
const BRAKE_SPEED = 1.1; // のこりの きょり × これ より はやくは はしらない（バスていで しぜんに とまる）
const ARRIVE_DISTANCE = 0.004;
const STOP_AHEAD = 0.06; // バスていは バスの まえの はしから これだけ さきに とまる（まっている どうぶつが みえるように）
const ENGINE_SOUND_INTERVAL = 0.22; // びょう

const STOP_NAMES = ['こうえん', 'としょかん', 'ようちえん', 'どうぶつえん', 'びょういん', 'スーパー'];
const TERMINAL = 'しゅうてん';

// ---- バスの絵（242 x 140）。まどは のっている どうぶつの せき ----

const WINDOW_X = [20, 56, 92, 128];
const busSvg = `
  <svg viewBox="0 0 242 140">
    <rect x="8" y="20" width="226" height="90" rx="16" fill="#ff9a1f"/>
    ${WINDOW_X.map((x) => `<rect x="${x}" y="32" width="32" height="32" rx="5" fill="#cfeeff"/>`).join('')}
    <g class="seats">
      ${WINDOW_X.map((x, index) => `<g transform="translate(${x + 1} 34) scale(.15)"><g class="seat" data-seat="${index}"></g></g>`).join('')}
    </g>
    <rect x="166" y="30" width="30" height="76" rx="4" fill="#7a8a9c"/>
    <g class="bus-door">
      <rect class="door-left" x="166" y="30" width="15" height="76" fill="#cfeeff" stroke="#e07f00" stroke-width="3"/>
      <rect class="door-right" x="181" y="30" width="15" height="76" fill="#cfeeff" stroke="#e07f00" stroke-width="3"/>
    </g>
    <rect x="202" y="32" width="26" height="46" rx="6" fill="#cfeeff"/>
    <rect x="8" y="84" width="158" height="7" fill="#fff"/>
    <rect x="196" y="84" width="38" height="7" fill="#fff"/>
    <circle cx="230" cy="98" r="5" fill="#ffe15a"/>
    ${[52, 206]
      .map(
        (x) => `
      <g class="wheel" style="transform-origin:${x}px 114px">
        <circle cx="${x}" cy="114" r="17" fill="#2b2b33"/>
        <circle cx="${x}" cy="114" r="7" fill="#c9c9d2"/>
        <rect x="${x - 2}" y="99" width="4" height="10" fill="#c9c9d2"/>
      </g>`,
      )
      .join('')}
  </svg>`;

const BUS_STOP_SIGN = `
  <svg viewBox="0 0 60 160">
    <rect x="27" y="40" width="6" height="120" fill="#8d99a6"/>
    <circle cx="30" cy="30" r="26" fill="#fff" stroke="#2f8cff" stroke-width="6"/>
    <rect x="16" y="24" width="28" height="12" rx="3" fill="#2f8cff"/>
  </svg>`;

const PEDAL = `
  <svg viewBox="0 0 100 100">
    <rect x="18" y="8" width="64" height="84" rx="14" fill="#56708a"/>
    <g stroke="#2b3442" stroke-width="6" stroke-linecap="round"><path d="M32 28 H68"/><path d="M32 44 H68"/><path d="M32 60 H68"/><path d="M32 76 H68"/></g>
  </svg>`;

const DOOR_BUTTON = `
  <svg viewBox="0 0 100 100">
    <rect x="18" y="14" width="64" height="72" rx="6" fill="#cfeeff" stroke="#2f8cff" stroke-width="6"/>
    <path d="M50 14 V86" stroke="#2f8cff" stroke-width="5"/>
    <path d="M40 50 L28 50 M60 50 L72 50" stroke="#2b3442" stroke-width="6" stroke-linecap="round"/>
    <path d="M32 42 L24 50 L32 58 M68 42 L76 50 L68 58" fill="none" stroke="#2b3442" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

let guideText;
let road;
let sceneryElement;
let stopElement;
let previousStopElement; // とおりすぎた バスてい（うしろに ながれていく）
let busElement;
let pedalButton;
let doorButton;
let guide = '';

// state: driving（はしっている）→ arrived（ついた。ドアを あけてね）→ boarding（のりおり中）
//        → boarded（ドアを しめてね）→ driving … → finished
let state = 'driving';
let stops = []; // バスていの なまえ。さいごは しゅうてん
let stopIndex = 0;
let traveled = 0;
let speed = 0;
let isPressing = false;
let engineTimer = 0;
let seated = []; // せきごとの どうぶつ（いなければ null）
let waiting = []; // バスていで まっている どうぶつ

const loop = createAnimationLoop((_time, seconds) => update(seconds));

export const busDriver = {
  id: 'bus',
  title: 'バスのうんてんしゅ',
  titleHtml: 'バスの<br>うんてんしゅ',
  color: '#22b66a',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(0 30) scale(.82)">${findVehicle('bus').picture}</g>
      <g transform="translate(18 56) scale(.13)">${ROUND_FACE_ANIMALS[0].face}</g>
      <g transform="translate(48 56) scale(.13)">${ROUND_FACE_ANIMALS[1].face}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="bus-road">
        <div class="bus-scenery"></div>
        <div class="bus-stop previous"><div class="stop-name"></div>${BUS_STOP_SIGN}</div>
        <div class="bus-stop"><div class="stop-name"></div>${BUS_STOP_SIGN}<div class="stop-waiting"></div></div>
        <div class="bus">${busSvg}</div>
      </div>
      <div class="bus-controls">
        <button class="door-button" type="button" aria-label="ドア">${DOOR_BUTTON}</button>
        <button class="pedal" type="button" aria-label="アクセル">${PEDAL}</button>
      </div>`;
    guideText = section.querySelector('.question-text');
    road = section.querySelector('.bus-road');
    sceneryElement = section.querySelector('.bus-scenery');
    stopElement = section.querySelector('.bus-stop:not(.previous)');
    previousStopElement = section.querySelector('.bus-stop.previous');
    busElement = section.querySelector('.bus');
    pedalButton = section.querySelector('.pedal');
    doorButton = section.querySelector('.door-button');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));

    pedalButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      try {
        pedalButton.setPointerCapture(event.pointerId);
      } catch {
        // つかめなくても、はなしたときに止まる
      }
      isPressing = true;
      pedalButton.classList.add('pressed');
      if (state === 'driving') speed = Math.max(speed, MAX_SPEED * 0.35); // さわるだけでも すこし すすむ
    });
    const release = () => {
      isPressing = false;
      pedalButton.classList.remove('pressed');
    };
    pedalButton.addEventListener('pointerup', release);
    pedalButton.addEventListener('pointercancel', release);
    doorButton.addEventListener('click', pressDoor);
  },
  enter() {
    startRound();
    loop.start();
  },
  leave() {
    loop.stop();
    isPressing = false;
  },
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

const nextStopName = () => stops[stopIndex];
const isTerminal = () => stopIndex === stops.length - 1;
const stopPosition = (index) => (index + 1) * STOP_GAP;

function startRound() {
  stops = [...shuffle(STOP_NAMES).slice(0, 3), TERMINAL];
  stopIndex = 0;
  traveled = 0;
  speed = 0;
  const animals = shuffle(ROUND_FACE_ANIMALS);
  seated = [animals.pop(), null, null, null];
  waiting = [];
  renderSeats();
  prepareStop(animals);
  setState('driving');
  say('ペダルで しゅっぱつ', `バスの うんてんしゅさん、 しゅっぱつ しんこう！ ペダルを おしてね。 つぎは ${nextStopName()}`);
}

/** つぎの バスていで まつ どうぶつを きめる（しゅうてんでは だれも まっていない） */
function prepareStop(animals = shuffle(ROUND_FACE_ANIMALS.filter((animal) => !seated.includes(animal)))) {
  previousStopElement.querySelector('.stop-name').textContent = stops[stopIndex - 1] ?? '';
  previousStopElement.hidden = stopIndex === 0;
  stopElement.querySelector('.stop-name').textContent = nextStopName();
  const emptySeats = seated.filter((animal) => !animal).length;
  waiting = isTerminal() ? [] : animals.slice(0, Math.min(emptySeats, 1 + randomIndex(2)));
  renderWaiting();
}

function setState(newState) {
  state = newState;
  road.dataset.state = state;
  doorButton.classList.toggle('tap-hint', state === 'arrived' || state === 'boarded');
  pedalButton.classList.toggle('tap-hint', state === 'driving' && speed < 0.01);
}

function renderSeats() {
  busElement.querySelectorAll('.seat').forEach((seat, index) => {
    seat.innerHTML = seated[index]?.face ?? '';
  });
}

function renderWaiting() {
  stopElement.querySelector('.stop-waiting').innerHTML = waiting
    .map((animal) => `<svg viewBox="0 0 200 200">${animal.face}</svg>`)
    .join('');
}

// ---- はしる ----

function update(seconds) {
  if (state === 'driving') {
    if (isPressing) speed = Math.min(MAX_SPEED, speed + ACCELERATION * seconds);
    else speed = Math.max(0, speed - FRICTION * seconds);
    const remaining = stopPosition(stopIndex) - traveled;
    speed = Math.min(speed, remaining * BRAKE_SPEED + 0.02);
    traveled += speed * seconds;
    pedalButton.classList.toggle('tap-hint', speed < 0.01);
    playEngine(seconds);
    if (stopPosition(stopIndex) - traveled < ARRIVE_DISTANCE) arrive();
  }
  render();
}

function playEngine(seconds) {
  if (speed < 0.01) return;
  engineTimer -= seconds;
  if (engineTimer > 0) return;
  engineTimer = ENGINE_SOUND_INTERVAL;
  tone(70 + speed * 200, { duration: 0.18, type: 'sawtooth', volume: 0.03 });
}

function render() {
  const roadRect = road.getBoundingClientRect();
  const busRect = busElement.getBoundingClientRect();
  const stopX = (busRect.right - roadRect.left) / roadRect.width + STOP_AHEAD;
  sceneryElement.style.backgroundPositionX = `${-traveled * roadRect.width}px`;
  stopElement.style.left = `${(stopX + stopPosition(stopIndex) - traveled) * 100}%`;
  previousStopElement.style.left = `${(stopX + stopPosition(stopIndex - 1) - traveled) * 100}%`;
  road.classList.toggle('moving', speed > 0.01);
}

// ---- バスてい ----

function arrive() {
  traveled = stopPosition(stopIndex);
  speed = 0;
  isPressing = false;
  pedalButton.classList.remove('pressed');
  tone(220, { duration: 0.4, type: 'sawtooth', volume: 0.04, slide: 0.5 }); // ぷしゅー
  setState('arrived');
  if (isTerminal()) say('しゅうてんです', 'しゅうてん です。 ドアを あけて、 みんなを おろしてあげよう');
  else say(`${nextStopName()}です`, `${nextStopName()} です。 ドアを あけよう`);
}

function pressDoor() {
  if (state === 'arrived') openDoor();
  else if (state === 'boarded') closeDoor();
}

function openDoor() {
  setState('boarding');
  busElement.classList.add('door-open');
  playTap();

  // おりる どうぶつ（しゅうてんでは ぜんいん）
  const leaving = seated
    .map((animal, index) => ({ animal, index }))
    .filter(({ animal }) => animal && (isTerminal() || Math.random() < 0.4));
  leaving.forEach(({ index }, order) =>
    later(() => {
      seated[index] = null;
      renderSeats();
      tone(660, { duration: 0.12, volume: 0.12, slide: 0.7 });
    }, 700 + order * 500),
  );

  // のる どうぶつ
  const boardingStart = 700 + leaving.length * 500;
  waiting.forEach((animal, order) =>
    later(() => {
      const seat = seated.indexOf(null);
      if (seat < 0) return;
      seated[seat] = animal;
      waiting = waiting.filter((other) => other !== animal);
      renderSeats();
      renderWaiting();
      tone(660, { duration: 0.12, volume: 0.12, slide: 1.4 });
      restartAnimation(busElement.querySelector(`[data-seat="${seat}"]`), 'hop');
    }, boardingStart + order * 500),
  );

  const done = boardingStart + waiting.length * 500 + 400;
  if (isTerminal()) {
    later(() => say('ありがとう！', 'みんな 「うんてんしゅさん、 ありがとう！」'), done - 200);
    later(finishRound, done + 1800);
    return;
  }
  later(() => {
    setState('boarded');
    say('ドアを しめよう');
  }, done);
}

function closeDoor() {
  busElement.classList.remove('door-open');
  playTap();
  stopIndex++;
  prepareStop();
  setState('driving');
  // ぴんぽーん
  tone(784, { duration: 0.3, type: 'triangle', volume: 0.15, delay: 0.3 });
  tone(622, { duration: 0.5, type: 'triangle', volume: 0.15, delay: 0.6 });
  say(`つぎは ${nextStopName()}`, `しゅっぱつ します。 つぎは ${nextStopName()}`);
}

function finishRound() {
  setState('finished');
  busElement.classList.remove('door-open');
  popConfettiAt(busElement, 30);
  playSuccess();
  say('おつかれさま！', 'うんてん おつかれさま！ じょうずだったね');
  later(giveSticker, 2600);
  later(startRound, 5200);
}
