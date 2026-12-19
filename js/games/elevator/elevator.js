// エレベーター：階のボタンを押して、どうぶつを行きたい階へはこぶ。10ぴきでシール
// 「むずかしい」は 12かいだてで、どうぶつは かいの すうじ ではなく 行きたい おみせの え を だす。
// どの かいの おみせか、ビルを みて さがして はこぶ（どうぶつも たくさん くる）
//
//   elevator.js    画面と操作、どうぶつの動き
//   car.js         エレベーター本体（上下の動きとドア）
//   floors.js      各階の色・名前・部屋の絵
//   passengers.js  どうぶつの絵
import { scoreStars } from '../../assets/shapes.js';
import { createAnimationLoop } from '../../core/animation-loop.js';
import { playSuccess, speak, tone } from '../../core/audio.js';
import { popConfetti } from '../../core/effects.js';
import { pick, pickDifferent, randomBetween, randomIndex } from '../../core/random.js';
import { giveSticker } from '../../core/stickers.js';
import { load, save } from '../../core/storage.js';
import { later } from '../../core/timers.js';
import { createCar } from './car.js';
import { FLOORS } from './floors.js';
import { PASSENGER_COUNT, passengerSvg } from './passengers.js';

const STORAGE_KEY = 'dobutsu-ev';
const FLOOR_OPTIONS = [3, 5, 8, 12]; // 何階建てか
const DEFAULT_FLOOR_COUNT = 5;
const MAX_ACTIVE = { 3: 2, 5: 3, 8: 4, 12: 5 }; // 同時に待つ・乗る どうぶつの数
const HARD_FLOOR_COUNT = 12; // むずかしい の 何階建てか
const HARD_MAX_ACTIVE = 6;
const HARD_ARRIVAL_INTERVAL = 1; // むずかしい の、次のどうぶつが来るまで（秒）
const CAR_CAPACITY = 3;
const DELIVERIES_PER_STICKER = 10;

// 秒
const ARRIVAL_INTERVAL = 1.6; // 次のどうぶつが来るまで
const JOY_TIME = 1.8; // 着いた階でよろこぶ時間
const SHAKE_TIME = 0.5; // 「この階じゃない」と首をふる時間
const HINT_DELAY = 5; // さわらないとき、次のボタンをゆらすまで
const HARD_HINT_DELAY = 12; // むずかしい は じぶんで さがす じかんを ながく とる

const WIDE_SCREEN = 680; // これより広いと、ボタンを右側に置く（elevator.css と同じ値）
const DO_RE_MI = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659, 698, 784]; // 1階から じゅんに

/** どうぶつの状態。上から順に進む */
const State = {
  ARRIVING: 'arriving', // 歩いてくる
  WAITING: 'waiting', // エレベーターを待つ
  BOARDING: 'boarding', // 乗りこむ
  RIDING: 'riding', // 乗っている
  GETTING_OFF: 'getting-off', // 降りて部屋へ歩く
  HAPPY: 'happy', // よろこぶ
  LEAVING: 'leaving', // 帰っていく
  GONE: 'gone',
};

let el = {}; // 画面の部品
let layout = {}; // 画面の大きさから決まる寸法
let floorCount = DEFAULT_FLOOR_COUNT;
let isHard = false; // 行き先を おみせの え で だす
let car;
let passengers = [];
let delivered = 0;
let secondsSinceArrival = 0;
let idleSeconds = 0;
let lastKind = -1;

const loop = createAnimationLoop((_time, seconds) => update(seconds));

