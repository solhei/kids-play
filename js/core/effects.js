// 紙ふぶきなど、画面全体に重ねて出す演出
import { randomBetween } from './random.js';

export const CONFETTI_COLORS = [
  '#ff4d4d',
  '#ff9a1f',
  '#ffd21f',
  '#22b66a',
  '#2f8cff',
  '#a056ff',
  '#ff6fae',
];

const layer = document.querySelector('#effects');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** (x, y) から紙ふぶきを飛ばす */
export function popConfetti(x, y, count = 16) {
  if (reducedMotion.matches) return;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.style.left = `${x}px`;
    piece.style.top = `${y}px`;
    piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    if (i % 3 === 0) piece.style.borderRadius = '50%';

    const angle = randomBetween(0, Math.PI * 2);
    const distance = randomBetween(60, 180);
    const moveX = Math.cos(angle) * distance;
    const moveY = Math.sin(angle) * distance + 80; // 少し下に落ちる
    const spin = randomBetween(-400, 400);

    playOnce(
      piece,
      [
        { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
        { transform: `translate(${moveX}px, ${moveY}px) rotate(${spin}deg)`, opacity: 0 },
      ],
      { duration: randomBetween(700, 1100), easing: 'cubic-bezier(.2,.7,.4,1)' },
    );
  }
}

/** 要素のまんなかから紙ふぶきを飛ばす */
export function popConfettiAt(element, count) {
  const rect = element.getBoundingClientRect();
  popConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2, count);
}

/** 画面のまんなかから紙ふぶきを飛ばす */
export const popConfettiAtCenter = () => popConfetti(innerWidth / 2, innerHeight / 2, 30);

/** せっけんの泡を1つ浮かべる */
export function floatSoapBubble(x, y) {
  if (reducedMotion.matches) return;

  const bubble = document.createElement('i');
  const size = randomBetween(10, 26);
  bubble.className = 'soap-bubble';
  bubble.style.left = `${x - size / 2}px`;
  bubble.style.top = `${y - size / 2}px`;
  bubble.style.width = bubble.style.height = `${size}px`;

  const driftX = randomBetween(-30, 30);
  const driftY = randomBetween(-120, -60);
  playOnce(
    bubble,
    [
      { transform: 'translate(0, 0) scale(.4)', opacity: 1 },
      { transform: `translate(${driftX}px, ${driftY}px) scale(1)`, opacity: 0 },
    ],
    { duration: randomBetween(700, 1200), easing: 'ease-out' },
  );
}

/** 要素を置いてアニメーションさせ、終わったら消す */
function playOnce(element, keyframes, options) {
  layer.append(element);
  element.animate(keyframes, options).onfinish = () => element.remove();
}
