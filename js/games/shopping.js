// おかいもの：品物をえらび、レジで「ピッ」として、お金をだして買う。買えたらシール
//   ★   かんたん   ねだんは 100えん・200えん…。100えん玉を ならべて だす
//   ★★  ふつう     ねだんは 120えん・80えん…。100えん玉と 10えん玉を くみあわせて ちょうど だす
//   ★★★ むずかしい おさいふに はいっている ぶんしか かえない（たりなければ たなに もどす）。
//                  500えん玉・100えん玉・50えん玉・10えん玉を くみあわせて ちょうど だす
import { ROUND_FACE_ANIMALS, animalSvg } from '../assets/animals.js';
import { GROCERIES, grocerySvg } from '../assets/groceries.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playMiss, playPickUp, playSuccess, playTap, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { enableDragging } from '../core/drag.js';
import { popConfettiAt, popConfettiAtCenter } from '../core/effects.js';
import { EASY, HARD, createDifficultyPicker } from '../core/difficulty.js';
import { pick, pickDifferent } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const COIN_VALUE = 100; // えん
const BASKET_SIZE = 3; // 一度に買える数
const COINS_PER_ROW = 5;

// お金をだす場所での高さ。範囲の高さに対する割合（0〜1）
const TRAY_ROWS = [0.12, 0.35];
const WALLET_ROWS = [0.67, 0.9];
const TRAY_BOTTOM = 0.52; // ここより上で離したら、だしたことにする

// ふつう・むずかしい で つかう お金（えん）と、その 見た目
const COIN_TYPES = {
  500: { fill: '#e8c766', edge: '#b8952e', text: '#6b5210', size: 1 },
  100: { fill: '#e6ebf0', edge: '#8d99a6', text: '#4a5663', size: 0.92 },
  50: { fill: '#f1f3f5', edge: '#a3adb8', text: '#4a5663', size: 0.86, hole: true },
  10: { fill: '#d98c4a', edge: '#9c5a24', text: '#5a2e0c', size: 0.9 },
};
const COINS_FOR_LEVEL = { 1: [100, 10], 2: [500, 100, 50, 10] }; // むずかしさ → だせる お金
const BUDGETS = [300, 400, 500]; // むずかしい の おさいふの なかみ（えん）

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
let difficulty;
let budget = 0; // むずかしい の おさいふ（えん）

const yen = (coins) => `${coins * COIN_VALUE}えん`;
const totalCoins = (groceries) => groceries.reduce((sum, { coins }) => sum + coins, 0);
const amountText = (amount) => `${amount}えん`;
/** むずかしさに あわせた ねだん（えん） */
const priceOf = (grocery) => (difficulty.level() === EASY ? grocery.coins * COIN_VALUE : grocery.price);
const totalPrice = (groceries) => groceries.reduce((sum, grocery) => sum + priceOf(grocery), 0);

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
    difficulty = createDifficultyPicker(section, {
      storageKey: 'asobiba-shop-level',
      onChange: () => {
        checkout?.dragging?.cancel();
        startShopping();
      },
    });
  },
  enter: startShopping,
  leave() {
    checkout?.dragging?.cancel();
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
  const isHard = difficulty.level() === HARD;
  budget = isHard ? pick(BUDGETS) : 0;
  stage.innerHTML = `
    <div class="shelf">${GROCERIES.map(shelfItemHtml).join('')}</div>
    <div class="shop-basket">
      ${isHard ? `<div class="shop-budget"><small>おさいふ</small>${amountText(budget)}</div>` : ''}
      <div class="shop-basket-items"></div>
      <button class="go-checkout" hidden>レジへ ▶</button>
    </div>`;
  if (isHard) {
    later(
      () =>
        showGuide(
          `${amountText(budget)}で かえるかな？`,
          `おさいふには ${amountText(budget)} あるよ。 ${amountText(budget)}で かえる ものを えらんでね`,
        ),
      300,
    );
  } else {
    later(() => showGuide('なにを かう？', 'いらっしゃいませ！ なにを かいますか？'), 300);
  }

  stage.querySelector('.shelf').addEventListener('pointerdown', (event) => {
    const button = event.target.closest('.shelf-item');
    if (button) toggleItem(button);
  });
  stage.querySelector('.go-checkout').addEventListener('click', () => {
    const total = totalPrice(basket);
    if (budget && total > budget) {
      // たりない：しからずに、もどす ものを えらばせる
      playMiss();
      showGuide(
        'おかねが たりないよ',
        `ぜんぶで ${amountText(total)}。 おさいふの ${amountText(budget)}より おおいよ。 なにか ひとつ たなに もどそう`,
      );
      return;
    }
    playTap();
    startCheckout();
  });
}

