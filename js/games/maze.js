// めいろ：ゆびで どうぶつを うごかして、くだもの（ゴール）まで つれていく。
// レベルが あがるほど めいろが おおきくなり、とちゅうから「ほしを ぜんぶ とってから ゴール」
// 「まっくら（どうぶつの まわりしか みえない）」が くわわる。レベル 15 からは さいだいの むずかしさで ずっと つづく。
// クリアした レベルは たんまつに ほぞんして、つぎに ひらいたときは そこから はじまる。
import { ROUND_FACE_ANIMALS } from '../assets/animals.js';
import { FRUITS } from '../assets/fruits.js';
import { STAR } from '../assets/shapes.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { PENTATONIC, playSuccess, playTap, playWrong, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt } from '../core/effects.js';
import { pick, randomIndex, shuffle } from '../core/random.js';
import { load, save } from '../core/storage.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

// レベルごとの めいろ。short × long は マスの かず（画面の 向きに あわせて よこ・たてを きめる）
//   stars  とってから でないと ゴール できない ほしの かず
//   dark   どうぶつの まわりしか みえない
const LEVELS = [
  { short: 3, long: 4, stars: 0, dark: false },
  { short: 4, long: 5, stars: 0, dark: false },
  { short: 4, long: 6, stars: 0, dark: false },
  { short: 5, long: 7, stars: 0, dark: false },
  { short: 5, long: 7, stars: 1, dark: false },
  { short: 6, long: 8, stars: 1, dark: false },
  { short: 6, long: 9, stars: 2, dark: false },
  { short: 7, long: 10, stars: 2, dark: false },
  { short: 8, long: 11, stars: 2, dark: false },
  { short: 8, long: 12, stars: 3, dark: false },
  { short: 9, long: 13, stars: 3, dark: false },
  { short: 7, long: 10, stars: 0, dark: true },
  { short: 8, long: 11, stars: 1, dark: true },
  { short: 9, long: 13, stars: 2, dark: true },
  { short: 10, long: 14, stars: 3, dark: true }, // これより さきは この むずかしさで つづく
];
const STORAGE_KEY = 'asobiba-maze';
const CELL = 10; // 1マスの おおきさ（SVG の 座標）
const WALL_WIDTH = 1.6;
const LIGHT_RADIUS = CELL * 2.3; // まっくらの とき みえる はんい
const START_REACH = 1; // どうぶつから なんマス はなれた ところまで さわって うごかしはじめられるか
const MAX_STEPS_PER_MOVE = 40; // ゆびを はやく うごかしたとき、1かいで すすむ さいだいの マス
const GOAL_DISTANCE_RATIO = 0.75; // ゴールに えらべる マス：いちばん とおい マスの みちのりの なんわり いじょうか
const HINT_STEPS = 8; // ヒントで みせる マスの かず（ぜんぶ みせると かんたんに なりすぎる）
const HINT_TIME = 2200; // ヒントの みちを みせる じかん（ミリ秒）
const SIDES = [
  { name: 'top', dx: 0, dy: -1, opposite: 'bottom' },
  { name: 'right', dx: 1, dy: 0, opposite: 'left' },
  { name: 'bottom', dx: 0, dy: 1, opposite: 'top' },
  { name: 'left', dx: -1, dy: 0, opposite: 'right' },
];

let levelText;
let previousButton;
let nextButton;
let guideText;
let board;
let svg;

let guide = '';
let saved = { level: 1, best: 1 }; // level: いま あそぶ レベル、best: えらべる いちばん うえの レベル
let grid = null; // { columns, rows, cells, start, goal, stars:Set, dark }
let path = []; // スタートから いまの マスまでの みち（マスの番号）
let collected = new Set();
let animal;
let isCleared = false;
let activePointer = null;

