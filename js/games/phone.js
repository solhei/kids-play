// おでんわ：どうぶつに でんわを かけると「もしもし」と でて、おはなし してくれる
import { ANIMALS, animalSvg, findAnimal } from '../assets/animals.js';
import { playTap, speak, tone } from '../core/audio.js';
import { restartAnimation } from '../core/dom.js';
import { pick, pickDifferent, shuffle } from '../core/random.js';
import { later } from '../core/timers.js';

const CONTACT_COUNT = 6;
const RING_COUNT = 2;
const RING_MILLISECONDS = 1400; // 1回の「プルルル」と、そのあとの間

const TOPICS = [
  'いま、 おさんぽ してるよ',
  'きょうは いい おてんきだね',
  'ごはん たべた？ いま たべてるよ',
  'こんど いっしょに あそぼうね',
  'いま、 おふろに はいってたよ',
  'げんき？ こっちは げんきだよ',
  'だいすきだよ！',
  'おうたを うたってたよ。 ららら',
];

const HANG_UP_ICON = `
  <svg viewBox="0 0 100 100">
    <path d="M14 56 Q50 24 86 56 L80 70 Q78 74 74 72 L62 66 Q58 64 59 60 L60 52 Q50 48 40 52 L41 60 Q42 64 38 66 L26 72 Q22 74 20 70Z" fill="#fff"/>
  </svg>`;

const PHONE_ICON = `
  <path d="M30 18 Q22 18 20 28 Q18 60 50 84 Q70 98 82 92 Q90 88 88 80 L84 70 Q82 64 76 66 L66 70 Q60 72 54 66 Q42 56 36 44 Q32 38 36 34 L44 26 Q48 22 44 16 L38 10 Q34 6 30 10Z" fill="#fff"/>`;

let screen;
let contactsView;
let callView;
let callFace;
let callStatus;
let callName;

let state = 'contacts'; // contacts → ringing → talking → ending
let callId = 0; // きったあとに、前の でんわの「プルルル」や「もしもし」が鳴らないようにする
let caller = null;
let topic = null;
let seconds = 0;

export const phone = {
  id: 'denwa',
  title: 'おでんわ',
  color: '#12a9b4',
  icon: `
    <svg viewBox="0 0 200 160">
      <rect x="54" y="6" width="92" height="150" rx="16" fill="#2b3442"/>
      <rect x="62" y="20" width="76" height="118" rx="6" fill="#dff7f8"/>
      <g transform="translate(70 34) scale(.3)">${findAnimal('dog').face}</g>
      <g transform="translate(14 14) scale(.36)">${PHONE_ICON}</g>
      <path d="M156 30 Q170 44 156 58 M166 22 Q186 44 166 66" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    </svg>`,
  padded: true,

  mount(section) {
    section.innerHTML = `
      <div class="phone">
        <div class="phone-screen">
          <div class="contacts-view">
            <div class="contacts-title"><svg viewBox="0 0 100 100">${PHONE_ICON}</svg>だれに かける？</div>
            <div class="contacts"></div>
          </div>
          <div class="call-view" hidden>
            <div class="call-status"></div>
            <button class="call-face"></button>
            <div class="call-name"></div>
            <button class="hang-up" aria-label="でんわを きる">${HANG_UP_ICON}</button>
          </div>
        </div>
      </div>`;
    screen = section.querySelector('.phone-screen');
    contactsView = section.querySelector('.contacts-view');
    callView = section.querySelector('.call-view');
    callFace = section.querySelector('.call-face');
    callStatus = section.querySelector('.call-status');
    callName = section.querySelector('.call-name');

    section.querySelector('.contacts').addEventListener('click', (event) => {
      const contact = event.target.closest('.contact');
      if (contact) call(findAnimal(contact.dataset.id));
    });
    callFace.addEventListener('click', talkAgain);
    section.querySelector('.hang-up').addEventListener('click', hangUp);
  },
  enter: showContacts,
};

// ---- れんらくさき ----

function showContacts() {
  state = 'contacts';
  contactsView.hidden = false;
  callView.hidden = true;
  screen.querySelector('.contacts').innerHTML = shuffle(ANIMALS)
    .slice(0, CONTACT_COUNT)
    .map(
      (animal) => `
        <button class="contact" data-id="${animal.id}">
          ${animalSvg(animal)}<span>${animal.name}</span>
        </button>`,
    )
    .join('');
}

// ---- でんわを かける ----

function call(animal) {
  if (state !== 'contacts') return;
  state = 'ringing';
  caller = animal;
  const id = ++callId;
  playTap();
  contactsView.hidden = true;
  callView.hidden = false;
  callView.classList.add('ringing');
  callFace.innerHTML = animalSvg(animal);
  callName.textContent = `${animal.name}さん`;
  callStatus.textContent = 'プルルル…';

  for (let ring = 0; ring < RING_COUNT; ring++) {
    later(() => id === callId && playRing(), ring * RING_MILLISECONDS);
  }
  later(() => id === callId && answer(), RING_COUNT * RING_MILLISECONDS);
}

/** プルルル（2つの高さの音を細かく交互に鳴らす） */
function playRing() {
  for (let i = 0; i < 16; i++) {
    tone(i % 2 ? 1000 : 1250, { duration: 0.05, type: 'square', volume: 0.06, delay: i * 0.05 });
  }
}

function answer() {
  state = 'talking';
  callView.classList.remove('ringing');
  restartAnimation(callFace, 'bounce');
  seconds = 0;
  const id = callId;
  showTime(id);
  caller.playSound();
  later(() => id === callId && speak(`もしもし、 ${caller.name}だよ。 ${caller.cry}！`), 700);
  topic = pick(TOPICS);
  later(() => id === callId && speak(topic), 3600);
}

/** 話している時間を、本物の電話のように 0:05 の形で出す */
function showTime(id) {
  if (id !== callId) return;
  const minutes = Math.floor(seconds / 60);
  callStatus.textContent = `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
  seconds++;
  later(() => showTime(id), 1000);
}

/** おはなし中に顔を さわると、また おはなし してくれる */
function talkAgain() {
  if (state !== 'talking') return;
  const id = callId;
  restartAnimation(callFace, 'bounce');
  caller.playSound();
  topic = pickDifferent(TOPICS, topic);
  later(() => id === callId && speak(topic), 500);
}

function hangUp() {
  if (state !== 'ringing' && state !== 'talking') return;
  const wasTalking = state === 'talking';
  state = 'ending';
  callId++; // 鳴っている途中でも、これで出なくなる
  callView.classList.remove('ringing');
  callStatus.textContent = 'ばいばい';
  tone(480, { duration: 0.25, volume: 0.15 });
  tone(480, { duration: 0.25, volume: 0.15, delay: 0.4 });
  if (wasTalking) speak('ばいばい！ またね');
  later(showContacts, 1500);
}
