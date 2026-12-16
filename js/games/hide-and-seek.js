// かくれんぼ：しげみをタップして、かくれたどうぶつをさがす。2回見つけるごとにシール
import { ROUND_FACE_ANIMALS } from '../assets/animals.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playSuccess, speak } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt } from '../core/effects.js';
import { pickDifferent, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { cancelLater, later } from '../core/timers.js';

const HIDING_COUNT = 3;
const EMPTY_COUNT = 3;
const FOUND_PER_STICKER = 2;

const BUSH = `
  <g class="bush-leaf">
    <circle cx="46" cy="150" r="40" fill="#2f9a3c"/>
    <circle cx="154" cy="150" r="40" fill="#2f9a3c"/>
    <circle cx="76" cy="122" r="42" fill="#3fae4a"/>
    <circle cx="126" cy="120" r="44" fill="#3fae4a"/>
    <circle cx="100" cy="150" r="46" fill="#45b852"/>
    <rect x="10" y="150" width="180" height="50" fill="#45b852"/>
    <circle cx="70" cy="128" r="6" fill="#ff7ab6"/>
    <circle cx="132" cy="112" r="6" fill="#ffd21f"/>
    <circle cx="150" cy="150" r="6" fill="#fff"/>
  </g>`;

let questionElement;
let bushesElement;

let hiding = []; // しげみごとの、かくれているどうぶつ（いなければ null）
let target = null; // さがすどうぶつ
let foundCount = 0;
let isLocked = false; // 見つけてから次の問題が出るまで、さわれなくする

export const hideAndSeek = {
  id: 'kakure',
  title: 'かくれんぼ',
  color: 'var(--olive)',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(0 -20)">
        <ellipse cx="80" cy="60" rx="12" ry="30" fill="#f4eee6"/>
        <ellipse cx="80" cy="62" rx="6" ry="22" fill="#ffb7c6"/>
        <ellipse cx="116" cy="60" rx="12" ry="30" fill="#f4eee6"/>
        <ellipse cx="116" cy="62" rx="6" ry="22" fill="#ffb7c6"/>
      </g>
      <g transform="translate(0 -40)">${BUSH}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="bushes"></div>`;
    questionElement = section.querySelector('.question-text');
    bushesElement = section.querySelector('.bushes');

    section.querySelector('.replay-button').addEventListener('click', speakQuestion);
    bushesElement.addEventListener('pointerdown', (event) => {
      const bush = event.target.closest('.bush');
      if (bush && !isLocked) search(bush);
    });
  },
  enter: startRound,
};

function startRound() {
  isLocked = false;
  const previousTarget = target;
  const hidingAnimals = shuffle(ROUND_FACE_ANIMALS).slice(0, HIDING_COUNT);
  target = pickDifferent(hidingAnimals, previousTarget);
  hiding = shuffle([...hidingAnimals, ...Array(EMPTY_COUNT).fill(null)]);

  questionElement.textContent = `${target.name}さん どこかな？`;
  bushesElement.innerHTML = hiding.map(bushHtml).join('');
  later(speakQuestion, 300);
}

const bushHtml = (animal, index) => `
  <button class="bush" data-index="${index}" aria-label="しげみ">
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMax meet">
      <g class="hidden-animal">
        ${animal ? `<g transform="translate(40 88) scale(.6)">${animal.face}</g>` : ''}
      </g>
      ${BUSH}
    </svg>
  </button>`;

const speakQuestion = () => speak(`${target.name}さん、 どこかな？`);

function search(bush) {
  const animal = hiding[bush.dataset.index];
  restartAnimation(bush, 'shake');
  noise({ duration: 0.25, volume: 0.25, cutoff: 2500 }); // ガサガサ

  if (!animal) {
    later(() => speak('いないね'), 150);
    return;
  }

  bush.classList.add('open');
  animal.playSound();
  if (animal === target) {
    finishRound(bush);
  } else {
    later(() => speak(`${animal.name}さん だったね`), 300);
    later(() => bush.classList.remove('open'), 1700);
  }
}

function finishRound(bush) {
  cancelLater(); // 「いないね」などの声が残っていたら止める
  isLocked = true;
  foundCount++;
  popConfettiAt(bush, 24);
  playSuccess();
  later(() => speak(`みつけた！ ${target.name}さん！`), 300);
  later(revealEveryone, 1200);
  if (foundCount % FOUND_PER_STICKER === 0) later(giveSticker, 2000);
  later(startRound, 3600);
}

function revealEveryone() {
  [...bushesElement.children].forEach((bush, index) => {
    if (hiding[index]) bush.classList.add('open');
  });
}
