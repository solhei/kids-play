// おりょうりの メニュー。ざいりょう・うつわ・どうぐの絵（SVG, 100 x 100）と、つくる手順
// 手順の type ごとの動きは steps.js にある
import { STRAWBERRY } from '../../assets/fruits.js';
import { GROCERIES } from '../../assets/groceries.js';
import { noise, tone } from '../../core/audio.js';
import { randomBetween } from '../../core/random.js';

const groceryPicture = (name) => GROCERIES.find((grocery) => grocery.name === name).picture;

/** 2つの色の間の色。amount が 0 なら from、1 なら to */
function mixColor(from, to, amount) {
  const channels = (color) => [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16));
  const [a, b] = [channels(from), channels(to)];
  return `rgb(${a.map((value, index) => Math.round(value + (b[index] - value) * amount)).join(',')})`;
}

// ---- ざいりょう ----
// id は、うつわの絵で「なにが入っているか」を見分けるのに使う

const rounds = (color, center) =>
  [
    [30, 36],
    [66, 30],
    [36, 70],
    [68, 66],
  ]
    .map(
      ([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="${color}"/><circle cx="${x}" cy="${y}" r="7" fill="${center}"/>`,
    )
    .join('');

const cubes = (color, edge) =>
  [
    [16, 18],
    [52, 14],
    [20, 54],
    [56, 52],
  ]
    .map(
      ([x, y]) => `<rect x="${x}" y="${y}" width="30" height="30" rx="6" fill="${color}" stroke="${edge}" stroke-width="3"/>`,
    )
    .join('');

const CARROT = { id: 'carrot', name: 'にんじん', picture: groceryPicture('にんじん') };
const CARROT_PIECES = { id: 'carrot', name: 'にんじん', picture: rounds('#ff8a1f', '#ffb15c') };
const POTATO = {
  id: 'potato',
  name: 'じゃがいも',
  picture: `
    <ellipse cx="50" cy="54" rx="40" ry="32" fill="#d9a85f"/>
    <g fill="#a9773a"><circle cx="34" cy="44" r="3"/><circle cx="64" cy="62" r="3"/><circle cx="58" cy="38" r="2.5"/><circle cx="40" cy="68" r="2.5"/></g>`,
};
const POTATO_PIECES = { id: 'potato', name: 'じゃがいも', picture: cubes('#f6dc8e', '#d9a85f') };
const MEAT = {
  id: 'meat',
  name: 'おにく',
  picture: `
    <path d="M12 52 Q12 24 50 26 Q90 28 88 54 Q86 80 50 78 Q12 76 12 52Z" fill="#e0525e"/>
    <path d="M24 48 Q50 36 76 52" stroke="#ffd9dc" stroke-width="7" fill="none" stroke-linecap="round"/>`,
};
const ROUX = {
  id: 'roux',
  name: 'カレールー',
  picture: `
    <rect x="16" y="22" width="68" height="56" rx="6" fill="#8a4b1f"/>
    <path d="M38.6 22 V78 M61.3 22 V78 M16 50 H84" stroke="#6b3812" stroke-width="3"/>`,
};
const EGG = {
  id: 'egg',
  name: 'たまご',
  picture: `
    <ellipse cx="50" cy="54" rx="30" ry="38" fill="#fff8ec" stroke="#e8dcc6" stroke-width="3"/>
    <ellipse cx="40" cy="40" rx="6" ry="10" fill="#fff" transform="rotate(20 40 40)"/>`,
};
const MILK = { id: 'milk', name: 'ぎゅうにゅう', picture: groceryPicture('ミルク') };
const FLOUR = {
  id: 'flour',
  name: 'こむぎこ',
  picture: `
    <path d="M24 22 L76 22 L84 94 L16 94Z" fill="#f4efe4" stroke="#d6cbb4" stroke-width="3" stroke-linejoin="round"/>
    <path d="M24 22 L32 8 L68 8 L76 22Z" fill="#e6dcc8" stroke="#d6cbb4" stroke-width="3" stroke-linejoin="round"/>
    <path d="M38 50 Q50 40 62 50 Q60 70 50 74 Q40 70 38 50Z" fill="#ffd21f"/>`,
};
const BUTTER = {
  id: 'butter',
  name: 'バター',
  picture: `
    <path d="M14 48 L50 30 L88 46 L88 64 L52 82 L14 66Z" fill="#ffe680"/>
    <path d="M14 48 L52 64 L88 46 M52 64 V82" fill="none" stroke="#e8c840" stroke-width="3" stroke-linejoin="round"/>`,
};
const STRAWBERRY_TOPPING = { id: 'strawberry', name: 'いちご', picture: STRAWBERRY.picture };
const SYRUP = {
  id: 'syrup',
  name: 'シロップ',
  picture: `
    <rect x="40" y="6" width="20" height="14" rx="3" fill="#ff5a4e"/>
    <path d="M38 20 H62 L72 40 V88 Q72 94 66 94 H34 Q28 94 28 88 V40Z" fill="#a0521f"/>
    <rect x="28" y="52" width="44" height="22" fill="#ffe3ad"/>`,
};
const RICE = {
  id: 'rice',
  name: 'ごはん',
  picture: `
    <path d="M14 48 Q20 22 50 22 Q80 22 86 48Z" fill="#fff" stroke="#e5e5ee" stroke-width="2"/>
    <path d="M8 48 H92 Q90 88 50 90 Q10 88 8 48Z" fill="#ff8fa3"/>
    <path d="M24 64 Q50 72 76 64" stroke="#fff" stroke-width="4" fill="none" opacity=".6"/>`,
};
const UMEBOSHI = {
  id: 'umeboshi',
  name: 'うめぼし',
  picture: `
    <circle cx="50" cy="54" r="30" fill="#e0304e"/>
    <path d="M36 50 Q42 46 46 52 M54 64 Q60 58 64 64" stroke="#b81f3a" stroke-width="3" fill="none"/>
    <ellipse cx="40" cy="42" rx="8" ry="5" fill="#fff" opacity=".4"/>`,
};
const NORI = {
  id: 'nori',
  name: 'のり',
  picture: `
    <rect x="20" y="14" width="60" height="74" rx="4" fill="#1f3a2a"/>
    <path d="M32 14 V88 M50 14 V88 M68 14 V88" stroke="#2f5a40" stroke-width="2"/>`,
};

// ---- うつわ ----

const PLATE = `
  <ellipse cx="50" cy="66" rx="47" ry="22" fill="#fff" stroke="#dfe3ee" stroke-width="3"/>
  <ellipse cx="50" cy="64" rx="32" ry="13" fill="#f4f6fa"/>`;

/** おなべや ボウルの中で まわる 具。progress が進むほど まわる */
function swirlingBits(bits, centerY, progress) {
  return bits
    .map(({ color, radius, angle }) => {
      const turned = angle + progress * Math.PI * 4;
      const x = 50 + Math.cos(turned) * radius * 30;
      const y = centerY + Math.sin(turned) * radius * 10;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${color}"/>`;
    })
    .join('');
}

