// ホーム画面。ゲームのタイルをならべる
import { toggleFullscreen } from '../core/app-features.js';
import { playTap } from '../core/audio.js';
import { onLongPress } from '../core/dom.js';
import { HOME, showScreen } from '../core/navigation.js';
import { settings } from '../core/settings.js';
import { createParentMenu } from './parent-menu.js';

const TILE_GAP = 10;
const IDEAL_TILE_RATIO = 1.05; // タイルの 横 ÷ 縦 の理想

/** @param {object[]} screens ホームにタイルを出す画面 */
export function createHome(screens) {
  let tileGrid;

  const visibleTiles = () => [...tileGrid.children].filter((tile) => !tile.hidden);

  const applyHiddenGames = () => {
    for (const tile of tileGrid.children) tile.hidden = settings.hide.includes(tile.dataset.go);
    layoutTiles(tileGrid, visibleTiles().length);
  };

  return {
    id: HOME,
    mount(section) {
      section.innerHTML = `
        <div class="home-header">
          <h1>あそぼう！</h1>
          <div class="home-actions">
            <button class="pill-button menu-button" aria-label="ながおしで おとなメニュー"><i></i>おとな</button>
            <button class="pill-button fullscreen-button">ぜんがめん</button>
          </div>
        </div>
        <div class="tile-grid">${screens.map(tileHtml).join('')}</div>
        <p class="home-note">もどるときは、ひだりうえのボタンを ながおし（おとな用）。音が出ます。</p>`;

      tileGrid = section.querySelector('.tile-grid');
      tileGrid.addEventListener('click', (event) => {
        const tile = event.target.closest('.tile');
        if (!tile) return;
        playTap();
        showScreen(tile.dataset.go);
      });

      section.querySelector('.fullscreen-button').addEventListener('click', toggleFullscreen);

      const parentMenu = createParentMenu(screens, applyHiddenGames);
      const menuButton = section.querySelector('.menu-button');
      onLongPress(menuButton, parentMenu.open);
      menuButton.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        parentMenu.open();
      });

      applyHiddenGames();
      new ResizeObserver(() => layoutTiles(tileGrid, visibleTiles().length)).observe(tileGrid);
    },
  };
}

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
