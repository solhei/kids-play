// おいしゃさん：ぐあいのわるい どうぶつを、道具でみて、なおしてあげる。なおったらシール
import { ROUND_FACE_ANIMALS, findAnimal } from '../assets/animals.js';
import { REPLAY_BUTTON } from '../assets/replay-button.js';
import { noise, playFit, playMiss, playPickUp, playSuccess, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { enableDragging } from '../core/drag.js';
import { popConfettiAt } from '../core/effects.js';
import { pickDifferent } from '../core/random.js';
import { giveSticker } from '../core/stickers.js';
import { later } from '../core/timers.js';

// ---- 絵のパーツ ----

const bandage = (x, y) => `
  <g transform="translate(${x} ${y}) rotate(-25)">
    <rect x="-26" y="-10" width="52" height="20" rx="10" fill="#f6c08a" stroke="#d99a5c" stroke-width="2"/>
    <rect x="-9" y="-10" width="18" height="20" fill="#fbe0c2"/>
    <g fill="#d99a5c">
      <circle cx="-4" cy="-4" r="1.5"/><circle cx="4" cy="-4" r="1.5"/>
      <circle cx="-4" cy="4" r="1.5"/><circle cx="4" cy="4" r="1.5"/>
    </g>
  </g>`;

const icePack = (x, y) => `
  <g transform="translate(${x} ${y})">
    <path d="M-40 0 Q-40 -24 0 -24 Q40 -24 40 0 Q40 16 0 16 Q-40 16 -40 0Z" fill="#8fd6fb" stroke="#4aa8dd" stroke-width="3"/>
    <rect x="-9" y="-38" width="18" height="16" rx="4" fill="#2f8cff"/>
    <rect x="-24" y="-10" width="14" height="14" rx="3" fill="#e4f6ff" transform="rotate(-12 -17 -3)"/>
    <rect x="6" y="-12" width="14" height="14" rx="3" fill="#e4f6ff" transform="rotate(14 13 -5)"/>
  </g>`;

const germ = (x, y) => `
  <g transform="translate(${x} ${y})">
    <path d="M0 -20 V20 M-20 0 H20 M-14 -14 L14 14 M14 -14 L-14 14" stroke="#7b3fb5" stroke-width="5" stroke-linecap="round"/>
    <circle r="13" fill="#9a5cf6"/>
    <circle cx="-5" cy="-3" r="3" fill="#fff"/><circle cx="5" cy="-3" r="3" fill="#fff"/>
    <path d="M-5 6 Q0 2 5 6" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  </g>`;

const tears = `
  <g fill="#56b4f5">
    <path d="M62 118 q-8 14 0 18 q8 -4 0 -18Z"/>
    <path d="M138 118 q-8 14 0 18 q8 -4 0 -18Z"/>
  </g>`;

// ---- 道具 ----
// seconds は使っている時間。use() は使ったときの音

const TOOLS = {
  stethoscope: {
    name: 'ちょうしんき',
    seconds: 1.8,
    picture: `
      <path d="M26 10 V34 Q26 54 44 54 Q62 54 62 34 V10" fill="none" stroke="#2b3442" stroke-width="7" stroke-linecap="round"/>
      <path d="M44 54 V70 Q44 88 60 88 Q76 88 76 70 V64" fill="none" stroke="#2b3442" stroke-width="7"/>
      <circle cx="76" cy="54" r="14" fill="#c9d1da" stroke="#2b3442" stroke-width="5"/>`,
    use() {
      [0, 0.22, 0.8, 1.02].forEach((delay) =>
        tone(85, { duration: 0.16, volume: 0.6, slide: 0.7, delay }),
      );
    },
  },
  thermometer: {
    name: 'たいおんけい',
    seconds: 2,
    picture: `
      <g transform="rotate(45 50 50)">
        <rect x="38" y="2" width="24" height="70" rx="12" fill="#fff" stroke="#8d99a6" stroke-width="4"/>
        <rect x="44" y="14" width="12" height="26" rx="3" fill="#bfe6c8"/>
        <path d="M44 72 H56 L53 96 H47Z" fill="#c9d1da" stroke="#8d99a6" stroke-width="3"/>
      </g>`,
    use() {
      [1.1, 1.3, 1.5].forEach((delay) =>
        tone(1800, { duration: 0.1, type: 'square', volume: 0.07, delay }),
      );
    },
  },
  bandage: {
    name: 'ばんそうこう',
    seconds: 0.8,
    picture: `<g transform="translate(50 50) scale(1.7)">${bandage(0, 0)}</g>`,
    use: playFit,
  },
  ice: {
    name: 'こおりまくら',
    seconds: 0.8,
    picture: icePack(50, 58),
    use: () => tone(1200, { duration: 0.6, volume: 0.2, slide: 0.5 }),
  },
  medicine: {
    name: 'おくすり',
    seconds: 1.4,
    picture: `
      <rect x="36" y="6" width="28" height="16" rx="4" fill="#fff" stroke="#c4c9d2" stroke-width="3"/>
      <path d="M38 22 H62 V32 Q76 36 76 50 V86 Q76 94 68 94 H32 Q24 94 24 86 V50 Q24 36 38 32Z" fill="#ff7aa8"/>
      <rect x="24" y="52" width="52" height="26" fill="#fff"/>
      <path d="M50 56 V74 M41 65 H59" stroke="#ff4d6d" stroke-width="6"/>`,
    use() {
      [0, 0.3, 0.6].forEach(
        (delay) => tone(320, { duration: 0.14, volume: 0.35, slide: 1.8, delay }), // ごくごく
      );
    },
  },
  syringe: {
    name: 'ちゅうしゃ',
    seconds: 1,
    picture: `
      <g transform="rotate(45 50 50)">
        <path d="M50 74 V98" stroke="#8d99a6" stroke-width="4" stroke-linecap="round"/>
        <rect x="36" y="26" width="28" height="48" rx="5" fill="#eaf6ff" stroke="#5b8fc0" stroke-width="4"/>
        <rect x="39" y="46" width="22" height="25" fill="#7ed3a5"/>
        <path d="M50 26 V8 M36 6 H64" stroke="#5b8fc0" stroke-width="6" stroke-linecap="round"/>
      </g>`,
    use: () => tone(900, { duration: 0.3, volume: 0.2, slide: 1.5 }),
  },
};

// ---- びょうき ----
// symptom は なおるまで、cured は なおったあとに、からだの絵（200 x 270）に重ねる

const ILLNESSES = [
  {
    complaint: 'ころんで けが しちゃった',
    temperature: '36.5',
    cure: 'bandage',
    cureGuide: 'ばんそうこうを はろう',
    symptom: `
      <g stroke="#e2403c" stroke-width="5" stroke-linecap="round">
        <path d="M118 66 L140 78 M122 56 L146 68 M116 78 L132 86"/>
      </g>`,
    cured: bandage(131, 71),
  },
  {
    complaint: 'おねつが あって あついよ',
    temperature: '38.5',
    cure: 'ice',
    cureGuide: 'こおりで ひやそう',
    symptom: `
      <ellipse cx="100" cy="76" rx="46" ry="20" fill="#ff3b30" opacity=".4"/>
      <g fill="#ff3b30" opacity=".45">
        <ellipse cx="56" cy="122" rx="20" ry="13"/>
        <ellipse cx="144" cy="122" rx="20" ry="13"/>
      </g>`,
    cured: icePack(100, 58),
  },
  {
    complaint: 'おなかが いたいよ',
    temperature: '36.8',
    cure: 'medicine',
    cureGuide: 'おくすりを のもう',
    symptom: `
      <path d="M100 218 q8 -8 12 2 q0 14 -14 12 q-16 -4 -12 -20 q8 -18 28 -10" fill="none" stroke="#7b3fb5" stroke-width="5" stroke-linecap="round"/>
      <path d="M62 204 l-10 -8 M60 220 h-13 M140 204 l10 -8 M142 220 h13" stroke="#e2403c" stroke-width="5" stroke-linecap="round"/>`,
    cured: '',
  },
  {
    complaint: 'ばいきんが いっぱい。 コンコン',
    temperature: '37.5',
    cure: 'syringe',
    cureGuide: 'ちゅうしゃを しよう',
    symptom: `<g class="germs">${germ(22, 70)}${germ(180, 96)}${germ(30, 190)}${germ(174, 200)}</g>`,
    cured: '',
  },
];

const TOOL_NAMES = Object.keys(TOOLS);

let guideText;
let room;
let patientElement;
let effectElement; // 使っている道具を出すところ
let dragging;

let patient = null;
let illness = null;
let steps = []; // { tool, guide }
let stepIndex = 0;
let isBusy = false; // 道具を使っている間は、次の道具を使えなくする

const currentStep = () => steps[stepIndex];

export const doctor = {
  id: 'doctor',
  title: 'おいしゃさん',
  color: '#2f78b7',
  icon: `
    <svg viewBox="0 0 200 160">
      <g transform="translate(8 4) scale(.76)">${findAnimal('rabbit').face}${bandage(128, 92)}</g>
      <g transform="translate(116 66) scale(.86)">
        <rect x="6" y="28" width="88" height="66" rx="12" fill="#fff"/>
        <path d="M34 28 V18 Q34 10 42 10 H58 Q66 10 66 18 V28" fill="none" stroke="#fff" stroke-width="8"/>
        <path d="M50 42 V80 M31 61 H69" stroke="#ff4d4d" stroke-width="14"/>
      </g>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="question-row"><span class="question-text"></span>${REPLAY_BUTTON}</div>
      <div class="exam-room">
        <div class="patient"></div>
        <div class="tool-tray"></div>
        ${TOOL_NAMES.map(toolHtml).join('')}
      </div>`;
    guideText = section.querySelector('.question-text');
    room = section.querySelector('.exam-room');
    patientElement = section.querySelector('.patient');

    section.querySelector('.replay-button').addEventListener('click', speakGuide);
    new ResizeObserver(layoutTools).observe(room);
    dragging = enableDragging(room, {
      selector: '.tool',
      onPickUp: playPickUp,
      onDrop: dropTool,
    });
  },
  enter: startExam,
  leave() {
    dragging.cancel();
    layoutTools();
  },
};

