// とこやさん：シャンプー → シャワー → はさみで ちょきちょき → ドライヤー → かがみで「かっこいい！」
// どれも こするか、さわるだけでも進む。道具は指について動く
import { ROUND_FACE_ANIMALS, findAnimal } from '../assets/animals.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playSuccess, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { floatSoapBubble, popConfettiAt } from '../core/effects.js';
import { pick, pickDifferent, randomBetween } from '../core/random.js';
import { enableRubbing } from '../core/rub.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const RUBS_PER_ZONE = 4; // あたまの 1か所を なんかい こするか（シャンプー・シャワー・ドライヤー）
const SOUND_INTERVAL = 160; // こするときの音の、いちばん短い間かく（ミリ秒）
const HAIR_COLORS = ['#6b3a1f', '#2b3442', '#c96a2b', '#e8b04a'];

// ---- 絵（おきゃくさん: viewBox -20 -80 240 360。顔は animals.js の 200 x 200） ----

/** かみの毛（1本ずつ切れる）。根もとは あたまの まるみに そって ならべる */
const STRANDS = Array.from({ length: 9 }, (_, index) => {
  const x = 36 + index * 16;
  const rootY = 96 - Math.sqrt(Math.max(0, 74 ** 2 - (x - 100) ** 2)) * 0.95;
  const lean = (x - 100) * 0.5;
  return { x, rootY, lean };
});

const strandPath = ({ x, rootY, lean }) =>
  `M${x} ${rootY + 10} Q${x + lean * 0.3 - 14} ${rootY - 40} ${x + lean} ${rootY - 74}`;

const hairSvg = (color) => `
  <g class="hair" stroke="${color}" stroke-width="16" stroke-linecap="round" fill="none">
    ${STRANDS.map((strand) => `<g class="strand"><path d="${strandPath(strand)}"/></g>`).join('')}
    <path d="M34 66 Q100 -6 166 66" stroke-width="26"/>
  </g>`;

/** あたまを 3つに わけた こする場所 */
const ZONES = [
  [20, -60, 66, 120],
  [78, -80, 44, 120],
  [114, -60, 66, 120],
];

const FOAM = ZONES.map(
  ([x, y, width]) => `
  <g class="foam" fill="#fff" stroke="#dbe8f5" stroke-width="2">
    <circle cx="${x + width * 0.3}" cy="${y + 70}" r="16"/>
    <circle cx="${x + width * 0.7}" cy="${y + 56}" r="18"/>
    <circle cx="${x + width * 0.5}" cy="${y + 34}" r="14"/>
  </g>`,
);

const DROPS = ZONES.map(
  ([x, y, width]) => `
  <g class="drops" fill="#56b4f5">
    <path d="M${x + width * 0.3} ${y + 90} q-6 10 0 13 q6 -3 0 -13Z"/>
    <path d="M${x + width * 0.7} ${y + 60} q-6 10 0 13 q6 -3 0 -13Z"/>
  </g>`,
);

const customerSvg = (animal, hairColor) => `
  <svg viewBox="-20 -80 240 360">
    <path d="M100 160 L-10 280 H210Z" fill="#5aa9d6"/>
    <path d="M70 176 Q100 196 130 176" fill="none" stroke="#fff" stroke-width="6"/>
    ${animal.face}
    ${hairSvg(hairColor)}
    ${ZONES.map(([x, y, width, height], index) => `
      <g class="zone" data-index="${index}">
        <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#0000"/>
        ${FOAM[index]}${DROPS[index]}
      </g>`).join('')}
    <g class="sparkle" fill="#ffd21f">
      <path d="M190 -20 l6 16 16 6 -16 6 -6 16 -6 -16 -16 -6 16 -6Z"/>
      <path d="M4 10 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/>
    </g>
  </svg>`;

