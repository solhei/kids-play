// パズル：「かたちはめ」と「どうぶつの顔の4ピースパズル」を交互に出す
import { ROUND_FACE_ANIMALS, animalSvg } from '../assets/animals.js';
import { COLORS, SHAPES, STAR, shapeSvg } from '../assets/shapes.js';
import { playFit, playMiss, playPickUp, playSuccess, speak } from '../core/audio.js';
import { enableDragging } from '../core/drag.js';
import { popConfettiAt, popConfettiAtCenter } from '../core/effects.js';
import { pick, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

// 位置は、あそぶ範囲の幅・高さに対する割合（0〜1）で表す
const BOARD_Y = 0.26; // はめる場所の高さ
const TRAY_Y = 0.76; // ピースを置いておく高さ
const HOLE_X = [0.2, 0.5, 0.8];
const JIGSAW_TRAY_X = [0.14, 0.38, 0.62, 0.86];

let area;
let dragging;

let roundNumber = 0;
let round = null; // createShapeRound / createJigsawRound が作る、今の問題
let remaining = 0; // まだはまっていないピースの数

export const puzzle = {
  id: 'hame',
  title: 'パズル',
  color: 'var(--wood)',
  icon: `
    <svg viewBox="0 0 200 160">
      <rect x="8" y="14" width="184" height="78" rx="16" fill="rgba(255,255,255,.3)"/>
      <circle cx="56" cy="53" r="26" fill="rgba(60,30,10,.45)"/>
      <g transform="translate(117 24) scale(.54)">${STAR.draw('fill="rgba(60,30,10,.45)"')}</g>
      <g transform="translate(88 88) scale(.64)">
        ${STAR.draw('fill="#ffd21f" stroke="#fff" stroke-width="8" stroke-linejoin="round"')}
      </g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = '<div class="puzzle-area"></div>';
    area = section.querySelector('.puzzle-area');
    new ResizeObserver(updatePieceSize).observe(area);
    dragging = enableDragging(area, {
      selector: '.piece:not(.done)',
      onPickUp(element) {
        playPickUp();
        const { name } = pieceOf(element);
        if (name) speak(name);
      },
      onDrop: dropPiece,
    });
  },
  enter: startRound,
  leave() {
    dragging.cancel();
  },
};

const pieceOf = (element) => round.pieces[element.dataset.index];

// ---- 大きさ ----

function pieceSizes() {
  const shape = Math.min(area.clientWidth / 3.6, area.clientHeight / 2.7);
  return { shape, jigsaw: shape * 0.68 };
}

function updatePieceSize() {
  if (!area.clientWidth) return;
  const { shape, jigsaw } = pieceSizes();
  area.style.setProperty('--s', `${shape}px`);
  area.style.setProperty('--q', `${jigsaw}px`);
}

// ---- 問題を作る ----

function startRound() {
  roundNumber++;
  round = roundNumber % 2 === 1 ? createShapeRound() : createJigsawRound();
  remaining = round.pieces.length;

  area.innerHTML = `<div class="board"></div>${round.boardHtml}${round.pieces.map(pieceHtml).join('')}`;
  updatePieceSize();
  later(() => speak(round.introduction), 300);
}

/*
  ピースの形
    svg       絵
    name      つかんだときに読み上げる名前（なければ読まない）
    trayX     置いておく場所
    goal      はめる場所のまんなか。left / top は CSS、offset は BOARD のまんなかからのずれ（ピース何個分か）
*/

/** 3つの形を、おなじ形の穴にはめる */
function createShapeRound() {
  const shapes = shuffle(SHAPES).slice(0, HOLE_X.length);
  const colors = shuffle(COLORS);
  const trayX = shuffle(HOLE_X);

  const holes = shapes.map(
    (shape, index) => `
      <div class="hole" style="left: ${HOLE_X[index] * 100}%; top: ${BOARD_Y * 100}%">
        ${shapeSvg(shape, 'rgba(60,30,10,.38)', 'rgba(60,30,10,.5)')}
      </div>`,
  );

  return {
    isJigsaw: false,
    introduction: 'おなじ かたちの ところに いれてね',
    boardHtml: holes.join(''),
    pieces: shapes.map((shape, index) => ({
      svg: shapeSvg(shape, colors[index].value),
      name: shape.name,
      trayX: trayX[index],
      goal: { x: HOLE_X[index], y: BOARD_Y, offsetX: 0, offsetY: 0 },
    })),
  };
}

/** どうぶつの顔を、たて2 x よこ2 に切り分ける */
function createJigsawRound() {
  const animal = pick(ROUND_FACE_ANIMALS);
  const trayX = shuffle(JIGSAW_TRAY_X);

  return {
    isJigsaw: true,
    animal,
    introduction: 'どうぶつの パズル。 だれかな？',
    boardHtml: `<div class="ghost">${animalSvg(animal)}</div>`,
    pieces: trayX.map((x, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      return {
        // viewBox をずらして、顔の4分の1だけを見せる
        svg: `<svg viewBox="${column * 100} ${row * 100} 100 100">${animal.face}</svg>`,
        name: '',
        trayX: x,
        goal: { x: 0.5, y: BOARD_Y, offsetX: column - 0.5, offsetY: row - 0.5 },
      };
    }),
  };
}

const pieceHtml = ({ svg, trayX }, index) => `
  <div class="piece ${round.isJigsaw ? 'jigsaw' : ''}" data-index="${index}"
    style="left: ${trayX * 100}%; top: ${TRAY_Y * 100}%">${svg}</div>`;

// ---- はめる ----

function dropPiece(element, event) {
  const piece = pieceOf(element);
  if (!isNearGoal(piece.goal, event)) {
    element.style.left = `${piece.trayX * 100}%`;
    element.style.top = `${TRAY_Y * 100}%`;
    playMiss();
    return;
  }

  // 画面の大きさが変わってもずれないように、割合とピースの大きさ（--q）で置く
  const { x, y, offsetX, offsetY } = piece.goal;
  element.style.left = `calc(${x * 100}% + var(--q) * ${offsetX})`;
  element.style.top = `calc(${y * 100}% + var(--q) * ${offsetY})`;
  element.classList.add('done');
  popConfettiAt(element, 14);
  playFit();

  remaining--;
  // どうぶつパズルの最後は、名前の発表とかさならないように言わない
  if (!round.isJigsaw || remaining > 0) speak('ぴったり！');
  if (remaining === 0) finishRound();
}

function isNearGoal(goal, event) {
  const rect = area.getBoundingClientRect();
  const { shape, jigsaw } = pieceSizes();
  const goalX = rect.left + rect.width * goal.x + jigsaw * goal.offsetX;
  const goalY = rect.top + rect.height * goal.y + jigsaw * goal.offsetY;
  const tolerance = round.isJigsaw ? jigsaw * 0.5 : shape * 0.6;
  return Math.hypot(event.clientX - goalX, event.clientY - goalY) < tolerance;
}

function finishRound() {
  const { animal } = round;
  later(() => {
    playSuccess();
    popConfettiAtCenter();
    if (animal) {
      animal.playSound();
      later(() => speak(`${animal.name}！ できたね！`), 300);
    } else {
      speak('できた！ すごいね！');
    }
  }, 600);
  later(giveSticker, 2000);
  later(startRound, 4400);
}
