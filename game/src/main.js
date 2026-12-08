// Liga Nusantara — bootstrap: input keyboard + mouse, loop game,
// preset screenshot (?shot=), dan hook uji untuk playtest headless.

import { LigaGame, MENU } from './engine.js';
import { render } from './render.js';
import { SoundSynth } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261208);
const game = new LigaGame(seed);
const sound = new SoundSynth();

game.onEvent = (type, data) => {
  sound.resume();
  if (type === 'click') sound.click();
  else if (type === 'kick') sound.kick(data ? data.power || 0.5 : 0.5);
  else if (type === 'pass') sound.pass();
  else if (type === 'goal') sound.goalCheer();
  else if (type === 'save') sound.saveCheer();
  else if (type === 'whistle') sound.whistle(false);
  else if (type === 'whistleLong') sound.whistle(true);
  else if (type === 'chargeTick') sound.chargeTick(data ? data.level : 0);
};

const input = {
  up: false, down: false, left: false, right: false, sprint: false,
  spaceHeld: false, spacePressed: false, spaceReleased: false, passPressed: false,
};

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  sound.resume();
  if (KEYMAP[e.code]) input[KEYMAP[e.code]] = true;
  if (e.code === 'Space') {
    if (!e.repeat) { input.spacePressed = true; input.spaceHeld = true; }
  }
  if (e.code === 'KeyX' && !e.repeat) input.passPressed = true;
  if (e.repeat) return;
  if (e.code === 'Enter') {
    if (game.screen === 'menu') game.startMatch();
    else if (game.screen === 'fulltime') game.screen = 'table';
  }
  if (game.screen === 'menu') {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') game.menuMove(-1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') game.menuMove(1);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') game.menuAdjust(-1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') game.menuAdjust(1);
  } else if (game.screen === 'fulltime' || game.screen === 'table') {
    if (e.code === 'KeyT') game.screen = 'table';
    else if (e.code === 'KeyR') game.startMatch();
    else if (e.code === 'KeyM') { game.screen = 'menu'; }
  }
  if (e.code === 'KeyM' && e.ctrlKey) sound.muted = !sound.muted;
});

window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false;
  if (e.code === 'Space') { input.spaceHeld = false; input.spaceReleased = true; }
});

canvas.addEventListener('click', (e) => {
  sound.resume();
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 1280;
  const y = ((e.clientY - rect.top) / rect.height) * 720;
  if (game.screen === 'menu') game.menuClick(x, y);
  else if (game.screen === 'fulltime') {
    if (y >= 600 && y <= 652) {
      if (x >= 290 && x < 450) game.screen = 'table';
      else if (x >= 560 && x < 720) game.startMatch();
      else if (x >= 830 && x < 990) game.screen = 'menu';
    }
  } else if (game.screen === 'table') {
    if (x >= 490 && x <= 790 && y >= 600 && y <= 652) game.screen = 'menu';
  }
});

// ---- preset screenshot: render deterministik dari kode game sendiri ----
function applyShot(shot) {
  if (shot === 'menu') return; // menu default
  if (shot === 'rain') {
    game.modeIdx = 0; game.homeIdx = 0; game.awayIdx = 1;
    game.stadiumIdx = 1; game.weatherIdx = 1; game.formationIdx = 0;
    game.startMatch();
    game.debugSetClock(34.2);
    game.debugGoal(0);
    game.kickoffTimer = 0;
    game.goalBanner = 0;
    const me = game.controlledPlayer();
    if (me) { game.ball.owner = me; game.charge.active = true; game.charge.level = 0.72; game.freezeCharge = true; }
    game.comment = 'Hujan deras mengguyur Stadion Bahari! Tendangan Garuda siap dilepas!';
  } else if (shot === 'penalty') {
    game.modeIdx = 2; game.homeIdx = 0; game.awayIdx = 3;
    game.stadiumIdx = 0; game.weatherIdx = 0;
    game.startMatch();
    game.score = [2, 2];
    game.penalty.round = 4;
    game.penalty.turn = 'shoot';
    game.penalty.log = ['Ronde 1 • GRD tendang: GOL', 'Ronde 1 • BNT tendang: GOL', 'Ronde 2 • GRD tendang: DITEPIS', 'Ronde 2 • BNT tendang: GOL', 'Ronde 3 • GRD tendang: GOL', 'Ronde 3 • BNT tendang: DITEPIS'];
    game.comment = 'Adu penalti! Ronde keempat, skor 2-2. Semua mata tertuju pada eksekutor!';
  } else if (shot === 'table') {
    game.modeIdx = 0; game.homeIdx = 0; game.awayIdx = 4;
    game.stadiumIdx = 0; game.weatherIdx = 0;
    game.startMatch();
    game.debugGoal(0);
    game.debugGoal(0);
    game.debugGoal(1);
    game.debugEnd();
    game.screen = 'table';
    game.comment = 'FULL TIME! Garuda Merah menang 2-1 atas Harimau Sumatra!';
  }
}

applyShot(params.get('shot') || '');

// ---- hook uji (playtest headless) ----
window.LIGA_TEST = {
  game,
  state: () => ({
    screen: game.screen,
    mode: game.mode.id,
    score: [...game.score],
    clockMin: game.clockMin,
    comment: game.comment,
    homeTeam: game.homeTeam.name,
    awayTeam: game.awayTeam.name,
    stadium: game.stadium.name,
    weather: game.weather.id,
    medals: game.medals.map((m) => m.name),
    standings: game.standings.map((t) => `${t.name}:${t.pts}`),
    penalty: game.penalty ? { round: game.penalty.round, turn: game.penalty.turn, phase: game.penalty.phase, log: game.penalty.log } : null,
    players: game.players.length,
    ball: { x: Math.round(game.ball.x), y: Math.round(game.ball.y), owner: game.ball.owner ? game.ball.owner.name : null },
  }),
  startMatch: (opts = {}) => {
    if (opts.mode !== undefined) game.modeIdx = opts.mode;
    if (opts.home !== undefined) game.homeIdx = opts.home;
    if (opts.away !== undefined) game.awayIdx = opts.away;
    if (opts.stadium !== undefined) game.stadiumIdx = opts.stadium;
    if (opts.weather !== undefined) game.weatherIdx = opts.weather;
    if (opts.formation !== undefined) game.formationIdx = opts.formation;
    game.startMatch();
  },
  setClock: (min) => game.debugSetClock(min),
  goal: (side) => game.debugGoal(side),
  endMatch: () => game.debugEnd(),
  finishPenalty: () => game.debugPenaltyFinish(),
  showTable: () => { game.screen = 'table'; },
};

// ---- loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    game.update(dt, input);
  } catch (err) {
    console.error('Liga update error:', err);
  }
  try {
    render(ctx, game);
  } catch (err) {
    console.error('Liga render error:', err);
  }
  input.spacePressed = false;
  input.passPressed = false;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
