// おりょうりの手順。type ごとに、画面をつくって操作を受けつけ、おわったら done() を呼ぶ
//   stage   この手順のための空の要素（手順ごとに新しく作られる）
//   step    recipes.js の手順のデータ
//   say(text, voice)  とちゅうで説明を変えるとき
// ドラッグを使う手順は、画面を離れるときに止められるよう、enableDragging の戻り値を返す
import { noise, playFit, playMiss, playPickUp, playTap, speak, tone } from '../../core/audio.js';
import { isPointerOver, restartAnimation } from '../../core/dom.js';
import { enableDragging } from '../../core/drag.js';
import { floatSoapBubble } from '../../core/effects.js';
import { enableRubbing } from '../../core/rub.js';
import { later } from '../../core/timers.js';

const SOUND_INTERVAL = 100; // こする音を鳴らす間かく（ミリ秒）

/** 続けて呼ばれても、milliseconds に1回だけ action を実行する */
function throttle(milliseconds, action) {
  let lastTime = 0;
  return (...args) => {
    const now = performance.now();
    if (now - lastTime < milliseconds) return;
    lastTime = now;
    action(...args);
  };
}

const svg = (picture) => `<svg viewBox="0 0 100 100">${picture}</svg>`;
const placeStyle = ({ x, y }) => `left: ${x * 100}%; top: ${y * 100}%`;

// ---- あらう：やさいの どろを こすって おとす ----

const DIRT_SPOTS = [
  [36, 50, 10],
  [62, 64, 9],
  [58, 36, 8],
];
const RUBS_PER_DIRT = 3;

export function wash(stage, { items }, { done }) {
  stage.innerHTML = `
    <div class="sink"></div>
    ${items
      .map(
        (item, index) => `
          <div class="wash-item" style="left: ${((index + 0.5) / items.length) * 100}%">
            ${svg(`${item.picture}${DIRT_SPOTS.map(([x, y, r]) => `<g class="dirt"><circle cx="${x}" cy="${y}" r="${r}" fill="#7a4a1f"/><circle cx="${x + r * 0.7}" cy="${y + r * 0.6}" r="${r * 0.55}" fill="#8a5a2b"/></g>`).join('')}`)}
          </div>`,
      )
      .join('')}`;

  let isFinished = false;
  enableRubbing(stage, {
    selector: '.dirt',
    rubsNeeded: RUBS_PER_DIRT,
    margin: 0.8,
    onStroke: throttle(SOUND_INTERVAL, (event) => {
      noise({ duration: 0.1, volume: 0.07, cutoff: 2500 }); // じゃぶ
      floatSoapBubble(event.clientX, event.clientY);
    }),
    onRub: (dirt, rubs) => dirt.setAttribute('opacity', 1 - rubs / RUBS_PER_DIRT),
    onDone() {
      tone(900, { duration: 0.15, volume: 0.15, slide: 1.5 });
      if (isFinished || stage.querySelector('.dirt:not(.rubbed)')) return;
      isFinished = true;
      playFit();
      speak('ぴかぴか！');
      later(done, 1200);
    },
  });
}

// ---- きる：まないたを さわるたびに トントン。3回きると ばらばらに なる ----

const CUT_LINES = [32, 50, 68];

const KNIFE = `
  <svg viewBox="0 0 40 100">
    <rect x="13" y="2" width="14" height="38" rx="5" fill="#8a5a3c"/>
    <path d="M8 40 H32 V96 L8 78Z" fill="#c9d1da" stroke="#8d99a6" stroke-width="2"/>
  </svg>`;

export function cut(stage, { items }, { done }) {
  stage.innerHTML = `
    <div class="cutting-board"></div>
    <div class="cut-item"></div>`;
  const cutItem = stage.querySelector('.cut-item');

  let itemIndex = 0;
  let cuts = 0;
  let isBusy = false;

  const render = () => {
    const { whole } = items[itemIndex];
    const lines = CUT_LINES.slice(0, cuts)
      .map((x) => `<path d="M${x} 6 V94" stroke="#fff" stroke-width="3"/>`)
      .join('');
    cutItem.innerHTML = `${svg(whole.picture + lines)}<div class="knife">${KNIFE}</div>`;
  };
  render();

  stage.addEventListener('pointerdown', () => {
    if (isBusy) return;
    cuts++;
    render();
    const knife = cutItem.querySelector('.knife');
    knife.style.left = `${CUT_LINES[cuts - 1]}%`;
    restartAnimation(knife, 'chop');
    tone(170, { duration: 0.1, type: 'triangle', volume: 0.35, slide: 0.7 }); // トン
    noise({ duration: 0.05, volume: 0.08, cutoff: 2500 });
    if (cuts < CUT_LINES.length) return;

    // ばらばらに なった
    isBusy = true;
    later(() => {
      const { pieces } = items[itemIndex];
      cutItem.innerHTML = svg(pieces.picture);
      restartAnimation(cutItem, 'bounce');
      playFit();
      speak(`${pieces.name}、 きれたね`);
    }, 350);
    later(() => {
      itemIndex++;
      if (itemIndex >= items.length) {
        done();
        return;
      }
      cuts = 0;
      isBusy = false;
      render();
    }, 1800);
  });
}

