// ゲームの一覧。ホームにはこの順番でならぶ
//
// 1つのゲームは、次の形のオブジェクトを export する
//   id          画面の id。設定の保存にも使うので、あとから変えないこと
//   title       ホームに出す名前
//   titleHtml   名前の改行位置を決めたいとき（なければ title を使う）
//   color       ホームのタイルの色
//   icon        ホームのタイルの絵（SVG）
//   padded      まわりに余白をつけるか
//   mount(section)  最初に開いたときに1回だけ呼ばれる。画面の中身を作る
//   enter()         開くたびに呼ばれる（省略できる）
//   leave()         閉じるたびに呼ばれる（省略できる）
import { animals } from './animals.js';
import { barber } from './barber.js';
import { bath } from './bath.js';
import { bedtime } from './bedtime.js';
import { bubbles } from './bubbles.js';
import { busDriver } from './busdriver.js';
import { carpenter } from './carpenter.js';
import { carwash } from './carwash.js';
import { cleaning } from './cleaning.js';
import { clock } from './clock.js';
import { colorShapeQuiz } from './color-shape-quiz.js';
import { colorSorting } from './color-sorting.js';
import { cooking } from './cooking/cooking.js';
import { counting } from './counting.js';
import { doctor } from './doctor.js';
import { drawing } from './drawing.js';
import { dressup } from './dressup.js';
import { elevator } from './elevator/elevator.js';
import { farm } from './farm.js';
import { firefighter } from './firefighter.js';
import { fireworks } from './fireworks.js';
import { handwash } from './handwash.js';
import { hideAndSeek } from './hide-and-seek.js';
import { hiragana } from './hiragana.js';
import { laundry } from './laundry.js';
import { maze } from './maze.js';
import { memory } from './memory.js';
import { parentChild } from './parent-child.js';
import { peekaboo } from './peekaboo.js';
import { phone } from './phone.js';
import { post } from './post.js';
import { puzzle } from './puzzle.js';
import { shadow } from './shadow.js';
import { shopping } from './shopping.js';
import { sizes } from './sizes.js';
import { toilet } from './toilet.js';
import { toothbrushing } from './toothbrushing.js';
import { vehicles } from './vehicles.js';
import { voiceQuiz } from './voice-quiz.js';
import { xylophone } from './xylophone.js';

export const GAMES = [
  bubbles,
  animals,
  xylophone,
  drawing,
  colorShapeQuiz,
  vehicles,
  peekaboo,
  counting,
  fireworks,
  puzzle,
  hiragana,
  voiceQuiz,
  bath,
  hideAndSeek,
  colorSorting,
  elevator,
  shopping,
  doctor,
  // おとなの まねっこ
  cooking,
  laundry,
  cleaning,
  toothbrushing,
  farm,
  post,
  phone,
  // くらしの れんしゅう
  toilet,
  handwash,
  dressup,
  bedtime,
  // おしごと ごっこ
  barber,
  firefighter,
  carwash,
  carpenter,
  busDriver,
  // かんがえる あそび
  parentChild,
  shadow,
  sizes,
  memory,
  clock,
  maze,
];
