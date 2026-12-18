// せんしゃ：どろんこの のりものを スポンジで あわあわ → シャワーで ながす → タオルで ふく → ぴかぴかで しゅっぱつ
import { VEHICLES, findVehicle } from '../assets/vehicles.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playSuccess, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { floatSoapBubble, popConfettiAt } from '../core/effects.js';
import { pickDifferent, randomBetween } from '../core/random.js';
import { enableRubbing } from '../core/rub.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const RUBS_PER_SPOT = 3;
const SOUND_INTERVAL = 160; // ミリ秒
const DRIVE_AWAY_TIME = 2200; // css の drive-away と合わせる

const CARS = VEHICLES.filter((vehicle) => !vehicle.flies);

/** よごれの場所（のりものの絵 240 x 140 の座標） */
const SPOTS = [
  [44, 58],
  [104, 48],
  [162, 66],
  [70, 96],
  [206, 92],
];

const spotSvg = ([x, y]) => `
  <g class="spot">
    <circle cx="${x}" cy="${y}" r="24" fill="#0000"/>
    <g class="car-mud" fill="#8a5a3c">
      <ellipse cx="${x}" cy="${y}" rx="18" ry="13"/><circle cx="${x + 14}" cy="${y + 9}" r="6"/><circle cx="${x - 15}" cy="${y - 8}" r="5"/>
    </g>
    <g class="foam" fill="#fff" stroke="#dbe8f5" stroke-width="2">
      <circle cx="${x - 8}" cy="${y + 2}" r="11"/><circle cx="${x + 9}" cy="${y - 4}" r="13"/><circle cx="${x + 4}" cy="${y + 10}" r="8"/>
    </g>
    <g class="drops" fill="#56b4f5">
      <path d="M${x - 8} ${y - 8} q-5 9 0 11 q5 -2 0 -11Z"/><path d="M${x + 8} ${y + 2} q-5 9 0 11 q5 -2 0 -11Z"/>
    </g>
  </g>`;

const carSvg = (car) => `
  <svg viewBox="-10 -10 260 160">
    <g class="car-picture">${car.picture}</g>
    ${SPOTS.map(spotSvg).join('')}
    <g class="shine" fill="#fff8b0">
      <path d="M30 20 l5 13 13 5 -13 5 -5 13 -5 -13 -13 -5 13 -5Z"/>
      <path d="M210 30 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/>
      <path d="M130 80 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/>
    </g>
  </svg>`;

const TOOLS = {
  sponge: `
    <svg viewBox="0 0 100 100">
      <rect x="14" y="26" width="72" height="48" rx="14" fill="#ffd21f"/>
      <g fill="#e0b000"><circle cx="34" cy="44" r="5"/><circle cx="58" cy="56" r="6"/><circle cx="72" cy="40" r="4"/></g>
    </svg>`,
  shower: `
    <svg viewBox="0 0 100 100">
      <path d="M74 96 Q86 50 60 30" fill="none" stroke="#22b66a" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="44" cy="28" rx="26" ry="14" fill="#a9b4c0" transform="rotate(-20 44 28)"/>
      <g stroke="#56b4f5" stroke-width="4" stroke-linecap="round"><path d="M24 44 L16 62"/><path d="M36 46 L30 66"/><path d="M48 44 L44 64"/></g>
    </svg>`,
  towel: `
    <svg viewBox="0 0 100 100">
      <path d="M14 20 H86 V84 Q50 90 14 84Z" fill="#7fd3a5"/>
      <path d="M14 70 H86 M14 76 H86" stroke="#fff" stroke-width="4" opacity=".8"/>
    </svg>`,
};

const PHASES = {
  sponge: {
    voice: (car) => `${car.name}が どろんこ。 スポンジで ごしごし あらおう`,
    guide: 'スポンジで ごしごし',
  },
  shower: { voice: () => 'あわあわ だね。 シャワーで ながそう', guide: 'シャワーで ながそう' },
  towel: { voice: () => 'タオルで ふきふき しよう', guide: 'タオルで ふこう' },
};
const PHASE_ORDER = ['sponge', 'shower', 'towel'];

