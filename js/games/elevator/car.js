// エレベーター本体。呼ばれた階へ動き、ドアを開け閉めする
// 画面には関係しないので、位置などを読み取って描くのは elevator.js の仕事

const ACCELERATION = 1; // 階/秒²
const MAX_SPEED = 1.15; // 階/秒
const DOOR_SPEED = 2.2; // 1秒で 2.2 回分 開く
const MIN_OPEN_TIME = 0.7; // 開いてから閉まるまでの、いちばん短い時間（秒）
const HOLD_OPEN_TIME = 1; // 「ひらく」を押したときに延ばす時間（秒）

const State = {
  OPENING: 'opening',
  OPEN: 'open',
  CLOSING: 'closing',
  CLOSED: 'closed',
  MOVING: 'moving',
};

/**
 * 階は 0 から数える（0 が1階）
 * @param {object} options
 * @param {() => boolean} options.canClose ドアを閉めてもよいか（人が通っていないか）
 * @param {(floor: number) => void} options.onArrive 階に着いたとき
 */
export function createCar({ canClose, onArrive }) {
  let state = State.OPEN;
  let position = 0; // 今の高さ。1.5 なら2階と3階の間
  let speed = 0;
  let target = 0;
  let calls = []; // 呼ばれている階（押された順）
  let doorOpening = 1; // ドアの開き具合 0〜1
  let openSeconds = 0;

  const currentFloor = () => Math.round(position);

  function call(floor) {
    if (state !== State.MOVING && floor === currentFloor()) {
      openDoor(); // もうその階にいる
    } else if (!calls.includes(floor)) {
      calls.push(floor);
    }
  }

  function openDoor() {
    if (state === State.MOVING) return;
    if (state === State.OPEN) openSeconds = -HOLD_OPEN_TIME;
    else state = State.OPENING;
  }

  function closeDoor() {
    if (state === State.OPEN && canClose()) state = State.CLOSING;
  }

  function update(seconds) {
    switch (state) {
      case State.OPENING:
        doorOpening = Math.min(1, doorOpening + DOOR_SPEED * seconds);
        if (doorOpening === 1) {
          state = State.OPEN;
          openSeconds = 0;
        }
        break;

      case State.OPEN:
        openSeconds += seconds;
        if (calls.length > 0 && openSeconds > MIN_OPEN_TIME) closeDoor();
        break;

      case State.CLOSING:
        doorOpening = Math.max(0, doorOpening - DOOR_SPEED * seconds);
        if (doorOpening === 0) state = State.CLOSED;
        break;

      case State.CLOSED:
        if (calls.length > 0) {
          state = State.MOVING;
          speed = 0;
          target = calls[0];
        }
        break;

      case State.MOVING:
        move(seconds);
        break;
    }
  }

  function move(seconds) {
    target = nextStop();
    const distance = Math.abs(target - position);
    const brakingSpeed = Math.sqrt(2 * ACCELERATION * distance) + 0.04; // 目的の階で止まれる速さ
    speed = Math.min(speed + ACCELERATION * seconds, MAX_SPEED, brakingSpeed);

    if (distance <= speed * seconds || distance < 0.004) arrive();
    else position += Math.sign(target - position) * speed * seconds;
  }

  /** 最初に呼ばれた階へ向かう途中に、ほかに呼ばれた階があれば先に止まる */
  function nextStop() {
    const direction = Math.sign(calls[0] - position) || 1;
    const stoppingDistance = speed ** 2 / (2 * ACCELERATION) + 0.15;
    const stops = calls
      .filter((floor) => floor === target || (floor - position) * direction >= stoppingDistance)
      .sort((a, b) => (a - b) * direction);
    return stops[0] ?? target;
  }

  function arrive() {
    position = target;
    speed = 0;
    calls = calls.filter((floor) => floor !== target);
    state = State.OPENING;
    onArrive(target);
  }

  return {
    call,
    openDoor,
    closeDoor,
    update,
    /** 乗り降りがあったので、閉めるまでの時間を数え直す */
    holdDoor() {
      openSeconds = Math.min(openSeconds, 0);
    },
    isCalled: (floor) => calls.includes(floor),
    get position() {
      return position;
    },
    get currentFloor() {
      return currentFloor();
    },
    get doorOpening() {
      return doorOpening;
    },
    get isDoorOpen() {
      return state === State.OPEN;
    },
    /** 呼ばれていなくて、止まっている */
    get isResting() {
      return calls.length === 0 && (state === State.OPEN || state === State.CLOSED);
    },
    /** 1: 上へ  -1: 下へ  0: 止まっている */
    get direction() {
      return state === State.MOVING ? Math.sign(target - position) : 0;
    },
  };
}
