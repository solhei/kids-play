// おとなメニューの設定
import { load, save } from './storage.js';

// すでに使っている端末の設定を引き継ぐため、キーと項目名は変えないこと
const STORAGE_KEY = 'asobiba-settings';

export const settings = {
  hide: [], // ホームに出さない画面の id
  vol: 1, // 音の大きさ 0:ちいさい 1:ふつう 2:おおきい
  voice: true, // 声の読み上げ
  ...load(STORAGE_KEY, {}),
};

export const saveSettings = () => save(STORAGE_KEY, settings);
