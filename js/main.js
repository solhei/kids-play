// アプリの入り口。画面を登録して、ホームを表示する
import {
  enableOffline,
  keepScreenAwake,
  preventBrowserGestures,
  unlockAudioOnTouch,
} from './core/app-features.js';
import { prepareVoices } from './core/audio.js';
import { onLongPress } from './core/dom.js';
import { HOME, registerScreens, showScreen } from './core/navigation.js';
import { CATEGORIES, GAMES } from './games/index.js';
import { createHome } from './screens/home.js';
import { stickerBook } from './screens/sticker-book.js';

const tiles = [...GAMES, stickerBook]; // ホームから ひらける 画面

registerScreens([createHome(tiles, CATEGORIES, stickerBook), ...tiles]);
showScreen(HOME);

// 子どもがうっかり戻らないように、もどるボタンは長押しにする
onLongPress(document.querySelector('#back'), () => showScreen(HOME));

unlockAudioOnTouch();
preventBrowserGestures();
keepScreenAwake();
prepareVoices();
enableOffline();