const BIT_COLORS = { carrot: '#ff8a1f', potato: '#f6dc8e', meat: '#b8323e' };
// 具の場所（中心からの近さ 0〜1 と、角度）
const BIT_SPOTS = [
  [0.7, 0.3],
  [0.4, 2.2],
  [0.8, 3.6],
  [0.3, 4.8],
  [0.6, 1.2],
  [0.9, 5.6],
];

function curryPot(added, progress = 0) {
  const hasRoux = added.includes('roux');
  const soup = hasRoux ? mixColor('#e9b872', '#9a5a22', progress) : '#d6ecf7';
  const bits = added
    .filter((id) => BIT_COLORS[id])
    .flatMap((id, index) =>
      [BIT_SPOTS[index * 2], BIT_SPOTS[index * 2 + 1]].map(([radius, angle]) => ({
        color: BIT_COLORS[id],
        radius,
        angle,
      })),
    );
  return `
    <path d="M2 48 H16 M84 48 H98" stroke="#56708a" stroke-width="8" stroke-linecap="round"/>
    <path d="M10 36 H90 V82 Q90 94 78 94 H22 Q10 94 10 82Z" fill="#a9b4c0"/>
    <ellipse cx="50" cy="36" rx="40" ry="15" fill="#6c7d8f"/>
    <ellipse cx="50" cy="37" rx="35" ry="12" fill="${soup}"/>
    ${swirlingBits(bits, 37, progress)}
    ${hasRoux && progress === 0 ? '<rect x="42" y="30" width="16" height="11" rx="2" fill="#8a4b1f"/>' : ''}`;
}

