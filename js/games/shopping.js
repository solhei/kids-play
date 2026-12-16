// おかいもの：品物をえらび、レジで「ピッ」として、100えん玉をだして買う。買えたらシール
import { ROUND_FACE_ANIMALS, animalSvg } from '../assets/animals.js';
import { GROCERIES, grocerySvg } from '../assets/groceries.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playMiss, playPickUp, playSuccess, playTap, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { enableDragging } from '../core/drag.js';
import { popConfettiAt, popConfettiAtCenter } from '../core/effects.js';
import { pickDifferent } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const COIN_VALUE = 100; // えん
const BASKET_SIZE = 3; // 一度に買える数
const COINS_PER_ROW = 5;

// お金をだす場所での高さ。範囲の高さに対する割合（0〜1）
const TRAY_ROWS = [0.12, 0.35];
const WALLET_ROWS = [0.67, 0.9];
const TRAY_BOTTOM = 0.52; // ここより上で離したら、だしたことにする

const coinPicture = `
  <circle cx="50" cy="50" r="46" fill="#c9d1da" stroke="#8d99a6" stroke-width="4"/>
  <circle cx="50" cy="50" r="36" fill="#e6ebf0" stroke="#aab5c0" stroke-width="3"/>
  <text x="50" y="62" text-anchor="middle" font-size="34" font-weight="800" fill="#4a5663">100</text>`;
const COIN = `<svg viewBox="0 0 100 100">${coinPicture}</svg>`;

let guideText;
let stage; // お店の棚、またはレジが入る場所
let guide = ''; // 今することの説明（もういちど聞けるように覚えておく）

let basket = []; // えらんだ品物
let shopkeeper = null;
let checkout = null; // レジの画面の部品と、お金の状態

const yen = (coins) => `${coins * COIN_VALUE}えん`;
const totalCoins = (groceries) => groceries.reduce((sum, { coins }) => sum + coins, 0);

