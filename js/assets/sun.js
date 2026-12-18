// にこにこの おひさま（SVG, 100 x 100）。class="sun-rays" は光の部分（回すときに使う）

export const SUN = `
  <svg viewBox="0 0 100 100">
    <g class="sun-rays" stroke="#ffb21f" stroke-width="7" stroke-linecap="round">
      ${Array.from({ length: 8 }, (_, index) => `<path d="M50 6 V18" transform="rotate(${index * 45} 50 50)"/>`).join('')}
    </g>
    <circle cx="50" cy="50" r="26" fill="#ffd21f"/>
    <circle cx="42" cy="46" r="3" fill="#7a4a1f"/><circle cx="58" cy="46" r="3" fill="#7a4a1f"/>
    <path d="M42 58 Q50 64 58 58" fill="none" stroke="#7a4a1f" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