export const elevator = {
  id: 'ev',
  title: 'エレベーター',
  color: '#1e93d6',
  icon: `
    <svg viewBox="0 0 200 160">
      <rect x="34" y="8" width="104" height="146" rx="12" fill="#fff"/>
      <rect x="44" y="20" width="84" height="134" fill="#ffdf8e"/>
      <g fill="#b5733b">
        <circle cx="66" cy="72" r="12"/>
        <circle cx="106" cy="72" r="12"/>
        <ellipse cx="86" cy="134" rx="27" ry="24"/>
        <circle cx="86" cy="92" r="30"/>
      </g>
      <ellipse cx="86" cy="102" rx="12" ry="9" fill="#f3d3a4"/>
      <g fill="#2b1d0e">
        <circle cx="75" cy="88" r="4.5"/>
        <circle cx="97" cy="88" r="4.5"/>
        <ellipse cx="86" cy="98" rx="5" ry="3.5"/>
      </g>
      <path d="M44 20h14v134H44zM114 20h14v134h-14z" fill="#b9c6d1"/>
      <circle cx="170" cy="58" r="20" fill="#ffd21f" stroke="#fff" stroke-width="5"/>
      <path d="M170 46l11 18h-22z" fill="#3a2410"/>
      <circle cx="170" cy="108" r="20" fill="#fff"/>
      <path d="M170 120l11-18h-22z" fill="#3a2410"/>
    </svg>`,

  mount(section) {
    section.innerHTML = screenHtml();
    const find = (selector) => section.querySelector(selector);
    el = {
      stars: find('.ev-stars'),
      modes: find('.ev-modes'),
      machine: find('.ev-machine'),
      building: find('.ev-building'),
      display: find('.ev-display'),
      displayNumber: find('.ev-display span'),
      buttons: find('.ev-buttons'),
      message: find('.ev-message'),
    };

    const saved = load(STORAGE_KEY, {});
    if (FLOOR_OPTIONS.includes(saved.N)) floorCount = saved.N;
    isHard = saved.hard === true;
    if (isHard) floorCount = HARD_FLOOR_COUNT;

    el.modes.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      isHard = button.dataset.floors === 'hard';
      floorCount = isHard ? HARD_FLOOR_COUNT : Number(button.dataset.floors);
      save(STORAGE_KEY, { N: floorCount, hard: isHard });
      startGame();
    });
    onPress(el.buttons, 'button', (button) => pressFloor(Number(button.dataset.floor)));
    onPress(find('.ev-door-buttons'), 'button', (button) => pressDoor(button.dataset.door));
    document.addEventListener('keydown', (event) => {
      const floor = Number(event.key) - 1;
      const isPlaying = !section.hidden && !event.repeat;
      if (isPlaying && floor >= 0 && floor < floorCount) pressFloor(floor);
    });

    const resizeObserver = new ResizeObserver(updateLayout);
    resizeObserver.observe(el.building);
    resizeObserver.observe(el.buttons);
  },
  enter() {
    startGame();
    loop.start();
  },
  leave() {
    loop.stop();
  },
};

// ---- 画面を作る ----

const screenHtml = () => `
  <header class="ev-header">
    <div class="ev-modes" role="group" aria-label="なんかいだて">
      ${FLOOR_OPTIONS.map((count) => `<button data-floors="${count}" aria-label="${count}かいだて">${count}</button>`).join('')}
      <button data-floors="hard" aria-label="むずかしい">★★★</button>
    </div>
    <div class="ev-stars"></div>
  </header>
  <div class="ev-main">
    <div class="ev-world">
      <svg class="ev-landscape" viewBox="0 0 400 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <g fill="var(--cloud)">
          <path d="M10 90q4-22 26-18 12-20 32-6 24-2 20 24z"/>
          <path d="M300 150q4-18 22-14 12-18 30-4 24-2 20 18z"/>
        </g>
        <path d="M0 330q90-70 190-20t210-30v120H0z" fill="var(--hill)"/>
      </svg>
      <div class="ev-house">
        <div class="ev-machine"><i></i></div>
        <div class="ev-roof"></div>
        <div class="ev-building"></div>
      </div>
    </div>
    <div class="ev-panel">
      <div class="ev-door-buttons">
        <button data-door="open">ひらく</button>
        <div class="ev-display">
          <svg viewBox="0 0 20 20"><path d="M10 2l9 15H1z" fill="currentColor"/></svg>
          <span>1</span>
        </div>
        <button data-door="close">しまる</button>
      </div>
      <div class="ev-buttons"></div>
    </div>
    <div class="ev-message">${DELIVERIES_PER_STICKER}ぴき とどけたよ！</div>
  </div>`;

const floorHtml = ({ scene, color, textColor, wallColor }, index) => `
  <div class="ev-floor" style="--floor: ${index}; background: ${wallColor}">
    <b style="background: ${color}; color: ${textColor}">${index + 1}</b>
    <svg viewBox="0 0 100 80" aria-hidden="true">${scene}</svg>
  </div>`;

const floorButtonHtml = ({ color, textColor, reading, name }, index) => `
  <button data-floor="${index}" aria-label="${reading} ${name}"
    style="--color: ${color}; --text-color: ${textColor}">${index + 1}</button>`;

/** 小さい子は押した指がすべりやすいので、ふれた瞬間に反応させる（キーボードは click で受ける） */
function onPress(container, selector, action) {
  const handle = (event) => {
    const button = event.target.closest(selector);
    if (button) action(button);
  };
  container.addEventListener('pointerdown', (event) => {
    if (event.button === 0) handle(event);
  });
  container.addEventListener('click', (event) => {
    const isKeyboard = event.detail === 0;
    if (isKeyboard) handle(event);
  });
}

