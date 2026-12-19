// お店の品物の絵（SVG, 100 x 100）と ねだん
import { FRUITS } from './fruits.js';

const [apple, orange, strawberry] = FRUITS;

// coins は、100えん玉 何まいで買えるか（かんたん）。price は ふつう・むずかしい の ねだん（えん）
export const GROCERIES = [
  { ...apple, coins: 1, price: 120 },
  { ...orange, coins: 1, price: 80 },
  { ...strawberry, coins: 2, price: 250 },
  {
    name: 'パン',
    coins: 2,
    price: 180,
    picture: `
      <path d="M16 46 C4 30 18 14 36 18 C44 10 58 10 66 18 C84 14 96 30 84 46 L84 80 Q84 88 76 88 L24 88 Q16 88 16 80Z" fill="#c9853f"/>
      <path d="M24 46 C16 34 24 24 38 27 C46 20 56 20 64 27 C76 24 84 34 76 46 L76 80 L24 80Z" fill="#ffe3ad"/>
    `,
  },
  {
    name: 'ミルク',
    coins: 2,
    price: 150,
    picture: `
      <path d="M28 34 L38 14 L64 14 L74 34Z" fill="#dfe9f5"/>
      <rect x="36" y="6" width="30" height="10" rx="2" fill="#2f8cff"/>
      <rect x="28" y="34" width="46" height="58" rx="4" fill="#fff" stroke="#c4d2e4" stroke-width="3"/>
      <path d="M29.5 60 Q40 50 51 60 T72.5 60 L72.5 90 L29.5 90Z" fill="#2f8cff"/>
      <circle cx="51" cy="46" r="6" fill="#ffb7c6"/>
    `,
  },
  {
    name: 'にんじん',
    coins: 1,
    price: 60,
    picture: `
      <path d="M46 32 Q28 22 34 6 Q46 12 48 28 Q48 10 60 2 Q68 16 56 30 Q68 18 82 24 Q78 38 60 36Z" fill="#22b66a"/>
      <path d="M32 40 Q52 24 72 40 Q72 70 50 96 Q32 70 32 40Z" fill="#ff8a1f"/>
      <path d="M36 52 L48 52 M58 64 L67 64 M42 74 L50 74" stroke="#d9650a" stroke-width="4" stroke-linecap="round"/>
    `,
  },
  {
    name: 'さかな',
    coins: 3,
    price: 300,
    picture: `
      <path d="M68 50 L94 28 Q88 50 94 72Z" fill="#2f8cff"/>
      <path d="M6 52 Q32 18 74 50 Q32 84 6 52Z" fill="#56b4f5"/>
      <path d="M38 34 Q50 16 60 38Z" fill="#2f8cff"/>
      <path d="M38 40 Q46 52 38 64" fill="none" stroke="#2f8cff" stroke-width="4" stroke-linecap="round"/>
      <circle cx="24" cy="47" r="6" fill="#fff"/>
      <circle cx="23" cy="47" r="3" fill="#2b1d0e"/>
    `,
  },
  {
    name: 'アイス',
    coins: 3,
    price: 130,
    picture: `
      <path d="M30 52 L70 52 L50 98Z" fill="#e0a052"/>
      <path d="M38 54 L58 80 M62 54 L42 80" stroke="#b5733a" stroke-width="3"/>
      <circle cx="36" cy="42" r="18" fill="#ffb7d0"/>
      <circle cx="64" cy="42" r="18" fill="#fff3d0"/>
      <circle cx="50" cy="24" r="18" fill="#8a5a3c"/>
      <circle cx="54" cy="7" r="6" fill="#ff4d4d"/>
    `,
  },
];

export const grocerySvg = (grocery) => `<svg viewBox="0 0 100 100">${grocery.picture}</svg>`;
