// おやこ：どうぶつの あかちゃんを みて、おかあさんを えらぶ
import { findAnimal } from '../assets/animals.js';
import { createChoiceQuiz } from '../core/choice-quiz.js';
import { pickDifferent, shuffle } from '../core/random.js';

const QUESTIONS_PER_SET = 5;
const CHOICE_COUNT = 3;

// ---- あかちゃんの絵（200 x 200） ----

/** よだれかけ */
const BIB = `
  <path d="M70 168 Q100 158 130 168 Q132 196 100 198 Q68 196 70 168Z" fill="#fff" stroke="#ffa3b8" stroke-width="4"/>
  <circle cx="100" cy="182" r="5" fill="#ffa3b8"/>`;

/** おやの顔を ちいさくして、よだれかけを つける */
const babyOf = (animal) => `<g transform="translate(30 22) scale(.7)">${animal.face}</g>${BIB}`;

const HEN = `
  <path d="M78 46 Q80 20 96 32 Q102 12 116 30 Q132 22 126 50Z" fill="#ff3b30"/>
  <circle cx="100" cy="110" r="70" fill="#fff" stroke="#e8e0d0" stroke-width="3"/>
  <circle cx="74" cy="98" r="8" fill="#2b1d0e"/><circle cx="126" cy="98" r="8" fill="#2b1d0e"/>
  <circle cx="76" cy="95" r="3" fill="#fff"/><circle cx="128" cy="95" r="3" fill="#fff"/>
  <path d="M84 116 L116 116 L100 140Z" fill="#ffb21f"/>
  <path d="M94 140 Q100 168 108 140Z" fill="#ff3b30"/>`;

const TADPOLE = `
  <path d="M128 112 Q160 96 178 120 Q160 112 150 128 Q166 140 184 136 Q160 150 128 128Z" fill="#4a4a5a"/>
  <ellipse cx="96" cy="118" rx="46" ry="38" fill="#4a4a5a"/>
  <circle cx="82" cy="106" r="11" fill="#fff"/><circle cx="108" cy="106" r="11" fill="#fff"/>
  <circle cx="83" cy="108" r="5" fill="#2b1d0e"/><circle cx="107" cy="108" r="5" fill="#2b1d0e"/>
  <path d="M84 130 Q96 138 108 130" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;

const face = (id) => findAnimal(id).face;

const FAMILIES = [
  { baby: 'こいぬ', parent: 'いぬ', parentPicture: face('dog'), babyPicture: babyOf(findAnimal('dog')) },
  { baby: 'こねこ', parent: 'ねこ', parentPicture: face('cat'), babyPicture: babyOf(findAnimal('cat')) },
  { baby: 'こぶた', parent: 'ぶた', parentPicture: face('pig'), babyPicture: babyOf(findAnimal('pig')) },
  { baby: 'こうし', parent: 'うし', parentPicture: face('cow'), babyPicture: babyOf(findAnimal('cow')) },
  { baby: 'こひつじ', parent: 'ひつじ', parentPicture: face('sheep'), babyPicture: babyOf(findAnimal('sheep')) },
  { baby: 'こぐま', parent: 'くま', parentPicture: face('bear'), babyPicture: babyOf(findAnimal('bear')) },
  { baby: 'こざる', parent: 'さる', parentPicture: face('monkey'), babyPicture: babyOf(findAnimal('monkey')) },
  { baby: 'こうさぎ', parent: 'うさぎ', parentPicture: face('rabbit'), babyPicture: babyOf(findAnimal('rabbit')) },
  { baby: 'ひよこ', parent: 'にわとり', parentPicture: HEN, babyPicture: face('chick') },
  { baby: 'おたまじゃくし', parent: 'かえる', parentPicture: face('frog'), babyPicture: TADPOLE },
];

const HEART = '<path class="oyako-heart" d="M100 40 C100 24 76 18 72 36 C68 52 100 66 100 66 C100 66 132 52 128 36 C124 18 100 24 100 40Z" fill="#ff6f86"/>';

const quiz = createChoiceQuiz({
  questionsPerSet: QUESTIONS_PER_SET,
  makeQuestion(previous) {
    const family = pickDifferent(FAMILIES, previous?.family);
    const others = shuffle(FAMILIES.filter((other) => other !== family)).slice(0, CHOICE_COUNT - 1);
    return {
      family,
      text: `${family.baby}の おかあさんは？`,
      voice: `${family.baby}の おかあさんは どれかな？`,
      prompt: `<svg viewBox="0 0 200 200" class="oyako-baby">${family.babyPicture}${HEART}</svg>`,
      choices: shuffle([family, ...others]).map((choice) => ({
        html: `<svg viewBox="0 0 200 200">${choice.parentPicture}</svg>`,
        isCorrect: choice === family,
      })),
      praise: `あたり！ ${family.parent}さんが ${family.baby}の おかあさん。 よかったね`,
      hint: `ちがうよ。 ${family.baby}に にている のは どれかな？`,
    };
  },
});

export const parentChild = {
  id: 'oyako',
  title: 'おやこ',
  color: '#ff8ab0',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(4 20) scale(.66)">${face('cat')}</g>
      <g transform="translate(112 60) scale(.48)">${babyOf(findAnimal('cat'))}</g>
      <path d="M128 38 C128 30 116 27 114 36 C112 44 128 51 128 51 C128 51 144 44 142 36 C140 27 128 30 128 38Z" fill="#ff6f86"/>
    </svg>`,
  padded: true,
  mount: quiz.mount,
  enter: quiz.enter,
};
