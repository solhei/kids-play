// シール。ゲームをクリアすると giveSticker() でもらえる
import { ANIMALS, animalSvg } from '../assets/animals.js';
import { FRUITS, fruitSvg } from '../assets/fruits.js';
import { HEART, STAR, shapeSvg } from '../assets/shapes.js';
import { VEHICLES, vehicleSvg } from '../assets/vehicles.js';
import { PENTATONIC, speak, tone } from './audio.js';
import { pick } from './random.js';
import { load, save } from './storage.js';

const STORAGE_KEY = 'asobiba-stickers';
const MAX_STICKERS = 300;
const NEW_STICKER_CHANCE = 0.75; // まだ持っていないシールを優先する割合
const POPUP_MILLISECONDS = 2300;

// 端末には id だけを保存している。集めたシールが消えないよう id は変えないこと
const ALL_STICKERS = [
  ...ANIMALS.map((animal) => ({
    id: `a:${animal.id}`,
    name: animal.name,
    svg: animalSvg(animal),
    playSound: animal.playSound,
  })),
  ...VEHICLES.map((vehicle) => ({
    id: `v:${vehicle.id}`,
    name: vehicle.name,
    svg: vehicleSvg(vehicle),
    playSound: vehicle.playSound,
  })),
  ...FRUITS.map((fruit, index) => ({
    id: `f:${index}`,
    name: fruit.name,
    svg: fruitSvg(fruit),
  })),
  { id: 's:star', name: 'おほしさま', svg: shapeSvg(STAR, '#ffc400') },
  { id: 's:heart', name: 'ハート', svg: shapeSvg(HEART, '#ff4d6d') },
];
const stickersById = new Map(ALL_STICKERS.map((sticker) => [sticker.id, sticker]));

const savedIds = load(STORAGE_KEY, []);
let collectedIds = Array.isArray(savedIds) ? savedIds : [];

const popup = document.querySelector('#sticker-popup');
let popupTimer = null;

/** 集めたシール（もらった順） */
export const collectedStickers = () =>
  collectedIds.map((id) => stickersById.get(id)).filter(Boolean);

/** シールを1まいあげて、「シール ゲット！」を出す */
export function giveSticker() {
  const newStickers = ALL_STICKERS.filter((sticker) => !collectedIds.includes(sticker.id));
  const preferNew = newStickers.length > 0 && Math.random() < NEW_STICKER_CHANCE;
  const sticker = pick(preferNew ? newStickers : ALL_STICKERS);

  collectedIds.push(sticker.id);
  if (collectedIds.length > MAX_STICKERS) collectedIds.shift();
  save(STORAGE_KEY, collectedIds);

  showPopup(sticker);
  PENTATONIC.slice(3).forEach((frequency, index) =>
    tone(frequency, { duration: 0.25, volume: 0.18, delay: index * 0.1 }),
  );
  speak(`シール ゲット！ ${sticker.name}`);
}

export function removeAllStickers() {
  collectedIds = [];
  save(STORAGE_KEY, collectedIds);
}

function showPopup(sticker) {
  popup.innerHTML = `<div class="sticker-popup-card">${sticker.svg}<b>シール ゲット！</b></div>`;
  popup.hidden = false;
  clearTimeout(popupTimer);
  popupTimer = setTimeout(() => (popup.hidden = true), POPUP_MILLISECONDS);
}
