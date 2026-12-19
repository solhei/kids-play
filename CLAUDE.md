# こどものあそびば（kids-play）

1〜3さい向けのタッチあそび PWA。GitHub Pages で公開: https://solhei.github.io/kids-play/
（main に push するとそのまま公開される）

## 技術構成

- 素の HTML / CSS / JavaScript（ES Modules）。**ビルド・npm・ライブラリなし**。追加しないこと
- 画像はすべてインライン SVG、効果音は Web Audio で合成（`js/core/audio.js` の `tone` / `playSuccess`）、声はブラウザの音声合成（`speak`）
- 外部リソースは Google Fonts（M PLUS Rounded 1c）だけ
- 設定・シールは localStorage（`js/core/storage.js` / `settings.js` / `stickers.js`）

## 手元で動かす

ES Modules なので `index.html` を直接開いても動かない。この PC には本物の Python / Node がないので、付属の PowerShell サーバーを使う:

```
powershell -ExecutionPolicy Bypass -File serve.ps1        # http://localhost:8000/
```

Python がある環境なら `python3 -m http.server 8000` でもよい。
Service Worker がキャッシュするので、動作確認でおかしいときは DevTools > Application で SW を unregister する。

## ディレクトリ

- `js/main.js` 入り口。ホームには `js/games/index.js` の `CATEGORIES`（カテゴリ）+ シールちょうをならべ、カテゴリを開くと中のあそびが出る
- `js/games/` 1あそび1ファイル（大きいものはフォルダ。例: `elevator/`）
- `js/screens/` ホーム・おとなメニュー・シールちょう
- `js/core/` 共通処理（navigation, audio, effects, drag, timers, random, stickers, settings…）
- `js/assets/` 共通の絵データ（どうぶつ、どうぶつの からだ `bodies.js`、のりもの、くだもの、品物、形、おひさま、ばいきん `germ.js`）
- `css/` は `js/` と同じ分け方

## あそびの形（`js/games/index.js` のコメントが正）

```js
export const bath = {
  id: 'ofuro',        // 設定の保存キーにもなるので、あとから変えない
  title: 'おふろ', color: 'var(--aqua)', icon: `<svg …>`, padded: true,
  mount(section) {},  // 初回だけ。中身を作る
  enter() {},         // 開くたび（省略可）
  leave() {},         // 閉じるたび（省略可）
};
```

- タイマーは `setTimeout` ではなく `core/timers.js` の `later` を使う（画面を離れたときにまとめて止まるため）
- クリア時のごほうびは `giveSticker()`、演出は `popConfettiAt` / `playSuccess`
- 入力は Pointer Events（マルチタッチ前提）
- 動かす操作は `core/drag.js` の `enableDragging`、こする操作は `core/rub.js` の `enableRubbing`。どちらも「さわるだけでも進める」ようにする（ドラッグできない小さい子のため）
- むずかしさを えらべる あそびは `core/difficulty.js` の `createDifficultyPicker`（★〜★★★、みぎうえ）。★ かんたん は もとの あそびの まま のこす
- 「つぎは これを さわって」と順番に進むあそびは `core/sequence.js` の `createSequence`（さわる所を `tap-hint` で光らせる）、3択などのクイズは `core/choice-quiz.js` の `createChoiceQuiz` を使う
- 道具をかえながら こするあそび（とこやさん・だいくさん）は、`enableRubbing` を道具ごとに作り、`setEnabled` で1つだけ有効にする
- 同じ範囲でこすりとドラッグの両方を使うときは、`rubbing.setEnabled(false)` で切りかえる（両方が pointer capture を取り合うため）
- 位置を `transform: translate(-50%, -50%)` で中央合わせしている要素に、`next-pulse` や `bounce` のような transform のアニメーションを直接かけない（中央合わせが消える）。中の svg にかけるか、translate を含めた keyframes を作る

## 動作確認

- 一時的なテストページ（例: `_test.html`）で `index.html` を iframe に読み込み、PointerEvent を送ってゲームを最後まで進めると、エラーと進行を確かめられる。Edge の headless（`msedge --headless=new --virtual-time-budget=... --dump-dom` / `--screenshot`）で動く
- headless のスクリーンショットは CSS のアニメーション・transition が途中のまま写ることがある（virtual time が先に進むため）
- headless の virtual time では `requestAnimationFrame` が進まない。`createAnimationLoop` を使うあそび（バス・エレベーターなど）は、テストページで `iframe` の `requestAnimationFrame` を `setTimeout` に置きかえて確かめる
- テストページはコミットしない

## あそびを足す・ファイルを増減するとき（忘れやすい）

1. `js/games/<name>.js` を作り、`js/games/index.js` の `CATEGORIES` のどれかの `games` に足す（`GAMES` はそこから自動で作られる）
2. CSS は `css/games/<name>.css` を作り、`index.html` に `<link>` を足す
3. **`sw.js` の `CORE` にファイルを足し、`CACHE` の番号（`asobiba-vN`）を上げる**。忘れるとオフラインで壊れる／更新が届かない
4. `README.md` のあそび一覧・数、`index.html` の `claude:search` メタの説明・数も更新する

## 書き方の決まり

- コメントは日本語。子どもや保護者向けの文言は**ひらがな中心**で、短く、分かち書き（例: `ごしごし してね`）
- 対象は文字が読めない幼児: 大きなタッチ領域、音と声で反応、失敗しても叱らない
- 「もどる」「おとなメニュー」は1秒長押し（子どもの誤操作防止）。この仕組みを壊さない
- 変数名・関数名は英語で意味が分かる名前に。マジックナンバーは名前つき定数にしてコメントを添える

## コミット

- コミットメッセージは英語、命令形（既存の履歴に合わせる。例: `Add shopping and doctor games`）