const toolHtml = (name) => `
  <div class="tool" data-name="${name}" aria-label="${TOOLS[name].name}">
    <svg viewBox="0 0 100 100">${TOOLS[name].picture}</svg>
  </div>`;

// ---- 診察のながれ ----

function startExam() {
  patient = pickDifferent(ROUND_FACE_ANIMALS, patient);
  illness = pickDifferent(ILLNESSES, illness);
  steps = [
    { tool: 'stethoscope', guide: 'もしもし しようね' },
    { tool: 'thermometer', guide: 'おねつを はかろう' },
    { tool: illness.cure, guide: illness.cureGuide },
  ];
  stepIndex = 0;
  isBusy = true; // あいさつが終わるまで待つ

  patientElement.innerHTML = patientHtml();
  effectElement = patientElement.querySelector('.tool-effect');
  guideText.textContent = `${patient.name}さん どうしたの？`;
  highlightTool(null);
  later(() => speak(`${patient.name}さん、 どうしましたか？`), 300);
  later(() => speak(illness.complaint), 2600);
  later(showStep, 5000);
}

const patientHtml = () => `
  <svg viewBox="0 0 200 270">
    <path d="M34 270 Q30 176 100 176 Q170 176 166 270" fill="#a9d8f5" stroke="#6fb3dc" stroke-width="3"/>
    <path d="M100 180 V270" stroke="#6fb3dc" stroke-width="3"/>
    <circle cx="100" cy="246" r="4" fill="#fff"/>
    ${patient.face}
    <g class="symptom">${tears}${illness.symptom}</g>
    <g class="cured"></g>
    <g class="tool-effect"></g>
  </svg>
  <div class="complaint">${illness.complaint}</div>`;