export const maze = {
  id: 'maze',
  title: 'めいろ',
  color: '#2f9e6e',
  icon: `
    <svg viewBox="0 0 200 160">
      <rect x="24" y="14" width="152" height="132" rx="14" fill="#fff"/>
      <path d="M44 34 H156 V126 H44 V54 M64 34 V106 H136 M84 54 H156 M84 54 V86 H116 M136 74 V126"
        fill="none" stroke="#2b6f52" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M54 44 V116 H146 V64" fill="none" stroke="#ff9a1f" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"/>
      <g transform="translate(130 46) scale(.32)">${FRUITS[0].picture}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="maze-bar">
        <button class="maze-level-button" type="button" data-move="-1" aria-label="まえの レベル">◀</button>
        <span class="maze-level"></span>
        <button class="maze-level-button" type="button" data-move="1" aria-label="つぎの レベル">▶</button>
        <button class="maze-hint" type="button" aria-label="ヒント">
          <svg viewBox="0 0 40 40">
            <path d="M20 5 C11 5 7 12 8 18 C9 23 14 25 14 30 H26 C26 25 31 23 32 18 C33 12 29 5 20 5Z" fill="#ffd21f"/>
            <rect x="14" y="31" width="12" height="5" rx="2" fill="#fff"/>
          </svg>
        </button>
      </div>
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="maze-board"></div>`;
    levelText = section.querySelector('.maze-level');
    [previousButton, nextButton] = section.querySelectorAll('.maze-level-button');
    guideText = section.querySelector('.question-text');
    board = section.querySelector('.maze-board');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    for (const button of [previousButton, nextButton]) {
      button.addEventListener('click', () => {
        const level = saved.level + Number(button.dataset.move);
        if (level < 1 || level > saved.best) return;
        playTap();
        saved.level = level;
        save(STORAGE_KEY, saved);
        startLevel();
      });
    }
    section.querySelector('.maze-hint').addEventListener('click', showHint);

    board.addEventListener('pointerdown', onPointerDown);
    board.addEventListener('pointermove', onPointerMove);
    for (const type of ['pointerup', 'pointercancel']) {
      board.addEventListener(type, (event) => {
        if (event.pointerId === activePointer) activePointer = null;
      });
    }
  },
  enter() {
    const stored = load(STORAGE_KEY, null);
    if (stored && Number.isInteger(stored.level) && Number.isInteger(stored.best)) {
      saved = { best: Math.max(1, stored.best), level: Math.min(Math.max(1, stored.level), stored.best) };
    }
    startLevel();
  },
  leave() {
    activePointer = null;
  },
};

const levelSettings = (level) => LEVELS[Math.min(level, LEVELS.length) - 1];

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

// ---- めいろを つくる ----

function startLevel() {
  const settings = levelSettings(saved.level);
  // 画面が よこながなら よこに ながい めいろに する
  const isWide = board.clientWidth > board.clientHeight;
  const columns = isWide ? settings.long : settings.short;
  const rows = isWide ? settings.short : settings.long;
  grid = createMaze(columns, rows, settings);
  path = [grid.start];
  collected = new Set();
  isCleared = false;
  activePointer = null;
  animal = pick(ROUND_FACE_ANIMALS);
  const fruit = pick(FRUITS);

  levelText.textContent = `レベル ${saved.level}`;
  previousButton.disabled = saved.level <= 1;
  nextButton.disabled = saved.level >= saved.best;
  drawMaze(fruit);
  updateView();

  const howTo = `${animal.name}を ${fruit.name}まで つれていこう`;
  if (settings.stars && settings.dark) {
    later(() => say('ほしを とってから ゴール', `まっくらだよ。 ほしを ぜんぶ とってから、 ${howTo}`), 300);
  } else if (settings.dark) {
    later(() => say('まっくら めいろ', `まっくらだよ。 ${howTo}`), 300);
  } else if (settings.stars) {
    later(() => say('ほしを とってから ゴール', `ほしを ぜんぶ とってから、 ${howTo}`), 300);
  } else {
    later(() => say('ゴールまで いこう', `ゆびで なぞって、 ${howTo}`), 300);
  }
}