function batterBowl(added, progress = 0) {
  let inside = '';
  if (progress > 0) {
    inside = `
      <ellipse cx="50" cy="44" rx="38" ry="11" fill="${mixColor('#f6ecd6', '#ffd47a', progress)}"/>
      <path d="M34 44 Q50 36 66 44" stroke="#fff" stroke-width="3" fill="none" opacity=".6" transform="rotate(${progress * 720} 50 44)"/>`;
  } else {
    if (added.includes('flour')) inside += '<path d="M30 46 Q44 28 60 46Z" fill="#f4efe4" stroke="#d6cbb4" stroke-width="2"/>';
    if (added.includes('milk')) inside += '<ellipse cx="50" cy="46" rx="34" ry="9" fill="#fff" opacity=".9"/>';
    if (added.includes('egg')) inside += '<ellipse cx="62" cy="44" rx="10" ry="6" fill="#fff"/><circle cx="62" cy="43" r="5" fill="#ffc400"/>';
  }
  return `
    <ellipse cx="50" cy="42" rx="42" ry="14" fill="#dfe9f5"/>
    ${inside}
    <path d="M8 42 Q10 92 50 92 Q90 92 92 42 Q90 56 50 56 Q10 56 8 42Z" fill="#fff" stroke="#c4d2e4" stroke-width="3"/>`;
}

const pancakeLayer = (y) => `
  <path d="M18 ${y} Q18 ${y + 9} 50 ${y + 9} Q82 ${y + 9} 82 ${y} V${y - 7} H18Z" fill="#b8742f"/>
  <ellipse cx="50" cy="${y - 7}" rx="32" ry="9" fill="#e8a95a"/>`;

function pancakePlate(added) {
  return `
    ${PLATE}
    ${pancakeLayer(64)}
    ${pancakeLayer(54)}
    ${added.includes('syrup') ? '<path d="M24 46 Q34 40 50 41 Q66 40 76 46 L76 52 Q72 56 70 50 Q60 52 50 50 Q40 52 32 50 Q28 58 24 52Z" fill="#a0521f" opacity=".9"/>' : ''}
    ${added.includes('butter') ? '<path d="M42 44 L50 40 L60 43 L60 48 L52 52 L42 48Z" fill="#ffe680" stroke="#e8c840" stroke-width="2"/>' : ''}
    ${added.includes('strawberry') ? `<g transform="translate(62 22) scale(.26)">${STRAWBERRY.picture}</g><g transform="translate(14 26) scale(.22)">${STRAWBERRY.picture}</g>` : ''}`;
}

const RICE_BALL = `
  <path d="M24 66 Q20 42 50 40 Q80 42 76 66 Q74 82 50 82 Q26 82 24 66Z" fill="#fff" stroke="#e5e5ee" stroke-width="2"/>
  <g fill="#eef0f5"><ellipse cx="40" cy="56" rx="3" ry="1.6"/><ellipse cx="58" cy="52" rx="3" ry="1.6"/><ellipse cx="52" cy="70" rx="3" ry="1.6"/></g>`;

const ONIGIRI_SHAPE =
  'M50 22 Q57 22 61 30 L81 68 Q86 80 72 80 H28 Q14 80 19 68 L39 30 Q43 22 50 22Z';

const onigiri = (hasNori) => `
  <path d="${ONIGIRI_SHAPE}" fill="#fff" stroke="#e5e5ee" stroke-width="2"/>
  <g fill="#eef0f5"><ellipse cx="44" cy="44" rx="3" ry="1.6"/><ellipse cx="56" cy="54" rx="3" ry="1.6"/></g>
  ${hasNori ? '<path d="M31 58 H69 L79 72 Q82 80 72 80 H28 Q18 80 21 72Z" fill="#1f3a2a"/>' : ''}`;

function onigiriPlate(added) {
  return `
    ${PLATE}
    ${added.includes('rice') ? RICE_BALL : ''}
    ${added.includes('umeboshi') ? '<circle cx="50" cy="56" r="8" fill="#e0304e"/>' : ''}`;
}

/** にぎるほど、まるい ごはんが さんかくの おにぎりに なる */
const kneadedRice = (progress) => `
  ${PLATE}
  <g opacity="${(1 - progress).toFixed(2)}">${RICE_BALL}<circle cx="50" cy="56" r="8" fill="#e0304e"/></g>
  <g opacity="${progress.toFixed(2)}">${onigiri(false)}</g>`;

// ---- できあがり ----

const CURRY_DISH = `
  ${PLATE}
  <path d="M10 62 Q14 44 40 44 Q54 46 52 62 Q50 78 28 80 Q10 78 10 62Z" fill="#fff" stroke="#e5e5ee" stroke-width="2"/>
  <path d="M46 52 Q70 40 88 56 Q94 70 76 80 Q56 86 44 74 Q52 64 46 52Z" fill="#b5651d"/>
  <circle cx="64" cy="58" r="5" fill="#ff8a1f"/><circle cx="76" cy="66" r="5" fill="#f6dc8e"/><circle cx="60" cy="72" r="5" fill="#b8323e"/>`;

