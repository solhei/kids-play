// オフラインでも遊べるようにする Service Worker
//
// ・アプリのファイル：ネットを優先し、つながらないときは保存したものを使う。
//   全ファイルを同じ決まりにして、新しいファイルと古いファイルが混ざらないようにしている
// ・フォント：保存したものを優先し、うらで新しくする

// ファイルを足したり消したりしたら、CORE を直して番号を上げる
const CACHE = 'asobiba-v15';
const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable.png',
  'apple-touch-icon.png',
  'css/base.css',
  'css/components.css',
  'css/games/animals.css',
  'css/games/barber.css',
  'css/games/bath.css',
  'css/games/bedtime.css',
  'css/games/bubbles.css',
  'css/games/busdriver.css',
  'css/games/carpenter.css',
  'css/games/carwash.css',
  'css/games/cleaning.css',
  'css/games/clock.css',
  'css/games/color-shape-quiz.css',
  'css/games/color-sorting.css',
  'css/games/cooking.css',
  'css/games/counting.css',
  'css/games/doctor.css',
  'css/games/drawing.css',
  'css/games/dressup.css',
  'css/games/elevator.css',
  'css/games/farm.css',
  'css/games/firefighter.css',
  'css/games/fireworks.css',
  'css/games/handwash.css',
  'css/games/hide-and-seek.css',
  'css/games/hiragana.css',
  'css/games/laundry.css',
  'css/games/maze.css',
  'css/games/memory.css',
  'css/games/parent-child.css',
  'css/games/peekaboo.css',
  'css/games/phone.css',
  'css/games/post.css',
  'css/games/puzzle.css',
  'css/games/shadow.css',
  'css/games/shopping.css',
  'css/games/sizes.css',
  'css/games/toilet.css',
  'css/games/toothbrushing.css',
  'css/games/vehicles.css',
  'css/games/voice-quiz.css',
  'css/games/xylophone.css',
  'css/screens/home.css',
  'css/screens/parent-menu.css',
  'css/screens/sticker-book.css',
  'js/assets/animals.js',
  'js/assets/bodies.js',
  'js/assets/fruits.js',
  'js/assets/germ.js',
  'js/assets/groceries.js',
  'js/assets/replay-button.js',
  'js/assets/shapes.js',
  'js/assets/sun.js',
  'js/assets/vehicles.js',
  'js/core/animation-loop.js',
  'js/core/app-features.js',
  'js/core/audio.js',
  'js/core/canvas.js',
  'js/core/choice-quiz.js',
  'js/core/dom.js',
  'js/core/difficulty.js',
  'js/core/drag.js',
  'js/core/effects.js',
  'js/core/navigation.js',
  'js/core/random.js',
  'js/core/rub.js',
  'js/core/sequence.js',
  'js/core/settings.js',
  'js/core/stickers.js',
  'js/core/storage.js',
  'js/core/timers.js',
  'js/games/animals.js',
  'js/games/barber.js',
  'js/games/bath.js',
  'js/games/bedtime.js',
  'js/games/bubbles.js',
  'js/games/busdriver.js',
  'js/games/carpenter.js',
  'js/games/carwash.js',
  'js/games/cleaning.js',
  'js/games/clock.js',
  'js/games/color-shape-quiz.js',
  'js/games/color-sorting.js',
  'js/games/cooking/cooking.js',
  'js/games/cooking/recipes.js',
  'js/games/cooking/steps.js',
  'js/games/counting.js',
  'js/games/doctor.js',
  'js/games/drawing.js',
  'js/games/dressup.js',
  'js/games/elevator/car.js',
  'js/games/elevator/elevator.js',
  'js/games/elevator/floors.js',
  'js/games/elevator/passengers.js',
  'js/games/farm.js',
  'js/games/firefighter.js',
  'js/games/fireworks.js',
  'js/games/handwash.js',
  'js/games/hide-and-seek.js',
  'js/games/hiragana.js',
  'js/games/index.js',
  'js/games/laundry.js',
  'js/games/maze.js',
  'js/games/memory.js',
  'js/games/parent-child.js',
  'js/games/peekaboo.js',
  'js/games/phone.js',
  'js/games/post.js',
  'js/games/puzzle.js',
  'js/games/shadow.js',
  'js/games/shopping.js',
  'js/games/sizes.js',
  'js/games/toilet.js',
  'js/games/toothbrushing.js',
  'js/games/vehicles.js',
  'js/games/voice-quiz.js',
  'js/games/xylophone.js',
  'js/main.js',
  'js/screens/home.js',
  'js/screens/parent-menu.js',
  'js/screens/sticker-book.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(saveCoreFiles());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(deleteOldCaches());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin === location.origin) event.respondWith(networkFirst(request));
  else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname))
    event.respondWith(cacheFirst(request));
});

async function saveCoreFiles() {
  const cache = await caches.open(CACHE);
  // ブラウザが持っている古いファイルを使わず、必ず取り直す
  await cache.addAll(CORE.map((path) => new Request(path, { cache: 'reload' })));
  await self.skipWaiting();
}

async function deleteOldCaches() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request);
  const update = fetch(request)
    .then((response) => {
      if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
      return response;
    })
    .catch((error) => saved ?? Promise.reject(error));
  return saved ?? update;
}