/** あなほり法で、どこからでも どこへでも 1とおりの みちしかない めいろを つくる */
function createMaze(columns, rows, { stars, dark }) {
  const count = columns * rows;
  const cells = Array.from({ length: count }, () => ({ top: true, right: true, bottom: true, left: true }));
  const visited = new Array(count).fill(false);
  const start = 0;
  const stack = [start];
  visited[start] = true;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = SIDES.map((side) => ({ side, next: neighbor(current, side, columns, rows) })).filter(
      ({ next }) => next !== null && !visited[next],
    );
    if (!options.length) {
      stack.pop();
      continue;
    }
    const { side, next } = options[randomIndex(options.length)];
    cells[current][side.name] = false;
    cells[next][side.opposite] = false;
    visited[next] = true;
    stack.push(next);
  }

  // ゴールは スタートから みちのりが とおい マスのうち、みためも いちばん はなれた マス
  // （みちのり だけで えらぶと、かべの すぐ むこうに ゴールが できて しまうことが ある）
  const distanceFromStart = distances(cells, start, columns, rows);
  const longest = Math.max(...distanceFromStart);
  const straightDistance = (index) => (index % columns) + Math.floor(index / columns);
  const goal = distanceFromStart
    .map((distance, index) => ({ distance, index }))
    .filter(({ distance }) => distance >= longest * GOAL_DISTANCE_RATIO)
    .reduce((best, candidate) =>
      straightDistance(candidate.index) > straightDistance(best.index) ? candidate : best,
    ).index;

  // ほしは ゴールへの みちから はずれた いきどまりに おく（よりみち しないと とれない）
  const solution = new Set(findRoute(cells, start, goal, columns, rows));
  const isDeadEnd = (index) => SIDES.filter((side) => !cells[index][side.name]).length === 1;
  const offRoute = shuffle(cells.map((_, index) => index).filter((index) => !solution.has(index)));
  const preferred = [...offRoute.filter(isDeadEnd), ...offRoute.filter((index) => !isDeadEnd(index))];
  return { columns, rows, cells, start, goal, stars: new Set(preferred.slice(0, stars)), dark };
}

function neighbor(index, side, columns, rows) {
  const x = (index % columns) + side.dx;
  const y = Math.floor(index / columns) + side.dy;
  if (x < 0 || y < 0 || x >= columns || y >= rows) return null;
  return y * columns + x;
}

/** かべの ない となりの マス */
const openNeighbors = (cells, index, columns, rows) =>
  SIDES.filter((side) => !cells[index][side.name]).map((side) => neighbor(index, side, columns, rows));

function distances(cells, from, columns, rows) {
  const result = new Array(cells.length).fill(-1);
  result[from] = 0;
  const queue = [from];
  while (queue.length) {
    const current = queue.shift();
    for (const next of openNeighbors(cells, current, columns, rows)) {
      if (result[next] !== -1) continue;
      result[next] = result[current] + 1;
      queue.push(next);
    }
  }
  return result;
}

