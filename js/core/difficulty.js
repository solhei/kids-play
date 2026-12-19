// むずかしさの きりかえ（★ かんたん／★★ ふつう／★★★ むずかしい）。画面の みぎうえに おく
// えらんだ むずかしさは ゲームごとに たんまつへ ほぞんする
import { playTap } from './audio.js';
import { load, save } from './storage.js';

export const EASY = 0;
export const NORMAL = 1;
export const HARD = 2;
const LABELS = ['かんたん', 'ふつう', 'むずかしい'];

/**
 * @param {HTMLElement} section ゲームの 画面
 * @param {object} options
 * @param {string} options.storageKey ほぞんの キー（あとから かえない）
 * @param {(level: number) => void} options.onChange えらびなおしたとき
 * @returns {{ level: () => number }}
 */
export function createDifficultyPicker(section, { storageKey, onChange }) {
  const stored = load(storageKey, EASY);
  let level = LABELS[stored] ? stored : EASY;

  const picker = document.createElement('div');
  picker.className = 'difficulty-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'むずかしさ');
  picker.innerHTML = LABELS.map(
    (label, index) => `<button type="button" data-level="${index}" aria-label="${label}">${'★'.repeat(index + 1)}</button>`,
  ).join('');
  section.append(picker);

  const showPressed = () => {
    for (const button of picker.children) button.setAttribute('aria-pressed', Number(button.dataset.level) === level);
  };
  picker.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || Number(button.dataset.level) === level) return;
    playTap();
    level = Number(button.dataset.level);
    save(storageKey, level);
    showPressed();
    onChange(level);
  });
  showPressed();
  return { level: () => level };
}
