// かず：くだものをタップして、1〜10まで数える
import { APPLE, FRUITS, fruitSvg } from '../assets/fruits.js';
import { playSuccess, playTap, speak, tone } from '../core/audio.js';
import { popConfetti, popConfettiAt } from '../core/effects.js';
import { pick, pickDifferent } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

// 数えるごとに音が上がっていく。semitones はドから半音いくつ分か
const NUMBERS = [
  { reading: 'いち', total: 'いっこ', semitones: 0 },
  { reading: 'にー', total: 'にこ', semitones: 2 },
  { reading: 'さん', total: 'さんこ', semitones: 4 },
  { reading: 'よん', total: 'よんこ', semitones: 5 },
  { reading: 'ごー', total: 'ごこ', semitones: 7 },
  { reading: 'ろく', total: 'ろっこ', semitones: 9 },
  { reading: 'なな', total: 'ななこ', semitones: 11 },
  { reading: 'はち', total: 'はっこ', semitones: 12 },
  { reading: 'きゅう', total: 'きゅうこ', semitones: 14 },
  { reading: 'じゅう', total: 'じゅっこ', semitones: 16 },
];
const DO_FREQUENCY = 523.25;
const MIN_COUNT_FOR_STICKER = 5;

let label;
let countElement;
let field;
let nextButton;

let goal = 0; // くだものの数
let count = 0; // 数えた数

const miniApple = (x, y) => `<g transform="translate(${x} ${y}) scale(.68)">${APPLE.picture}</g>`;

export const counting = {
  id: 'kazu',
  title: 'かず',
  color: 'var(--indigo)',
  icon: `
    <svg viewBox="0 0 200 160">
      ${miniApple(0, 40)}${miniApple(66, 20)}${miniApple(132, 40)}
      <circle cx="100" cy="128" r="24" fill="#fff"/>
      <text x="100" y="139" text-anchor="middle" font-size="32" font-weight="800" fill="#4f5bd5">3</text>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="count-header"><span class="count-label"></span><b class="count-number"></b></div>
      <div class="fruit-field"></div>
      <button class="next-button">つぎ ▶</button>`;
    label = section.querySelector('.count-label');
    countElement = section.querySelector('.count-number');
    field = section.querySelector('.fruit-field');
    nextButton = section.querySelector('.next-button');

    field.addEventListener('pointerdown', (event) => {
      const button = event.target.closest('.fruit');
      if (button) countFruit(button);
    });
    nextButton.addEventListener('click', () => {
      playTap();
      startRound();
    });
  },
  enter: startRound,
};

function startRound() {
  const possibleGoals = NUMBERS.map((_, index) => index + 1);
  goal = pickDifferent(possibleGoals, goal);
  count = 0;

  const fruit = pick(FRUITS);
  label.textContent = `${fruit.name} を かぞえよう`;
  countElement.textContent = count;
  nextButton.hidden = true;
  field.innerHTML =
    `<button class="fruit" aria-label="${fruit.name}">${fruitSvg(fruit)}<b></b></button>`.repeat(
      goal,
    );
  later(() => speak(`${fruit.name}は いくつかな？ さわって かぞえよう`), 300);
}

function countFruit(button) {
  if (button.classList.contains('on')) {
    tone(300, { duration: 0.1, volume: 0.1 }); // もう数えたくだもの
    return;
  }

  const { reading, semitones } = NUMBERS[count];
  count++;
  button.classList.add('on');
  button.querySelector('b').textContent = count;
  countElement.textContent = count;
  tone(DO_FREQUENCY * 2 ** (semitones / 12), { type: 'triangle' });
  speak(reading);
  popConfettiAt(button, 8);

  if (count === goal) finishRound();
}

function finishRound() {
  later(() => {
    speak(`ぜんぶで ${NUMBERS[goal - 1].total}！`);
    popConfetti(innerWidth / 2, innerHeight / 3, 30);
    playSuccess();
  }, 800);
  later(() => (nextButton.hidden = false), 1400);
  if (goal >= MIN_COUNT_FOR_STICKER) later(giveSticker, 2400);
}
