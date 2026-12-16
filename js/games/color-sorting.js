// いろわけ：いろいろな形を、おなじ色のかごにドラッグして入れる
import { COLORS, SHAPES, shapeSvg } from '../assets/shapes.js';
import { playFit, playMiss, playPickUp, playSuccess, speak } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { enableDragging } from '../core/drag.js';
import { popConfettiAt, popConfettiAtCenter } from '../core/effects.js';
import { pick, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

// 位置は、あそぶ範囲の幅・高さに対する割合（0〜1）で表す
const COLUMN_X = [0.18, 0.5, 0.82];
const ROW_Y = [0.14, 0.42];
const ITEMS_PER_BASKET = 2;
const BASKET_MARGIN = 20; // かごの少し外で離しても入るようにする（px）
const BASKET_MARGIN_TOP = 50;

let area;
let dragging;

let baskets = []; // { color, count }
let items = []; // { basketIndex, shape, x, y }
let remaining = 0; // まだ入れていない数

const basketPicture = (color) => `
  <path d="M14 40 L186 40 L166 146 Q164 150 158 150 L42 150 Q36 150 34 146Z" fill="${color}"/>
  <path d="M28 66 L172 66 M34 94 L166 94 M40 122 L160 122" stroke="rgba(0,0,0,.18)" stroke-width="6"/>
  <rect x="6" y="28" width="188" height="20" rx="10" fill="${color}" stroke="rgba(0,0,0,.2)" stroke-width="4"/>`;

export const colorSorting = {
  id: 'wake',
  title: 'いろわけ',
  color: 'var(--slate)',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(6 70) scale(.45)">${basketPicture('#ff4d4d')}</g>
      <g transform="translate(104 70) scale(.45)">${basketPicture('#ffd21f')}</g>
      <g stroke="#fff" stroke-width="4">
        <circle cx="52" cy="72" r="16" fill="#ff4d4d"/>
        <circle cx="148" cy="60" r="16" fill="#ffd21f"/>
        <circle cx="100" cy="32" r="16" fill="#2f8cff"/>
      </g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = '<div class="sorting-area"></div>';
    area = section.querySelector('.sorting-area');
    new ResizeObserver(updateItemSize).observe(area);
    dragging = enableDragging(area, {
      selector: '.sorting-item:not(.in)',
      onPickUp(element) {
        playPickUp();
        speak(basketFor(element).color.name);
      },
      onDrop: dropItem,
    });
  },
  enter: startRound,
  leave() {
    dragging.cancel();
  },
};

const itemOf = (element) => items[element.dataset.index];
const basketFor = (element) => baskets[itemOf(element).basketIndex];

function updateItemSize() {
  const { clientWidth: width, clientHeight: height } = area;
  if (width) area.style.setProperty('--w', `${Math.min(width / 5.4, height / 4.6)}px`);
}

// ---- 問題を作る ----

function startRound() {
  baskets = shuffle(COLORS)
    .slice(0, COLUMN_X.length)
    .map((color) => ({ color, count: 0 }));

  const places = shuffle(ROW_Y.flatMap((y) => COLUMN_X.map((x) => ({ x, y }))));
  items = places.map(({ x, y }, index) => ({
    basketIndex: Math.floor(index / ITEMS_PER_BASKET),
    shape: pick(SHAPES),
    x,
    y,
  }));
  remaining = items.length;

  area.innerHTML = [...baskets.map(basketHtml), ...items.map(itemHtml)].join('');
  updateItemSize();
  later(() => speak('おなじ いろの かごに いれてね'), 300);
}

const basketHtml = ({ color }, index) => `
  <div class="basket" style="left: ${COLUMN_X[index] * 100}%">
    <svg viewBox="0 0 200 160">${basketPicture(color.value)}</svg>
  </div>`;

const itemHtml = ({ basketIndex, shape, x, y }, index) => `
  <div class="sorting-item" data-index="${index}" style="left: ${x * 100}%; top: ${y * 100}%">
    ${shapeSvg(shape, baskets[basketIndex].color.value)}
  </div>`;

// ---- かごに入れる ----

function dropItem(element, event) {
  const item = itemOf(element);
  const basketElements = [...area.querySelectorAll('.basket')];
  const droppedIndex = basketElements.findIndex((basket) => isOver(basket, event));

  if (droppedIndex !== item.basketIndex) {
    element.style.left = `${item.x * 100}%`;
    element.style.top = `${item.y * 100}%`;
    playMiss();
    // ちがうかごに入れようとしたときだけ、ヒントを言う
    if (droppedIndex >= 0) speak(`${basketFor(element).color.name}の かごは どれかな？`);
    return;
  }

  putIntoBasket(element, item.basketIndex);
  restartAnimation(basketElements[droppedIndex], 'hit');
  popConfettiAt(basketElements[droppedIndex], 12);
  playFit();

  remaining--;
  if (remaining > 0) speak('はいった！');
  else finishRound();
}

function isOver(basket, { clientX, clientY }) {
  const rect = basket.getBoundingClientRect();
  return (
    clientX > rect.left - BASKET_MARGIN &&
    clientX < rect.right + BASKET_MARGIN &&
    clientY > rect.top - BASKET_MARGIN_TOP &&
    clientY < rect.bottom + BASKET_MARGIN
  );
}

/** 1つめは左、2つめは右に寄せて置く */
function putIntoBasket(element, basketIndex) {
  const basket = baskets[basketIndex];
  const offset = basket.count === 0 ? -0.35 : 0.35;
  basket.count++;
  element.classList.add('in');
  element.style.left = `calc(${COLUMN_X[basketIndex] * 100}% + var(--w) * ${offset})`;
  element.style.top = 'calc(100% - var(--w) * .95)';
}

function finishRound() {
  later(() => {
    playSuccess();
    speak('ぜんぶ できた！ すごいね！');
    popConfettiAtCenter();
  }, 500);
  later(giveSticker, 2000);
  later(startRound, 4400);
}
