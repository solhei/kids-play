// はみがき：どうぶつの歯の ばいきんを、歯ブラシで ごしごし やっつける。ぶくぶく ぺー でおわり
import { ROUND_FACE_ANIMALS, animalSvg, findAnimal } from '../assets/animals.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playSuccess, playTap, speak, tone } from '../core/audio.js';
import { isPointerOver, restartAnimation } from '../core/dom.js';
import { floatSoapBubble, popConfettiAt } from '../core/effects.js';
import { pickDifferent, randomBetween, shuffle } from '../core/random.js';
import { enableRubbing } from '../core/rub.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const TEETH_PER_ROW = 6;
const GERM_COUNT = 6;
const RUBS_PER_GERM = 5;
const BRUSH_SOUND_INTERVAL = 90; // ミリ秒

// ---- 絵（口は 300 x 210 の座標で描く） ----

const TOOTH_WIDTH = 32;
const TOOTH_HEIGHT = 36;
const TOOTH_GAP = 3;

/** 歯の位置。口のはしほど、上の歯は下に、下の歯は上にずらして、口の形に合わせる */
const toothPlaces = (isUpper) =>
  Array.from({ length: TEETH_PER_ROW }, (_, index) => {
    const rowWidth = TEETH_PER_ROW * (TOOTH_WIDTH + TOOTH_GAP) - TOOTH_GAP;
    const x = 150 - rowWidth / 2 + index * (TOOTH_WIDTH + TOOTH_GAP);
    const centerX = x + TOOTH_WIDTH / 2;
    const curve = ((centerX - 150) / 100) ** 2 * 18;
    const y = isUpper ? 40 + curve : 130 - curve;
    return { x, y, centerX, centerY: y + TOOTH_HEIGHT / 2 };
  });

const TEETH = [...toothPlaces(true), ...toothPlaces(false)];

const germ = ({ centerX, centerY }) => `
  <g class="germ"><g transform="translate(${centerX} ${centerY})">
    <path d="M0 -17 V17 M-17 0 H17 M-12 -12 L12 12 M12 -12 L-12 12" stroke="#5c2d91" stroke-width="4" stroke-linecap="round"/>
    <circle r="11" fill="#9a5cf6"/>
    <circle cx="-4" cy="-2" r="2.6" fill="#fff"/><circle cx="4" cy="-2" r="2.6" fill="#fff"/>
    <path d="M-4 5 Q0 2 4 5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>
  </g></g>`;

const sparkle = ({ centerX, centerY }) => `
  <path transform="translate(${centerX + 6} ${centerY - 8})" d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3Z" fill="#fff8b0"/>`;

const mouthSvg = (germTeeth) => `
  <svg viewBox="0 0 300 210">
    <defs><clipPath id="mouth-inside"><ellipse cx="150" cy="105" rx="126" ry="80"/></clipPath></defs>
    <ellipse cx="150" cy="105" rx="144" ry="98" fill="#e94e6a"/>
    <ellipse cx="150" cy="105" rx="126" ry="80" fill="#7a1a2e"/>
    <g clip-path="url(#mouth-inside)">
      <ellipse cx="150" cy="128" rx="72" ry="28" fill="#ff6f86"/>
      <ellipse cx="150" cy="18" rx="140" ry="42" fill="#ff8fa3"/>
      <ellipse cx="150" cy="192" rx="140" ry="42" fill="#ff8fa3"/>
      ${TEETH.map(({ x, y }) => `<rect x="${x}" y="${y}" width="${TOOTH_WIDTH}" height="${TOOTH_HEIGHT}" rx="9" fill="#fff" stroke="#dfe3ee" stroke-width="2"/>`).join('')}
    </g>
    <g class="sparkles">${[0, 3, 7, 10].map((index) => sparkle(TEETH[index])).join('')}</g>
    ${germTeeth.map(germ).join('')}
  </svg>`;

const TOOTHBRUSH = `
  <svg viewBox="0 0 120 60">
    <rect x="6" y="6" width="44" height="18" rx="4" fill="#fff" stroke="#9cc9ee" stroke-width="2"/>
    <path d="M14 8 V22 M22 8 V22 M30 8 V22 M38 8 V22 M46 8 V22" stroke="#bfe0f8" stroke-width="2"/>
    <rect x="2" y="24" width="52" height="12" rx="6" fill="#2f8cff"/>
    <path d="M50 26 L116 34 Q120 40 114 42 L50 36Z" fill="#2f8cff"/>
    <circle cx="100" cy="37" r="3" fill="#fff" opacity=".7"/>
  </svg>`;

const CUP = `
  <svg viewBox="0 0 100 100">
    <path d="M18 22 L82 22 L74 92 Q73 96 68 96 L32 96 Q27 96 26 92Z" fill="#9fe0ff" stroke="#2f8cff" stroke-width="5" stroke-linejoin="round"/>
    <path d="M22 42 L78 42 L74 90 L26 90Z" fill="#56b4f5" opacity=".7"/>
    <ellipse cx="50" cy="22" rx="32" ry="6" fill="#dff4ff" stroke="#2f8cff" stroke-width="5"/>
  </svg>`;