function startGame() {
  const floors = FLOORS.slice(0, floorCount);
  el.building.style.setProperty('--floor-count', floorCount);
  el.building.innerHTML = `
    ${floors.map(floorHtml).join('')}
    <div class="ev-shaft"></div>
    <div class="ev-rope"></div>
    <div class="ev-car ev-car-back"></div>
    <div class="ev-car ev-car-front"><i></i><i></i></div>`;
  el.buttons.innerHTML = floors.map(floorButtonHtml).join('');
  for (const button of el.modes.querySelectorAll('button')) {
    const isThisMode = button.dataset.floors === 'hard' ? isHard : !isHard && Number(button.dataset.floors) === floorCount;
    button.setAttribute('aria-pressed', isThisMode);
  }
  el.building.classList.toggle('hard', isHard);
  el.message.classList.remove('on');

  passengers = [];
  secondsSinceArrival = 0;
  idleSeconds = 0;
  car = createCar({ canClose: () => !passengers.some(isInDoorway), onArrive: arriveAt });
  setDelivered(0);
  updateLayout();
  addPassenger(0); // 1ぴきめは、すぐ乗れるように1階に出す
  addPassenger();
}

function setDelivered(count) {
  delivered = count;
  el.stars.innerHTML = scoreStars(delivered, DELIVERIES_PER_STICKER);
}

/** 画面の大きさに合わせて寸法を決める */
function updateLayout() {
  const { clientWidth: width, clientHeight: height } = el.building;
  if (!width || !height) return;

  const floorHeight = height / floorCount;
  const shaftWidth = Math.min(150, width * 0.29);
  const passengerHeight = Math.min(floorHeight * 0.78, shaftWidth * 0.82);
  const passengerWidth = (passengerHeight * 60) / 76;
  layout = {
    width,
    floorHeight,
    shaftWidth,
    passengerWidth,
    passengerHeight,
    carInnerWidth: shaftWidth - 14,
    waitingX: shaftWidth + Math.min(38, floorHeight * 0.36 + 8),
    roomX: Math.max(shaftWidth + passengerWidth * 0.8, width * 0.6 - passengerWidth * 0.6),
  };

  const sizes = {
    '--shaft-width': shaftWidth,
    '--floor-height': floorHeight,
    '--scene-width': Math.min(width * 0.36, floorHeight * 1.075),
    '--plate-size': Math.min(30, floorHeight * 0.36),
    '--passenger-width': passengerWidth,
    '--passenger-height': passengerHeight,
    '--bubble-size': Math.max(24, passengerHeight * 0.46),
  };
  for (const [name, value] of Object.entries(sizes)) {
    el.building.style.setProperty(name, `${value}px`);
  }
  el.machine.style.width = `${shaftWidth}px`;
  el.buttons.style.setProperty('--button-size', `${floorButtonSize()}px`);

  for (const passenger of passengers) {
    if (passenger.state === State.WAITING) passenger.x = layout.waitingX;
    if (passenger.state === State.RIDING) passenger.x = seatX(passenger.seat);
  }
}

function floorButtonSize() {
  const panelWidth = el.buttons.clientWidth;
  if (innerWidth >= WIDE_SCREEN) {
    const perRow = floorCount === 3 ? 1 : floorCount <= 8 ? 2 : 3;
    const rows = Math.ceil(floorCount / perRow);
    const widthLimit = (panelWidth - 8 * (perRow - 1) - 20) / perRow;
    const heightLimit = (innerHeight - 330) / rows;
    return Math.floor(Math.min(86, widthLimit, heightLimit));
  }
  const perRow = floorCount <= 5 ? floorCount : Math.ceil(floorCount / 2); // 8階なら 4こずつ、12階なら 6こずつ 2れつ
  const maxSize = floorCount === 3 ? 88 : 72;
  return Math.floor(Math.min(maxSize, (panelWidth - 8 * (perRow - 1)) / perRow));
}

/** かごの中の立つ場所。まんなか・左・右の順に使う */
const seatX = (seat) =>
  7 + (layout.carInnerWidth - layout.passengerWidth) * [0.5, 0.08, 0.92][seat];

// ---- ボタン ----

function pressFloor(floor) {
  tone(DO_RE_MI[floor], { duration: 0.35, type: 'triangle' });
  idleSeconds = 0;
  car.call(floor);
}

function pressDoor(action) {
  if (action === 'open') {
    tone(660, { duration: 0.12, volume: 0.15 });
    car.openDoor();
  } else {
    tone(520, { duration: 0.12, volume: 0.15 });
    car.closeDoor();
  }
}