let guideText;
let bay;
let carElement;
let toolElement;
let rubbing;
let guide = '';

let car = null;
let phase = 'sponge';
let lastSoundTime = 0;

export const carwash = {
  id: 'sensha',
  title: 'せんしゃ',
  color: '#2f8cff',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(0 30) scale(.82)">${findVehicle('police').picture}</g>
      <g fill="#fff" stroke="#dbe8f5" stroke-width="2"><circle cx="60" cy="70" r="14"/><circle cx="84" cy="60" r="18"/><circle cx="150" cy="80" r="12"/><circle cx="130" cy="30" r="8"/></g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="wash-bay">
        <div class="wash-car"></div>
        <div class="wash-tool"></div>
      </div>`;
    guideText = section.querySelector('.question-text');
    bay = section.querySelector('.wash-bay');
    carElement = section.querySelector('.wash-car');
    toolElement = section.querySelector('.wash-tool');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));

    rubbing = enableRubbing(bay, {
      selector: '.spot',
      rubsNeeded: RUBS_PER_SPOT,
      margin: 0.2,
      cursor: toolElement,
      onStroke: strokeSound,
      onRub: rubSpot,
      onDone: finishSpot,
      onEnd: resetTool,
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
  car = pickDifferent(CARS, car);
  carElement.innerHTML = carSvg(car);
  carElement.className = 'wash-car arrive';
  setPhase('sponge');
}

function setPhase(newPhase) {
  phase = newPhase;
  for (const spot of carElement.querySelectorAll('.spot')) {
    spot.classList.remove('rubbed');
    delete spot.dataset.rubs;
  }
  toolElement.innerHTML = TOOLS[phase];
  resetTool();
  rubbing.setEnabled(true);
  say(PHASES[phase].guide, PHASES[phase].voice(car));
}

/** 道具を もとの場所（css の .wash-tool）に もどす */
function resetTool() {
  toolElement.classList.remove('active');
  toolElement.style.left = toolElement.style.top = '';
}

function strokeSound(event) {
  const now = performance.now();
  if (now - lastSoundTime < SOUND_INTERVAL) return;
  lastSoundTime = now;
  if (phase === 'sponge') {
    tone(randomBetween(500, 800), { duration: 0.08, volume: 0.08, slide: 1.4 });
    floatSoapBubble(event.clientX, event.clientY);
  } else if (phase === 'shower') {
    noise({ duration: 0.3, volume: 0.1, cutoff: 3000 });
  } else {
    noise({ duration: 0.15, volume: 0.06, cutoff: 1200 });
  }
}

function rubSpot(spot) {
  restartAnimation(spot, 'hit');
}

function finishSpot(spot) {
  if (phase === 'sponge') spot.classList.add('foamy');
  else if (phase === 'shower') spot.classList.replace('foamy', 'wet');
  else spot.classList.remove('wet');
  tone(880, { duration: 0.1, volume: 0.1 });

  if (carElement.querySelector('.spot:not(.rubbed)')) return;
  rubbing.setEnabled(false);
  const next = PHASE_ORDER[PHASE_ORDER.indexOf(phase) + 1];
  if (next) later(() => setPhase(next), 600);
  else later(finishRound, 500);
}

function finishRound() {
  resetTool();
  toolElement.innerHTML = '';
  carElement.classList.add('clean');
  popConfettiAt(carElement, 30);
  playSuccess();
  say('ぴかぴか！', `ぴかぴかに なったね！ ${car.name}、 しゅっぱーつ！`);
  later(() => {
    car.playSound();
    carElement.classList.add('drive-away');
  }, 2600);
  later(giveSticker, 2600 + DRIVE_AWAY_TIME);
  later(startRound, 2600 + DRIVE_AWAY_TIME + 1200);
}
