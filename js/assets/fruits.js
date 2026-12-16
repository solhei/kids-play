// くだものの絵（SVG, 100 x 100）

// いちごの たね の位置
const SEEDS = [
  [34, 48],
  [50, 44],
  [66, 48],
  [40, 62],
  [60, 62],
  [50, 76],
  [28, 58],
  [72, 58],
];

export const FRUITS = [
  {
    name: 'りんご',
    picture: `
      <path d="M50 30 C30 16 8 30 13 56 C18 82 36 95 50 88 C64 95 82 82 87 56 C92 30 70 16 50 30Z" fill="#ff4d4d"/>
      <path d="M50 30 Q48 16 54 8" stroke="#7a4a24" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M54 18 Q68 4 80 15 Q66 26 54 18Z" fill="#22b66a"/>
      <ellipse cx="31" cy="46" rx="6" ry="10" fill="#fff" opacity=".5" transform="rotate(20 31 46)"/>
    `,
  },
  {
    name: 'みかん',
    picture: `
      <ellipse cx="50" cy="58" rx="40" ry="34" fill="#ff9a1f"/>
      <path d="M50 26 Q58 12 74 16 Q66 30 50 26Z" fill="#22b66a"/>
      <circle cx="50" cy="26" r="4" fill="#3d8a2a"/>
      <ellipse cx="32" cy="48" rx="8" ry="5" fill="#fff" opacity=".45" transform="rotate(-25 32 48)"/>
    `,
  },
  {
    name: 'いちご',
    picture: `
      <path d="M50 94 C22 80 10 56 16 40 C26 26 74 26 84 40 C90 56 78 80 50 94Z" fill="#ff3b5c"/>
      ${SEEDS.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.5" ry="3.5" fill="#ffe7a0"/>`).join('')}
      <path d="M50 32 L34 22 L44 34 L28 36 L50 40 L72 36 L56 34 L66 22Z" fill="#22b66a"/>
      <path d="M50 34 L50 14" stroke="#22b66a" stroke-width="5" stroke-linecap="round"/>
    `,
  },
];

export const [APPLE, ORANGE, STRAWBERRY] = FRUITS;

export const fruitSvg = (fruit) => `<svg viewBox="0 0 100 100">${fruit.picture}</svg>`;
