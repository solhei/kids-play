// おりょうり：おなかの すいた どうぶつに、りょうりを つくって たべさせて あげる
// メニューを えらぶ → 手順（あらう・きる・いれる・まぜる・やく）→ どうぞ
import { ROUND_FACE_ANIMALS, animalSvg } from '../../assets/animals.js';
import { REPLAY_BUTTON } from '../../assets/replay-button.js';
import { playMiss, playPickUp, playSuccess, playTap, speak, tone } from '../../core/audio.js';
import { isPointerOver, restartAnimation } from '../../core/dom.js';
import { enableDragging } from '../../core/drag.js';
import { popConfettiAt } from '../../core/effects.js';
import { pickDifferent } from '../../core/random.js';
import { giveSticker } from '../../core/stickers.js';
import { later } from '../../core/timers.js';
import { DISHES } from './recipes.js';
import { STEPS } from './steps.js';

const DISH_PLACE = { x: 0.5, y: 0.75 }; // どうぞ するときの おさらの位置

let guideText;
let kitchen;
let customerElement;
let stage; // メニュー・手順・どうぞ の画面が入るところ
let dragging = null; // 今の画面で使っているドラッグ（画面を離れるときに止める）
let guide = '';

let customer = null;
let dish = null;
let stepIndex = 0;

export const cooking = {
  id: 'cooking',
  title: 'おりょうり',
  color: '#f08c00',
  icon: `
    <svg viewBox="0 0 200 160">
      <path d="M40 40 Q36 10 70 18 Q84 0 104 14 Q130 4 134 30 Q160 34 150 58 L132 62 L60 62 L48 58 Q24 52 40 40Z" fill="#fff"/>
      <rect x="58" y="58" width="76" height="20" fill="#fff"/>
      <g transform="translate(40 76) scale(1.2 .8)">${DISHES[0].picture}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="kitchen">
        <div class="cook-customer"></div>
        <div class="cook-stage"></div>
      </div>`;
    guideText = section.querySelector('.question-text');
    kitchen = section.querySelector('.kitchen');
    customerElement = section.querySelector('.cook-customer');
    stage = section.querySelector('.cook-stage');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
  },
  enter: showMenu,
  leave() {
    dragging?.cancel();
  },
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(voice);
}

/** 前の画面を片づけて、新しい空の画面を出す */
function newStage(className) {
  dragging?.cancel();
  dragging = null;
  const element = document.createElement('div');
  element.className = className;
  stage.replaceChildren(element);
  return element;
}

// ---- メニューを えらぶ ----

function showMenu() {
  customer = pickDifferent(ROUND_FACE_ANIMALS, customer);
  kitchen.className = 'kitchen';
  customerElement.innerHTML = `${animalSvg(customer)}<span>おなか すいた〜</span>`;

  const menu = newStage('cook-menu');
  menu.innerHTML = DISHES.map(
    (each, index) => `
      <button class="menu-dish" data-index="${index}">
        <svg viewBox="0 0 100 100">${each.picture}</svg><span>${each.name}</span>
      </button>`,
  ).join('');
  menu.addEventListener('click', (event) => {
    const button = event.target.closest('.menu-dish');
    if (!button) return;
    playTap();
    startCooking(DISHES[button.dataset.index]);
  });

  guideText.textContent = 'なにを つくる？';
  later(() => say('なにを つくる？', `${customer.name}さんが おなか すいたって。 なにを つくる？`), 300);
}

// ---- つくる ----

function startCooking(chosen) {
  dish = chosen;
  stepIndex = 0;
  kitchen.classList.add('cooking');
  customerElement.querySelector('span').textContent = `${dish.name} たのしみ！`;
  speak(`${dish.name}を つくろう！`);
  later(runStep, 1600);
}

function runStep() {
  const step = dish.steps[stepIndex];
  const element = newStage(`cook-step cook-${step.type}`);
  say(step.guide, step.voice);
  dragging = STEPS[step.type](element, step, { done: finishStep, say }) ?? null;
}

function finishStep() {
  stepIndex++;
  tone(1046, { duration: 0.3, type: 'triangle', volume: 0.15 });
  if (stepIndex < dish.steps.length) later(runStep, 500);
  else later(serve, 500);
}

// ---- どうぞ ----

function serve() {
  kitchen.classList.remove('cooking');
  kitchen.classList.add('serving');
  customerElement.querySelector('span').textContent = 'わあ、 おいしそう！';
  playSuccess();

  const serving = newStage('cook-serve');
  serving.innerHTML = `
    <div class="served-dish" style="left: ${DISH_PLACE.x * 100}%; top: ${DISH_PLACE.y * 100}%">
      <svg viewBox="0 0 100 100">${dish.picture}</svg>
    </div>`;
  dragging = enableDragging(serving, {
    selector: '.served-dish:not(.eaten)',
    onPickUp: playPickUp,
    onDrop: dropDish,
  });
  say('どうぞ してね', `${dish.name}の できあがり！ ${customer.name}さんに どうぞ してね`);
}

/** どうぶつまで うごかしても、さわるだけでも、どうぞ できる */
function dropDish(element, event, isTap) {
  if (!isTap && !isPointerOver(customerElement, event)) {
    element.style.left = `${DISH_PLACE.x * 100}%`;
    element.style.top = `${DISH_PLACE.y * 100}%`;
    playMiss();
    return;
  }
  element.style.left = '50%';
  element.style.top = '45%';
  element.classList.add('eaten');
  eat();
}

function eat() {
  speak('いただきます！');
  customerElement.querySelector('span').textContent = 'もぐもぐ';
  for (let i = 0; i < 6; i++) {
    later(() => {
      tone(i % 2 ? 300 : 360, { duration: 0.12, type: 'triangle', volume: 0.2 }); // もぐ
      restartAnimation(customerElement, 'munch');
    }, 1200 + i * 260);
  }
  later(() => {
    customerElement.querySelector('span').textContent = 'おいしい！';
    restartAnimation(customerElement, 'bounce');
    popConfettiAt(customerElement, 30);
    playSuccess();
    customer.playSound();
    say('おいしい！', `おいしい！ ${dish.name}、 ありがとう！`);
  }, 3000);
  later(giveSticker, 5600);
  later(showMenu, 8200);
}
