// のりものの絵（SVG, 240 x 140）と、なまえ・おと のデータ
// 絵の中の class="siren" は点滅し、class="rotor" は回る（css/games/vehicles.css）
import { noise, tone } from '../core/audio.js';

const wheels = (positions) =>
  positions
    .map(
      (x) => `
      <circle cx="${x}" cy="114" r="17" fill="#2b2b33"/>
      <circle cx="${x}" cy="114" r="7" fill="#c9c9d2"/>`,
    )
    .join('');

// id はシールの保存データでも使うので変えないこと
export const VEHICLES = [
  {
    id: 'train',
    name: 'でんしゃ',
    sound: 'がたんごとん',
    flies: false,
    picture: `
      <path d="M90 22 L110 6 L130 22 M98 6 L122 6" fill="none" stroke="#555" stroke-width="4" stroke-linecap="round"/>
      <rect x="8" y="22" width="226" height="86" rx="22" fill="#22b66a"/>
      <rect x="8" y="80" width="226" height="10" fill="#fff"/>
      ${[24, 70, 116].map((x) => `<rect x="${x}" y="36" width="36" height="32" rx="6" fill="#cfeeff"/>`).join('')}
      <path d="M168 36 L206 36 Q222 36 224 52 L226 68 L168 68Z" fill="#cfeeff"/>
      <circle cx="224" cy="97" r="5" fill="#ffe15a"/>
      ${wheels([46, 90, 160, 204])}
    `,
    playSound() {
      [0, 0.18, 0.5, 0.68, 1, 1.18].forEach((d) =>
        tone(110, { duration: 0.12, type: 'triangle', volume: 0.3, slide: 0.7, delay: d }),
      );
      tone(1200, { duration: 0.4, volume: 0.1, delay: 1.45 });
    },
  },
  {
    id: 'amb',
    name: 'きゅうきゅうしゃ',
    sound: 'ぴーぽーぴーぽー',
    flies: false,
    picture: `
      <path d="M10 40 Q10 26 24 26 L158 26 Q168 26 174 34 L200 66 L220 70 Q232 74 232 88 L232 104 Q232 110 226 110 L16 110 Q10 110 10 104Z" fill="#fff" stroke="#c4c9d2" stroke-width="3"/>
      <rect x="11" y="84" width="220" height="10" fill="#ff4d4d"/>
      <rect x="72" y="40" width="12" height="36" rx="2" fill="#ff4d4d"/>
      <rect x="60" y="52" width="36" height="12" rx="2" fill="#ff4d4d"/>
      <path d="M166 38 L192 68 L166 68Z" fill="#bfe6ff"/>
      <rect class="siren" x="110" y="12" width="30" height="14" rx="5" fill="#ff3b3b"/>
      ${wheels([60, 192])}
    `,
    playSound() {
      [0, 0.6, 1.2].forEach((d) => {
        tone(960, { duration: 0.3, type: 'square', volume: 0.05, delay: d });
        tone(770, { duration: 0.3, type: 'square', volume: 0.05, delay: d + 0.3 });
      });
    },
  },
  {
    id: 'fire',
    name: 'しょうぼうしゃ',
    sound: 'うーうー かんかん',
    flies: false,
    picture: `
      <path d="M8 40 L156 40 L156 30 L182 30 Q192 30 198 40 L222 70 Q232 76 232 90 L232 110 L8 110Z" fill="#ff3b30"/>
      <rect x="40" y="26" width="6" height="14" fill="#9aa1ab"/>
      <rect x="130" y="26" width="6" height="14" fill="#9aa1ab"/>
      <rect x="18" y="16" width="140" height="10" rx="3" fill="#d9dde3"/>
      ${[32, 52, 72, 92, 112, 132, 152].map((x) => `<rect x="${x - 2}" y="14" width="4" height="14" fill="#9aa1ab"/>`).join('')}
      <path d="M168 42 L194 72 L168 72Z" fill="#bfe6ff"/>
      <rect x="8" y="86" width="224" height="7" fill="#fff"/>
      <circle cx="70" cy="64" r="15" fill="#fff"/>
      <circle cx="70" cy="64" r="7" fill="#c9c9d2"/>
      <rect class="siren" x="174" y="16" width="22" height="13" rx="4" fill="#ff3b3b"/>
      ${wheels([52, 120, 196])}
    `,
    playSound() {
      tone(500, { duration: 1.1, type: 'sawtooth', volume: 0.05, slide: 1.8 });
      [1.15, 1.4].forEach((d) =>
        tone(1500, { duration: 0.18, type: 'triangle', volume: 0.18, delay: d }),
      );
    },
  },
  {
    id: 'police',
    name: 'パトカー',
    sound: 'うーうー',
    flies: false,
    picture: `
      <path d="M12 78 Q12 64 28 62 L62 58 L86 34 Q92 28 102 28 L154 28 Q164 28 170 36 L190 60 L218 64 Q232 66 232 80 L232 104 Q232 110 226 110 L18 110 Q12 110 12 104Z" fill="#fff" stroke="#22262e" stroke-width="3"/>
      <path d="M13 86 L231 86 L231 104 Q231 109 226 109 L18 109 Q13 109 13 104Z" fill="#22262e"/>
      <path d="M94 38 L122 38 L122 58 L74 58Z" fill="#bfe6ff"/>
      <path d="M130 38 L154 38 Q160 38 164 44 L176 58 L130 58Z" fill="#bfe6ff"/>
      <rect class="siren" x="110" y="14" width="30" height="14" rx="5" fill="#ff3b3b"/>
      <circle cx="224" cy="76" r="5" fill="#ffe15a"/>
      ${wheels([62, 186])}
    `,
    playSound() {
      [0, 0.7, 1.4].forEach((d) =>
        tone(600, { duration: 0.7, type: 'sawtooth', volume: 0.05, slide: 1.7, delay: d }),
      );
    },
  },
  {
    id: 'bus',
    name: 'バス',
    sound: 'ぷっぷー',
    flies: false,
    picture: `
      <rect x="8" y="20" width="226" height="90" rx="16" fill="#ff9a1f"/>
      ${[22, 62, 102, 142].map((x) => `<rect x="${x}" y="34" width="32" height="30" rx="5" fill="#cfeeff"/>`).join('')}
      <rect x="184" y="34" width="38" height="44" rx="6" fill="#cfeeff"/>
      <rect x="8" y="84" width="226" height="7" fill="#fff"/>
      <circle cx="228" cy="98" r="5" fill="#ffe15a"/>
      ${wheels([56, 186])}
    `,
    playSound() {
      tone(392, { duration: 0.16, type: 'square', volume: 0.08 });
      tone(392, { duration: 0.45, type: 'square', volume: 0.08, delay: 0.24 });
    },
  },
  {
    id: 'plane',
    name: 'ひこうき',
    sound: 'びゅーん',
    flies: true,
    picture: `
      <path d="M18 66 L4 22 L32 22 L62 62Z" fill="#2f8cff"/>
      <ellipse cx="122" cy="74" rx="106" ry="24" fill="#fff" stroke="#c4c9d2" stroke-width="3"/>
      <path d="M206 62 Q222 64 226 74 L204 74Z" fill="#2b3442"/>
      ${[70, 90, 110, 130, 150, 170].map((x) => `<circle cx="${x}" cy="68" r="5" fill="#2f8cff"/>`).join('')}
      <path d="M104 82 L70 128 L98 128 L150 84Z" fill="#2f8cff"/>
    `,
    playSound() {
      tone(900, { duration: 1.6, type: 'sawtooth', volume: 0.04, slide: 0.4 });
      tone(300, { duration: 1.6, type: 'triangle', volume: 0.1, slide: 0.6 });
    },
  },
  {
    id: 'shinkansen',
    name: 'しんかんせん',
    sound: 'しゅっぱつ しんこう',
    flies: false,
    picture: `
      <path d="M8 40 Q8 30 18 30 L140 30 Q196 30 230 84 Q236 100 220 104 L18 104 Q8 104 8 94Z" fill="#fff" stroke="#c4c9d2" stroke-width="3"/>
      <path d="M9 78 L222 78 Q230 84 228 92 L9 92Z" fill="#2f6fd6"/>
      ${[22, 46, 70, 94, 118].map((x) => `<rect x="${x}" y="44" width="14" height="18" rx="4" fill="#2b3442"/>`).join('')}
      <path d="M152 40 Q184 42 204 64 L168 64 Z" fill="#2b3442"/>
      ${[34, 64, 164, 194].map((x) => `<circle cx="${x}" cy="112" r="10" fill="#2b2b33"/>`).join('')}
    `,
    playSound() {
      noise({ duration: 1.6, volume: 0.25, cutoff: 3000 });
      tone(700, { duration: 1.4, volume: 0.05, slide: 1.6 });
    },
  },
  {
    id: 'heli',
    name: 'ヘリコプター',
    sound: 'ばらばらばら',
    flies: true,
    picture: `
      <rect x="112" y="30" width="10" height="20" fill="#555"/>
      <rect class="rotor" x="36" y="26" width="164" height="8" rx="4" fill="#555"/>
      <rect x="18" y="72" width="90" height="14" rx="7" fill="#ffb020"/>
      <circle cx="24" cy="76" r="14" fill="none" stroke="#555" stroke-width="4"/>
      <ellipse cx="136" cy="82" rx="66" ry="36" fill="#ffb020"/>
      <path d="M150 52 Q194 56 200 84 L150 84Z" fill="#bfe6ff"/>
      <path d="M96 118 L104 128 M168 118 L160 128" stroke="#555" stroke-width="5" stroke-linecap="round"/>
      <rect x="80" y="126" width="110" height="7" rx="3.5" fill="#555"/>
    `,
    playSound() {
      for (let k = 0; k < 14; k++)
        noise({ duration: 0.07, volume: 0.35, cutoff: 700, delay: k * 0.09 });
    },
  },
];

export const findVehicle = (id) => VEHICLES.find((vehicle) => vehicle.id === id);

export const vehicleSvg = (vehicle) => `<svg viewBox="0 0 240 140">${vehicle.picture}</svg>`;
