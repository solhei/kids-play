// どうぶつの顔（SVG）と、なまえ・なきごえ のデータ
import { tone } from '../core/audio.js';

// ---- 顔のパーツ（200 x 200 の座標で描く） ----

const eyes = (y = 95, spread = 28) =>
  [100 - spread, 100 + spread]
    .map(
      (x) => `
      <circle cx="${x}" cy="${y}" r="11" fill="#2b1d0e"/>
      <circle cx="${x + 4}" cy="${y - 4}" r="4" fill="#fff"/>`,
    )
    .join('');

const cheeks = (y = 125) =>
  [55, 145]
    .map((x) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="8" fill="#ff6f86" opacity=".5"/>`)
    .join('');

const smile = (y = 140, halfWidth = 12) => `
  <path d="M${100 - halfWidth} ${y} Q100 ${y + 12} ${100 + halfWidth} ${y}"
    fill="none" stroke="#2b1d0e" stroke-width="5" stroke-linecap="round"/>`;

/** 円周上に小さな丸をならべる（ライオンのたてがみ、ひつじの毛） */
const ring = (centerX, centerY, ringRadius, count, dotRadius, fill, stroke) =>
  Array.from({ length: count }, (_, index) => {
    const angle = (index * 2 * Math.PI) / count;
    const x = (centerX + Math.cos(angle) * ringRadius).toFixed(1);
    const y = (centerY + Math.sin(angle) * ringRadius).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="${dotRadius}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
  }).join('');

// ---- どうぶつ一覧 ----
// id はシールの保存データでも使うので変えないこと

export const ANIMALS = [
  {
    id: 'dog',
    name: 'いぬ',
    cry: 'わんわん',
    face: `
      <ellipse cx="42" cy="90" rx="24" ry="46" fill="#7a4a24" transform="rotate(18 42 90)"/>
      <ellipse cx="158" cy="90" rx="24" ry="46" fill="#7a4a24" transform="rotate(-18 158 90)"/>
      <circle cx="100" cy="110" r="66" fill="#d29455"/>
      <ellipse cx="100" cy="138" rx="34" ry="26" fill="#f6dfbd"/>
      ${eyes()}
      ${cheeks(128)}
      <ellipse cx="100" cy="124" rx="13" ry="9" fill="#2b1d0e"/>
      ${smile(142, 10)}
    `,
    playSound() {
      tone(520, { duration: 0.12, type: 'square', volume: 0.12, slide: 0.6 });
      tone(480, { duration: 0.14, type: 'square', volume: 0.12, slide: 0.6, delay: 0.2 });
    },
  },
  {
    id: 'cat',
    name: 'ねこ',
    cry: 'にゃーお',
    face: `
      <path d="M42 85 L50 22 L94 56Z" fill="#ff9f43"/>
      <path d="M158 85 L150 22 L106 56Z" fill="#ff9f43"/>
      <path d="M55 70 L58 38 L80 56Z" fill="#ffc2cf"/>
      <path d="M145 70 L142 38 L120 56Z" fill="#ffc2cf"/>
      <circle cx="100" cy="112" r="66" fill="#ff9f43"/>
      ${eyes()}
      ${cheeks()}
      <path d="M92 120 L108 120 L100 129Z" fill="#ff6f86"/>
      <path d="M86 134 Q93 143 100 134 Q107 143 114 134" fill="none" stroke="#2b1d0e" stroke-width="4" stroke-linecap="round"/>
      <g stroke="#2b1d0e" stroke-width="3" stroke-linecap="round"><path d="M40 118 L72 122 M40 134 L72 130 M160 118 L128 122 M160 134 L128 130"/>
      </g>
    `,
    playSound() {
      tone(700, { duration: 0.5, type: 'triangle', volume: 0.15, slide: 1.4 });
    },
  },
  {
    id: 'pig',
    name: 'ぶた',
    cry: 'ぶーぶー',
    face: `
      <path d="M44 70 L52 28 L86 52Z" fill="#f78ea6"/>
      <path d="M156 70 L148 28 L114 52Z" fill="#f78ea6"/>
      <circle cx="100" cy="112" r="66" fill="#ffb7c6"/>
      ${eyes(92, 30)}
      ${cheeks(122)}
      <ellipse cx="100" cy="128" rx="30" ry="21" fill="#f78ea6"/>
      <ellipse cx="90" cy="128" rx="6" ry="8" fill="#b54a63"/>
      <ellipse cx="110" cy="128" rx="6" ry="8" fill="#b54a63"/>
      ${smile(156, 10)}
    `,
    playSound() {
      tone(140, { duration: 0.2, type: 'sawtooth', volume: 0.12, slide: 0.8 });
      tone(130, { duration: 0.2, type: 'sawtooth', volume: 0.12, slide: 0.8, delay: 0.25 });
    },
  },
  {
    id: 'frog',
    name: 'かえる',
    cry: 'けろけろ',
    face: `
      <circle cx="62" cy="62" r="30" fill="#45c15a"/>
      <circle cx="138" cy="62" r="30" fill="#45c15a"/>
      <ellipse cx="100" cy="122" rx="82" ry="60" fill="#45c15a"/>
      <circle cx="62" cy="60" r="18" fill="#fff"/>
      <circle cx="138" cy="60" r="18" fill="#fff"/>
      <circle cx="64" cy="62" r="9" fill="#2b1d0e"/>
      <circle cx="136" cy="62" r="9" fill="#2b1d0e"/>
      ${cheeks(130)}
      <path d="M58 132 Q100 172 142 132" fill="none" stroke="#2b1d0e" stroke-width="5" stroke-linecap="round"/>
    `,
    playSound() {
      tone(300, { duration: 0.08, type: 'square', volume: 0.12, slide: 1.6 });
      tone(300, { duration: 0.08, type: 'square', volume: 0.12, slide: 1.6, delay: 0.14 });
    },
  },
  {
    id: 'chick',
    name: 'ひよこ',
    cry: 'ぴよぴよ',
    face: `
      <path d="M92 48 Q96 22 108 30 Q104 38 104 48" fill="#ffc400"/>
      <circle cx="100" cy="114" r="68" fill="#ffd93b"/>
      <ellipse cx="38" cy="130" rx="16" ry="28" fill="#ffc400" transform="rotate(25 38 130)"/>
      <ellipse cx="162" cy="130" rx="16" ry="28" fill="#ffc400" transform="rotate(-25 162 130)"/>
      ${eyes(100, 26)}
      ${cheeks(128)}
      <path d="M86 118 L114 118 L100 140Z" fill="#ff8a1f"/>
    `,
    playSound() {
      tone(1800, { duration: 0.1, volume: 0.2, slide: 1.3 });
      tone(1800, { duration: 0.1, volume: 0.2, slide: 1.3, delay: 0.15 });
    },
  },
  {
    id: 'elephant',
    name: 'ぞう',
    cry: 'ぱおーん',
    face: `
      <circle cx="42" cy="104" r="44" fill="#97a5b8"/>
      <circle cx="158" cy="104" r="44" fill="#97a5b8"/>
      <circle cx="42" cy="104" r="28" fill="#f3b8c4"/>
      <circle cx="158" cy="104" r="28" fill="#f3b8c4"/>
      <circle cx="100" cy="104" r="60" fill="#b4c0d0"/>
      ${eyes(92, 26)}
      ${cheeks(120)}
      <path d="M86 118 Q82 172 112 182 Q126 184 122 170 Q106 164 114 118Z" fill="#b4c0d0"/>
    `,
    playSound() {
      tone(330, { duration: 0.7, type: 'sawtooth', volume: 0.12, slide: 1.6 });
    },
  },
  {
    id: 'lion',
    name: 'らいおん',
    cry: 'がおー',
    face: `
      <circle cx="100" cy="108" r="76" fill="#c8691f"/>
      ${ring(100, 108, 70, 14, 24, '#c8691f', 'none')}
      <circle cx="56" cy="62" r="16" fill="#ffc94d"/>
      <circle cx="144" cy="62" r="16" fill="#ffc94d"/>
      <circle cx="100" cy="110" r="60" fill="#ffc94d"/>
      ${eyes(98, 24)}
      ${cheeks(124)}
      <ellipse cx="100" cy="134" rx="26" ry="18" fill="#fff0c8"/>
      <path d="M90 122 L110 122 L100 132Z" fill="#6b3a1a"/>
      ${smile(142, 8)}
    `,
    playSound() {
      tone(120, { duration: 0.8, type: 'sawtooth', volume: 0.18, slide: 0.7 });
    },
  },
  {
    id: 'rabbit',
    name: 'うさぎ',
    cry: 'ぴょんぴょん',
    face: `
      <ellipse cx="72" cy="52" rx="18" ry="46" fill="#f4eee6" stroke="#d8cbbb" stroke-width="3"/>
      <ellipse cx="72" cy="56" rx="9" ry="34" fill="#ffb7c6"/>
      <ellipse cx="128" cy="52" rx="18" ry="46" fill="#f4eee6" stroke="#d8cbbb" stroke-width="3"/>
      <ellipse cx="128" cy="56" rx="9" ry="34" fill="#ffb7c6"/>
      <circle cx="100" cy="124" r="62" fill="#f4eee6" stroke="#d8cbbb" stroke-width="3"/>
      ${eyes(116, 24)}
      ${cheeks(140)}
      <path d="M94 132 L106 132 L100 139Z" fill="#ff6f86"/>
      <path d="M88 146 Q94 153 100 146 Q106 153 112 146" fill="none" stroke="#2b1d0e" stroke-width="4" stroke-linecap="round"/>
    `,
    playSound() {
      tone(600, { duration: 0.12, volume: 0.22, slide: 2 });
      tone(700, { duration: 0.12, volume: 0.22, slide: 2, delay: 0.18 });
    },
  },
  {
    id: 'cow',
    name: 'うし',
    cry: 'もーもー',
    face: `
      <path d="M58 58 Q44 26 64 30 Q60 44 72 54Z" fill="#f2d48a"/>
      <path d="M142 58 Q156 26 136 30 Q140 44 128 54Z" fill="#f2d48a"/>
      <ellipse cx="36" cy="88" rx="24" ry="13" fill="#fff" stroke="#2b1d0e" stroke-width="3" transform="rotate(15 36 88)"/>
      <ellipse cx="164" cy="88" rx="24" ry="13" fill="#fff" stroke="#2b1d0e" stroke-width="3" transform="rotate(-15 164 88)"/>
      <ellipse cx="100" cy="108" rx="58" ry="66" fill="#fff" stroke="#2b1d0e" stroke-width="3"/>
      <ellipse cx="72" cy="66" rx="20" ry="14" fill="#2b1d0e"/>
      <ellipse cx="136" cy="104" rx="14" ry="20" fill="#2b1d0e"/>
      ${eyes(96, 26)}
      <ellipse cx="100" cy="146" rx="44" ry="27" fill="#ffb7c6"/>
      <ellipse cx="84" cy="144" rx="6" ry="8" fill="#b54a63"/>
      <ellipse cx="116" cy="144" rx="6" ry="8" fill="#b54a63"/>
    `,
    playSound() {
      tone(160, { duration: 0.9, type: 'sawtooth', volume: 0.12, slide: 0.85 });
    },
  },
  {
    id: 'sheep',
    name: 'ひつじ',
    cry: 'めえめえ',
    face: `
      ${ring(100, 104, 62, 12, 26, '#fff7ea', '#e2d4bd')}
      <circle cx="100" cy="104" r="62" fill="#fff7ea"/>
      <ellipse cx="50" cy="108" rx="22" ry="10" fill="#4a3a33" transform="rotate(20 50 108)"/>
      <ellipse cx="150" cy="108" rx="22" ry="10" fill="#4a3a33" transform="rotate(-20 150 108)"/>
      <ellipse cx="100" cy="122" rx="40" ry="50" fill="#4a3a33"/>
      ${ring(100, 70, 18, 3, 18, '#fff7ea', '#e2d4bd')}
      <circle cx="100" cy="72" r="18" fill="#fff7ea"/>
      ${[82, 118]
        .map(
          (x) => `<circle cx="${x}" cy="112" r="11" fill="#fff"/>
      <circle cx="${x}" cy="113" r="6" fill="#2b1d0e"/>`,
        )
        .join('')}
      <ellipse cx="72" cy="136" rx="8" ry="5" fill="#ff6f86" opacity=".6"/>
      <ellipse cx="128" cy="136" rx="8" ry="5" fill="#ff6f86" opacity=".6"/>
      <path d="M90 146 Q100 156 110 146" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    `,
    playSound() {
      tone(420, { duration: 0.25, type: 'triangle', volume: 0.15, slide: 0.95 });
      tone(420, { duration: 0.35, type: 'triangle', volume: 0.15, slide: 0.95, delay: 0.3 });
    },
  },
  {
    id: 'monkey',
    name: 'さる',
    cry: 'うっきっき',
    face: `
      <circle cx="38" cy="105" r="24" fill="#9a5b2e"/>
      <circle cx="38" cy="105" r="14" fill="#f2c9a0"/>
      <circle cx="162" cy="105" r="24" fill="#9a5b2e"/>
      <circle cx="162" cy="105" r="14" fill="#f2c9a0"/>
      <circle cx="100" cy="105" r="64" fill="#9a5b2e"/>
      <circle cx="80" cy="96" r="26" fill="#f2c9a0"/>
      <circle cx="120" cy="96" r="26" fill="#f2c9a0"/>
      <ellipse cx="100" cy="132" rx="44" ry="32" fill="#f2c9a0"/>
      ${eyes(96, 20)}
      <circle cx="95" cy="118" r="3" fill="#2b1d0e"/>
      <circle cx="105" cy="118" r="3" fill="#2b1d0e"/>
      ${smile(134, 16)}
    `,
    playSound() {
      tone(900, { duration: 0.1, type: 'square', volume: 0.1, slide: 1.8 });
      tone(1000, { duration: 0.1, type: 'square', volume: 0.1, slide: 1.8, delay: 0.14 });
      tone(1100, { duration: 0.12, type: 'square', volume: 0.1, slide: 1.8, delay: 0.28 });
    },
  },
  {
    id: 'mouse',
    name: 'ねずみ',
    cry: 'ちゅうちゅう',
    face: `
      <circle cx="50" cy="62" r="38" fill="#a8a8b8"/>
      <circle cx="50" cy="62" r="24" fill="#ffb7c6"/>
      <circle cx="150" cy="62" r="38" fill="#a8a8b8"/>
      <circle cx="150" cy="62" r="24" fill="#ffb7c6"/>
      <circle cx="100" cy="118" r="60" fill="#c2c2d0"/>
      ${eyes(110, 24)}
      ${cheeks(136)}
      <circle cx="100" cy="132" r="8" fill="#ff6f86"/>
      <g stroke="#2b1d0e" stroke-width="3" stroke-linecap="round"><path d="M44 126 L78 132 M44 142 L78 138 M156 126 L122 132 M156 142 L122 138"/>
      </g>
    `,
    playSound() {
      [0, 0.1, 0.2].forEach((d) =>
        tone(2200, { duration: 0.06, volume: 0.15, slide: 1.2, delay: d }),
      );
    },
  },
  {
    id: 'penguin',
    name: 'ぺんぎん',
    cry: 'ぺたぺた',
    face: `
      <circle cx="100" cy="108" r="70" fill="#2b3442"/>
      <circle cx="78" cy="104" r="30" fill="#fff"/>
      <circle cx="122" cy="104" r="30" fill="#fff"/>
      <ellipse cx="100" cy="134" rx="46" ry="36" fill="#fff"/>
      ${eyes(102, 22)}
      ${cheeks(128)}
      <path d="M86 120 L114 120 L100 138Z" fill="#ff9a1f"/>
    `,
    playSound() {
      tone(800, { duration: 0.08, type: 'square', volume: 0.1, slide: 0.7 });
      tone(700, { duration: 0.08, type: 'square', volume: 0.1, slide: 0.7, delay: 0.2 });
    },
  },
  {
    id: 'bear',
    name: 'くま',
    cry: 'のっしのっし',
    face: `
      <circle cx="48" cy="58" r="24" fill="#8b5a2b"/>
      <circle cx="48" cy="58" r="13" fill="#c48a55"/>
      <circle cx="152" cy="58" r="24" fill="#8b5a2b"/>
      <circle cx="152" cy="58" r="13" fill="#c48a55"/>
      <circle cx="100" cy="112" r="66" fill="#8b5a2b"/>
      <ellipse cx="100" cy="138" rx="32" ry="24" fill="#e6c39a"/>
      ${eyes(102, 26)}
      ${cheeks(128)}
      <ellipse cx="100" cy="128" rx="12" ry="8" fill="#2b1d0e"/>
      ${smile(146, 10)}
    `,
    playSound() {
      tone(150, { duration: 0.3, type: 'triangle', volume: 0.22, slide: 0.8 });
      tone(140, { duration: 0.3, type: 'triangle', volume: 0.22, slide: 0.8, delay: 0.35 });
    },
  },
];

/** かえるは目が頭の上に飛び出ていて、顔をかくす遊びに向かないので除く */
export const ROUND_FACE_ANIMALS = ANIMALS.filter((animal) => animal.id !== 'frog');

export const findAnimal = (id) => ANIMALS.find((animal) => animal.id === id);

export const animalSvg = (animal) => `<svg viewBox="0 0 200 200">${animal.face}</svg>`;
