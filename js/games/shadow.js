// かげあて：まっくろな かげを みて、なにの かげか えらぶ。あたると いろが つく
import { ANIMALS } from '../assets/animals.js';
import { GROCERIES } from '../assets/groceries.js';
import { VEHICLES } from '../assets/vehicles.js';
import { createChoiceQuiz } from '../core/choice-quiz.js';
import { pick, pickDifferent, shuffle } from '../core/random.js';

const QUESTIONS_PER_SET = 5;
const CHOICE_COUNT = 3;

// えらぶものは おなじ なかまから だす（どうぶつ なら どうぶつ だけ）
const CATEGORIES = [
  ANIMALS.map((animal) => ({ name: animal.name, viewBox: '0 0 200 200', picture: animal.face })),
  VEHICLES.map((vehicle) => ({ name: vehicle.name, viewBox: '0 0 240 140', picture: vehicle.picture })),
  GROCERIES.map((grocery) => ({ name: grocery.name, viewBox: '0 0 100 100', picture: grocery.picture })),
];

const itemSvg = (item, className = '') => `<svg class="${className}" viewBox="${item.viewBox}">${item.picture}</svg>`;

const quiz = createChoiceQuiz({
  questionsPerSet: QUESTIONS_PER_SET,
  makeQuestion(previous) {
    const category = pick(CATEGORIES);
    const item = pickDifferent(category, previous?.item);
    const others = shuffle(category.filter((other) => other !== item)).slice(0, CHOICE_COUNT - 1);
    return {
      item,
      text: 'これは なんの かげ？',
      voice: 'これは なんの かげかな？',
      prompt: itemSvg(item, 'shadow-picture'),
      choices: shuffle([item, ...others]).map((choice) => ({ html: itemSvg(choice), isCorrect: choice === item })),
      praise: `あたり！ ${item.name}の かげ でした`,
      hint: 'ちがうよ。 かげの かたちを よく みてね',
    };
  },
});

export const shadow = {
  id: 'kage',
  title: 'かげあて',
  color: '#56708a',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(0 26) scale(.54)" style="filter: brightness(0)" opacity=".8">${ANIMALS[0].face}</g>
      <text x="104" y="96" font-size="44" fill="#fff" font-weight="bold">?</text>
      <g transform="translate(124 56) scale(.36)">${ANIMALS[0].face}</g>
    </svg>`,
  padded: true,
  mount: quiz.mount,
  enter: quiz.enter,
};
