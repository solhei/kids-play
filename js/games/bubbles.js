// しゃぼんだま：浮かんでくるしゃぼん玉をタップしてわる
import { starVertices } from '../assets/shapes.js';
import { createAnimationLoop } from '../core/animation-loop.js';
import { PENTATONIC, tone } from '../core/audio.js';
import { createSurface } from '../core/canvas.js';
import { pick, randomBetween } from '../core/random.js';

const SPAWN_INTERVAL = 650; // ミリ秒
const MAX_AUTO_BUBBLES = 14; // 自動で出る数の上限
const MAX_BUBBLES = 18; // タップで増やせる数の上限
const TOUCH_MARGIN = 24; // 小さな指でもわりやすいように、当たりを広くする
const GRAVITY = 0.18;
const FULL_CIRCLE = Math.PI * 2;

let surface;
let floating = []; // 浮かんでいるしゃぼん玉
let particles = []; // 飛びちるつぶ
let lastSpawnTime = 0;

const loop = createAnimationLoop((time) => {
  if (time - lastSpawnTime > SPAWN_INTERVAL && floating.length < MAX_AUTO_BUBBLES) {
    addBubble();
    lastSpawnTime = time;
  }
  moveBubbles();
  moveParticles();
  draw();
});

export const bubbles = {
  id: 'bubbles',
  title: 'しゃぼんだま',
  color: 'var(--blue)',
  icon: `
    <svg viewBox="0 0 200 160">
      <g fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width="6">
        <circle cx="70" cy="90" r="50"/>
        <circle cx="145" cy="55" r="32"/>
        <circle cx="150" cy="125" r="18" stroke-width="5"/>
      </g>
      <ellipse cx="52" cy="70" rx="12" ry="8" fill="#fff" transform="rotate(-30 52 70)"/>
      <ellipse cx="134" cy="43" rx="7" ry="5" fill="#fff" transform="rotate(-30 134 43)"/>
    </svg>`,

  mount(section) {
    section.innerHTML = '<canvas></canvas>';
    const canvas = section.querySelector('canvas');
    surface = createSurface(canvas);
    canvas.addEventListener('pointerdown', (event) => touch(surface.positionOf(event)));
  },
  enter() {
    surface.resize();
    loop.start();
  },
  leave() {
    loop.stop();
  },
};

// ---- 操作 ----

function touch({ x, y }) {
  // 手前（あとから描いたもの）を優先する
  const index = floating.findLastIndex(
    (bubble) => Math.hypot(bubble.x - x, bubble.y - y) < bubble.radius + TOUCH_MARGIN,
  );

  if (index >= 0) {
    const [bubble] = floating.splice(index, 1);
    scatterDrops(bubble);
    tone(randomBetween(500, 900), { duration: 0.18, volume: 0.35, slide: 2.6 });
    return;
  }

  // 何もないところをさわったら、星が出て、しゃぼん玉が増える
  scatterStars(x, y);
  tone(pick(PENTATONIC), { duration: 0.5, type: 'triangle', volume: 0.2 });
  if (floating.length < MAX_BUBBLES) addBubble(x, y);
}

// ---- しゃぼん玉とつぶ ----

/** 場所を決めなければ、画面の下から出す */
function addBubble(x, y) {
  const { width, height } = surface;
  const radius = randomBetween(38, Math.min(85, width / 6));
  floating.push({
    x: x ?? randomBetween(radius, width - radius),
    y: y ?? height + radius,
    radius,
    hue: randomBetween(0, 360),
    swing: randomBetween(0, 6), // 左右のゆれの位置
    speed: randomBetween(0.5, 1.1),
  });
}

const scatterDrops = ({ x, y, hue }) => scatter(18, () => ({ x, y, hue, isStar: false }));

const scatterStars = (x, y) =>
  scatter(10, () => ({ x, y, hue: randomBetween(0, 360), isStar: true }));

function scatter(count, createParticle) {
  for (let i = 0; i < count; i++) {
    const angle = randomBetween(0, FULL_CIRCLE);
    const speed = randomBetween(2, 7);
    particles.push({
      ...createParticle(),
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed - 2,
      size: randomBetween(6, 14),
      life: 1, // 1 から減っていき、0 で消える
    });
  }
}

function moveBubbles() {
  for (const bubble of floating) {
    bubble.y -= bubble.speed;
    bubble.swing += 0.03;
    bubble.x += Math.sin(bubble.swing) * 0.6;
  }
  floating = floating.filter((bubble) => bubble.y + bubble.radius > -10);
}

function moveParticles() {
  for (const particle of particles) {
    particle.x += particle.velocityX;
    particle.y += particle.velocityY;
    particle.velocityY += GRAVITY;
    particle.life -= 0.022;
  }
  particles = particles.filter((particle) => particle.life > 0);
}

// ---- 描画 ----

function draw() {
  const { context, width, height } = surface;
  context.clearRect(0, 0, width, height);
  for (const bubble of floating) drawBubble(context, bubble);
  for (const particle of particles) drawParticle(context, particle);
  context.globalAlpha = 1;
}

function drawBubble(context, { x, y, radius, hue }) {
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fillStyle = `hsla(${hue}, 95%, 72%, .32)`;
  context.fill();
  context.lineWidth = 4;
  context.strokeStyle = `hsla(${hue}, 90%, 55%, .85)`;
  context.stroke();

  // 光っているところ
  context.beginPath();
  context.ellipse(
    x - radius * 0.38,
    y - radius * 0.4,
    radius * 0.2,
    radius * 0.12,
    -0.6,
    0,
    FULL_CIRCLE,
  );
  context.fillStyle = 'rgba(255, 255, 255, .9)';
  context.fill();
}

function drawParticle(context, { x, y, hue, size, life, isStar }) {
  context.globalAlpha = life;
  context.fillStyle = `hsl(${hue}, 90%, 58%)`;
  context.beginPath();
  if (isStar) {
    for (const [pointX, pointY] of starVertices(x, y, size, size * 0.45)) {
      context.lineTo(pointX, pointY);
    }
  } else {
    context.arc(x, y, size * 0.5, 0, FULL_CIRCLE);
  }
  context.fill();
}
