// ばいきん（SVG）。(0, 0) を まんなかに、だいたい 34 x 34 の大きさで描く（はみがき・てあらい で使う）

export const GERM = `
  <path d="M0 -17 V17 M-17 0 H17 M-12 -12 L12 12 M12 -12 L-12 12" stroke="#5c2d91" stroke-width="4" stroke-linecap="round"/>
  <circle r="11" fill="#9a5cf6"/>
  <circle cx="-4" cy="-2" r="2.6" fill="#fff"/><circle cx="4" cy="-2" r="2.6" fill="#fff"/>
  <path d="M-4 5 Q0 2 4 5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;

/**
 * (x, y) に ばいきんを置く。class="germ" の外側の g は、css でゆらしたり消したりするためのもの
 * （transform 属性を持つ内側の g とわけないと、css の transform で位置がずれる）
 */
export const placedGerm = (x, y, scale = 1) =>
  `<g class="germ"><g transform="translate(${x} ${y}) scale(${scale})">${GERM}</g></g>`;
