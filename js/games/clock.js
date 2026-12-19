// とけい
//   ★   かんたん   「あさ おきるのは 7じ」のように、いちにちの できごとの じかんに みじかい はりを あわせる
//   ★★  ふつう     「3じ」「3じはん」に ながい はりと みじかい はりを あわせて「できた！」
//   ★★★ むずかしい 「4じ25ふん」（5ふん きざみ）に あわせる もんだいと、とけいを よんで 3つから えらぶ もんだいが こうたい
// はりを まわしても、すうじを さわるだけでも うごく。ふつう・むずかしいは ほんものの とけいと おなじで、
// ながい はりを まわすと みじかい はりも すこしずつ うごく
import { SUN } from '../assets/sun.js';
import { scoreStars } from '../assets/shapes.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playSuccess, playWrong, speak, tone } from '../core/audio.js';
import { EASY, HARD, NORMAL, createDifficultyPicker } from '../core/difficulty.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt, popConfettiAtCenter } from '../core/effects.js';
import { randomIndex, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const QUESTIONS_PER_SET = 4;
const CENTER = 150; // とけいの まんなか（300 x 300）
const MINUTES_PER_HALF_DAY = 12 * 60;
const MINUTE_STEP = { [NORMAL]: 30, [HARD]: 5 }; // もんだいの じかんの きざみ（ふん）
const DRAG_MINUTE_STEP = 5; // ながい はりが ぴたっと とまる きざみ（ふん）
const HAND_OVERLAP = 20; // 2ほんの はりが これより ちかい かくどの とき、ゆびの きょりで どちらを うごかすか きめる
const MINUTE_HAND_REACH = 80; // まんなかから これより とおくを さわったら ながい はり（はりが かさなっているとき）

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
let doneButton;
let difficulty;
let guide = '';

let questions = []; // かんたんで つかう できごとの のこり
let score = 0;
let questionCount = 0; // むずかしいで、あわせる もんだいと よむ もんだいを こうたいに だす ため
let question = null; // { minutes, text, voice, routine?, isReading }
let minutes = 0; // はりが さしている じかん（0〜719、0 は 12じ）
let handAngles = { hour: 0, minute: 0 }; // まわりすぎて ぎゃくまわり しないように つづけて かぞえる
let draggedHand = null; // 'hour' | 'minute'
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
      </div>
      <button class="clock-done" type="button" hidden>できた！</button>`;
    starsElement = section.querySelector('.quiz-stars');
    guideText = section.querySelector('.question-text');
    pictureElement = section.querySelector('.routine-card');
    clockElement = section.querySelector('.clock');
    doneButton = section.querySelector('.clock-done');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    doneButton.addEventListener('click', check);
    pictureElement.addEventListener('click', (event) => {
      const choice = event.target.closest('.clock-choice');
      if (choice) answerReading(choice);
    });
    difficulty = createDifficultyPicker(section, { storageKey: 'asobiba-clock-level', onChange: startSet });

    const svg = clockElement.querySelector('svg');
    svg.addEventListener('pointerdown', (event) => {
      if (isLocked || question?.isReading || dragPointer !== null) return;
      event.preventDefault();
      dragPointer = event.pointerId;
      try {
        svg.setPointerCapture(event.pointerId);
      } catch {
        // つかめなくても、はなしたときに こたえあわせ する
      }
      draggedHand = difficulty.level() === EASY ? 'hour' : handNear(event);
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
      showTime(minutes); // ぴたっと とまる ところへ
      // かんたんは はなしたら こたえあわせ。ほかは 2ほん あわせてから「できた！」
      if (difficulty.level() === EASY) check();
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
  },
  enter: startSet,
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

function startSet() {
  score = 0;
  questionCount = 0;
  questions = [];
  question = null;
  ask();
}

// ---- じかんの ことば ----

const hourOf = (time) => Math.floor(time / 60) % 12 || 12;

/** 3じ、3じはん、3じ25ふん、3じ10ぷん */
function timeText(time, { useHalf = false } = {}) {
  const minute = time % 60;
  if (minute === 0) return `${hourOf(time)}じ`;
  if (minute === 30 && useHalf) return `${hourOf(time)}じはん`;
  return `${hourOf(time)}じ${minute}${minute % 10 === 5 ? 'ふん' : 'ぷん'}`;
}

const digitalText = (time) => `${hourOf(time)}:${String(time % 60).padStart(2, '0')}`;

// ---- もんだいを だす ----

function ask() {
  const level = difficulty.level();
  isLocked = false;
  starsElement.innerHTML = scoreStars(score, QUESTIONS_PER_SET);
  clockElement.querySelectorAll('.clock-number').forEach((number) =>
    number.classList.remove('hint', 'hint-minute', 'correct'),
  );
  pictureElement.classList.remove('digital-card', 'choices-card');

  if (level === EASY) {
    if (questions.length === 0) questions = shuffle(ROUTINES.filter((other) => other !== question?.routine));
    const routine = questions.pop();
    question = { routine, minutes: (routine.hour % 12) * 60, text: routine.text, isReading: false };
    pictureElement.innerHTML = `${routine.picture}<span>${routine.text}</span>`;
    doneButton.hidden = true;
    showTime(0);
    later(
      () => say(`${routine.text}は ${routine.hour}じ`, `${routine.voice}。 みじかい あかい はりを ${routine.hour}に あわせてね`),
      300,
    );
    return;
  }

  const isReading = level === HARD && questionCount % 2 === 1;
  questionCount++;
  question = { minutes: randomTime(MINUTE_STEP[level], question?.minutes), isReading };
  question.text = timeText(question.minutes, { useHalf: level === NORMAL });

  if (isReading) {
    // とけいを よむ：はりは うごかせない
    showTime(question.minutes);
    doneButton.hidden = true;
    pictureElement.classList.add('choices-card');
    pictureElement.innerHTML = `<div class="clock-choices">${shuffle(readingChoices(question.minutes))
      .map((time) => `<button class="clock-choice" type="button" data-minutes="${time}">${timeText(time)}</button>`)
      .join('')}</div>`;
    later(() => say('いま なんじ？', 'とけいを よんでね。 いま なんじ なんぷん？'), 300);
    return;
  }

  // はりを あわせる：12じから はじめる
  showTime(0);
  doneButton.hidden = false;
  pictureElement.classList.add('digital-card');
  pictureElement.innerHTML = `<b class="digital-time">${digitalText(question.minutes)}</b><span>${question.text}</span>`;
  later(
    () =>
      say(
        `${question.text}に あわせてね`,
        `${question.text}に あわせてね。 ながい はりと みじかい はりを まわして、 できたら 「できた」を おしてね`,
      ),
    300,
  );
}

/** step ふん きざみの じかん（12じ ちょうどと、まえと おなじ じかんは だされない） */
function randomTime(step, previous) {
  let time;
  do {
    time = randomIndex(MINUTES_PER_HALF_DAY / step) * step;
  } while (time === 0 || time === previous);
  return time;
}

/** よむ もんだいの こたえ 3つ。まちがえやすい よみかたを まぜる */
function readingChoices(time) {
  const hour = Math.floor(time / 60);
  const minute = time % 60;
  const wrap = (value) => ((value % MINUTES_PER_HALF_DAY) + MINUTES_PER_HALF_DAY) % MINUTES_PER_HALF_DAY;
  const candidates = [
    // ながい はりが さしている すうじを、そのまま ふんと よんでしまう（25ふん → 5ふん）
    minute % 5 === 0 && minute / 5 !== minute && minute !== 0 ? wrap(hour * 60 + minute / 5) : null,
    // みじかい はりが つぎの すうじに ちかいので、1じかん さきと よんでしまう
    wrap(time + (minute >= 30 ? 60 : -60)),
    // ながい はりと みじかい はりを とりちがえる
    wrap(((minute / 5) % 12) * 60 + (hour % 12) * 5),
    wrap(time + 30),
  ];
  const choices = [time];
  for (const candidate of candidates) {
    if (candidate !== null && candidate !== 0 && !choices.includes(candidate)) choices.push(candidate);
    if (choices.length === 3) break;
  }
  while (choices.length < 3) {
    const extra = randomTime(DRAG_MINUTE_STEP);
    if (!choices.includes(extra)) choices.push(extra);
  }
  return choices;
}

// ---- はりを うごかす ----

/** ゆびの かくど（12が 0、とけいまわり） */
function pointerAngle({ clientX, clientY }) {
  const svg = clockElement.querySelector('svg');
  const point = new DOMPoint(clientX, clientY).matrixTransform(svg.getScreenCTM().inverse());
  const degrees = (Math.atan2(point.x - CENTER, CENTER - point.y) * 180) / Math.PI;
  return { angle: (degrees + 360) % 360, distance: Math.hypot(point.x - CENTER, point.y - CENTER) };
}

const angleGap = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

/** さわった ところに ちかい はり */
function handNear(event) {
  const { angle, distance } = pointerAngle(event);
  const hourGap = angleGap(angle, (minutes % MINUTES_PER_HALF_DAY) * 0.5);
  const minuteGap = angleGap(angle, (minutes % 60) * 6);
  if (Math.abs(hourGap - minuteGap) < HAND_OVERLAP) return distance > MINUTE_HAND_REACH ? 'minute' : 'hour';
  return hourGap < minuteGap ? 'hour' : 'minute';
}

/** つかんだ はりを ゆびの ほうに むける（はなすと ぴたっと とまる） */
function turnHandToward(event) {
  const { angle } = pointerAngle(event);
  const before = minutes;
  if (draggedHand === 'minute') {
    // 12を こえて まわすと じかんも かわる
    const minute = (Math.round(angle / 6 / DRAG_MINUTE_STEP) * DRAG_MINUTE_STEP) % 60;
    const change = ((((minute - (minutes % 60)) % 60) + 90) % 60) - 30;
    minutes = (((minutes + change) % MINUTES_PER_HALF_DAY) + MINUTES_PER_HALF_DAY) % MINUTES_PER_HALF_DAY;
    rotateHand('minute', angle);
    rotateHand('hour', minutes * 0.5);
  } else {
    const hour = Math.round(angle / 30) % 12;
    const change = ((((hour - Math.floor(minutes / 60)) % 12) + 18) % 12) - 6;
    minutes = (((minutes + change * 60) % MINUTES_PER_HALF_DAY) + MINUTES_PER_HALF_DAY) % MINUTES_PER_HALF_DAY;
    rotateHand('hour', difficulty.level() === EASY ? angle : angle + (minutes % 60) * 0.5);
  }
  if (minutes !== before) tone(1400, { duration: 0.03, volume: 0.08 }); // かちっ
}

function showTime(time) {
  minutes = time;
  rotateHand('hour', minutes * 0.5);
  rotateHand('minute', (minutes % 60) * 6);
}

/** angle（0〜360）の ほうへ、ちかい まわりかたで むける */
function rotateHand(hand, angle) {
  const turn = ((((angle - handAngles[hand]) % 360) + 540) % 360) - 180;
  handAngles[hand] += turn;
  clockElement.querySelector(`.${hand}-hand`).style.transform = `rotate(${handAngles[hand]}deg)`;
}

// ---- こたえあわせ ----

function check() {
  if (isLocked || !question || question.isReading) return;
  if (minutes !== question.minutes) {
    playWrong();
    const hourNumber = clockElement.querySelector(`.clock-number[data-hour="${hourOf(question.minutes)}"]`);
    hourNumber.classList.add('hint');
    if (difficulty.level() === EASY) {
      speak(`いまは ${hourOf(minutes)}じ。 ${hourOf(question.minutes)}は ひかっている ところ だよ`);
      return;
    }
    const minuteNumber = (question.minutes % 60) / 5 || 12;
    clockElement.querySelector(`.clock-number[data-hour="${minuteNumber}"]`).classList.add('hint-minute');
    speak(
      `いまは ${timeText(minutes)}。 ながい あおい はりは ${minuteNumber}、 みじかい あかい はりは ${hourOf(question.minutes)}の ちかく だよ`,
    );
    return;
  }
  succeed(`せいかい！ ${question.routine ? question.routine.voice : question.text}だね`);
}

function answerReading(choice) {
  if (isLocked) return;
  const time = Number(choice.dataset.minutes);
  if (time !== question.minutes) {
    playWrong();
    choice.disabled = true;
    restartAnimation(choice, 'shake');
    speak(`${timeText(time)}じゃ ないよ。 みじかい はりと ながい はりを よく みてね`);
    return;
  }
  choice.classList.add('correct');
  succeed(`せいかい！ ${question.text}だね`);
}

function succeed(message) {
  isLocked = true;
  clockElement.querySelector(`.clock-number[data-hour="${hourOf(question.minutes)}"]`).classList.add('correct');
  score++;
  starsElement.innerHTML = scoreStars(score, QUESTIONS_PER_SET);
  restartAnimation(pictureElement, 'hop');
  popConfettiAt(clockElement, 20);
  playSuccess();
  // ぼーん（じかんの かずだけ ならすと ながいので 2かいだけ）
  tone(523, { duration: 0.6, type: 'triangle', volume: 0.12, delay: 0.5 });
  tone(523, { duration: 0.6, type: 'triangle', volume: 0.12, delay: 1.1 });
  later(() => speak(message), 200);

  if (score < QUESTIONS_PER_SET) {
    later(ask, 3000);
    return;
  }
  later(popConfettiAtCenter, 1200);
  later(() => speak('すごい！ とけいの はかせ だね！'), 3000);
  later(giveSticker, 4600);
  later(startSet, 7000);
}