let guideText;
let area;
let patientElement;
let mouth;
let cup;
let rubbing;
let guide = '';

let patient = null;
let phase = 'brush'; // brush → rinse → done
let lastSoundTime = 0;

export const toothbrushing = {
  id: 'hamigaki',
  title: 'はみがき',
  color: '#3aa0d8',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(14 8) scale(.7)">${findAnimal('pig').face}</g>
      <g transform="translate(92 70) rotate(-30) scale(1)">${TOOTHBRUSH.replace(/<\/?svg[^>]*>/g, '')}</g>
      <g fill="#fff"><circle cx="150" cy="40" r="12"/><circle cx="174" cy="58" r="8"/><circle cx="160" cy="18" r="6"/></g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="brush-area">
        <div class="brush-patient"></div>
        <div class="mouth"></div>
        <button class="rinse-cup" aria-label="コップ" hidden>${CUP}</button>
        <div class="toothbrush">${TOOTHBRUSH}</div>
      </div>`;
    guideText = section.querySelector('.question-text');
    area = section.querySelector('.brush-area');
    patientElement = section.querySelector('.brush-patient');
    mouth = section.querySelector('.mouth');
    cup = section.querySelector('.rinse-cup');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    cup.addEventListener('pointerdown', rinse);
    rubbing = enableRubbing(area, {
      selector: '.germ',
      rubsNeeded: RUBS_PER_GERM,
      margin: 0.4,
      cursor: section.querySelector('.toothbrush'),
      onStroke: brushSound,
      onRub: (germElement) => restartAnimation(germElement, 'hit'),
      onDone: removeGerm,
    });
  },
  enter: startRound,
  leave() {
    rubbing.setEnabled(false);
  },
};

function showGuide(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(voice);
}

function startRound() {
  patient = pickDifferent(ROUND_FACE_ANIMALS, patient);
  phase = 'brush';
  patientElement.innerHTML = `${animalSvg(patient)}<span class="say-ah">あーん</span>`;
  mouth.innerHTML = mouthSvg(shuffle(TEETH).slice(0, GERM_COUNT));
  mouth.classList.remove('shiny');
  cup.hidden = true;
  rubbing.setEnabled(true);
  guideText.textContent = 'ごしごし みがこう';
  later(
    () =>
      showGuide(
        'ごしごし みがこう',
        `${patient.name}さん、 はみがき しようね。 あーん。 ばいきんを ごしごし やっつけよう`,
      ),
    300,
  );
}

// ---- みがく ----

function brushSound(event) {
  if (phase !== 'brush' || !isPointerOver(mouth, event)) return;
  const now = performance.now();
  if (now - lastSoundTime < BRUSH_SOUND_INTERVAL) return;
  lastSoundTime = now;
  noise({ duration: 0.07, volume: 0.12, cutoff: 6000 }); // しゃか
  floatSoapBubble(event.clientX, event.clientY);
}

function removeGerm() {
  tone(500, { duration: 0.2, type: 'triangle', volume: 0.18, slide: 2.2 }); // ぽんっ
  const remaining = mouth.querySelectorAll('.germ:not(.rubbed)').length;
  if (remaining === 0) later(startRinse, 500);
  else if (remaining === GERM_COUNT / 2) speak('あと すこし！');
}

// ---- ぶくぶく ぺー ----

function startRinse() {
  phase = 'rinse';
  rubbing.setEnabled(false);
  cup.hidden = false;
  showGuide('ぶくぶく ぺー', 'ばいきん いなくなったね。 コップで ぶくぶく ぺー しよう');
}

function rinse() {
  if (phase !== 'rinse') return;
  phase = 'done';
  playTap();
  cup.hidden = true;
  speak('ぶくぶく ぶくぶく、 ぺー！');

  const rect = mouth.getBoundingClientRect();
  for (let i = 0; i < 18; i++) {
    later(() => {
      noise({ duration: 0.12, volume: 0.1, cutoff: 700 });
      floatSoapBubble(
        randomBetween(rect.left + rect.width * 0.25, rect.right - rect.width * 0.25),
        randomBetween(rect.top + rect.height * 0.3, rect.bottom - rect.height * 0.2),
      );
    }, i * 80);
  }
  later(finishRound, 2000);
}

function finishRound() {
  mouth.classList.add('shiny');
  patientElement.querySelector('.say-ah').textContent = 'ぴかぴか！';
  guideText.textContent = 'ぴかぴか！';
  restartAnimation(patientElement, 'bounce');
  popConfettiAt(mouth, 30);
  playSuccess();
  later(() => patient.playSound(), 500);
  later(() => speak('ぴかぴかに なったよ！ ありがとう！'), 800);
  later(giveSticker, 3400);
  later(startRound, 6000);
}
