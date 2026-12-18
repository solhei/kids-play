// しんけいすいじゃく：カードを 2まい めくって、おなじ どうぶつを さがす。
// 2くみ → 3くみ → 4くみ と ふえて、さいごまで できたら シール
import { ROUND_FACE_ANIMALS } from '../assets/animals.js';
import { scoreStars } from '../assets/shapes.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playSuccess, playTap, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt, popConfettiAtCenter } from '../core/effects.js';
import { shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const LEVELS = [2, 3, 4]; // なんくみ ならべるか
const FLIP_BACK_TIME = 1100; // ちがったとき、うらに もどすまで（ミリ秒）
const CARD_GAP = 12; // css の .memory-board の gap と合わせる（px）

const CARD_BACK = `
  <svg viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="30" fill="#fff" opacity=".35"/>
    <text x="50" y="64" font-size="40" text-anchor="middle" fill="#fff">?</text>
  </svg>`;

let starsElement;
let guideText;
let board;
let guide = '';

let levelIndex = 0;
let opened = []; // いま めくっている（まだ そろっていない）カード
let isLocked = false;

export const memory = {
  id: 'memory',
  title: 'しんけいすいじゃく',
  titleHtml: 'しんけい<wbr>すいじゃく',
  color: '#9a5cf6',
  icon: `
    <svg viewBox="0 0 200 160">
      <rect x="18" y="24" width="72" height="104" rx="12" fill="#fff"/>
      <g transform="translate(22 44) scale(.32)">${ROUND_FACE_ANIMALS[1].face}</g>
      <rect x="110" y="24" width="72" height="104" rx="12" fill="#fff"/>
      <g transform="translate(114 44) scale(.32)">${ROUND_FACE_ANIMALS[1].face}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="quiz-stars"></div>
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="memory-board"></div>`;
    starsElement = section.querySelector('.quiz-stars');
    guideText = section.querySelector('.question-text');
    board = section.querySelector('.memory-board');
    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    board.addEventListener('pointerdown', (event) => {
      const card = event.target.closest('.memory-card');
      if (card) openCard(card);
    });
    new ResizeObserver(layoutBoard).observe(board);
  },
  enter() {
    levelIndex = 0;
    startLevel();
  },
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

function startLevel() {
  const animals = shuffle(ROUND_FACE_ANIMALS).slice(0, LEVELS[levelIndex]);
  opened = [];
  isLocked = false;
  starsElement.innerHTML = scoreStars(levelIndex, LEVELS.length);
  board.innerHTML = shuffle([...animals, ...animals])
    .map(
      (animal) => `
      <button class="memory-card" type="button" data-id="${animal.id}" aria-label="カード">
        <span class="card-inner">
          <span class="card-back">${CARD_BACK}</span>
          <span class="card-front"><svg viewBox="0 0 200 200">${animal.face}</svg></span>
        </span>
      </button>`,
    )
    .join('');
  layoutBoard();
  later(() => say('おなじ どうぶつを さがそう', 'カードを 2まい めくって、 おなじ どうぶつを さがそう'), 300);
}

/** カードが いちばん おおきく なる ならべかた（よこ なんまい）を えらぶ */
function layoutBoard() {
  const count = board.children.length;
  if (!count) return;
  const { clientWidth: width, clientHeight: height } = board;
  let best = { columns: count, size: 0 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const size = Math.min((width - CARD_GAP * (columns - 1)) / columns, ((height - CARD_GAP * (rows - 1)) / rows) * 0.8);
    if (size > best.size) best = { columns, size };
  }
  board.style.setProperty('--columns', best.columns);
  board.style.setProperty('--card-width', `${best.size}px`);
}

function openCard(card) {
  if (isLocked || card.classList.contains('open')) return;
  card.classList.add('open');
  opened.push(card);
  playTap();
  if (opened.length < 2) return;

  const [first, second] = opened;
  opened = [];
  const animal = ROUND_FACE_ANIMALS.find(({ id }) => id === first.dataset.id);
  if (first.dataset.id !== second.dataset.id) {
    isLocked = true;
    tone(330, { duration: 0.2, type: 'triangle', volume: 0.12, delay: 0.3 });
    later(() => {
      first.classList.remove('open');
      second.classList.remove('open');
      isLocked = false;
    }, FLIP_BACK_TIME);
    return;
  }

  first.classList.add('matched');
  second.classList.add('matched');
  restartAnimation(first, 'hop');
  restartAnimation(second, 'hop');
  later(() => animal.playSound(), 200);
  later(() => speak(`${animal.name}、 そろった！`), 500);
  if (board.querySelector('.memory-card:not(.matched)')) return;

  isLocked = true;
  levelIndex++;
  starsElement.innerHTML = scoreStars(levelIndex, LEVELS.length);
  later(() => {
    popConfettiAt(board, 30);
    playSuccess();
  }, 900);
  if (levelIndex < LEVELS.length) {
    later(() => speak('ぜんぶ そろったね！ つぎは もっと たくさん'), 1800);
    later(startLevel, 4400);
    return;
  }
  later(popConfettiAtCenter, 1600);
  later(() => speak('すごい！ ぜんぶ みつけたね！'), 1800);
  later(giveSticker, 3600);
  later(() => {
    levelIndex = 0;
    startLevel();
  }, 6400);
}
