// エレベーターの各階のデータ。1階から順にならべる
// scene は部屋の絵（SVG, 100 x 80）

export const FLOORS = [
  {
    color: '#e2403c',
    textColor: '#fff',
    wallColor: '#ffe1dc',
    name: 'くだものやさん',
    reading: 'いっかい',
    scene: `
      <path d="M6 22h88l-6 18H12z" fill="#e2403c"/>
      <path d="M28 22h15v18H27zM57 22h15l1 18H57z" fill="#fff"/>
      <path d="M14 40h4v40h-4zM82 40h4v40h-4z" fill="#a86b3c"/>
      <path d="M10 60h80v20H10z" fill="#c98850"/>
      <g fill="#e2403c"><circle cx="24" cy="54" r="7"/>
      <circle cx="37" cy="54" r="7"/>
      </g>
      <g fill="#ff9d1e"><circle cx="51" cy="54" r="7"/>
      <circle cx="64" cy="54" r="7"/>
      </g>
      <path d="M71 48q4 12 15 8-5 8-13 4z" fill="#ffd82e"/>
      <path d="M24 48q1-4 4-4M37 48q1-4 4-4" stroke="#3b8a3e" stroke-width="2.5" fill="none"/>
    `,
  },
  {
    color: '#f07d14',
    textColor: '#fff',
    wallColor: '#ffead2',
    name: 'おふろやさん',
    reading: 'にかい',
    scene: `
      <path d="M28 34q-6-7 0-13t0-13M50 32q-6-7 0-13t0-13M72 34q-6-7 0-13t0-13" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M8 46h84v34H8z" fill="#c07a3e"/>
      <path d="M8 58h84v4H8zM8 72h84v3H8z" fill="#8f5628"/>
      <path d="M12 46q10-7 20 0t20 0 18 0 18 0v6H12z" fill="#6fd0ee"/>
      <path d="M52 42q0-9 10-9 2-7 8-5 6 1 5 7l5 2-5 2q-1 6-9 6z" fill="#ffd82e"/>
      <circle cx="70" cy="33" r="1.6"/>
    `,
  },
  {
    color: '#f5bd0c',
    textColor: '#17324d',
    wallColor: '#fff5cb',
    name: 'ほんやさん',
    reading: 'さんがい',
    scene: `
      <path d="M12 8h76v72H12z" fill="#a86b3c"/>
      <path d="M17 13h66v18H17zM17 36h66v18H17zM17 59h66v18H17z" fill="#6f4423"/>
      <path d="M19 15h7v16h-7zM45 17h8v14h-8zM60 38h7v16h-7zM30 61h8v16h-8z" fill="#e2403c"/>
      <path d="M28 18h6v13h-6zM64 15h8v16h-8zM20 39h9v15h-9zM55 62h7v15h-7z" fill="#1e93d6"/>
      <path d="M36 15h7v16h-7zM40 38h7v16h-7zM72 61h8v16h-8z" fill="#ffd82e"/>
      <path d="M55 18h6v13h-6zM31 37h7v17h-7zM40 63h7v14h-7z" fill="#48b25b"/>
    `,
  },
  {
    color: '#2f9e4b',
    textColor: '#fff',
    wallColor: '#dcf5df',
    name: 'ケーキやさん',
    reading: 'よんかい',
    scene: `
      <path d="M10 64h80v6H10z" fill="#fff"/>
      <path d="M16 70h6v10h-6zM78 70h6v10h-6z" fill="#a86b3c"/>
      <path d="M22 42h56v22H22z" fill="#ffe3a6"/>
      <path d="M22 52h56v4H22z" fill="#ff8fa8"/>
      <path d="M20 36h60v10q-6 8-10 0-5 8-10 0-5 8-10 0-5 8-10 0-5 8-10 0-5 7-10 0z" fill="#fff"/>
      <g fill="#e2403c"><circle cx="30" cy="32" r="6"/>
      <circle cx="70" cy="32" r="6"/>
      </g>
      <path d="M47 16h6v20h-6z" fill="#6fc4ee"/>
      <path d="M50 3q7 8 0 12-7-4 0-12z" fill="#ff9d1e"/>
    `,
  },
  {
    color: '#1888cc',
    textColor: '#fff',
    wallColor: '#d6effd',
    name: 'おもちゃやさん',
    reading: 'ごかい',
    scene: `
      <path d="M8 54h28v26H8z" fill="#e2403c"/>
      <path d="M36 54h28v26H36z" fill="#ffd02a"/>
      <path d="M22 28h28v26H22z" fill="#48b25b"/>
      <path d="M14 62h16v10H14zM28 36h16v10H28z" fill="#ffffff90"/>
      <circle cx="50" cy="67" r="7" fill="#ffffff90"/>
      <path d="M70 58h24l-4 14H74z" fill="#1888cc"/>
      <path d="M80 30h5v28h-5z" fill="#8f5628"/>
      <path d="M85 31l11 18H85z" fill="#fff"/>
      <g fill="#17324d"><circle cx="76" cy="75" r="5"/>
      <circle cx="89" cy="75" r="5"/>
      </g>
    `,
  },
  {
    color: '#3f4fc0',
    textColor: '#fff',
    wallColor: '#e0e4ff',
    name: 'プール',
    reading: 'ろっかい',
    scene: `
      <path d="M2 56h96v24H2z" fill="#35b4ea"/>
      <path d="M2 56q8-8 16 0t16 0 16 0 16 0 16 0 16 0v8H2z" fill="#8adcf8"/>
      <circle cx="42" cy="54" r="14" fill="none" stroke="#fff" stroke-width="9"/>
      <path d="M30 46l7 5M54 46l-7 5M31 63l6-5M53 63l-6-5" stroke="#e2403c" stroke-width="7"/>
      <path d="M76 56V14h16" stroke="#ccd5dd" stroke-width="5" fill="none"/>
      <path d="M90 14v66M76 26h14M76 40h14" stroke="#ccd5dd" stroke-width="5"/>
      <path d="M2 64h96v16H2z" fill="#35b4ea"/>
    `,
  },
  {
    color: '#8a43b8',
    textColor: '#fff',
    wallColor: '#f0e0fa',
    name: 'おんがくしつ',
    reading: 'ななかい',
    scene: `
      <path d="M12 22h66v58H12z" fill="#3b2a4a"/>
      <path d="M6 48h78v12H6z" fill="#fff"/>
      <path d="M14 48h5v7h-5zM25 48h5v7h-5zM42 48h5v7h-5zM53 48h5v7h-5zM70 48h5v7h-5z" fill="#222"/>
      <path d="M30 28h30v15H30z" fill="#fff"/>
      <g fill="#8a43b8"><path d="M86 8h3v20h-3zM86 8l10 4v5l-10-4z"/>
      <ellipse cx="84" cy="28" rx="5" ry="4"/>
      </g>
      <path d="M12 60h6v20h-6zM72 60h6v20h-6z" fill="#241730"/>
    `,
  },
  {
    color: '#dd4585',
    textColor: '#fff',
    wallColor: '#24306e',
    name: 'ほしの へや',
    reading: 'はっかい',
    scene: `
      <circle cx="78" cy="22" r="15" fill="#ffe27a"/>
      <circle cx="84" cy="17" r="13" fill="#24306e"/>
      <g fill="#fff"><path d="M14 8l2 5 5 1-4 4 1 5-4-3-5 3 1-5-3-4 5-1z"/>
      <circle cx="46" cy="12" r="2.5"/>
      <circle cx="56" cy="34" r="2"/>
      <circle cx="6" cy="40" r="2"/>
      </g>
      <path d="M40 60L24 80M40 60l14 20M40 60v20" stroke="#ccd5dd" stroke-width="4"/>
      <g transform="rotate(-32 40 54)"><path d="M18 47h40v14H18z" fill="#dd4585"/>
      <path d="M58 44h10v20H58z" fill="#fff"/>
      <path d="M11 50h7v8h-7z" fill="#fff"/>
      </g>
    `,
  },
  {
    color: '#e86a9a',
    textColor: '#fff',
    wallColor: '#ffe4ef',
    name: 'はなやさん',
    reading: 'きゅうかい',
    scene: `
      <path d="M10 56h80v24H10z" fill="#a86b3c"/>
      <path d="M18 44h16l-2 14H20zM42 44h16l-2 14H44zM66 44h16l-2 14H68z" fill="#e8893c"/>
      <path d="M26 44V26M50 44V20M74 44V28" stroke="#3b8a3e" stroke-width="3"/>
      <g fill="#ff5a8a"><circle cx="26" cy="22" r="7"/><circle cx="74" cy="24" r="7"/></g>
      <circle cx="50" cy="16" r="7" fill="#ffd82e"/>
      <g fill="#fff"><circle cx="26" cy="22" r="2.5"/><circle cx="74" cy="24" r="2.5"/></g>
      <circle cx="50" cy="16" r="2.5" fill="#ff9d1e"/>
      <path d="M26 36q-7-2-8-8 7 1 8 8zM50 32q7-2 8-8-7 1-8 8z" fill="#48b25b"/>
    `,
  },
  {
    color: '#9c5a24',
    textColor: '#fff',
    wallColor: '#f6e6d4',
    name: 'パンやさん',
    reading: 'じゅっかい',
    scene: `
      <path d="M6 58h88v22H6z" fill="#c98850"/>
      <path d="M6 58h88v5H6z" fill="#a86b3c"/>
      <path d="M12 56q0-14 16-14t16 14z" fill="#d9954a"/>
      <path d="M20 48l4 6M28 46l4 7M36 48l3 6" stroke="#9c5a24" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M52 56q-2-12 10-14 4-6 10-2 10-2 12 8 6 2 4 8z" fill="#f0c070"/>
      <ellipse cx="34" cy="26" rx="20" ry="9" fill="#e8a050" transform="rotate(-12 34 26)"/>
      <path d="M22 27l4-6M32 25l4-6M42 23l4-6" stroke="#9c5a24" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M76 12h10l4 14H72z" fill="#fff"/>
      <path d="M72 26h18v4H72z" fill="#e8e0d0"/>
    `,
  },
  {
    color: '#3a9c9c',
    textColor: '#fff',
    wallColor: '#d8f2f0',
    name: 'レストラン',
    reading: 'じゅういっかい',
    scene: `
      <path d="M10 50h80v6H10z" fill="#fff"/>
      <path d="M14 56h5v24h-5zM81 56h5v24h-5z" fill="#6f4423"/>
      <ellipse cx="50" cy="46" rx="22" ry="6" fill="#fff" stroke="#e8e0d0" stroke-width="2"/>
      <path d="M32 44q18-22 36 0z" fill="#ffd82e"/>
      <path d="M38 40q4-6 8-2M52 36q4-4 8 0" stroke="#e2403c" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M20 22v20M16 22v8q0 4 4 4t4-4v-8M80 22v20M80 22q6 4 0 12" stroke="#8d99a6" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    `,
  },
  {
    color: '#48a82c',
    textColor: '#fff',
    wallColor: '#cdeeff',
    name: 'おくじょう',
    reading: 'じゅうにかい',
    scene: `
      <path d="M10 22q4-12 16-8 8-10 18 0 12-2 10 10z" fill="#fff"/>
      <circle cx="80" cy="18" r="10" fill="#ffd21f"/>
      <path d="M0 66h100v14H0z" fill="#7fc95a"/>
      <path d="M0 50h100M0 50v16M14 50v16M28 50v16M42 50v16M56 50v16M70 50v16M84 50v16M98 50v16" stroke="#8d99a6" stroke-width="2.5"/>
      <path d="M64 66V44" stroke="#8f5628" stroke-width="5"/>
      <circle cx="64" cy="36" r="13" fill="#3b8a3e"/>
      <g fill="#ff5a8a"><circle cx="22" cy="70" r="4"/><circle cx="36" cy="72" r="4"/></g>
      <circle cx="29" cy="74" r="4" fill="#ffd82e"/>
    `,
  },
];
