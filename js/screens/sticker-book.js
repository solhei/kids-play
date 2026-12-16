// シールちょう。集めたシールを見る
import { findAnimal } from '../assets/animals.js';
import { HEART, STAR, shapePicture } from '../assets/shapes.js';
import { speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { collectedStickers } from '../core/stickers.js';
import { later } from '../core/timers.js';

const MIN_SLOTS = 10;
const SLOTS_PER_ROW = 5;

let countText;
let book;

export const stickerBook = {
  id: 'seal',
  title: 'シール',
  color: '#fffdf5',
  textColor: '#3a2410',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(14 46) rotate(-12 40 40)">
        <rect width="80" height="80" rx="18" fill="#fff" stroke="#ffd21f" stroke-width="4"/>
        <g transform="translate(8 8) scale(.64)">${shapePicture(STAR, '#ffc400')}</g>
      </g>
      <g transform="translate(106 40) rotate(10 40 40)">
        <rect width="80" height="80" rx="18" fill="#fff" stroke="#ff9fc0" stroke-width="4"/>
        <g transform="translate(6 6) scale(.34)">${findAnimal('dog').face}</g>
      </g>
      <g transform="translate(62 8) rotate(-4 36 36)">
        <rect width="72" height="72" rx="16" fill="#fff" stroke="#9fd0ff" stroke-width="4"/>
        <g transform="translate(8 8) scale(.56)">${shapePicture(HEART, '#ff4d6d')}</g>
      </g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span></div>
      <div class="sticker-book"></div>`;
    countText = section.querySelector('.question-text');
    book = section.querySelector('.sticker-book');

    book.addEventListener('click', (event) => {
      const button = event.target.closest('button.sticker');
      if (button) play(button);
    });
  },

  enter() {
    const stickers = collectedStickers();
    countText.textContent = `シール ${stickers.length}まい`;
    book.innerHTML = bookHtml(stickers);
    later(() => {
      speak(
        stickers.length > 0
          ? `シール ${stickers.length}まい あつめたね`
          : 'あそんで シールを あつめよう',
      );
    }, 300);
  },
};

function bookHtml(stickers) {
  // いつも次のシールをはる場所が見えるように、1つ以上あけておく
  const rows = Math.ceil((stickers.length + 1) / SLOTS_PER_ROW);
  const emptySlots = Math.max(MIN_SLOTS, rows * SLOTS_PER_ROW) - stickers.length;
  const emptyMessage =
    '<div class="sticker-book-empty">まだ シールが ないよ。 あそんで あつめよう！</div>';

  return [
    stickers.length === 0 ? emptyMessage : '',
    ...stickers.map(stickerHtml),
    '<span class="sticker empty"></span>'.repeat(emptySlots),
  ].join('');
}

function stickerHtml(sticker, index) {
  const tilt = ((index * 37) % 15) - 7; // 手ではったように、少しずつかたむける
  return `
    <button class="sticker" data-index="${index}" style="--r: ${tilt}deg" aria-label="${sticker.name}">
      ${sticker.svg}
    </button>`;
}

function play(button) {
  const sticker = collectedStickers()[button.dataset.index];
  if (sticker.playSound) sticker.playSound();
  else tone(880, { duration: 0.2, type: 'triangle', volume: 0.2, slide: 1.5 });
  later(() => speak(sticker.name), 250);
  restartAnimation(button, 'bounce');
}
