// はたけ：たねを まいて、水を あげて、そだったら「うんとこしょ、どっこいしょ」と ぬく
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { SUN } from '../assets/sun.js';
import { noise, playFit, playSuccess, playTap, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { popConfettiAt } from '../core/effects.js';
import { pickDifferent } from '../core/random.js';
import { enableRubbing } from '../core/rub.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

const PLOT_COUNT = 3;
const RUBS_PER_PLOT = 6;
const SPROUT_AT_RUBS = 3; // 水をこれだけあげたら、芽が出る
const PULLS_NEEDED = 3; // 何回ひっぱったら ぬけるか
const PULL_WORDS = ['うんとこしょ', 'どっこいしょ'];
const WATER_SOUND_INTERVAL = 90; // ミリ秒

// ---- 絵（はたけの1マスは 100 x 140。地面は y = 84） ----

const leaves = (color) => `
  <g fill="${color}">
    <ellipse cx="38" cy="44" rx="10" ry="26" transform="rotate(-24 38 44)"/>
    <ellipse cx="62" cy="44" rx="10" ry="26" transform="rotate(24 62 44)"/>
    <ellipse cx="50" cy="36" rx="10" ry="30"/>
  </g>`;

const VEGETABLES = [
  {
    name: 'にんじん',
    picture: `
      ${leaves('#22b66a')}
      <path d="M34 70 Q50 62 66 70 Q64 100 50 132 Q36 100 34 70Z" fill="#ff8a1f"/>
      <path d="M40 86 H48 M54 100 H61 M44 112 H50" stroke="#d9650a" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    name: 'だいこん',
    picture: `
      ${leaves('#4c9a2a')}
      <path d="M36 68 Q50 60 64 68 L62 122 Q50 140 38 122Z" fill="#f7f5ec" stroke="#d8d4c2" stroke-width="2"/>
      <path d="M36.5 68 Q50 60 63.5 68 L63 82 Q50 78 37 82Z" fill="#cfe8a0"/>`,
  },
  {
    name: 'かぶ',
    picture: `
      ${leaves('#4c9a2a')}
      <path d="M50 70 Q76 72 74 100 Q72 120 52 124 L50 134 L48 124 Q28 120 26 100 Q24 72 50 70Z" fill="#fbf8f0" stroke="#d8d4c2" stroke-width="2"/>
      <ellipse cx="40" cy="92" rx="5" ry="9" fill="#fff"/>`,
  },
];

const plotSvg = (vegetable) => `
  <svg viewBox="0 0 100 140">
    <g class="vegetable">${vegetable.picture}</g>
    <rect x="-10" y="84" width="120" height="70" fill="#a0693a"/>
    <ellipse class="mound" cx="50" cy="84" rx="42" ry="10" fill="#8a5a2b"/>
    <ellipse cx="50" cy="84" rx="12" ry="4" fill="#5a3415"/>
    <g class="seed" fill="#f2d48a" stroke="#8a5a2b" stroke-width="1.5">
      <ellipse cx="44" cy="82" rx="5" ry="3.5"/><ellipse cx="56" cy="83" rx="5" ry="3.5"/>
    </g>
    <g class="sprout" fill="#7fd36a">
      <path d="M50 84 V68" stroke="#4c9a2a" stroke-width="3"/>
      <ellipse cx="42" cy="66" rx="9" ry="5" transform="rotate(-20 42 66)"/>
      <ellipse cx="58" cy="66" rx="9" ry="5" transform="rotate(20 58 66)"/>
    </g>
  </svg>`;

const WATERING_CAN = `
  <svg viewBox="0 0 100 80">
    <path d="M44 46 L12 22" stroke="#2f8cff" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="9" cy="20" rx="7" ry="9" fill="#2f8cff" transform="rotate(-40 9 20)"/>
    <rect x="40" y="30" width="48" height="44" rx="10" fill="#56b4f5"/>
    <path d="M86 38 Q100 40 96 56 Q92 66 86 64" fill="none" stroke="#2f8cff" stroke-width="6"/>
    <rect x="40" y="24" width="48" height="10" rx="5" fill="#2f8cff"/>
  </svg>`;

const PLOT_PLACES = [0.2, 0.5, 0.8];

let guideText;
let field;
let rubbing;
let guide = '';

let phase = 'sow'; // sow → water → grow → harvest → done
let vegetable = null;
let lastSoundTime = 0;

export const farm = {
  id: 'hatake',
  title: 'はたけ',
  color: '#7fb800',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(116 0) scale(.62)">${SUN.replace(/<\/?svg[^>]*>/g, '')}</g>
      <g transform="translate(40 16) scale(.9) rotate(-14 50 70)">${VEGETABLES[0].picture}</g>
      <ellipse cx="100" cy="146" rx="80" ry="12" fill="#8a5a2b"/>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="field">
        <div class="field-sun">${SUN}</div>
        <div class="plots"></div>
        <div class="watering-can">${WATERING_CAN}</div>
      </div>`;
    guideText = section.querySelector('.question-text');
    field = section.querySelector('.field');

    section.querySelector('.replay-button').addEventListener('click', () => speak(guide));
    field.addEventListener('pointerdown', (event) => {
      const plot = event.target.closest('.plot');
      if (!plot) return;
      if (phase === 'sow') sow(plot);
      else if (phase === 'harvest') pull(plot);
    });
    rubbing = enableRubbing(field, {
      selector: '.plot',
      rubsNeeded: RUBS_PER_PLOT,
      margin: 0.1,
      cursor: section.querySelector('.watering-can'),
      onStroke: pourWater,
      onRub: waterPlot,
      onDone: finishWatering,
    });
  },
  enter: startRound,
  leave() {
    rubbing.setEnabled(false);
  },
};

function showGuide(text, voice = text) {
  guide = voice;
  guideText.textContent = text;
  speak(voice);
}

const plots = () => [...field.querySelectorAll('.plot')];

// ---- 1. たねまき ----

function startRound() {
  phase = 'sow';
  vegetable = pickDifferent(VEGETABLES, vegetable);
  rubbing.setEnabled(false);
  field.className = 'field';
  field.querySelector('.plots').innerHTML = PLOT_PLACES.map(
    (x) => `<div class="plot" style="left: ${x * 100}%">${plotSvg(vegetable)}</div>`,
  ).join('');
  guideText.textContent = 'たねを まこう';
  later(
    () => showGuide('たねを まこう', `${vegetable.name}の たねを まこう。 つちを さわってね`),
    300,
  );
}

function sow(plot) {
  if (plot.classList.contains('seeded')) return;
  plot.classList.add('seeded');
  tone(500, { duration: 0.2, type: 'triangle', volume: 0.2, slide: 0.5 }); // ぽとん
  restartAnimation(plot, 'bounce');

  const seededCount = field.querySelectorAll('.plot.seeded').length;
  if (seededCount < PLOT_COUNT) {
    speak('ぽとん');
    return;
  }
  phase = 'water';
  later(() => {
    field.classList.add('watering');
    rubbing.setEnabled(true);
    showGuide('みずを あげよう', 'じょうろで おみずを あげよう。 じょうろを うごかしてね');
  }, 600);
}

// ---- 2. みずやり ----

function pourWater(event) {
  if (phase !== 'water') return;
  const now = performance.now();
  if (now - lastSoundTime < WATER_SOUND_INTERVAL) return;
  lastSoundTime = now;
  noise({ duration: 0.12, volume: 0.06, cutoff: 3000 }); // しゃー

  const rect = field.getBoundingClientRect();
  const drop = document.createElement('i');
  drop.className = 'water-drop';
  drop.style.left = `${event.clientX - rect.left}px`;
  drop.style.top = `${event.clientY - rect.top}px`;
  drop.addEventListener('animationend', () => drop.remove());
  field.append(drop);
}

function waterPlot(plot, rubs) {
  if (rubs === SPROUT_AT_RUBS) {
    plot.classList.add('sprouted');
    tone(880, { duration: 0.2, volume: 0.15, slide: 1.5 });
  }
}

function finishWatering(plot) {
  plot.classList.add('watered');
  playFit();
  if (field.querySelectorAll('.plot.watered').length < PLOT_COUNT) return;

  phase = 'grow';
  rubbing.setEnabled(false);
  field.classList.remove('watering');
  later(() => {
    field.classList.add('sunny');
    showGuide('おおきく なあれ', 'おひさま ぽかぽか。 おおきく なあれ');
  }, 500);
  later(() => {
    plots().forEach((each) => each.classList.add('grown'));
    playSuccess();
  }, 3200);
  later(() => {
    phase = 'harvest';
    showGuide('ぬいて みよう', `おおきく なったね！ ${vegetable.name}を ぬいて みよう。 なんども ひっぱってね`);
  }, 4000);
}

// ---- 3. しゅうかく ----

function pull(plot) {
  if (!plot.classList.contains('grown') || plot.classList.contains('pulled')) return;
  const pulls = Number(plot.dataset.pulls ?? 0) + 1;
  plot.dataset.pulls = pulls;

  if (pulls < PULLS_NEEDED) {
    playTap();
    restartAnimation(plot, 'tug');
    speak(PULL_WORDS[pulls - 1]);
    return;
  }

  plot.classList.add('pulled');
  tone(300, { duration: 0.4, type: 'triangle', volume: 0.22, slide: 3 }); // すっぽーん
  popConfettiAt(plot, 14);
  if (field.querySelector('.plot:not(.pulled)')) {
    speak('すっぽーん！');
    return;
  }
  phase = 'done';
  later(finishRound, 700);
}

function finishRound() {
  playSuccess();
  popConfettiAt(field, 30);
  showGuide(`${vegetable.name} とれた！`, `すっぽーん！ ${vegetable.name}が いっぱい とれたね！`);
  later(giveSticker, 3200);
  later(startRound, 5800);
}