const shelfItemHtml = (grocery, index) => `
  <button class="shelf-item" data-index="${index}" aria-pressed="false">
    ${grocerySvg(grocery)}
    <span>${grocery.name}</span>
    <b>${amountText(priceOf(grocery))}</b>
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
    speak(`${grocery.name}、 ${amountText(priceOf(grocery))}`);
    restartAnimation(button, 'bounce');
  }
  button.setAttribute('aria-pressed', !isInBasket);
  stage.querySelector('.shop-basket-items').innerHTML = basket.map(grocerySvg).join('');
  stage.querySelector('.go-checkout').hidden = basket.length === 0;
}

// ---- 2. レジで「ピッ」とする ----

function startCheckout() {
  if (difficulty.level() !== EASY) {
    startMixedCheckout();
    return;
  }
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
  checkout.display.textContent = amountText(totalPrice(checkout.scanned));
  tone(1500, { duration: 0.12, type: 'square', volume: 0.1 }); // ピッ

  if (checkout.scanned.length < basket.length) {
    later(() => speak(`${grocery.name}、 ${amountText(priceOf(grocery))}`), 150);
    return;
  }
  const total = amountText(totalPrice(basket));
  checkout.payment.classList.add('ready');
  if (checkout.paidCoins) drawTray();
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
  speak(`${amountText(checkout.paidAmount ?? checkout.paid * COIN_VALUE)}！ ちょうどです`);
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

// ---- ふつう・むずかしい：いろいろな お金を くみあわせて だす ----

function coinSvg(value) {
  const { fill, edge, text, size, hole } = COIN_TYPES[value];
  const radius = 46 * size;
  return `
    <svg viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="${radius}" fill="${fill}" stroke="${edge}" stroke-width="4"/>
      <circle cx="50" cy="50" r="${radius - 9}" fill="none" stroke="${edge}" stroke-width="2" opacity=".5"/>
      ${hole ? `<circle cx="50" cy="50" r="10" fill="#fff" stroke="${edge}" stroke-width="3"/>` : ''}
      <text x="50" y="${hole ? 36 : 61}" text-anchor="middle" font-size="${hole ? 22 : value >= 100 ? 30 : 34}"
        font-weight="800" fill="${text}">${value}</text>
    </svg>`;
}

function startMixedCheckout() {
  shopkeeper = pickDifferent(ROUND_FACE_ANIMALS, shopkeeper);
  const coinValues = COINS_FOR_LEVEL[difficulty.level()];
  stage.innerHTML = `
    <div class="register">
      <div class="shopkeeper">${animalSvg(shopkeeper)}</div>
      <div class="register-display">${amountText(0)}</div>
      <div class="register-belt">${basket.map(beltItemHtml).join('')}</div>
    </div>
    <div class="payment mixed">
      <div class="pay-tray"><span class="pay-left"></span><div class="pay-tray-coins"></div></div>
      <div class="pay-wallet">${coinValues
        .map((value) => `<button class="pay-coin" type="button" data-value="${value}" aria-label="${value}えん">${coinSvg(value)}</button>`)
        .join('')}</div>
    </div>`;

  const payment = stage.querySelector('.payment');
  checkout = {
    price: totalPrice(basket),
    paidAmount: 0,
    paidCoins: [],
    scanned: [],
    payment,
    display: stage.querySelector('.register-display'),
    isDone: false,
  };

  stage.querySelector('.register-belt').addEventListener('pointerdown', (event) => {
    const button = event.target.closest('.belt-item:not(.scanned)');
    if (button) scan(button);
  });
  // おさいふの お金を さわると おさらへ、おさらの お金を さわると おさいふへ もどる
  stage.querySelector('.pay-wallet').addEventListener('pointerdown', (event) => {
    const button = event.target.closest('.pay-coin');
    if (button && payment.classList.contains('ready')) addCoin(Number(button.dataset.value));
  });
  stage.querySelector('.pay-tray-coins').addEventListener('pointerdown', (event) => {
    const coin = event.target.closest('.tray-coin');
    if (coin && !checkout.isDone) removeCoin(Number(coin.dataset.index));
  });
  later(() => showGuide('ピッ してね', 'しなものを さわって、 ピッ してね'), 300);
}

function addCoin(value) {
  if (checkout.isDone) return;
  if (checkout.paidAmount + value > checkout.price) {
    // おおすぎる：だしたことに しない
    playMiss();
    speak(`${amountText(value)}だと おおすぎるよ。 あと ${amountText(checkout.price - checkout.paidAmount)}`);
    return;
  }
  checkout.paidCoins.push(value);
  checkout.paidAmount += value;
  tone(1900, { duration: 0.25, type: 'triangle', volume: 0.2 }); // チャリン
  tone(2500, { duration: 0.3, type: 'triangle', volume: 0.12, delay: 0.07 });
  drawTray();
  if (checkout.paidAmount < checkout.price) {
    speak(`${amountText(checkout.paidAmount)}`);
    return;
  }
  checkout.isDone = true;
  finishShopping();
}

function removeCoin(index) {
  const [value] = checkout.paidCoins.splice(index, 1);
  checkout.paidAmount -= value;
  playMiss();
  drawTray();
}

function drawTray() {
  const left = checkout.price - checkout.paidAmount;
  stage.querySelector('.pay-left').textContent = left ? `あと ${amountText(left)}` : 'ちょうど！';
  // 大きい お金から ならべて、かぞえやすくする
  stage.querySelector('.pay-tray-coins').innerHTML = checkout.paidCoins
    .map((value, index) => ({ value, index }))
    .sort((a, b) => b.value - a.value)
    .map(({ value, index }) => `<button class="tray-coin" type="button" data-index="${index}">${coinSvg(value)}</button>`)
    .join('');
}
