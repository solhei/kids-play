// 子どもが遊びやすくするための、ブラウザの機能
import { unlockAudio } from './audio.js';
import { isAtHome } from './navigation.js';

/** どこをさわっても音が出せるようにする */
export function unlockAudioOnTouch() {
  for (const type of ['pointerdown', 'click']) {
    document.addEventListener(type, unlockAudio, { capture: true });
  }
}

/** 長押しメニューやピンチ拡大で、遊びが止まらないようにする */
export function preventBrowserGestures() {
  for (const type of ['contextmenu', 'gesturestart']) {
    document.addEventListener(type, (event) => event.preventDefault());
  }
}

/** 遊んでいる間は、画面が自動で消えないようにする（対応ブラウザのみ） */
export function keepScreenAwake() {
  let wakeLock = null;

  const requestWakeLock = async () => {
    if (isAtHome() || wakeLock || !navigator.wakeLock) return;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => (wakeLock = null));
    } catch {
      // 電池が少ないときなどは断られる。そのまま遊べるので何もしない
    }
  };

  document.addEventListener('pointerdown', requestWakeLock);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') requestWakeLock();
  });
}

/** オフラインでも遊べるようにする（sw.js） */
export function enableOffline() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
