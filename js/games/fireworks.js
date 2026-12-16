// はなび：タップしたところに花火があがる
import { createAnimationLoop } from '../core/animation-loop.js';
import { noise, tone } from '../core/audio.js';
import { createSurface } from '../core/canvas.js';
import { CONFETTI_COLORS } from '../core/effects.js';
import { randomBetween } from '../core/random.js';

const AUTO_LAUNCH_INTERVAL = 3500; // さわらなくても、ときどきあがる（ミリ秒）
const SPARKS_PER_FIREWORK = 80;
const MAX_SPARKS = 1600;
const RISE_FRAMES = 45; // 開くまでのフレーム数
const FULL_CIRCLE = Math.PI * 2;

let surface;
let rockets = []; // のぼっていく玉
let sparks = []; // 開いた火花
let lastLaunchTime = 0;

const loop = createAnimationLoop((time) => {
  const { width, height } = surface;
  if (time - lastLaunchTime > AUTO_LAUNCH_INTERVAL) {
    lastLaunchTime = time;
    launch(randomBetween(width * 0.2, width * 0.8), randomBetween(height * 0.15, height * 0.45));
  }
  moveRockets();
  moveSparks();
  draw();
});

export const fireworks = {
  id: 'hanabi',
  title: 'はなび',
  color: 'var(--night)',
  icon: iconSvg(),

  mount(section) {
    section.innerHTML = '<canvas></canvas>';
    const canvas = section.querySelector('canvas');
    surface = createSurface(canvas);
    canvas.addEventListener('pointerdown', (event) => {
      const { x, y } = surface.positionOf(event);
      launch(x, Math.min(y, surface.height * 0.8));
      lastLaunchTime = performance.now();
    });
  },
  enter() {
    surface.resize();
    rockets = [];
    sparks = [];
    lastLaunchTime = -Infinity; // 開いたらすぐ1発あげる
    loop.start();
  },
  leave() {
    loop.stop();
  },
};

/** (x, targetY) で開く花火をあげる */
function launch(x, targetY) {
  const { height } = surface;
  rockets.push({
    x,
    y: height,
    targetY,
    velocityY: (targetY - height) / RISE_FRAMES,
    hue: randomBetween(0, 360),
  });
  tone(300, { duration: 0.7, volume: 0.05, slide: 3.5 });
}

function explode({ x, y, hue }) {
  const scale = Math.min(surface.width, surface.height) / 420; // 大きい画面では大きく開く
  const hasTwoColors = Math.random() < 0.35;

  for (let i = 0; i < SPARKS_PER_FIREWORK; i++) {
    const isInner = i % 2 === 0; // 内側と外側の二重の輪にする
    const angle = (i / SPARKS_PER_FIREWORK) * FULL_CIRCLE + randomBetween(0, 0.1);
    const speed = randomBetween(2.2, 4.2) * Math.max(scale, 0.7) * (isInner ? 0.65 : 1);
    sparks.push({
      x,
      y,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed,
      hue: hasTwoColors && !isInner ? (hue + 150) % 360 : hue + randomBetween(-15, 15),
      size: 2.6 * Math.max(scale, 0.8),
      life: 1, // 1 から減っていき、0 で消える
    });
  }
  sparks = sparks.slice(-MAX_SPARKS); // 増えすぎたら古い火花から消す

  noise({ duration: 1.3, volume: 0.6, cutoff: 1400 });
  tone(90, { duration: 0.5, volume: 0.4, slide: 0.5 });
}

function moveRockets() {
  for (const rocket of rockets) {
    rocket.y += rocket.velocityY;
    rocket.x += Math.sin(rocket.y / 9) * 0.6;
  }
  const hasArrived = (rocket) => rocket.y <= rocket.targetY;
  rockets.filter(hasArrived).forEach(explode);
  rockets = rockets.filter((rocket) => !hasArrived(rocket));
}

function moveSparks() {
  for (const spark of sparks) {
    spark.velocityX *= 0.975;
    spark.velocityY = spark.velocityY * 0.975 + 0.045;
    spark.x += spark.velocityX;
    spark.y += spark.velocityY;
    spark.life -= 0.011;
  }
  sparks = sparks.filter((spark) => spark.life > 0);
}

function draw() {
  const { context } = surface;
  // 前の絵をうすく残して、尾を引かせる
  surface.fill('rgba(13, 17, 48, .25)');

  context.globalCompositeOperation = 'lighter'; // 重なったところを明るくする
  for (const { x, y, hue } of rockets) {
    drawDot(context, x, y, 3.5, `hsl(${hue}, 100%, 75%)`);
  }
  for (const { x, y, hue, size, life } of sparks) {
    context.globalAlpha = life;
    drawDot(context, x, y, size, `hsl(${hue}, 100%, ${55 + life * 20}%)`);
  }
  context.globalAlpha = 1;
  context.globalCompositeOperation = 'source-over';
}

function drawDot(context, x, y, radius, color) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fill();
}

function iconSvg() {
  const rayCount = 14;
  const rays = Array.from({ length: rayCount }, (_, index) => {
    const angle = (index * FULL_CIRCLE) / rayCount;
    const x = (radius) => (100 + Math.cos(angle) * radius).toFixed(1);
    const y = (radius) => (74 + Math.sin(angle) * radius).toFixed(1);
    const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
    return `
      <path d="M${x(22)} ${y(22)} L${x(62)} ${y(62)}" stroke="${color}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="${x(74)}" cy="${y(74)}" r="5" fill="#fff"/>`;
  });
  return `<svg viewBox="0 0 200 160">${rays.join('')}</svg>`;
}
