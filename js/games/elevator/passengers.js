// エレベーターに乗る どうぶつ（全身, SVG, 60 x 76）
import { FLOORS } from './floors.js';

const PASSENGERS = [
  {
    name: 'うさぎ',
    bodyColor: '#fff',
    ears: `
      <g fill="#fff" stroke="#c9b9c4" stroke-width="1"><ellipse cx="22" cy="10" rx="5.500" ry="14"/>
      <ellipse cx="38" cy="10" rx="5.500" ry="14"/>
      </g>
      <g fill="#ffb3c6"><ellipse cx="22" cy="11" rx="2.500" ry="9"/>
      <ellipse cx="38" cy="11" rx="2.500" ry="9"/>
      </g>
    `,
    face: `
      <path d="M27.500 32h5L30 35z" fill="#ff7f9c"/>
    `,
  },
  {
    name: 'くま',
    bodyColor: '#b5733b',
    ears: `
      <circle cx="16" cy="15" r="7" fill="#b5733b"/>
      <circle cx="44" cy="15" r="7" fill="#b5733b"/>
      <circle cx="16" cy="15" r="3.500" fill="#f3d3a4"/>
      <circle cx="44" cy="15" r="3.500" fill="#f3d3a4"/>
    `,
    face: `
      <ellipse cx="30" cy="34" rx="7" ry="5" fill="#f3d3a4"/>
      <ellipse cx="30" cy="32" rx="3" ry="2" fill="#3a2413"/>
    `,
  },
  {
    name: 'ねこ',
    bodyColor: '#ffa53a',
    ears: `
      <path d="M12 24V5l13 8zM48 24V5l-13 8z" fill="#ffa53a"/>
      <path d="M15 17v-6l5 4zM45 17v-6l-5 4z" fill="#ff8fa8"/>
    `,
    face: `
      <path d="M30 14v6M25 15v4M35 15v4" stroke="#c86a10" stroke-width="2"/>
      <path d="M27.500 32h5L30 35z" fill="#e2403c"/>
      <path d="M7 31l8 1M7 36l8-1M53 31l-8 1M53 36l-8-1" stroke="#8a4a10" stroke-width="1.300"/>
    `,
  },
  {
    name: 'ぞう',
    bodyColor: '#8fb4d6',
    ears: `
      <ellipse cx="9" cy="26" rx="10" ry="12" fill="#7ba2c6"/>
      <ellipse cx="51" cy="26" rx="10" ry="12" fill="#7ba2c6"/>
    `,
    face: `
      <path d="M30 30q-1 12 5 12t4-5" stroke="#7ba2c6" stroke-width="6" fill="none" stroke-linecap="round"/>
    `,
  },
  {
    name: 'ぺんぎん',
    bodyColor: '#2f4058',
    feetColor: '#ff9d1e',
    ears: '',
    face: `
      <path d="M15 30q0-13 8-12 5 0 7 4 2-4 7-4 8-1 8 12 0 12-15 12T15 30z" fill="#fff"/>
      <path d="M25 31h10l-5 6z" fill="#ff9d1e"/>
    `,
  },
  {
    name: 'かえる',
    bodyColor: '#62c04f',
    eyeY: 13,
    ears: `
      <circle cx="19" cy="13" r="8" fill="#62c04f"/>
      <circle cx="41" cy="13" r="8" fill="#62c04f"/>
    `,
    face: `
      <path d="M20 34q10 7 20 0" stroke="#256b1c" stroke-width="2.500" fill="none" stroke-linecap="round"/>
    `,
  },
  {
    name: 'ぶた',
    bodyColor: '#ff9fb6',
    ears: `
      <path d="M13 22l1-14 12 6zM47 22l-1-14-12 6z" fill="#f27f9b"/>
    `,
    face: `
      <ellipse cx="30" cy="33" rx="7.500" ry="5.500" fill="#f27f9b"/>
      <circle cx="27.500" cy="33" r="1.500" fill="#8d3450"/>
      <circle cx="32.500" cy="33" r="1.500" fill="#8d3450"/>
    `,
  },
  {
    name: 'ぱんだ',
    bodyColor: '#fff',
    limbColor: '#2b2b33',
    ears: `
      <circle cx="15" cy="14" r="7" fill="#2b2b33"/>
      <circle cx="45" cy="14" r="7" fill="#2b2b33"/>
    `,
    face: `
      <ellipse cx="21.500" cy="27" rx="5.500" ry="6.500" fill="#2b2b33"/>
      <ellipse cx="38.500" cy="27" rx="5.500" ry="6.500" fill="#2b2b33"/>
      <ellipse cx="30" cy="33" rx="2.800" ry="2" fill="#2b2b33"/>
    `,
  },
];

export const PASSENGER_COUNT = PASSENGERS.length;

const OUTLINE = '#17324d30';

/** どうぶつを描く。おなかに行き先の階の数字をつける（showFloor が false なら つけない） */
export function passengerSvg(kind, destination, { showFloor = true } = {}) {
  const {
    bodyColor,
    limbColor = bodyColor,
    feetColor = limbColor,
    eyeY = 27,
    ears,
    face,
  } = PASSENGERS[kind];
  const floor = FLOORS[destination];

  return `
    <svg viewBox="0 0 60 76">
      <g fill="${feetColor}" stroke="${OUTLINE}">
        <ellipse cx="21" cy="72" rx="8" ry="4"/>
        <ellipse cx="39" cy="72" rx="8" ry="4"/>
      </g>
      <g fill="${limbColor}" stroke="${OUTLINE}">
        <ellipse cx="12" cy="54" rx="5" ry="9" transform="rotate(25 12 54)"/>
        <ellipse cx="48" cy="54" rx="5" ry="9" transform="rotate(-25 48 54)"/>
      </g>
      <ellipse cx="30" cy="56" rx="18" ry="16" fill="${bodyColor}" stroke="${OUTLINE}"/>
      ${ears}
      <ellipse cx="30" cy="28" rx="20" ry="17" fill="${bodyColor}" stroke="${OUTLINE}"/>
      ${face}
      <g fill="#1b1b22">
        <circle cx="22" cy="${eyeY}" r="3"/>
        <circle cx="38" cy="${eyeY}" r="3"/>
      </g>
      <g fill="#fff">
        <circle cx="23" cy="${eyeY - 1}" r="1.1"/>
        <circle cx="39" cy="${eyeY - 1}" r="1.1"/>
      </g>
      <g fill="#ff6f8f70">
        <circle cx="15.5" cy="34" r="3"/>
        <circle cx="44.5" cy="34" r="3"/>
      </g>
      ${
        showFloor
          ? `<circle cx="30" cy="57" r="12" fill="${floor.color}" stroke="#fff" stroke-width="2"/>
      <text x="30" y="63.5" text-anchor="middle" font-size="18" fill="${floor.textColor}">${destination + 1}</text>`
          : ''
      }
    </svg>`;
}
