// 「つぎは これを さわってね」を 1つずつ じゅんばんに進める（トイレ・おやすみ・てあらい で使う）
// 次にさわるものは tap-hint クラスで光らせる（css/components.css）
import { later } from './timers.js';

/**
 * @typedef {object} SequenceStep
 * @property {string} target さわるもの（area の中の要素を選ぶ セレクター）
 * @property {string} guide 画面に出す説明
 * @property {string} [voice] 読み上げる説明（なければ guide）
 * @property {() => number | void} action さわったときにすること。次へ進むまでのミリ秒を返す
 */

/**
 * @param {HTMLElement} area
 * @param {object} options
 * @param {(text: string, voice?: string) => void} options.say
 * @param {() => void} options.onFinish さいごの手順が おわったとき
 */
export function createSequence(area, { say, onFinish }) {
  let steps = [];
  let index = 0;
  let isWaiting = true; // 前の手順の うごきが おわるまで、さわれなくする

  const highlight = (selector) => {
    for (const element of area.querySelectorAll('.tap-hint')) element.classList.remove('tap-hint');
    if (selector) area.querySelector(selector)?.classList.add('tap-hint');
  };

  const showStep = () => {
    const step = steps[index];
    isWaiting = false;
    highlight(step.target);
    say(step.guide, step.voice);
  };

  area.addEventListener('pointerdown', (event) => {
    const step = steps[index];
    if (isWaiting || !step || !event.target.closest(step.target)) return;
    isWaiting = true;
    highlight(null);
    const wait = step.action() ?? 600;
    later(() => {
      index++;
      if (index < steps.length) showStep();
      else onFinish();
    }, wait);
  });

  return {
    /** @param {SequenceStep[]} newSteps */
    start(newSteps) {
      steps = newSteps;
      index = 0;
      showStep();
    },
  };
}