// ---- どうぐ（指についてくる。先のところに指がくるよう、css でずらす） ----

const LADLE = `
  <svg viewBox="0 0 60 100">
    <path d="M30 8 V70" stroke="#c9853f" stroke-width="8" stroke-linecap="round"/>
    <path d="M12 72 H48 Q48 96 30 96 Q12 96 12 72Z" fill="#8d99a6"/>
  </svg>`;

const WHISK = `
  <svg viewBox="0 0 60 100">
    <rect x="25" y="4" width="10" height="34" rx="5" fill="#ff6fae"/>
    <path d="M30 38 Q8 70 30 96 Q52 70 30 38 M30 38 Q18 70 30 96 Q42 70 30 38" fill="none" stroke="#8d99a6" stroke-width="3"/>
  </svg>`;

// ---- 音 ----

const simmerSound = () => {
  noise({ duration: 0.12, volume: 0.07, cutoff: 900 });
  tone(randomBetween(250, 400), { duration: 0.08, volume: 0.12, slide: 1.6 }); // ぽこっ
};
const whiskSound = () => noise({ duration: 0.08, volume: 0.1, cutoff: 6000 }); // かしゃ
const kneadSound = () => tone(260, { duration: 0.12, type: 'triangle', volume: 0.18, slide: 0.8 }); // ぎゅっ

// ---- メニュー ----

export const DISHES = [
  {
    id: 'curry',
    name: 'カレーライス',
    picture: CURRY_DISH,
    steps: [
      {
        type: 'wash',
        items: [CARROT, POTATO],
        guide: 'やさいを あらおう',
        voice: 'まずは やさいを あらおう。 どろを ごしごし こすってね',
      },
      {
        type: 'cut',
        items: [
          { whole: CARROT, pieces: CARROT_PIECES },
          { whole: POTATO, pieces: POTATO_PIECES },
        ],
        guide: 'トントン きろう',
        voice: 'ほうちょうで トントン きろう。 まないたを さわってね',
      },
      {
        type: 'add',
        items: [CARROT_PIECES, POTATO_PIECES, MEAT, ROUX],
        container: (added) => curryPot(added),
        guide: 'おなべに いれよう',
        voice: 'ざいりょうを おなべに いれよう',
      },
      {
        type: 'rub',
        tool: LADLE,
        rubsNeeded: 14,
        picture: (progress) => curryPot(['carrot', 'potato', 'meat', 'roux'], progress),
        sound: simmerSound,
        guide: 'ぐるぐる まぜよう',
        voice: 'おたまで ぐるぐる まぜよう。 ぐつぐつ',
      },
    ],
  },
  {
    id: 'pancake',
    name: 'パンケーキ',
    picture: pancakePlate(['butter', 'strawberry', 'syrup']),
    steps: [
      {
        type: 'add',
        items: [EGG, MILK, FLOUR],
        container: (added) => batterBowl(added),
        guide: 'ボウルに いれよう',
        voice: 'たまごと ぎゅうにゅうと こむぎこを ボウルに いれよう',
      },
      {
        type: 'rub',
        tool: WHISK,
        rubsNeeded: 12,
        picture: (progress) => batterBowl(['egg', 'milk', 'flour'], progress),
        sound: whiskSound,
        guide: 'ぐるぐる まぜよう',
        voice: 'あわだてきで ぐるぐる まぜよう',
      },
      {
        type: 'flip',
        guide: 'フライパンで やこう',
        voice: 'フライパンで やこう。 フライパンを さわってね',
      },
      {
        type: 'add',
        items: [BUTTER, STRAWBERRY_TOPPING, SYRUP],
        container: pancakePlate,
        guide: 'のせよう',
        voice: 'バターと いちごと シロップを のせよう',
      },
    ],
  },
  {
    id: 'onigiri',
    name: 'おにぎり',
    picture: `${PLATE}${onigiri(true)}`,
    steps: [
      {
        type: 'add',
        items: [RICE, UMEBOSHI],
        container: onigiriPlate,
        guide: 'のせよう',
        voice: 'ごはんと うめぼしを おさらに のせよう',
      },
      {
        type: 'rub',
        rubsNeeded: 8,
        picture: kneadedRice,
        sound: kneadSound,
        guide: 'にぎにぎ しよう',
        voice: 'ごはんを にぎにぎ しよう。 なんども さわってね',
      },
      {
        type: 'add',
        items: [NORI],
        container: (added) => `${PLATE}${onigiri(added.includes('nori'))}`,
        guide: 'のりを まこう',
        voice: 'さいごに のりを まこう',
      },
    ],
  },
];