const TOOLS = {
  shampoo: `
    <svg viewBox="0 0 100 100">
      <rect x="30" y="30" width="40" height="64" rx="12" fill="#ff8ac2"/>
      <rect x="40" y="14" width="20" height="18" rx="4" fill="#ff5aa8"/>
      <circle cx="50" cy="60" r="10" fill="#fff"/>
    </svg>`,
  shower: `
    <svg viewBox="0 0 100 100">
      <path d="M74 96 Q86 50 60 30" fill="none" stroke="#8d99a6" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="44" cy="28" rx="26" ry="14" fill="#a9b4c0" transform="rotate(-20 44 28)"/>
      <g stroke="#56b4f5" stroke-width="4" stroke-linecap="round"><path d="M24 44 L16 62"/><path d="M36 46 L30 66"/><path d="M48 44 L44 64"/></g>
    </svg>`,
  scissors: `
    <svg viewBox="0 0 100 100">
      <path d="M50 54 L20 10 M50 54 L80 10" stroke="#a9b4c0" stroke-width="9" stroke-linecap="round"/>
      <circle cx="36" cy="76" r="14" fill="none" stroke="#ff5a4e" stroke-width="8"/>
      <circle cx="64" cy="76" r="14" fill="none" stroke="#ff5a4e" stroke-width="8"/>
      <circle cx="50" cy="54" r="4" fill="#56708a"/>
    </svg>`,
  dryer: `
    <svg viewBox="0 0 100 100">
      <rect x="54" y="50" width="18" height="44" rx="7" fill="#9a5cf6"/>
      <path d="M14 24 H62 Q84 24 84 44 Q84 64 62 64 H14Z" fill="#b48cff"/>
      <rect x="4" y="26" width="14" height="36" rx="4" fill="#9a5cf6"/>
      <g stroke="#bfe8ff" stroke-width="4" stroke-linecap="round"><path d="M-2 34 H-14"/><path d="M-2 54 H-14"/></g>
    </svg>`,
};

const MIRROR = `
  <svg viewBox="0 0 100 140">
    <rect x="42" y="90" width="16" height="48" rx="7" fill="#c98a55"/>
    <ellipse cx="50" cy="52" rx="42" ry="48" fill="#ffd21f"/>
    <ellipse cx="50" cy="52" rx="32" ry="38" fill="#cdeeff"/>
    <path d="M30 40 Q38 24 52 22" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
  </svg>`;

const PHASES = {
  shampoo: { guide: 'シャンプー しよう', voice: 'いらっしゃいませ。 まずは シャンプー。 あたまを ごしごし してね' },
  rinse: { guide: 'シャワーで ながそう', voice: 'あわあわ だね。 シャワーで ながそう' },
  cut: { guide: 'ちょきちょき しよう', voice: 'はさみで かみのけを ちょきちょき きろう' },
  dry: { guide: 'ドライヤーで かわかそう', voice: 'ドライヤーで ぶおーっと かわかそう' },
  mirror: { guide: 'かがみを みせてあげよう', voice: 'できあがり！ かがみを みせてあげよう' },
};

let guideText;
let shop;
let customerElement;
let toolElement;
let mirrorElement;
let zoneRubbing;
let cutRubbing;
let guide = '';

let customer = null;
let phase = 'shampoo';
let lastSoundTime = 0;