/** from から to までの みち（マスの番号の ならび） */
function findRoute(cells, from, to, columns, rows) {
  const cameFrom = new Map([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const current = queue.shift();
    if (current === to) break;
    for (const next of openNeighbors(cells, current, columns, rows)) {
      if (cameFrom.has(next)) continue;
      cameFrom.set(next, current);
      queue.push(next);
    }
  }
  const route = [];
  for (let index = to; index !== null; index = cameFrom.get(index)) route.unshift(index);
  return route;
}

// ---- えがく ----

const cellCenter = (index) => ({
  x: ((index % grid.columns) + 0.5) * CELL,
  y: (Math.floor(index / grid.columns) + 0.5) * CELL,
});

function drawMaze(fruit) {
  const { columns, rows, cells } = grid;
  const width = columns * CELL;
  const height = rows * CELL;
  const margin = WALL_WIDTH;

  // かべ：それぞれの マスの うえと ひだり、さいごに みぎと したの そと がわ
  let walls = '';
  cells.forEach((cell, index) => {
    const x = (index % columns) * CELL;
    const y = Math.floor(index / columns) * CELL;
    if (cell.top) walls += `M${x} ${y}h${CELL}`;
    if (cell.left) walls += `M${x} ${y}v${CELL}`;
  });
  walls += `M${width} 0V${height}H0`;

  const starPicture = (index) => {
    const { x, y } = cellCenter(index);
    return `<g class="maze-star" data-cell="${index}" transform="translate(${x - CELL * 0.4} ${y - CELL * 0.4}) scale(${(CELL * 0.8) / 100})">
      ${STAR.draw('fill="#ffc400" stroke="#e08a00" stroke-width="6" stroke-linejoin="round"')}</g>`;
  };
  const goalCenter = cellCenter(grid.goal);
  const startCenter = cellCenter(grid.start);

  board.innerHTML = `
    <svg class="maze-svg" viewBox="${-margin} ${-margin} ${width + margin * 2} ${height + margin * 2}">
      <defs>
        <mask id="maze-light">
          <rect x="${-margin}" y="${-margin}" width="${width + margin * 2}" height="${height + margin * 2}" fill="#fff"/>
          <circle class="maze-light-hole" r="${LIGHT_RADIUS}" fill="#000"/>
          <circle cx="${goalCenter.x}" cy="${goalCenter.y}" r="${CELL * 0.7}" fill="#000"/>
        </mask>
      </defs>
      <rect class="maze-floor" width="${width}" height="${height}" rx="1"/>
      <rect class="maze-start" x="${startCenter.x - CELL / 2}" y="${startCenter.y - CELL / 2}" width="${CELL}" height="${CELL}"/>
      <polyline class="maze-trail" points=""/>
      <path class="maze-walls" d="${walls}" stroke-width="${WALL_WIDTH}"/>
      ${grid.dark ? `<rect class="maze-dark" x="${-margin}" y="${-margin}" width="${width + margin * 2}" height="${height + margin * 2}" mask="url(#maze-light)"/>` : ''}
      <polyline class="maze-hint-route" points=""/>
      ${[...grid.stars].map(starPicture).join('')}
      <g class="maze-goal" transform="translate(${goalCenter.x - CELL * 0.45} ${goalCenter.y - CELL * 0.45}) scale(${(CELL * 0.9) / 100})">
        <g class="maze-goal-inner">${fruit.picture}</g>
      </g>
      <g class="maze-animal"><g class="maze-animal-inner" transform="translate(${-CELL * 0.45} ${-CELL * 0.45}) scale(${(CELL * 0.9) / 200})">${animal.face}</g></g>
    </svg>`;
  svg = board.querySelector('svg');
}

function updateView() {
  const current = path[path.length - 1];
  const { x, y } = cellCenter(current);
  svg.querySelector('.maze-animal').style.transform = `translate(${x}px, ${y}px)`;
  const hole = svg.querySelector('.maze-light-hole');
  if (hole) {
    hole.setAttribute('cx', x);
    hole.setAttribute('cy', y);
  }
  svg.querySelector('.maze-trail').setAttribute(
    'points',
    path.map((index) => {
      const center = cellCenter(index);
      return `${center.x},${center.y}`;
    }).join(' '),
  );
  svg.querySelectorAll('.maze-star').forEach((star) => {
    star.classList.toggle('taken', collected.has(Number(star.dataset.cell)));
  });
  svg.querySelector('.maze-goal').classList.toggle('waiting', collected.size < grid.stars.size);
}

// ---- うごかす ----

function cellAt(event) {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const x = Math.floor(point.x / CELL);
  const y = Math.floor(point.y / CELL);
  if (x < 0 || y < 0 || x >= grid.columns || y >= grid.rows) return null;
  return { x, y };
}

function onPointerDown(event) {
  if (!grid || isCleared || activePointer !== null) return;
  const target = cellAt(event);
  if (!target) return;
  const current = path[path.length - 1];
  const distance =
    Math.abs(target.x - (current % grid.columns)) + Math.abs(target.y - Math.floor(current / grid.columns));
  if (distance > START_REACH) {
    // どうぶつから はなれた ところを さわった：どうぶつを ぴょんと させて おしえる
    restartAnimation(svg.querySelector('.maze-animal-inner'), 'hop');
    return;
  }
  activePointer = event.pointerId;
  board.setPointerCapture(event.pointerId);
  moveToward(target);
}

function onPointerMove(event) {
  if (event.pointerId !== activePointer || isCleared) return;
  const target = cellAt(event);
  if (target) moveToward(target);
}

/** ゆびの ある マスへ むかって、かべに ぶつかるまで 1マスずつ すすむ */
function moveToward(target) {
  for (let step = 0; step < MAX_STEPS_PER_MOVE; step++) {
    const current = path[path.length - 1];
    const dx = target.x - (current % grid.columns);
    const dy = target.y - Math.floor(current / grid.columns);
    if (!dx && !dy) return;
    // とおい ほうの むきを さきに ためす
    const tries = [];
    if (dx) tries.push(SIDES.find((side) => side.dx === Math.sign(dx)));
    if (dy) tries.push(SIDES.find((side) => side.dy === Math.sign(dy)));
    if (Math.abs(dy) > Math.abs(dx)) tries.reverse();
    const side = tries.find((candidate) => !grid.cells[current][candidate.name]);
    if (!side) return;
    stepTo(neighbor(current, side, grid.columns, grid.rows));
    if (isCleared) return;
  }
}

function stepTo(next) {
  if (path.length >= 2 && path[path.length - 2] === next) {
    path.pop(); // きた みちを もどった
  } else {
    path.push(next);
  }
  tone(PENTATONIC[path.length % PENTATONIC.length], { duration: 0.08, type: 'triangle', volume: 0.08 });

  if (grid.stars.has(next) && !collected.has(next)) {
    collected.add(next);
    tone(1046.5, { duration: 0.15, type: 'triangle', volume: 0.18 });
    tone(1568, { duration: 0.25, type: 'triangle', volume: 0.15, delay: 0.1 });
    const left = grid.stars.size - collected.size;
    speak(left ? `ほし ゲット！ あと ${left}こ` : 'ほし ぜんぶ ゲット！ ゴールへ いこう');
  }
  updateView();

  if (next === grid.goal) {
    if (collected.size < grid.stars.size) {
      playWrong();
      restartAnimation(svg.querySelector('.maze-goal-inner'), 'shake');
      speak(`ほしが まだ あと ${grid.stars.size - collected.size}こ あるよ`);
      return;
    }
    clearLevel();
  }
}

function clearLevel() {
  isCleared = true;
  activePointer = null;
  restartAnimation(svg.querySelector('.maze-animal-inner'), 'hop');
  later(() => animal.playSound(), 200);
  later(() => {
    popConfettiAt(svg.querySelector('.maze-goal'), 30);
    playSuccess();
  }, 400);
  later(() => speak(`ゴール！ レベル ${saved.level} クリア！`), 900);

  saved.level += 1;
  saved.best = Math.max(saved.best, saved.level);
  save(STORAGE_KEY, saved);
  later(giveSticker, 3000);
  later(startLevel, 5600);
}

/** いまの ばしょから ゴールへの みちの はじめの ほうを すこしの あいだ みせる（ほしが のこっていれば ちかい ほしへ） */
function showHint() {
  if (!grid || isCleared) return;
  playTap();
  const current = path[path.length - 1];
  const remaining = [...grid.stars].filter((index) => !collected.has(index));
  const toCurrent = distances(grid.cells, current, grid.columns, grid.rows);
  const target = remaining.length
    ? remaining.reduce((nearest, index) => (toCurrent[index] < toCurrent[nearest] ? index : nearest))
    : grid.goal;
  const route = findRoute(grid.cells, current, target, grid.columns, grid.rows).slice(0, HINT_STEPS + 1);
  const line = svg.querySelector('.maze-hint-route');
  line.setAttribute(
    'points',
    route.map((index) => {
      const center = cellCenter(index);
      return `${center.x},${center.y}`;
    }).join(' '),
  );
  restartAnimation(line, 'show');
  later(() => line.classList.remove('show'), HINT_TIME);
}
