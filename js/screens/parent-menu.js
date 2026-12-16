// おとなメニュー。ホームに出すあそび・音の大きさ・声・シールの設定
import { applyVolume, speak, tone } from '../core/audio.js';
import { saveSettings, settings } from '../core/settings.js';
import { removeAllStickers } from '../core/stickers.js';

const RESET_LABEL = 'シールを ぜんぶ けす';
const RESET_CONFIRM_LABEL = 'ほんとうに けす？（もういちど おす）';
const RESET_CONFIRM_MILLISECONDS = 4000;

/**
 * @param {object[]} screens ホームにタイルがある画面
 * @param {() => void} onHiddenGamesChange ホームに出すあそびが変わったとき
 */
export function createParentMenu(screens, onHiddenGamesChange) {
  const menu = document.querySelector('#parent-menu');
  menu.innerHTML = `
    <div class="parent-menu-card" role="dialog" aria-label="おとなメニュー">
      <h2>おとなメニュー</h2>
      <h3>ホームに だす あそび</h3>
      <div class="game-toggles">
        ${screens.map(({ id, title }) => `<button data-id="${id}">${title}</button>`).join('')}
      </div>
      <h3>おとの おおきさ</h3>
      <div class="segmented volume">
        <button data-value="0">ちいさい</button>
        <button data-value="1">ふつう</button>
        <button data-value="2">おおきい</button>
      </div>
      <h3>こえの よみあげ</h3>
      <div class="segmented voice">
        <button data-value="on">あり</button>
        <button data-value="off">なし</button>
      </div>
      <h3>シール</h3>
      <div class="segmented"><button class="sticker-reset">${RESET_LABEL}</button></div>
      <button class="parent-menu-close">とじる</button>
    </div>`;

  const gameToggles = menu.querySelector('.game-toggles');
  const volumeButtons = menu.querySelector('.volume');
  const voiceButtons = menu.querySelector('.voice');
  const closeButton = menu.querySelector('.parent-menu-close');

  /** 今の設定をボタンの見た目に反映する */
  const render = () => {
    const setPressed = (button, pressed) => button.setAttribute('aria-pressed', pressed);
    for (const button of gameToggles.children) {
      setPressed(button, !settings.hide.includes(button.dataset.id));
    }
    for (const button of volumeButtons.children) {
      setPressed(button, Number(button.dataset.value) === settings.vol);
    }
    for (const button of voiceButtons.children) {
      setPressed(button, (button.dataset.value === 'on') === settings.voice);
    }
  };

  const open = () => {
    render();
    menu.hidden = false;
    closeButton.focus();
  };
  const close = () => (menu.hidden = true);

  onButtonClick(gameToggles, ({ dataset: { id } }) => {
    if (settings.hide.includes(id)) {
      settings.hide = settings.hide.filter((hiddenId) => hiddenId !== id);
    } else if (settings.hide.length < screens.length - 1) {
      settings.hide.push(id); // 最後の1つは消せない
    }
    saveSettings();
    render();
    onHiddenGamesChange();
  });

  onButtonClick(volumeButtons, (button) => {
    settings.vol = Number(button.dataset.value);
    saveSettings();
    applyVolume();
    render();
    tone(660, { duration: 0.25 }); // 大きさを確かめる音
  });

  onButtonClick(voiceButtons, (button) => {
    settings.voice = button.dataset.value === 'on';
    saveSettings();
    render();
    speak('こえ あり');
  });

  setUpStickerReset(menu.querySelector('.sticker-reset'));

  closeButton.addEventListener('click', close);
  menu.addEventListener('click', (event) => {
    if (event.target === menu) close(); // カードの外側をさわった
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });

  return { open };
}

function onButtonClick(container, action) {
  container.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) action(button);
  });
}

/** まちがえて消さないように、2回押したら消す */
function setUpStickerReset(button) {
  let timer = null;

  button.addEventListener('click', () => {
    if (timer === null) {
      button.textContent = RESET_CONFIRM_LABEL;
      timer = setTimeout(() => {
        timer = null;
        button.textContent = RESET_LABEL;
      }, RESET_CONFIRM_MILLISECONDS);
      return;
    }
    clearTimeout(timer);
    timer = null;
    removeAllStickers();
    button.textContent = 'けしました';
  });
}
