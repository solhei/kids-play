// ホーム画面。まず カテゴリの タイルを ならべ、えらぶと その中の ゲームの タイルを ならべる
// ゲームから もどってきたときは、さいごに ひらいた カテゴリの まま にする
import { toggleFullscreen } from '../core/app-features.js';
import { playTap } from '../core/audio.js';
import { onLongPress } from '../core/dom.js';
import { HOME, showScreen } from '../core/navigation.js';
import { settings } from '../core/settings.js';
import { createParentMenu } from './parent-menu.js';

const TILE_GAP = 10;
const IDEAL_TILE_RATIO = 1.05; // タイルの 横 ÷ 縦 の理想

/**
 * @param {object[]} screens ホームから ひらける すべての 画面（おとなメニューの 一覧に つかう）
 * @param {object[]} categories games/index.js の CATEGORIES
 * @param {object} stickerBook カテゴリの 一覧に いっしょに ならべる シールちょう
 */
export function createHome(screens, categories, stickerBook) {
  let tileGrid;
  let title;
  let categoriesButton;
  let openedCategory = null; // null なら カテゴリの 一覧

  const isVisible = (screen) => !settings.hide.includes(screen.id);
  const visibleGames = (group) => group.games.filter(isVisible);

  const render = () => {
    if (openedCategory && !visibleGames(openedCategory).length) openedCategory = null;
    if (openedCategory) {
      tileGrid.innerHTML = visibleGames(openedCategory).map(tileHtml).join('');
      tileGrid.style.setProperty('--category-color', openedCategory.color);
    } else {
      const groups = categories.filter((group) => visibleGames(group).length);
      tileGrid.innerHTML = [...groups.map(categoryTileHtml), ...(isVisible(stickerBook) ? [tileHtml(stickerBook)] : [])].join('');
    }
    title.textContent = openedCategory ? openedCategory.title : 'あそぼう！';
    title.classList.toggle('category-title', Boolean(openedCategory));
    categoriesButton.hidden = !openedCategory;
    layoutTiles(tileGrid, tileGrid.children.length);
  };

  return {
    id: HOME,
    mount(section) {
      section.innerHTML = `
        <div class="home-header">
          <button class="categories-button" hidden aria-label="カテゴリに もどる">
            <svg viewBox="0 0 60 60"><path d="M14 30 L28 18 L28 25 L44 25 L44 35 L28 35 L28 42Z" fill="currentColor"/></svg>
          </button>
          <h1>あそぼう！</h1>
          <div class="home-actions">
            <button class="pill-button menu-button" aria-label="ながおしで おとなメニュー"><i></i>おとな</button>
            <button class="pill-button fullscreen-button">ぜんがめん</button>
          </div>
        </div>
        <div class="tile-grid"></div>
        <p class="home-note">もどるときは、ひだりうえのボタンを ながおし（おとな用）。音が出ます。</p>`;

      tileGrid = section.querySelector('.tile-grid');
      title = section.querySelector('h1');
      categoriesButton = section.querySelector('.categories-button');

      tileGrid.addEventListener('click', (event) => {
        const tile = event.target.closest('.tile');
        if (!tile) return;
        playTap();
        if (tile.dataset.category) {
          openedCategory = categories.find((group) => group.id === tile.dataset.category);
          render();
          return;
        }
        showScreen(tile.dataset.go);
      });
      // カテゴリの 一覧へ もどるのは ホームの 中だけの いどうなので、ふつうの タップで よい
      categoriesButton.addEventListener('click', () => {
        playTap();
        openedCategory = null;
        render();
      });

      section.querySelector('.fullscreen-button').addEventListener('click', toggleFullscreen);

      const parentMenu = createParentMenu(screens, render);
      const menuButton = section.querySelector('.menu-button');
      onLongPress(menuButton, parentMenu.open);
      menuButton.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        parentMenu.open();
      });

      render();
      new ResizeObserver(() => layoutTiles(tileGrid, tileGrid.children.length)).observe(tileGrid);
    },
  };
}

/** カテゴリの タイル。中の あそびの かずを ちいさな まるで しめす */
const categoryTileHtml = ({ id, title, color, icon, games }) => `
  <button class="tile category-tile" data-category="${id}" style="background: ${color}">
    ${icon}
    <span>${title}</span>
    <span class="category-dots">${'<i></i>'.repeat(games.filter((game) => !settings.hide.includes(game.id)).length)}</span>
  </button>`;

const tileHtml = ({ id, title, titleHtml = title, color, textColor = '#fff', icon }) => `
  <button class="tile" data-go="${id}" style="background: ${color}; color: ${textColor}">
    ${icon}
    <span>${titleHtml}</span>
  </button>`;

/** タイルの数と画面の形から、いちばん見やすい列の数を決める */
function layoutTiles(grid, count) {
  const { clientWidth: width, clientHeight: height } = grid;
  if (!width || !height || !count) return;

  const columns = bestColumnCount(width, height, count);
  const rows = Math.ceil(count / columns);
  grid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
  grid.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;

  const tileWidth = (width - (columns - 1) * TILE_GAP) / columns;
  const tileHeight = (height - (rows - 1) * TILE_GAP) / rows;
  const padding = tileWidth < 100 ? 4 : 8;
  const fontSize = Math.min(28, (tileWidth - padding * 2) / 6.2, tileHeight / 5);
  grid.style.setProperty('--tile-padding', `${padding}px`);
  grid.style.setProperty('--tile-font-size', `${Math.max(11, fontSize)}px`);
}

function bestColumnCount(width, height, count) {
  let best = { columns: 1, penalty: Infinity };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const tileRatio = width / columns / (height / rows);
    const emptyCells = columns * rows - count;
    // タイルの形が理想から遠いほど、空きマスが多いほど悪い
    const penalty = Math.abs(Math.log(tileRatio / IDEAL_TILE_RATIO)) + emptyCells * 0.4;
    if (penalty < best.penalty) best = { columns, penalty };
  }
  return best.columns;
}
