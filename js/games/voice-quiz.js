// だれのこえ？：なきごえを聞いて、どのどうぶつか当てる。3問せいかいごとにシール
import { ANIMALS, animalSvg, findAnimal } from '../assets/animals.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playSuccess, playWrong, speak } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt } from '../core/effects.js';
import { pickDifferent, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { cancelLater, later } from '../core/timers.js';

const CHOICE_COUNT = 3;
const CORRECT_PER_STICKER = 3;

let choicesElement;

let target = null; // こえの主
let correctCount = 0;
let isLocked = false; // せいかいしてから次の問題が出るまで、さわれなくする

export const voiceQuiz = {
  id: 'koe',
  title: 'だれのこえ？',
  color: 'var(--rose)',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(0 22) scale(.62)">${findAnimal('cat').face}</g>
      <path d="M138 58 Q154 80 138 102 M156 42 Q184 80 156 118" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text">だれの こえかな？</span>${REPLAY_BUTTON}</div>
      <div class="choices choices-animals"></div>`;
    choicesElement = section.querySelector('.choices');

    section.querySelector('.replay-button').addEventListener('click', playVoice);
    choicesElement.addEventListener('pointerdown', (event) => {
      const button = event.target.closest('.choice');
      if (button && !isLocked) answer(button);
    });
  },
  enter: askQuestion,
};

function askQuestion() {
  isLocked = false;
  target = pickDifferent(ANIMALS, target);
  const others = shuffle(ANIMALS.filter((animal) => animal !== target)).slice(0, CHOICE_COUNT - 1);

  choicesElement.innerHTML = shuffle([target, ...others])
    .map(
      (animal) => `
        <button class="choice choice-animal" data-id="${animal.id}">
          ${animalSvg(animal)}<span>${animal.name}</span>
        </button>`,
    )
    .join('');
  later(() => speak('だれの こえかな？'), 300);
  later(playVoice, 1700);
}

function playVoice() {
  target.playSound();
  later(() => speak(target.cry), 250);
}

function answer(button) {
  cancelLater(); // 出題の声が残っていたら止める
  const animal = findAnimal(button.dataset.id);

  if (animal !== target) {
    restartAnimation(button, 'wrong');
    playWrong();
    later(() => speak(`${animal.name}じゃ ないよ。 よく きいてね`), 200);
    later(playVoice, 2400);
    return;
  }

  isLocked = true;
  correctCount++;
  button.classList.add('correct');
  popConfettiAt(button, 20);
  playSuccess();
  later(() => speak(`せいかい！ ${animal.name}！`), 150);

  if (correctCount % CORRECT_PER_STICKER === 0) {
    later(giveSticker, 1300);
    later(askQuestion, 3800);
  } else {
    later(askQuestion, 2400);
  }
}
