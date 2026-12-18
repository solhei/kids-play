// おおきい・ちいさい：おおきさの ちがう ものを、ちいさい じゅん（または おおきい じゅん）に ならべる。
// うごかしても、さわるだけでも ならぶ
import { ANIMALS } from '../assets/animals.js';
import { FRUITS } from '../assets/fruits.js';
import { scoreStars } from '../assets/shapes.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playFit, playMiss, playPickUp, playSuccess, playWrong, speak } from '../core/audio.js';
import { isPointerOver, restartAnimation } from '../core/dom.js';
import { enableDragging } from '../core/drag.js';
import { popConfettiAt, popConfettiAtCenter } from '../core/effects.js';
import { pickDifferent, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

// 1かいずつの もんだい。count こを、ascending なら ちいさい じゅんに ならべる
const ROUNDS = [
  { count: 3, ascending: true },
  { count: 3, ascending: false },
  { count: 4, ascending: true },
];
// おおきさ（いちばん おおきいものを 1 とした わりあい）
const SCALES = { 3: [0.42, 0.68, 1], 4: [0.34, 0.54, 0.76, 1] };
// うえ（ばらばらに おく ばしょ）と した（ならべる ばしょ）の 高さ。css の .size-slot と合わせる
const ITEM_TOP = '30%';
const SLOT_TOP = '74%';

const PICTURES = [
  ...ANIMALS.map((animal) => ({ viewBox: '0 0 200 200', picture: animal.face })),
  ...FRUITS.map((fruit) => ({ viewBox: '0 0 100 100', picture: fruit.picture })),
];

let starsElement;
let guideText;
let area;
let dragging;
let guide = '';

let roundIndex = 0;
let round = ROUNDS[0];
let picture = null;
let placedCount = 0;
let isLocked = false;

export const sizes = {
  id: 'ookii',
  title: 'おおきい・ちいさい',
  titleHtml: 'おおきい<wbr>ちいさい',
  color: '#22b66a',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(8 104) scale(.2)">${FRUITS[0].picture}</g>
      <g transform="translate(44 76) scale(.48)">${FRUITS[0].picture}</g>
      <g transform="translate(104 34) scale(.9)">${FRUITS[0].picture}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="quiz-stars"></div>
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="size-area"></div>`;
    starsElement = section.querySelector('.quiz-stars');
    guideText = section.querySelector('.question-text');
    area = section.querySelector('.size-area');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    dragging = enableDragging(area, {
      selector: '.size-item:not(.placed)',
      onPickUp: playPickUp,
      onDrop: dropItem,
    });
  },
  enter() {
    roundIndex = 0;
    startRound();
  },
  leave() {
    dragging.cancel();
  },
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

const orderName = () => (round.ascending ? 'ちいさい じゅん' : 'おおきい じゅん');

/** ならべる じゅんばんで index ばんめの おおきさ */
const scaleAt = (index) => {
  const scales = SCALES[round.count];
  return round.ascending ? scales[index] : scales[scales.length - 1 - index];
};

const columnX = (index) => ((index + 0.5) / round.count) * 100;

function startRound() {
  round = ROUNDS[roundIndex];
  picture = pickDifferent(PICTURES, picture);
  placedCount = 0;
  isLocked = false;
  starsElement.innerHTML = scoreStars(roundIndex, ROUNDS.length);

  // した の ならべる ばしょ（ならべる じゅんに 左から）
  const slots = Array.from(
    { length: round.count },
    (_, index) => `<div class="size-slot" data-order="${index}" style="left:${columnX(index)}%; --scale:${scaleAt(index)}"></div>`,
  ).join('');
  // うえ に ばらばらに おく
  const positions = shuffle([...Array(round.count).keys()]);
  const items = positions
    .map(
      (column, order) => `
      <div class="size-item" data-order="${order}" data-column="${column}" style="--scale:${scaleAt(order)}">
        <svg viewBox="${picture.viewBox}">${picture.picture}</svg>
      </div>`,
    )
    .join('');
  area.innerHTML = `
    <div class="size-arrow">${round.ascending ? 'ちいさい' : 'おおきい'}<span>→</span>${round.ascending ? 'おおきい' : 'ちいさい'}</div>
    ${slots}${items}`;
  area.querySelectorAll('.size-item').forEach(returnItem);
  later(() => say(`${orderName()}に ならべよう`, `${orderName()}に ならべてね`), 300);
}

function returnItem(item) {
  item.style.left = `${columnX(Number(item.dataset.column))}%`;
  item.style.top = ITEM_TOP;
}

function dropItem(item, event, isTap) {
  const slot = area.querySelector(`.size-slot[data-order="${placedCount}"]`);
  if (isLocked || (!isTap && !isPointerOver(slot, event))) {
    returnItem(item);
    if (!isTap) playMiss();
    return;
  }
  if (Number(item.dataset.order) !== placedCount) {
    returnItem(item);
    playWrong();
    restartAnimation(item.querySelector('svg'), 'wrong');
    speak(round.ascending ? 'もっと ちいさいのは どれかな？' : 'もっと おおきいのは どれかな？');
    return;
  }

  item.classList.add('placed');
  item.style.left = slot.style.left;
  item.style.top = SLOT_TOP;
  slot.classList.add('filled');
  placedCount++;
  playFit();
  if (placedCount < round.count) return;

  isLocked = true;
  roundIndex++;
  starsElement.innerHTML = scoreStars(roundIndex, ROUNDS.length);
  popConfettiAt(area, 24);
  playSuccess();
  later(() => speak(`${orderName()}に ならんだね！`), 300);
  if (roundIndex < ROUNDS.length) {
    later(startRound, 2800);
    return;
  }
  later(popConfettiAtCenter, 1000);
  later(() => speak('すごい！ ぜんぶ できたね！'), 2400);
  later(giveSticker, 4000);
  later(() => {
    roundIndex = 0;
    startRound();
  }, 6400);
}
