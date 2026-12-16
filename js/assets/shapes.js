// いろ と かたち のデータ（SVG, 100 x 100）

const OUTLINE_COLOR = '#3a2410';

export const COLORS = [
  { name: 'あか', value: '#ff4d4d' },
  { name: 'あお', value: '#2f8cff' },
  { name: 'きいろ', value: '#ffd21f' },
  { name: 'みどり', value: '#22b66a' },
];

/** 星の10個の頂点。外側と内側を交互に返す */
export const starVertices = (centerX, centerY, outerRadius, innerRadius) =>
  Array.from({ length: 10 }, (_, index) => {
    const angle = (index * Math.PI) / 5 - Math.PI / 2;
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    return [centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius];
  });

/** 星の頂点を <polygon points="..."> の形にする */
const starPoints = (...args) =>
  starVertices(...args)
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');

export const HEART_PATH =
  'M50 90 C18 68 6 52 6 34 C6 19 17 10 30 10 C40 10 46 16 50 24 C54 16 60 10 70 10 C83 10 94 19 94 34 C94 52 82 68 50 90Z';

export const CIRCLE = {
  name: 'まる',
  draw: (attributes) => `<circle cx="50" cy="50" r="42" ${attributes}/>`,
};
export const TRIANGLE = {
  name: 'さんかく',
  draw: (attributes) => `<path d="M50 8 L94 88 L6 88Z" ${attributes}/>`,
};
export const SQUARE = {
  name: 'しかく',
  draw: (attributes) => `<rect x="10" y="10" width="80" height="80" rx="8" ${attributes}/>`,
};
export const STAR = {
  name: 'ほし',
  draw: (attributes) => `<polygon points="${starPoints(50, 54, 48, 21)}" ${attributes}/>`,
};
export const HEART = {
  name: 'ハート',
  draw: (attributes) => `<path d="${HEART_PATH}" ${attributes}/>`,
};

export const SHAPES = [CIRCLE, TRIANGLE, SQUARE, STAR, HEART];

/** 形に色をつける。<svg> の中に入れて使う */
export const shapePicture = (shape, color, outline = OUTLINE_COLOR) =>
  shape.draw(`fill="${color}" stroke="${outline}" stroke-width="4" stroke-linejoin="round"`);

export const shapeSvg = (shape, color, outline) =>
  `<svg viewBox="0 0 100 100">${shapePicture(shape, color, outline)}</svg>`;

/** とった数だけ光る星を、total 個ならべる */
export const scoreStars = (score, total) =>
  Array.from({ length: total }, (_, index) => {
    const style =
      index < score ? 'fill="#ffc400" stroke="#e08a00"' : 'fill="rgba(58,36,16,.15)" stroke="none"';
    return `
      <svg viewBox="0 0 100 100">
        <polygon points="${starPoints(50, 54, 46, 20)}" ${style} stroke-width="4" stroke-linejoin="round"/>
      </svg>`;
  }).join('');