// ---- どうぶつ ----

/** どうぶつを1ぴき呼ぶ。floor を決めなければ、だれも待っていない階に出す */
function addPassenger(floor = pickArrivalFloor()) {
  if (floor === undefined) return;

  const destination = pickDifferent([...Array(floorCount).keys()], floor);
  const kind = pickKind();
  const { color } = FLOORS[destination];

  const element = document.createElement('div');
  element.className = 'ev-passenger';
  // むずかしい は すうじも いろも かくして、おみせの え だけ だす
  const wish = isHard
    ? `<span class="ev-bubble shop-wish"><svg viewBox="0 0 100 80">${FLOORS[destination].scene}</svg></span>`
    : `<span class="ev-bubble" style="border-color: ${color}">${destination + 1}</span>`;
  element.innerHTML = `${passengerSvg(kind, destination, { showFloor: !isHard })}${wish}`;
  el.building.append(element);

  passengers.push({
    kind,
    floor, // 今いる階
    destination,
    element,
    picture: element.querySelector('svg'),
    state: State.ARRIVING,
    x: layout.width + 10,
    seat: 0,
    walkSeconds: 0,
    happySeconds: 0,
    shakeSeconds: 0,
  });
}

function pickArrivalFloor() {
  const isOccupied = (floor) =>
    floor === car.currentFloor ||
    passengers.some(
      (p) => p.floor === floor && (p.state === State.ARRIVING || p.state === State.WAITING),
    );
  return pick([...Array(floorCount).keys()].filter((floor) => !isOccupied(floor)));
}

/** 画面にいない種類を選ぶ */
function pickKind() {
  const used = [lastKind, ...passengers.map((passenger) => passenger.kind)];
  const unused = [...Array(PASSENGER_COUNT).keys()].filter((kind) => !used.includes(kind));
  lastKind = pick(unused) ?? randomIndex(PASSENGER_COUNT);
  return lastKind;
}

/** 出入り口を通っている間は、ドアを閉めない */
const isInDoorway = ({ state, x }) =>
  state === State.BOARDING || (state === State.GETTING_OFF && x < layout.shaftWidth);

/** ドアが開いている階で、降りる・乗る */
function exchangePassengers() {
  const floor = car.currentFloor;

  for (const passenger of passengers) {
    if (passenger.state === State.RIDING && passenger.destination === floor) {
      passenger.state = State.GETTING_OFF;
      passenger.floor = floor;
      car.holdDoor();
    }
  }

  for (const passenger of passengers) {
    if (passenger.state !== State.WAITING || passenger.floor !== floor) continue;
    const takenSeats = passengers
      .filter(({ state }) => state === State.RIDING || state === State.BOARDING)
      .map(({ seat }) => seat);
    if (takenSeats.length >= CAR_CAPACITY) continue;

    passenger.seat = [0, 1, 2].find((seat) => !takenSeats.includes(seat));
    passenger.state = State.BOARDING;
    car.holdDoor();
    tone(587, { duration: 0.12, volume: 0.12 });
    tone(740, { duration: 0.15, volume: 0.12, delay: 0.1 });
  }
}

/** 歩いている状態ごとの、行き先と、着いたあとの状態 */
function walkPlan({ state, seat }) {
  switch (state) {
    case State.ARRIVING:
      return { goalX: layout.waitingX, next: State.WAITING };
    case State.BOARDING:
      return { goalX: seatX(seat), next: State.RIDING };
    case State.GETTING_OFF:
      return { goalX: layout.roomX, next: State.HAPPY };
    case State.LEAVING:
      return { goalX: layout.width + 12, next: State.GONE };
    default:
      return null;
  }
}

function movePassenger(passenger, seconds) {
  const plan = walkPlan(passenger);
  if (plan) {
    const step = Math.max(70, layout.width * 0.28) * seconds;
    const distance = plan.goalX - passenger.x;
    passenger.walkSeconds += seconds;
    if (Math.abs(distance) > step) {
      passenger.x += Math.sign(distance) * step;
    } else {
      passenger.x = plan.goalX;
      passenger.state = plan.next;
      if (passenger.state === State.HAPPY) deliver();
    }
  } else if (passenger.state === State.HAPPY) {
    passenger.happySeconds += seconds;
    if (passenger.happySeconds > JOY_TIME) passenger.state = State.LEAVING;
  }
  passenger.shakeSeconds = Math.max(0, passenger.shakeSeconds - seconds);
}