function showStep() {
  isBusy = false;
  guideText.textContent = currentStep().guide;
  highlightTool(currentStep().tool);
  speakGuide();
}

const speakGuide = () =>
  speak(
    isBusy
      ? illness.complaint
      : `${currentStep().guide}。 ${TOOLS[currentStep().tool].name}は どれかな？`,
  );

/** 次に使う道具をゆらして、小さい子にもわかるようにする */
function highlightTool(name) {
  for (const tool of room.querySelectorAll('.tool')) {
    tool.classList.toggle('next-tool', tool.dataset.name === name);
  }
}

// ---- 道具を使う ----

/** どうぶつまで動かしても、さわるだけでも、使える */
function dropTool(tool, event, isTap) {
  returnTool(tool);
  if (isBusy) return;
  if (!isTap && !isOverPatient(event)) {
    playMiss();
    return;
  }

  const { name } = tool.dataset;
  if (name !== currentStep().tool) {
    playMiss();
    later(
      () => speak(`それは ${TOOLS[name].name}。 ${TOOLS[currentStep().tool].name}は どれかな？`),
      200,
    );
    return;
  }
  useTool(name);
}

/** 横長の画面では道具を1列に、それ以外では2列にならべる */
function layoutTools() {
  room.classList.toggle('wide', isWide());
  room.querySelectorAll('.tool').forEach(returnTool);
}

