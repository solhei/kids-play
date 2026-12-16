// 音と声。音はファイルを使わず Web Audio で合成し、声はブラウザの音声合成を使う
import { settings } from './settings.js';

const VOLUME_LEVELS = [0.35, 0.7, 1]; // settings.vol に対応
const SILENCE = 0.0001; // exponentialRamp は 0 を指定できないので、ほぼ無音の値を使う

/** でたらめに鳴らしてもきれいに聞こえる音階（ペンタトニック） */
export const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];

let context = null;
let master = null;
let noiseBuffer = null;

/** 音を出せる状態にする。ブラウザの決まりで、画面をさわったときに呼ぶ必要がある */
export function unlockAudio() {
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    context = new AudioContext();
    master = context.createGain();
    master.connect(context.destination);
    applyVolume();
  }
  if (context.state === 'suspended') context.resume();
}

/** 設定の音量を反映する */
export function applyVolume() {
  if (master) master.gain.value = VOLUME_LEVELS[settings.vol];
}

/**
 * 音を1つ鳴らす
 * @param {number} frequency 高さ（Hz）
 * @param {object} [options]
 * @param {number} [options.duration] 長さ（秒）
 * @param {OscillatorType} [options.type] 音色
 * @param {number} [options.volume] 大きさ（0〜1）
 * @param {number} [options.slide] 鳴り終わりの高さを何倍にするか（2なら1オクターブ上がる）
 * @param {number} [options.delay] 何秒後に鳴らすか
 */
export function tone(
  frequency,
  { duration = 0.4, type = 'sine', volume = 0.25, slide = 1, delay = 0 } = {},
) {
  try {
    unlockAudio();
    const start = context.currentTime + delay;
    const end = start + duration;

    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slide !== 1) oscillator.frequency.exponentialRampToValueAtTime(frequency * slide, end);

    const gain = context.createGain();
    gain.gain.setValueAtTime(SILENCE, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(SILENCE, end);

    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(end + 0.05);
  } catch {
    // 音が出せなくても遊べるようにする
  }
}

/** 「ザッ」「ドーン」のような雑音を鳴らす。cutoff が低いほどこもった音になる */
export function noise({ duration = 0.8, volume = 0.4, cutoff = 900, delay = 0 } = {}) {
  try {
    unlockAudio();
    noiseBuffer ??= createNoiseBuffer();
    const start = context.currentTime + delay;
    const end = start + duration;

    const source = context.createBufferSource();
    source.buffer = noiseBuffer;

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, start);
    filter.frequency.exponentialRampToValueAtTime(80, end);

    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(SILENCE, end);

    source.connect(filter).connect(gain).connect(master);
    source.start(start);
    source.stop(end + 0.05);
  } catch {
    // 音が出せなくても遊べるようにする
  }
}

function createNoiseBuffer() {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

// ---- よく使う効果音 ----

/** ボタンを押した */
export const playTap = () => tone(660, { duration: 0.15, volume: 0.2, slide: 1.5 });

/** ものをつかんだ */
export const playPickUp = () => tone(600, { duration: 0.1, volume: 0.15, slide: 1.5 });

/** ぴったりはまった */
export function playFit() {
  tone(880, { duration: 0.15, type: 'triangle' });
  tone(1320, { duration: 0.25, type: 'triangle', volume: 0.2, delay: 0.12 });
}

/** はまらずに元の場所へもどった */
export const playMiss = () =>
  tone(250, { duration: 0.2, type: 'triangle', volume: 0.12, slide: 0.8 });

/** クイズでまちがえた */
export const playWrong = () =>
  tone(220, { duration: 0.25, type: 'triangle', volume: 0.15, slide: 0.8 });

/** せいかい・クリア */
export function playSuccess() {
  [0, 2, 4, 6].forEach((note, index) =>
    tone(PENTATONIC[note], { duration: 0.3, type: 'triangle', volume: 0.2, delay: index * 0.12 }),
  );
}

// ---- 声 ----

/** 日本語で読み上げる。前の読み上げは止める */
export function speak(text) {
  stopSpeaking();
  if (!settings.voice) return;
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    utterance.rate = 0.9;
    utterance.pitch = 1.4;
    utterance.volume = Math.min(1, VOLUME_LEVELS[settings.vol] + 0.2);
    const japaneseVoice = speechSynthesis.getVoices().find((voice) => /ja/i.test(voice.lang));
    if (japaneseVoice) utterance.voice = japaneseVoice;
    speechSynthesis.speak(utterance);
  } catch {
    // 音声合成がない環境では声なしで遊ぶ
  }
}

export function stopSpeaking() {
  try {
    speechSynthesis.cancel();
  } catch {
    // 音声合成がない環境では何もしない
  }
}

/** 声の一覧は読み込みに時間がかかるので、起動時に準備しておく */
export function prepareVoices() {
  try {
    speechSynthesis.getVoices();
  } catch {
    // 音声合成がない環境では何もしない
  }
}
