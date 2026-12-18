// ゆうびんやさん：おてがみ や にもつ を、かいてある どうぶつの おうちへ とどける
import { ROUND_FACE_ANIMALS, findAnimal } from '../assets/animals.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { playMiss, playPickUp, playSuccess, speak, tone } from '../core/audio.js';
import { isPointerOver, restartAnimation } from '../core/dom.js';
import { enableDragging } from '../core/drag.js';
import { popConfettiAt, popConfettiAtCenter } from '../core/effects.js';
import { pick, shuffle } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const HOUSE_COUNT = 3;
const HOUSE_PLACES = [0.18, 0.5, 0.82]; // 範囲の幅に対する割合
const PARCEL_PLACE = { x: 0.5, y: 0.8 };
const DOOR_Y = 0.48; // とどけた にもつが すいこまれる高さ

const HOUSE_COLORS = [
  { roof: '#ff5a4e', door: '#b5733a' },
  { roof: '#2f8cff', door: '#8a5a3c' },
  { roof: '#22b66a', door: '#c9853f' },
  { roof: '#9a5cf6', door: '#a0693a' },
  { roof: '#ff9a1f', door: '#7a4a24' },
];

// ---- 絵 ----

/** 200 x 200 の どうぶつの顔を、(x, y) を中心に size の大きさで描く */
const smallFace = (animal, x, y, size) =>
  `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 200})">${animal.face}</g>`;

const houseSvg = (animal, { roof, door }) => `
  <svg viewBox="0 0 120 150">
    <rect x="18" y="58" width="84" height="88" fill="#fff8e7" stroke="#e5d6b8" stroke-width="3"/>
    <path d="M6 64 L60 12 L114 64Z" fill="${roof}" stroke-linejoin="round"/>
    <circle cx="60" cy="44" r="20" fill="#fff"/>
    ${smallFace(animal, 60, 45, 36)}
    <rect x="26" y="74" width="18" height="18" rx="3" fill="#bfe8ff" stroke="#e5d6b8" stroke-width="3"/>
    <rect x="76" y="74" width="18" height="18" rx="3" fill="#bfe8ff" stroke="#e5d6b8" stroke-width="3"/>
    <rect class="door" x="44" y="98" width="32" height="48" rx="5" fill="${door}"/>
    <circle class="door" cx="70" cy="124" r="3" fill="#ffd21f"/>
  </svg>`;

const label = (animal) => `
  <circle cx="50" cy="56" r="21" fill="#fff" stroke="#ff5a4e" stroke-width="3"/>
  ${smallFace(animal, 50, 57, 36)}`;

const PARCELS = [
  {
    name: 'おてがみ',
    picture: (animal) => `
      <rect x="6" y="22" width="88" height="62" rx="6" fill="#fff" stroke="#c4d2e4" stroke-width="3"/>
      <path d="M8 24 L50 54 L92 24" fill="none" stroke="#c4d2e4" stroke-width="3"/>
      <rect x="72" y="28" width="16" height="18" fill="#ff6fae"/>
      ${label(animal)}`,
  },
  {
    name: 'にもつ',
    picture: (animal) => `
      <rect x="10" y="20" width="80" height="70" rx="4" fill="#d9a066" stroke="#a9733f" stroke-width="3"/>
      <rect x="44" y="20" width="12" height="70" fill="#f2d48a"/>
      ${label(animal)}`,
  },
];

const MAILBAG = `
  <svg viewBox="0 0 160 100">
    <path d="M14 30 Q10 96 30 96 L130 96 Q150 96 146 30Z" fill="#2b6cb0"/>
    <rect x="10" y="22" width="140" height="16" rx="8" fill="#1f4f85"/>
    <path d="M60 60 H100 M66 52 H94" stroke="#ff5a4e" stroke-width="6" stroke-linecap="round"/>
  </svg>`;

let guideText;
let town;
let dragging;
let guide = '';

let residents = [];
let deliveries = []; // とどける順の どうぶつ
let deliveryIndex = 0;
let isBusy = true; // とどけている間は、次の にもつを うごかせない

const currentAnimal = () => deliveries[deliveryIndex];