// ---- いれる：ざいりょうを うつわへ うごかす（さわるだけでも入る） ----

export function add(stage, { items, container }, { done }) {
  const added = [];
  const places = items.map((_, index) => ({ x: (index + 0.5) / items.length, y: 0.17 }));

  stage.innerHTML = `
    <div class="add-container">${svg(container(added))}</div>
    ${items
      .map(
        (item, index) => `
          <div class="ingredient" data-index="${index}" style="${placeStyle(places[index])}">
            ${svg(item.picture)}<span>${item.name}</span>
          </div>`,
      )
      .join('')}`;
  const containerElement = stage.querySelector('.add-container');

  return enableDragging(stage, {
    selector: '.ingredient:not(.in)',
    onPickUp: playPickUp,
    onDrop(element, event, isTap) {
      const index = Number(element.dataset.index);
      if (!isTap && !isPointerOver(containerElement, event)) {
        Object.assign(element.style, { left: `${places[index].x * 100}%`, top: `${places[index].y * 100}%` });
        playMiss();
        return;
      }
      Object.assign(element.style, { left: '50%', top: '62%' });
      element.classList.add('in');
      added.push(items[index].id);
      later(() => {
        containerElement.innerHTML = svg(container(added));
        restartAnimation(containerElement, 'bounce');
        tone(400, { duration: 0.18, type: 'triangle', volume: 0.2, slide: 0.6 }); // ぽちゃん
      }, 250);

      if (added.length < items.length) speak(items[index].name);
      else later(done, 1300);
    },
  });
}

// ---- まぜる・にぎる：うつわを なんども こする ----

export function rub(stage, { picture, tool, rubsNeeded, sound }, { done }) {
  stage.innerHTML = `
    <div class="rub-target">${svg(picture(0))}</div>
    ${tool ? `<div class="cook-tool">${tool}</div>` : ''}`;
  const target = stage.querySelector('.rub-target');
  const playSound = throttle(SOUND_INTERVAL, sound);

  enableRubbing(stage, {
    selector: '.rub-target',
    rubsNeeded,
    margin: 0.15,
    cursor: stage.querySelector('.cook-tool'),
    onRub(_, rubs) {
      target.innerHTML = svg(picture(rubs / rubsNeeded));
      playSound();
    },
    onDone() {
      playFit();
      restartAnimation(target, 'bounce');
      speak('できた！');
      later(done, 1300);
    },
  });
}

// ---- やく：フライパンを さわると じゅー。ぷつぷつ したら さわって ひっくりかえす ----

const COOK_MILLISECONDS = 2600;

const pan = (pancake) => `
  <path d="M86 52 L99 46" stroke="#2b2b33" stroke-width="9" stroke-linecap="round"/>
  <ellipse cx="46" cy="56" rx="44" ry="26" fill="#3a3f48"/>
  <ellipse cx="46" cy="54" rx="38" ry="21" fill="#555c68"/>
  ${pancake}`;

const RAW_PANCAKE = '<ellipse cx="46" cy="54" rx="28" ry="15" fill="#fbe6b4"/>';
const BUBBLY_PANCAKE = `${RAW_PANCAKE}
  <g fill="#e8cf8f"><circle cx="36" cy="50" r="2.5"/><circle cx="50" cy="56" r="3"/><circle cx="56" cy="48" r="2"/><circle cx="42" cy="60" r="2"/></g>`;
const BROWN_PANCAKE = `
  <ellipse cx="46" cy="54" rx="28" ry="15" fill="#c9853f"/>
  <ellipse cx="46" cy="53" rx="18" ry="9" fill="#d99a50"/>`;

export function flip(stage, _, { done, say }) {
  stage.innerHTML = `<div class="stove">${svg(pan(''))}</div>`;
  const stove = stage.querySelector('.stove');
  let state = 'empty'; // empty → cooking → ready → flipped
  const sizzle = () => noise({ duration: 0.5, volume: 0.06, cutoff: 5000 });

  stage.addEventListener('pointerdown', () => {
    if (state === 'empty') {
      state = 'cooking';
      playTap();
      stove.innerHTML = svg(pan(RAW_PANCAKE));
      speak('じゅー');
      for (let time = 0; time < COOK_MILLISECONDS; time += 450) later(sizzle, time);
      later(() => {
        state = 'ready';
        stove.innerHTML = svg(pan(BUBBLY_PANCAKE));
        stove.classList.add('ready');
        say('ひっくりかえそう！', 'ぷつぷつ してきた。 さわって ひっくりかえそう！');
      }, COOK_MILLISECONDS);
    } else if (state === 'cooking') {
      speak('まだかな？ もうすこし まってね');
    } else if (state === 'ready') {
      state = 'flipped';
      stove.classList.remove('ready');
      tone(500, { duration: 0.3, volume: 0.2, slide: 2 }); // ぽーん
      restartAnimation(stove, 'flip');
      later(() => {
        stove.innerHTML = svg(pan(BROWN_PANCAKE));
        sizzle();
        playFit();
        speak('じょうずに やけたね');
      }, 300);
      later(done, 1900);
    }
  });

}

// ---- つかうときの名前と、関数の対応 ----

export const STEPS = { wash, cut, add, rub, flip };