function deliver() {
  setDelivered(delivered + 1);
  [659, 784, 1047].forEach((frequency, index) =>
    tone(frequency, { duration: 0.25, type: 'triangle', volume: 0.2, delay: index * 0.09 }),
  );
  if (delivered === DELIVERIES_PER_STICKER) later(celebrate, 500);
}

function celebrate() {
  el.message.classList.add('on');
  playSuccess();
  speak('やったね！ じゅっぴき、とどけたよ！');
  for (let i = 0; i < 6; i++) {
    later(() => {
      const x = randomBetween(40, innerWidth - 40);
      const y = randomBetween(80, innerHeight * 0.6);
      popConfetti(x, y, 24);
    }, i * 250);
  }
  later(() => {
    el.message.classList.remove('on');
    setDelivered(Math.max(0, delivered - DELIVERIES_PER_STICKER));
    giveSticker();
  }, 3500);
}

// ---- 毎フレームの処理 ----

function update(seconds) {
  car.update(seconds);
  if (car.isDoorOpen) exchangePassengers();

  for (const passenger of passengers) movePassenger(passenger, seconds);
  for (const { state, element } of passengers) if (state === State.GONE) element.remove();
  passengers = passengers.filter(({ state }) => state !== State.GONE);

  callNextPassenger(seconds);
  draw();
  updateHint(seconds);
}

function arriveAt(floor) {
  tone(880, { duration: 0.5, volume: 0.22 }); // ピンポーン
  tone(698, { duration: 0.7, volume: 0.22, delay: 0.28 });
  speak(`${FLOORS[floor].reading}、 ${FLOORS[floor].name}です`);

  for (const passenger of passengers) {
    const isWrongFloor = passenger.state === State.RIDING && passenger.destination !== floor;
    if (isWrongFloor) passenger.shakeSeconds = SHAKE_TIME;
  }
}

function callNextPassenger(seconds) {
  const activeStates = [State.ARRIVING, State.WAITING, State.BOARDING, State.RIDING];
  const activeCount = passengers.filter(({ state }) => activeStates.includes(state)).length;
  if (activeCount >= (isHard ? HARD_MAX_ACTIVE : MAX_ACTIVE[floorCount])) return;

  secondsSinceArrival += seconds;
  if (secondsSinceArrival > (isHard ? HARD_ARRIVAL_INTERVAL : ARRIVAL_INTERVAL)) {
    secondsSinceArrival = 0;
    addPassenger();
  }
}

/** しばらくさわらないと、次に押すとよいボタンをゆらす */
function updateHint(seconds) {
  idleSeconds = car.isResting ? idleSeconds + seconds : 0;
  let hintFloor = -1;
  if (idleSeconds > (isHard ? HARD_HINT_DELAY : HINT_DELAY)) {
    const riding = passengers.find(({ state }) => state === State.RIDING);
    const waiting = passengers.find(({ state }) => state === State.WAITING);
    hintFloor = riding?.destination ?? waiting?.floor ?? -1;
  }
  [...el.buttons.children].forEach((button, floor) => {
    button.classList.toggle('hint', floor === hintFloor);
    button.classList.toggle('lit', car.isCalled(floor));
  });
}

function draw() {
  const { building, machine, display, displayNumber } = el;
  building.style.setProperty('--car-floor', car.position);
  building.style.setProperty('--door-open', car.doorOpening);
  machine.firstElementChild.style.transform = `rotate(${car.position * 360}deg)`;

  display.classList.toggle('up', car.direction > 0);
  display.classList.toggle('down', car.direction < 0);
  displayNumber.textContent = car.currentFloor + 1;

  for (const passenger of passengers) drawPassenger(passenger);
}

function drawPassenger(passenger) {
  const { element, picture, state, x, floor, walkSeconds, happySeconds, shakeSeconds } = passenger;
  const { floorHeight, passengerHeight } = layout;

  const hop =
    state === State.HAPPY ? Math.abs(Math.sin(happySeconds * 7)) * passengerHeight * 0.2 : 0;
  const height = (state === State.RIDING ? car.position : floor) * floorHeight + hop;
  element.style.transform = `translate(${x}px, ${-height}px)`;

  let tilt = 0;
  if (walkPlan(passenger)) tilt = Math.sin(walkSeconds * 14) * 6;
  else if (shakeSeconds > 0) tilt = Math.sin(shakeSeconds * 30) * 7;
  picture.style.transform = `rotate(${tilt}deg)`;

  element.classList.toggle('in-car', state === State.RIDING || state === State.BOARDING);
  element.classList.toggle('calling', state === State.ARRIVING || state === State.WAITING);
}
