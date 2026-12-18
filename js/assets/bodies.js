// どうぶつの からだ（SVG, 200 x 320）。上の 200 x 200 に顔（animals.js）、その下に からだ
// 服は顔の下・からだの上に、ぼうしなどは顔の上に重ねる（トイレ・おきがえ・おやすみ で使う）

const BODY_COLORS = {
  dog: '#d29455',
  cat: '#ff9f43',
  pig: '#ffb7c6',
  frog: '#45c15a',
  chick: '#ffd93b',
  elephant: '#b4c0d0',
  lion: '#ffc94d',
  rabbit: '#f4eee6',
  cow: '#ffffff',
  sheep: '#fff7ea',
  monkey: '#9a5b2e',
  mouse: '#c2c2d0',
  penguin: '#2b3442',
  bear: '#8b5a2b',
};

/** 白っぽい どうぶつは、ふちどりしないと背景にとけてしまう */
const OUTLINED = ['cow', 'sheep', 'rabbit'];

export const bodyColor = (animal) => BODY_COLORS[animal.id] ?? '#d29455';

/**
 * @param {object} animal animals.js の どうぶつ
 * @param {object} [layers]
 * @param {string} [layers.clothes] からだの上に着るもの
 * @param {string} [layers.hat] 顔の上に重ねるもの（ぼうし・かさ など）
 */
export function figure(animal, { clothes = '', hat = '' } = {}) {
  const color = bodyColor(animal);
  const edge = OUTLINED.includes(animal.id) ? 'stroke="#d8cbbb" stroke-width="3"' : '';
  return `
    <ellipse cx="50" cy="230" rx="15" ry="36" fill="${color}" ${edge} transform="rotate(24 50 230)"/>
    <ellipse cx="150" cy="230" rx="15" ry="36" fill="${color}" ${edge} transform="rotate(-24 150 230)"/>
    <ellipse cx="78" cy="300" rx="22" ry="14" fill="${color}" ${edge}/>
    <ellipse cx="122" cy="300" rx="22" ry="14" fill="${color}" ${edge}/>
    <path d="M60 166 Q44 292 100 294 Q156 292 140 166Z" fill="${color}" ${edge}/>
    <ellipse cx="100" cy="242" rx="26" ry="32" fill="#fff" opacity=".3"/>
    ${clothes}
    ${animal.face}
    ${hat}`;
}

export const figureSvg = (animal, layers) =>
  `<svg viewBox="0 0 200 320">${figure(animal, layers)}</svg>`;

// ---- よく使う服 ----

export const shirt = (color, pattern = '') => `
  <path d="M64 182 L32 214 L46 230 L66 212Z M136 182 L168 214 L154 230 L134 212Z" fill="${color}"/>
  <path d="M62 172 Q48 236 56 262 H144 Q152 236 138 172 Q100 188 62 172Z" fill="${color}"/>
  ${pattern}`;

export const pants = (color) => `
  <path d="M58 250 H142 L148 294 H108 L100 270 L92 294 H52Z" fill="${color}"/>`;
