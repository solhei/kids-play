// 「どれかな？」と、いくつかの中から1つえらぶ クイズの ひながた（おやこ・かげあて で使う）
// 上に お題（prompt）、下に えらぶもの（choices）。決まった数だけ せいかいすると シール
import { scoreStars } from '../assets/shapes.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playSuccess, playWrong, speak } from './audio.js';
import { restartAnimation } from './dom.js';
import { popConfettiAt, popConfettiAtCenter } from './effects.js';
import { giveSticker } from './stickers.js';
import { later } from './timers.js';

/**
 * @typedef {object} Question
 * @property {string} text 画面に出す問題
 * @property {string} [voice] 読み上げる問題（なければ text）
 * @property {string} prompt お題の HTML
 * @property {{ html: string, isCorrect: boolean }[]} choices
 * @property {string} praise せいかいしたときの ことば
 * @property {string} [hint] まちがえたときの ことば
 */

/**
 * @param {object} options
 * @param {number} options.questionsPerSet
 * @param {(previous: Question | null) => Question} options.makeQuestion
 * @returns {{ mount(section: HTMLElement): void, enter(): void }}
 */
export function createChoiceQuiz({ questionsPerSet, makeQuestion }) {
  let starsElement;
  let questionElement;
  let promptElement;
  let choicesElement;
  let question = null;
  let score = 0;
  let isLocked = false; // せいかいしてから 次の問題が出るまで、さわれなくする

  const speakQuestion = () => speak(question.voice ?? question.text);

  const setScore = (value) => {
    score = value;
    starsElement.innerHTML = scoreStars(score, questionsPerSet);
  };

  const ask = () => {
    question = makeQuestion(question);
    isLocked = false;
    questionElement.textContent = question.text;
    promptElement.className = 'quiz-prompt';
    promptElement.innerHTML = question.prompt;
    choicesElement.style.setProperty('--count', question.choices.length);
    choicesElement.innerHTML = question.choices
      .map((choice, index) => `<button class="choice" data-index="${index}">${choice.html}</button>`)
      .join('');
    later(speakQuestion, 300);
  };

  const answer = (button) => {
    if (!question.choices[button.dataset.index].isCorrect) {
      restartAnimation(button, 'wrong');
      playWrong();
      later(() => speak(question.hint ?? `ちがうよ。 ${question.voice ?? question.text}`), 200);
      return;
    }
    isLocked = true;
    button.classList.add('correct');
    promptElement.classList.add('solved');
    popConfettiAt(button, 20);
    playSuccess();
    setScore(score + 1);
    later(() => speak(question.praise), 150);

    if (score < questionsPerSet) {
      later(ask, 2400);
      return;
    }
    later(popConfettiAtCenter, 900);
    later(() => speak('すごい！ ぜんぶ できたね！'), 2200);
    later(giveSticker, 3800);
    later(start, 6200);
  };

  const start = () => {
    setScore(0);
    ask();
  };

  return {
    mount(section) {
      section.innerHTML = `
        <div class="quiz-stars"></div>
        <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
        <div class="quiz-prompt"></div>
        <div class="choices quiz-choices"></div>`;
      starsElement = section.querySelector('.quiz-stars');
      questionElement = section.querySelector('.question-text');
      promptElement = section.querySelector('.quiz-prompt');
      choicesElement = section.querySelector('.quiz-choices');

      section.querySelector('.replay-button').addEventListener('click', speakQuestion);
      choicesElement.addEventListener('pointerdown', (event) => {
        const button = event.target.closest('.choice');
        if (button && !isLocked) answer(button);
      });
    },
    enter: start,
  };
}
