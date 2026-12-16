// いろ・かたち：「あかは どれ？」「まるは どれ？」のクイズ。5問せいかいでシール
import { COLORS, SHAPES, scoreStars, shapeSvg } from '../assets/shapes.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playSuccess, playWrong, speak } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfetti, popConfettiAt } from '../core/effects.js';
import { pick, randomBetween, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const QUESTIONS_PER_SET = 5;

let starsElement;
let questionElement;
let choicesElement;

let question = null; // { answer, choices: [{ shape, color, isCorrect }] }
let score = 0;
let isLocked = false; // せいかいしてから次の問題が出るまで、さわれなくする

export const colorShapeQuiz = {
  id: 'iro',
  title: 'いろ・かたち',
  color: 'var(--purple)',
  icon: `
    <svg viewBox="0 0 200 160">
      <path d="M140 14 L184 92 L96 92Z" fill="#ffd21f" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="62" cy="92" r="42" fill="#ff4d4d" stroke="#fff" stroke-width="6"/>
      <rect x="108" y="96" width="54" height="54" rx="8" fill="#2f8cff" stroke="#fff" stroke-width="6"/>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="quiz-stars"></div>
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="choices"></div>`;
    starsElement = section.querySelector('.quiz-stars');
    questionElement = section.querySelector('.question-text');
    choicesElement = section.querySelector('.choices');

    section.querySelector('.replay-button').addEventListener('click', speakQuestion);
    choicesElement.addEventListener('pointerdown', (event) => {
      const button = event.target.closest('.choice');
      if (button && !isLocked) answer(button);
    });
  },
  enter: startSet,
};

function startSet() {
  setScore(0);
  askQuestion();
}

function setScore(value) {
  score = value;
  starsElement.innerHTML = scoreStars(score, QUESTIONS_PER_SET);
}

// ---- 出題 ----

function askQuestion() {
  const previousAnswer = question?.answer;
  do {
    question = Math.random() < 0.5 ? createColorQuestion() : createShapeQuestion();
  } while (question.answer === previousAnswer);

  isLocked = false;
  questionElement.textContent = `${question.answer} は どれ？`;
  choicesElement.innerHTML = question.choices
    .map(
      ({ shape, color }, index) =>
        `<button class="choice" data-index="${index}">${shapeSvg(shape, color.value)}</button>`,
    )
    .join('');
  later(speakQuestion, 300);
}

/** 色を当てる問題。形はばらばらにする */
function createColorQuestion() {
  const colors = shuffle(COLORS);
  const target = pick(colors);
  return {
    answer: target.name,
    choices: colors.map((color) => ({ color, shape: pick(SHAPES), isCorrect: color === target })),
  };
}

/** 形を当てる問題。色はばらばらにする */
function createShapeQuestion() {
  const shapes = shuffle(SHAPES).slice(0, 4);
  const target = pick(shapes);
  return {
    answer: target.name,
    choices: shapes.map((shape) => ({ shape, color: pick(COLORS), isCorrect: shape === target })),
  };
}

const speakQuestion = () => speak(`${question.answer}は どれ？`);

// ---- 答え ----

function answer(button) {
  if (!question.choices[button.dataset.index].isCorrect) {
    restartAnimation(button, 'wrong');
    playWrong();
    later(() => speak(`ちがうよ。 ${question.answer}は どれ？`), 200);
    return;
  }

  isLocked = true;
  button.classList.add('correct');
  popConfettiAt(button, 20);
  playSuccess();
  setScore(score + 1);

  if (score < QUESTIONS_PER_SET) {
    later(() => speak(`せいかい！ ${question.answer}！`), 150);
    later(askQuestion, 1900);
  } else {
    celebrate();
  }
}

function celebrate() {
  later(() => speak('すごい！ ぜんぶ できたね！'), 200);
  for (let i = 0; i < 5; i++) {
    later(
      () => {
        const x = randomBetween(40, innerWidth - 40);
        const y = randomBetween(80, innerHeight * 0.6);
        popConfetti(x, y, 24);
      },
      300 + i * 200,
    );
  }
  later(giveSticker, 1600);
  later(startSet, 3400);
}