const isWide = () => room.clientWidth > room.clientHeight;

/** 道具の置き場所。範囲の幅・高さに対する割合（0〜1）で表す */
function toolPlace(index) {
  if (isWide()) return { x: (index + 0.5) / TOOL_NAMES.length, y: 0.865 };
  return { x: [0.18, 0.5, 0.82][index % 3], y: index < 3 ? 0.73 : 0.9 };
}

function returnTool(tool) {
  const { x, y } = toolPlace(TOOL_NAMES.indexOf(tool.dataset.name));
  tool.classList.remove('drag');
  tool.style.left = `${x * 100}%`;
  tool.style.top = `${y * 100}%`;
}

function isOverPatient({ clientX, clientY }) {
  const rect = patientElement.getBoundingClientRect();
  return clientX > rect.left && clientX < rect.right && clientY > rect.top && clientY < rect.bottom;
}

function useTool(name) {
  isBusy = true;
  highlightTool(null);
  const tool = TOOLS[name];
  const isCure = stepIndex === steps.length - 1;
  tool.use();

  if (name === 'stethoscope') {
    showEffect('translate(62 176) scale(.76)', tool.picture, 'heartbeat');
    later(() => speak('どっくん、 どっくん'), 200);
  } else if (name === 'thermometer') {
    showEffect('translate(140 120) scale(.6)', tool.picture);
    later(showTemperature, 1100);
  } else if (name === 'medicine') {
    showEffect('translate(72 130) scale(.56)', tool.picture, 'heartbeat');
  } else if (name === 'syringe') {
    showEffect('translate(140 170) scale(.6)', tool.picture);
  }

  later(
    () => {
      effectElement.innerHTML = '';
      if (isCure) finishExam();
      else {
        stepIndex++;
        showStep();
      }
    },
    (tool.seconds + (name === 'thermometer' ? 1.8 : 0.4)) * 1000,
  );
}

function showEffect(transform, picture, className = '') {
  effectElement.innerHTML = `<g transform="${transform}"><g class="${className}">${picture}</g></g>`;
}

function showTemperature() {
  effectElement.innerHTML += `
    <g transform="translate(138 196)">
      <rect x="-38" y="-22" width="92" height="44" rx="14" fill="#fff" stroke="#2f78b7" stroke-width="4"/>
      <text x="8" y="10" text-anchor="middle" font-size="27" font-weight="800" fill="#2f78b7">${illness.temperature}</text>
    </g>`;
  speak(`${illness.temperature}ど です`);
}

// ---- なおった！ ----

function finishExam() {
  if (illness.cure === 'syringe') noise({ duration: 0.3, volume: 0.3, cutoff: 3000 }); // ばいきんが消える
  patientElement.querySelector('.symptom').innerHTML = '';
  patientElement.querySelector('.cured').innerHTML = illness.cured;
  patientElement.querySelector('.complaint').textContent = 'ありがとう！';
  guideText.textContent = 'げんきに なったよ！';
  restartAnimation(patientElement, 'bounce');
  popConfettiAt(patientElement, 30);
  playSuccess();

  later(() => patient.playSound(), 500);
  later(() => speak(`なおったよ！ せんせい、 ありがとう！`), 800);
  later(giveSticker, 3600);
  later(startExam, 6200);
}
