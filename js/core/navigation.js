// 画面の切りかえ。ホームと、各ゲームの画面を1つずつ表示する
import { stopSpeaking } from './audio.js';
import { cancelLater } from './timers.js';

export const HOME = 'home';

const container = document.querySelector('#screens');
const backButton = document.querySelector('#back');

const entries = new Map(); // id → { screen, section, mounted }
let current = null;

/** 画面を登録する。中身は最初に開いたときに作る */
export function registerScreens(screens) {
  for (const screen of screens) {
    const section = document.createElement('section');
    section.id = screen.id;
    section.className = screen.padded ? 'view padded' : 'view';
    section.hidden = true;
    container.append(section);
    entries.set(screen.id, { screen, section, mounted: false });
  }
}

export const isAtHome = () => current?.screen.id === HOME;

export function showScreen(id) {
  // 前の画面を片づける
  cancelLater();
  stopSpeaking();
  if (current) {
    current.screen.leave?.();
    current.section.hidden = true;
  }

  // 次の画面を出す
  current = entries.get(id);
  current.section.hidden = false;
  backButton.hidden = id === HOME;
  if (!current.mounted) {
    current.screen.mount(current.section);
    current.mounted = true;
  }
  current.screen.enter?.();
}
