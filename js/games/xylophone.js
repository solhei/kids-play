// もっきん：タップやスライドで鳴らす。3曲の自動演奏つき
import { tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';

const BARS = [
  { name: 'ド', frequency: 523.25, color: '#ff4d4d' },
  { name: 'レ', frequency: 587.33, color: '#ff9a1f' },
  { name: 'ミ', frequency: 659.25, color: '#ffd21f' },
  { name: 'ファ', frequency: 698.46, color: '#7ed321' },
  { name: 'ソ', frequency: 783.99, color: '#22b66a' },
  { name: 'ラ', frequency: 880, color: '#2fb4ff' },
  { name: 'シ', frequency: 987.77, color: '#3d6cff' },
  { name: 'ド', frequency: 1046.5, color: '#a056ff' },
];

// 楽譜は BARS の番号（0 がいちばん低いド）。_ はお休み
const _ = -1;
const SONGS = [
  {
    title: 'きらきらぼし',
    beat: 420, // 1音の長さ（ミリ秒）
    // prettier-ignore
    notes: [
      0, 0, 4, 4, 5, 5, 4, _, 3, 3, 2, 2, 1, 1, 0, _,
      4, 4, 3, 3, 2, 2, 1, _, 4, 4, 3, 3, 2, 2, 1, _,
      0, 0, 4, 4, 5, 5, 4, _, 3, 3, 2, 2, 1, 1, 0,
    ],
  },
  {
    title: 'かえるのうた',
    beat: 360,
    // prettier-ignore
    notes: [
      0, 1, 2, 3, 2, 1, 0, _, 2, 3, 4, 5, 4, 3, 2, _,
      0, _, 0, _, 0, _, 0, _, 0, 0, 1, 1, 2, 2, 3, 3, 2, 1, 0,
    ],
  },
  {
    title: 'メリーさんのひつじ',
    beat: 380,
    // prettier-ignore
    notes: [
      2, 1, 0, 1, 2, 2, 2, _, 1, 1, 1, _, 2, 4, 4, _,
      2, 1, 0, 1, 2, 2, 2, 2, 1, 1, 2, 1, 0,
    ],
  },
];

let barElements;
let songButtons;
let songTimers = [];
const lastBarByPointer = new Map(); // 指ごとに、最後に鳴らした板

export const xylophone = {
  id: 'xylo',
  title: 'もっきん',
  color: 'var(--orange)',
  icon: `
    <svg viewBox="0 0 200 160">
      ${BARS.map(
        ({ color }, i) => `
      <rect x="${14 + i * 22}" y="${20 + i * 6}" width="18" height="${120 - i * 12}" rx="6" fill="${color}" stroke="#fff" stroke-width="3"/>`,
      ).join('')}
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="bars">${BARS.map(barHtml).join('')}</div>
      <div class="songs">
        ${SONGS.map(({ title }) => `<button class="song">♪ ${title}</button>`).join('')}
      </div>`;
    barElements = [...section.querySelectorAll('.bar')];
    songButtons = [...section.querySelectorAll('.song')];

    enablePlaying(section);
    songButtons.forEach((button, index) => {
      button.addEventListener('click', () => toggleSong(button, SONGS[index]));
    });
  },
  leave() {
    stopSong();
    lastBarByPointer.clear();
  },
};

const barHtml = ({ name, color }, index) => `
  <div class="bar" style="background: ${color}; height: ${96 - index * 5}%"><i></i>${name}<i></i></div>`;

function strike(index) {
  const { frequency } = BARS[index];
  tone(frequency, { duration: 1.3, volume: 0.3 });
  tone(frequency * 4, { duration: 0.15, volume: 0.05 }); // たたいた瞬間の高い音
  restartAnimation(barElements[index], 'hit');
}

/** 指をすべらせても、板が変わるたびに鳴るようにする */
function enablePlaying(section) {
  const barIndexAt = ({ clientX, clientY }) =>
    barElements.indexOf(document.elementFromPoint(clientX, clientY)?.closest('.bar'));

  const strikeUnder = (event) => {
    const index = barIndexAt(event);
    if (index === lastBarByPointer.get(event.pointerId)) return;
    lastBarByPointer.set(event.pointerId, index);
    if (index >= 0) strike(index);
  };

  section.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('.song')) strikeUnder(event);
  });
  section.addEventListener('pointermove', (event) => {
    if (lastBarByPointer.has(event.pointerId)) strikeUnder(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    section.addEventListener(type, (event) => lastBarByPointer.delete(event.pointerId));
  }
}

// ---- 自動演奏 ----

function toggleSong(button, { notes, beat }) {
  const wasPlaying = button.classList.contains('on');
  stopSong();
  if (wasPlaying) return;

  button.classList.add('on');
  notes.forEach((note, index) => {
    if (note !== _) songTimers.push(setTimeout(() => strike(note), index * beat));
  });
  songTimers.push(setTimeout(stopSong, (notes.length - 1) * beat + 600));
}

function stopSong() {
  songTimers.forEach(clearTimeout);
  songTimers = [];
  for (const button of songButtons) button.classList.remove('on');
}