export const post = {
  id: 'yubin',
  title: 'ゆうびんやさん',
  titleHtml: 'ゆうびん<br>やさん',
  color: '#e03131',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(96 4) scale(.8)">${houseSvg(findAnimal('cat'), HOUSE_COLORS[4]).replace(/<\/?svg[^>]*>/g, '')}</g>
      <g transform="translate(8 52) scale(1)">${PARCELS[0].picture(findAnimal('cat'))}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="town">
        <div class="houses"></div>
        <div class="mailbag">${MAILBAG}</div>
        <div class="parcel-spot"></div>
      </div>`;
    guideText = section.querySelector('.question-text');
    town = section.querySelector('.town');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    // おうちを さわっても とどけられる（にもつを うごかすのが むずかしい子のため）
    town.querySelector('.houses').addEventListener('pointerdown', (event) => {
      const house = event.target.closest('.house');
      if (house) deliverTo(house);
    });
    dragging = enableDragging(town, {
      selector: '.parcel',
      onPickUp: playPickUp,
      onDrop: dropParcel,
    });
  },
  enter: startRound,
  leave() {
    dragging.cancel();
  },
};

function showGuide(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(voice);
}

function startRound() {
  residents = shuffle(ROUND_FACE_ANIMALS).slice(0, HOUSE_COUNT);
  deliveries = shuffle(residents);
  deliveryIndex = 0;
  const colors = shuffle(HOUSE_COLORS);

  town.querySelector('.houses').innerHTML = residents
    .map(
      (animal, index) => `
        <div class="house" data-id="${animal.id}" style="left: ${HOUSE_PLACES[index] * 100}%">
          ${houseSvg(animal, colors[index])}
          <div class="resident"><svg viewBox="0 0 200 200">${animal.face}</svg></div>
        </div>`,
    )
    .join('');
  later(showParcel, 300);
}

function showParcel() {
  isBusy = false;
  const animal = currentAnimal();
  const parcel = pick(PARCELS);
  for (const house of town.querySelectorAll('.house')) house.classList.remove('open');

  town.querySelector('.parcel-spot').innerHTML = `
    <div class="parcel" style="left: ${PARCEL_PLACE.x * 100}%; top: ${PARCEL_PLACE.y * 100}%">
      <svg viewBox="0 0 100 100">${parcel.picture(animal)}</svg>
    </div>`;
  showGuide(
    `${animal.name}さんに とどけよう`,
    `${animal.name}さんへの ${parcel.name}だよ。 ${animal.name}さんの おうちへ とどけよう`,
  );
}

/** にもつを おうちまで うごかしたら とどける。とちゅうで はなしたら もどす */
function dropParcel(parcel, event) {
  const house = [...town.querySelectorAll('.house')].find((each) => isPointerOver(each, event));
  if (house && deliverTo(house)) return;
  parcel.style.left = `${PARCEL_PLACE.x * 100}%`;
  parcel.style.top = `${PARCEL_PLACE.y * 100}%`;
  if (!house) playMiss();
}

/** とどけられたら true */
function deliverTo(house) {
  if (isBusy) return false;
  const resident = residents.find((animal) => animal.id === house.dataset.id);
  if (resident !== currentAnimal()) {
    playMiss();
    restartAnimation(house, 'shake');
    speak(`ここは ${resident.name}さんの おうち。 ${currentAnimal().name}さんは どこかな？`);
    return false;
  }

  isBusy = true;
  dragging.cancel();
  const parcel = town.querySelector('.parcel');
  parcel.style.left = house.style.left;
  parcel.style.top = `${DOOR_Y * 100}%`;
  parcel.classList.add('sent');
  tone(988, { duration: 0.5, type: 'triangle', volume: 0.2 }); // ピン
  tone(784, { duration: 0.7, type: 'triangle', volume: 0.2, delay: 0.35 }); // ポーン

  later(() => {
    house.classList.add('open');
    resident.playSound();
    popConfettiAt(house, 16);
  }, 800);
  later(() => speak(`${resident.name}さん、 ありがとう！`), 1100);

  deliveryIndex++;
  if (deliveryIndex < deliveries.length) later(showParcel, 3200);
  else later(finishRound, 2800);
  return true;
}

function finishRound() {
  playSuccess();
  popConfettiAtCenter();
  showGuide('ぜんぶ とどけたね！', 'ぜんぶ とどけたね！ ゆうびんやさん、 ありがとう！');
  later(giveSticker, 3000);
  later(startRound, 5600);
}
