// とけい：「あさ おきるのは 7じ」のように、いちにちの できごとの じかんに みじかい はりを あわせる。
// はりを まわしても、すうじを さわるだけでも うごく
import { SUN } from '../assets/sun.js';
import { scoreStars } from '../assets/shapes.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playSuccess, playWrong, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt, popConfettiAtCenter } from '../core/effects.js';
import { shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const QUESTIONS_PER_SET = 4;
const CENTER = 150; // とけいの まんなか（300 x 300）

const ROUTINES = [
  {
    hour: 7,
    text: 'あさ おきる',
    voice: 'あさ おきるのは 7じ',
    picture: SUN,
  },
  {
    hour: 12,
    text: 'おひるごはん',
    voice: 'おひるごはんは 12じ',
    picture: `
      <svg viewBox="0 0 100 100">
        <path d="M16 50 H84 Q82 86 50 88 Q18 86 16 50Z" fill="#ff8a65"/>
        <path d="M22 50 Q24 28 50 26 Q76 28 78 50Z" fill="#fff" stroke="#e8e0d0" stroke-width="2"/>
        <path d="M60 22 L84 6 M66 26 L90 12" stroke="#b5733a" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
  },
  {
    hour: 3,
    text: 'おやつ',
    voice: 'おやつは 3じ',
    picture: `
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="54" r="34" fill="#e8b04a"/>
        <g fill="#7a4a1f"><circle cx="38" cy="42" r="5"/><circle cx="60" cy="46" r="5"/><circle cx="46" cy="66" r="5"/><circle cx="66" cy="66" r="4"/></g>
      </svg>`,
  },
  {
    hour: 6,
    text: 'ゆうごはん',
    voice: 'ゆうごはんは 6じ',
    picture: `
      <svg viewBox="0 0 100 100">
        <ellipse cx="50" cy="60" rx="40" ry="22" fill="#fff" stroke="#e8e0d0" stroke-width="3"/>
        <path d="M18 58 Q50 30 82 58 Q50 74 18 58Z" fill="#c96a2b"/>
        <path d="M24 60 Q40 50 54 60 Q40 68 24 60Z" fill="#fff"/>
        <circle cx="66" cy="54" r="5" fill="#ff8a1f"/><circle cx="56" cy="50" r="4" fill="#22b66a"/>
      </svg>`,
  },
  {
    hour: 8,
    text: 'ねる',
    voice: 'よる ねるのは 8じ',
    picture: `
      <svg viewBox="0 0 100 100">
        <path d="M58 14 A36 36 0 1 0 86 70 A28 28 0 1 1 58 14Z" fill="#ffe680"/>
        <g fill="#8fb8ff"><text x="66" y="34" font-size="18">z</text><text x="78" y="20" font-size="22">z</text></g>
      </svg>`,
  },
];

const hourAngle = (hour) => (hour % 12) * 30;

const clockSvg = `
  <svg class="clock-face" viewBox="0 0 300 300">
    <circle cx="${CENTER}" cy="${CENTER}" r="140" fill="#fff" stroke="#ff9a1f" stroke-width="12"/>
    ${Array.from({ length: 12 }, (_, index) => {
      const hour = index + 1;
      const radians = (hourAngle(hour) * Math.PI) / 180;
      const x = CENTER + Math.sin(radians) * 108;
      const y = CENTER - Math.cos(radians) * 108;
      return `
        <g class="clock-number" data-hour="${hour}">
          <circle cx="${x}" cy="${y}" r="22" fill="#0000"/>
          <text x="${x}" y="${y + 11}" font-size="32" text-anchor="middle">${hour}</text>
        </g>`;
    }).join('')}
    <g class="minute-hand"><path d="M${CENTER} ${CENTER} V${CENTER - 82}" stroke="#56b4f5" stroke-width="8" stroke-linecap="round"/></g>
    <g class="hour-hand"><path d="M${CENTER} ${CENTER} V${CENTER - 56}" stroke="#ff5a4e" stroke-width="14" stroke-linecap="round"/></g>
    <circle cx="${CENTER}" cy="${CENTER}" r="12" fill="#2b3442"/>
  </svg>`;

let starsElement;
let guideText;
let pictureElement;
let clockElement;
let guide = '';

let questions = [];
let score = 0;
let routine = null;
let handHour = 12;
let handAngle = 0; // いまの はりの かくど（まわりすぎて ぎゃくまわり しないように つづけて かぞえる）
let dragPointer = null;
let isLocked = false;

export const clock = {
  id: 'tokei',
  title: 'とけい',
  color: '#ff9a1f',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(30 10) scale(.47)">${clockSvg.replace(/<\/?svg[^>]*>/g, '').replace('class="hour-hand"', 'transform="rotate(210 150 150)"')}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="quiz-stars"></div>
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="clock-area">
        <div class="routine-card"></div>
        <div class="clock">${clockSvg}</div>
      </div>`;
    starsElement = section.querySelector('.quiz-stars');
    guideText = section.querySelector('.question-text');
    pictureElement = section.querySelector('.routine-card');
    clockElement = section.querySelector('.clock');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));

    const svg = clockElement.querySelector('svg');
    svg.addEventListener('pointerdown', (event) => {
      if (isLocked || dragPointer !== null) return;
      event.preventDefault();
      dragPointer = event.pointerId;
      try {
        svg.setPointerCapture(event.pointerId);
      } catch {
        // つかめなくても、はなしたときに こたえあわせ する
      }
      clockElement.classList.add('turning');
      turnHandToward(event);
    });
    svg.addEventListener('pointermove', (event) => {
      if (event.pointerId === dragPointer) turnHandToward(event);
    });
    const release = (event) => {
      if (event.pointerId !== dragPointer) return;
      dragPointer = null;
      clockElement.classList.remove('turning');
      setHand(handHour);
      check();
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
  },
  enter() {
    score = 0;
    questions = [];
    ask();
  },
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

function ask() {
  if (questions.length === 0) questions = shuffle(ROUTINES.filter((other) => other !== routine));
  routine = questions.pop();
  isLocked = false;
  starsElement.innerHTML = scoreStars(score, QUESTIONS_PER_SET);
  pictureElement.innerHTML = `${routine.picture}<span>${routine.text}</span>`;
  clockElement.querySelectorAll('.clock-number').forEach((number) => number.classList.remove('hint', 'correct'));
  setHand(12);
  later(
    () => say(`${routine.text}は ${routine.hour}じ`, `${routine.voice}。 みじかい あかい はりを ${routine.hour}に あわせてね`),
    300,
  );
}

/** みじかい はりを 指の ほうに むける（はなすと いちばん ちかい すうじに ぴたっと とまる） */
function turnHandToward({ clientX, clientY }) {
  const svg = clockElement.querySelector('svg');
  const point = new DOMPoint(clientX, clientY).matrixTransform(svg.getScreenCTM().inverse());
  const degrees = (Math.atan2(point.x - CENTER, CENTER - point.y) * 180) / Math.PI;
  const angle = (degrees + 360) % 360;
  const hour = Math.round(angle / 30) % 12 || 12;
  if (hour !== handHour) tone(1400, { duration: 0.03, volume: 0.08 }); // かちっ
  handHour = hour;
  rotateHand(angle);
}

function setHand(hour) {
  handHour = hour;
  rotateHand(hourAngle(hour));
}

/** angle（0〜360）の ほうへ、ちかい まわりかたで むける */
function rotateHand(angle) {
  const turn = ((((angle - handAngle) % 360) + 540) % 360) - 180;
  handAngle += turn;
  clockElement.querySelector('.hour-hand').style.transform = `rotate(${handAngle}deg)`;
}

function check() {
  if (isLocked) return;
  const number = clockElement.querySelector(`.clock-number[data-hour="${routine.hour}"]`);
  if (handHour !== routine.hour) {
    playWrong();
    number.classList.add('hint');
    speak(`いまは ${handHour}じ。 ${routine.hour}は ひかっている ところ だよ`);
    return;
  }

  isLocked = true;
  number.classList.remove('hint');
  number.classList.add('correct');
  score++;
  starsElement.innerHTML = scoreStars(score, QUESTIONS_PER_SET);
  restartAnimation(pictureElement, 'hop');
  popConfettiAt(clockElement, 20);
  playSuccess();
  // ぼーん（じかんの かずだけ ならすと ながいので 2かいだけ）
  tone(523, { duration: 0.6, type: 'triangle', volume: 0.12, delay: 0.5 });
  tone(523, { duration: 0.6, type: 'triangle', volume: 0.12, delay: 1.1 });
  later(() => speak(`せいかい！ ${routine.voice}だね`), 200);

  if (score < QUESTIONS_PER_SET) {
    later(ask, 3000);
    return;
  }
  later(popConfettiAtCenter, 1200);
  later(() => speak('すごい！ とけいの はかせ だね！'), 3000);
  later(giveSticker, 4600);
  later(() => {
    score = 0;
    ask();
  }, 7000);
}