export const shopping = {
  id: 'shop',
  title: 'おかいもの',
  color: '#d9480f',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(40 6) scale(.6)">${GROCERIES[3].picture}</g>
      <g transform="translate(92 2) scale(.66)">${GROCERIES[5].picture}</g>
      <path d="M22 62 L178 62 L162 142 Q160 150 152 150 L48 150 Q40 150 38 142Z" fill="#fff"/>
      <path d="M64 80 L70 134 M100 80 L100 134 M136 80 L130 134" stroke="#d9480f" stroke-width="8" stroke-linecap="round"/>
      <g transform="translate(138 98) scale(.6)">${coinPicture}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="shop-stage"></div>`;
    guideText = section.querySelector('.question-text');
    stage = section.querySelector('.shop-stage');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
  },
  enter: startShopping,
  leave() {
    checkout?.dragging.cancel();
  },
};

/** 今することを、文字と声で伝える */
function showGuide(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

// ---- 1. 品物をえらぶ ----

function startShopping() {
  basket = [];
  checkout = null;
  stage.innerHTML = `
    <div class="shelf">${GROCERIES.map(shelfItemHtml).join('')}</div>
    <div class="shop-basket">
      <div class="shop-basket-items"></div>
      <button class="go-checkout" hidden>レジへ ▶</button>
    </div>`;
  later(() => showGuide('なにを かう？', 'いらっしゃいませ！ なにを かいますか？'), 300);

  stage.querySelector('.shelf').addEventListener('pointerdown', (event) => {
    const button = event.target.closest('.shelf-item');
    if (button) toggleItem(button);
  });
  stage.querySelector('.go-checkout').addEventListener('click', () => {
    playTap();
    startCheckout();
  });
}

const shelfItemHtml = (grocery, index) => `
  <button class="shelf-item" data-index="${index}" aria-pressed="false">
    ${grocerySvg(grocery)}
    <span>${grocery.name}</span>
    <b>${yen(grocery.coins)}</b>
  </button>`;

/** さわるとかごに入り、もういちどさわると棚にもどる */
function toggleItem(button) {
  const grocery = GROCERIES[button.dataset.index];
  const isInBasket = basket.includes(grocery);

  if (!isInBasket && basket.length >= BASKET_SIZE) {
    playMiss();
    speak('かごが いっぱいだよ。 レジへ いこう');
    return;
  }

  if (isInBasket) {
    basket = basket.filter((item) => item !== grocery);
    playMiss();
  } else {
    basket.push(grocery);
    playPickUp();
    speak(`${grocery.name}、 ${yen(grocery.coins)}`);
    restartAnimation(button, 'bounce');
  }
  button.setAttribute('aria-pressed', !isInBasket);
  stage.querySelector('.shop-basket-items').innerHTML = basket.map(grocerySvg).join('');
  stage.querySelector('.go-checkout').hidden = basket.length === 0;
}

// ---- 2. レジで「ピッ」とする ----

function startCheckout() {
  shopkeeper = pickDifferent(ROUND_FACE_ANIMALS, shopkeeper);
  const price = totalCoins(basket);
  const walletSize = Math.max(COINS_PER_ROW, price + 1); // ちょうどの数にせず、数えてだせるようにする

  stage.innerHTML = `
    <div class="register">
      <div class="shopkeeper">${animalSvg(shopkeeper)}</div>
      <div class="register-display">${yen(0)}</div>
      <div class="register-belt">${basket.map(beltItemHtml).join('')}</div>
    </div>
    <div class="payment">
      <div class="coin-tray"></div>
      <div class="wallet"></div>
      ${coinPlaces(price, TRAY_ROWS).map(coinSlotHtml).join('')}
      ${coinPlaces(walletSize, WALLET_ROWS).map(coinHtml).join('')}
    </div>`;

  const payment = stage.querySelector('.payment');
  checkout = {
    price,
    paid: 0,
    scanned: [],
    payment,
    display: stage.querySelector('.register-display'),
    dragging: enableDragging(payment, {
      selector: '.payment.ready .coin:not(.paid)',
      onPickUp: playPickUp,
      onDrop: dropCoin,
    }),
  };

  stage.querySelector('.register-belt').addEventListener('pointerdown', (event) => {
    const button = event.target.closest('.belt-item:not(.scanned)');
    if (button) scan(button);
  });
  later(() => showGuide('ピッ してね', 'しなものを さわって、 ピッ してね'), 300);
}

const beltItemHtml = (grocery, index) => `
  <button class="belt-item" data-index="${index}" aria-label="${grocery.name}">${grocerySvg(grocery)}</button>`;

function scan(button) {
  const grocery = basket[button.dataset.index];
  button.classList.add('scanned');
  checkout.scanned.push(grocery);
  checkout.display.textContent = yen(totalCoins(checkout.scanned));
  tone(1500, { duration: 0.12, type: 'square', volume: 0.1 }); // ピッ

  if (checkout.scanned.length < basket.length) {
    later(() => speak(`${grocery.name}、 ${yen(grocery.coins)}`), 150);
    return;
  }
  const total = yen(checkout.price);
  checkout.payment.classList.add('ready');
  later(() => showGuide(`${total} だしてね`, `ぜんぶで ${total}です。 おかねを だしてね`), 400);
}

// ---- 3. お金をだす ----

/** コインをならべる位置。1列に5まいまで。1列で足りるときは、2列の間に置く */
function coinPlaces(count, rows) {
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / COINS_PER_ROW);
    const countInRow = Math.min(COINS_PER_ROW, count - row * COINS_PER_ROW);
    const column = index % COINS_PER_ROW;
    return {
      x: 0.5 + (column - (countInRow - 1) / 2) * 0.19,
      y: count > COINS_PER_ROW ? rows[row] : (rows[0] + rows[1]) / 2,
    };
  });
}

const placeStyle = ({ x, y }) => `left: ${x * 100}%; top: ${y * 100}%`;
const coinSlotHtml = (place) => `<div class="coin-slot" style="${placeStyle(place)}"></div>`;
const coinHtml = (place) => `
  <div class="coin" data-x="${place.x}" data-y="${place.y}" style="${placeStyle(place)}">${COIN}</div>`;

/** お皿まで動かしても、さわるだけでも、だせる */
function dropCoin(coin, event, isTap) {
  const rect = checkout.payment.getBoundingClientRect();
  const isOnTray = event.clientY < rect.top + rect.height * TRAY_BOTTOM;
  const isPaidUp = checkout.paid === checkout.price;

  if (isPaidUp || (!isTap && !isOnTray)) {
    moveCoin(coin, { x: Number(coin.dataset.x), y: Number(coin.dataset.y) });
    playMiss();
    return;
  }

  moveCoin(coin, coinPlaces(checkout.price, TRAY_ROWS)[checkout.paid]);
  coin.classList.add('paid');
  checkout.paid++;
  tone(1900, { duration: 0.25, type: 'triangle', volume: 0.2 }); // チャリン
  tone(2500, { duration: 0.3, type: 'triangle', volume: 0.12, delay: 0.07 });

  if (checkout.paid < checkout.price) speak(yen(checkout.paid));
  else finishShopping();
}

function moveCoin(coin, { x, y }) {
  coin.style.left = `${x * 100}%`;
  coin.style.top = `${y * 100}%`;
}

function finishShopping() {
  speak(`${yen(checkout.paid)}！ ちょうどです`);
  later(() => {
    const keeper = stage.querySelector('.shopkeeper');
    checkout.display.textContent = 'ありがとう';
    tone(2093, { duration: 0.9, volume: 0.2 }); // チーン
    restartAnimation(keeper, 'bounce');
    popConfettiAt(keeper, 20);
    playSuccess();
    popConfettiAtCenter();
    later(() => showGuide('ありがとう ございました'), 300);
  }, 1500);
  later(giveSticker, 4000);
  later(startShopping, 6600);
}