export const barber = {
  id: 'tokoya',
  title: 'とこやさん',
  color: '#5aa9d6',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(46 34) scale(.42)">${findAnimal('dog').face}${hairSvg('#6b3a1f')}</g>
      <g transform="translate(118 64) scale(.7) rotate(30 50 50)">${TOOLS.scissors.replace(/<\/?svg[^>]*>/g, '')}</g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="barber-shop">
        <div class="barber-mirror-frame"></div>
        <div class="customer"></div>
        <div class="barber-tool"></div>
        <button class="hand-mirror" type="button" aria-label="かがみ">${MIRROR}</button>
      </div>`;
    guideText = section.querySelector('.question-text');
    shop = section.querySelector('.barber-shop');
    customerElement = section.querySelector('.customer');
    toolElement = section.querySelector('.barber-tool');
    mirrorElement = section.querySelector('.hand-mirror');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    mirrorElement.addEventListener('click', showMirror);

    const common = { cursor: toolElement, onStroke: strokeSound, onEnd: resetTool };
    zoneRubbing = enableRubbing(shop, {
      ...common,
      selector: '.zone',
      rubsNeeded: RUBS_PER_ZONE,
      margin: 0.1,
      onRub: (zone, rubs) => rubZone(zone, rubs),
      onDone: () => {
        if (!customerElement.querySelector('.zone:not(.rubbed)')) later(nextPhase, 500);
      },
    });
    cutRubbing = enableRubbing(shop, {
      ...common,
      selector: '.strand',
      rubsNeeded: 1,
      margin: 0.15,
      onDone: cutStrand,
    });
  },
  enter: startRound,
  leave() {
    zoneRubbing.setEnabled(false);
    cutRubbing.setEnabled(false);
  },
};

function say(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(guide);
}

function startRound() {
  customer = pickDifferent(ROUND_FACE_ANIMALS, customer);
  customerElement.innerHTML = customerSvg(customer, pick(HAIR_COLORS));
  customerElement.className = 'customer';
  mirrorElement.hidden = true;
  setPhase('shampoo');
}

const PHASE_ORDER = ['shampoo', 'rinse', 'cut', 'dry', 'mirror'];

function nextPhase() {
  setPhase(PHASE_ORDER[PHASE_ORDER.indexOf(phase) + 1]);
}

function setPhase(newPhase) {
  phase = newPhase;
  zoneRubbing.setEnabled(['shampoo', 'rinse', 'dry'].includes(phase));
  cutRubbing.setEnabled(phase === 'cut');
  for (const zone of customerElement.querySelectorAll('.zone')) {
    zone.classList.remove('rubbed');
    delete zone.dataset.rubs;
  }
  toolElement.innerHTML = TOOLS[phase] ?? '';
  resetTool();
  if (phase === 'mirror') {
    mirrorElement.hidden = false;
    restartAnimation(mirrorElement, 'appear');
  }
  say(PHASES[phase].guide, PHASES[phase].voice);
}

// ---- こする ----

/** 道具を もとの場所（css の .barber-tool）に もどす */
function resetTool() {
  toolElement.classList.remove('active');
  toolElement.style.left = toolElement.style.top = '';
}

function rubZone(zone, rubs) {
  const { left, top, width, height } = zone.getBoundingClientRect();
  if (phase === 'shampoo') {
    floatSoapBubble(left + randomBetween(0, width), top + height * 0.4);
    if (rubs >= RUBS_PER_ZONE) zone.classList.add('foamy');
  } else if (phase === 'rinse') {
    if (rubs >= RUBS_PER_ZONE) zone.classList.replace('foamy', 'wet');
  } else if (phase === 'dry') {
    if (rubs >= RUBS_PER_ZONE) zone.classList.remove('wet');
  }
}

function strokeSound() {
  const now = performance.now();
  if (now - lastSoundTime < SOUND_INTERVAL) return;
  lastSoundTime = now;
  if (phase === 'shampoo') tone(randomBetween(600, 900), { duration: 0.08, volume: 0.08, slide: 1.4 });
  else if (phase === 'rinse') noise({ duration: 0.25, volume: 0.08, cutoff: 3000 });
  else if (phase === 'dry') noise({ duration: 0.25, volume: 0.1, cutoff: 700 });
}

function cutStrand(strand) {
  // ちょきん
  tone(2400, { duration: 0.04, volume: 0.15 });
  tone(2000, { duration: 0.04, volume: 0.15, delay: 0.07 });
  strand.classList.add('cut');
  if (!customerElement.querySelector('.strand:not(.rubbed)')) later(nextPhase, 700);
}

// ---- かがみ ----

function showMirror() {
  if (phase !== 'mirror') return;
  phase = 'done';
  mirrorElement.hidden = true;
  customerElement.classList.add('done');
  restartAnimation(customerElement.querySelector('svg'), 'bounce');
  popConfettiAt(customerElement, 30);
  playSuccess();
  later(() => customer.playSound(), 400);
  say('かっこいい！', `${customer.name}さん、 かっこよく なったね！ ありがとう！`);
  later(giveSticker, 3200);
  later(startRound, 6000);
}
