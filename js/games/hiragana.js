// あいうえお：ひらがな表。タップで読み上げ、一部はことばと絵も出る
import { animalSvg, findAnimal } from '../assets/animals.js';
import { APPLE, ORANGE, fruitSvg } from '../assets/fruits.js';
import { CIRCLE, STAR, shapeSvg } from '../assets/shapes.js';
import { findVehicle, vehicleSvg } from '../assets/vehicles.js';
import { PENTATONIC, speak, tone } from '../core/audio.js';

// 空白は、や行・わ行の空きマス
const ROWS = [
  'あいうえお',
  'かきくけこ',
  'さしすせそ',
  'たちつてと',
  'なにぬねの',
  'はひふへほ',
  'まみむめも',
  'や ゆ よ',
  'らりるれろ',
  'わ を ん',
];

const animalWord = (id) => ({ word: findAnimal(id).name, svg: animalSvg(findAnimal(id)) });
const vehicleWord = (id) => ({ word: findVehicle(id).name, svg: vehicleSvg(findVehicle(id)) });
const fruitWord = (fruit) => ({ word: fruit.name, svg: fruitSvg(fruit) });

const WORDS = {
  い: animalWord('dog'),
  う: animalWord('rabbit'),
  か: animalWord('frog'),
  き: vehicleWord('amb'),
  く: animalWord('bear'),
  さ: animalWord('monkey'),
  し: vehicleWord('fire'),
  ね: animalWord('cat'),
  ひ: animalWord('chick'),
  ほ: { word: 'ほし', svg: shapeSvg(STAR, '#ffd21f') },
  ま: { word: 'まる', svg: shapeSvg(CIRCLE, '#ff4d4d') },
  み: fruitWord(ORANGE),
  ら: animalWord('lion'),
  り: fruitWord(APPLE),
};

let popup;
let popupTimer = null;

export const hiragana = {
  id: 'aiueo',
  title: 'あいうえお',
  color: 'var(--lime)',
  icon: `
    <svg viewBox="0 0 200 160">
      <rect x="44" y="8" width="112" height="112" rx="26" fill="#fff"/>
      <text x="100" y="98" text-anchor="middle" font-size="88" font-weight="800" fill="#3a2410">あ</text>
      <circle cx="40" cy="138" r="10" fill="#fff"/>
      <circle cx="160" cy="138" r="10" fill="#fff"/>
      <circle cx="100" cy="146" r="7" fill="#fff"/>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="kana-grid">${ROWS.map(rowHtml).join('')}</div>
      <div class="kana-popup"></div>`;
    popup = section.querySelector('.kana-popup');

    const buttons = [...section.querySelectorAll('button.kana-cell')];
    buttons.forEach((button, index) => {
      button.addEventListener('pointerdown', () => {
        tone(PENTATONIC[index % PENTATONIC.length], {
          duration: 0.35,
          type: 'triangle',
          volume: 0.2,
        });
        showKana(button.textContent, button.style.getPropertyValue('--c'));
      });
    });
    popup.addEventListener('pointerdown', hidePopup);
  },
  enter: hidePopup,
};

function rowHtml(row, rowIndex) {
  const hue = rowIndex * 36; // 行ごとに色を変える
  const style = `--c: hsl(${hue}, 70%, 32%); color: hsl(${hue}, 70%, 30%); background: hsl(${hue}, 90%, 87%)`;
  return [...row]
    .map((kana) =>
      kana === ' '
        ? '<span class="kana-cell"></span>'
        : `<button class="kana-cell" style="${style}">${kana}</button>`,
    )
    .join('');
}

function showKana(kana, color) {
  const example = WORDS[kana];
  popup.innerHTML = `
    <div class="kana-card" style="--c: ${color}">
      <b>${kana}</b>
      ${example ? `${example.svg}<span>${example.word}</span>` : ''}
    </div>`;
  popup.hidden = false;
  speak(example ? `${kana}。 ${example.word}の ${kana}` : kana);

  clearTimeout(popupTimer);
  popupTimer = setTimeout(hidePopup, example ? 2800 : 1600);
}

function hidePopup() {
  popup.hidden = true;
}
