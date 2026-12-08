// Liga Nusantara — mesin laga: fisika bola, AI posisi, stamina, formasi,
// cuaca, Tendangan Garuda, adu penalti, medali + klasemen piala.
// Ditulis dari nol untuk entri v2; tanpa ketergantungan file v1.

import { TEAMS, STADIUMS, WEATHERS, FORMATIONS, MODES, MEDALS, PLAYER_NAMES, GARUDA } from './data.js';
import { LINES, pickLine, fillLine } from './commentary.js';

export const PITCH = { x: 90, y: 100, w: 1100, h: 520 };
export const GOAL_HALF = 58;
export const GOAL_DEPTH = 30;
export const W = 1280;
export const H = 720;

// Layout menu (dipakai render + klik mouse): satu sumber kebenaran.
export const MENU = {
  modeCards: MODES.map((m, i) => ({ x: 110 + i * 370, y: 235, w: 340, h: 100 })),
  teamRowY: 350, teamRowH: 42,
  startBtn: { x: 490, y: 575, w: 300, h: 52 },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }

export class LigaGame {
  constructor(seed = 20261208) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.screen = 'menu'; // menu | match | penalty | fulltime | table
    this.modeIdx = 0;
    this.homeIdx = 0;
    this.awayIdx = 1;
    this.stadiumIdx = 0;
    this.weatherIdx = 0;
    this.formationIdx = 1;
    this.menuFocus = 0; // 0 mode, 1 tim kandang, 2 tim tandang, 3 stadion, 4 cuaca, 5 formasi, 6 mulai
    this.players = [];
    this.ball = { x: 640, y: 360, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null, prevTouch: null };
    this.score = [0, 0];
    this.clockMin = 0;
    this.realElapsed = 0;
    this.kickoffTimer = 0;
    this.goalBanner = 0;
    this.goalText = '';
    this.comment = 'Selamat datang di Liga Nusantara!';
    this.commentTimer = 0;
    this.charge = { active: false, level: 0, ticked: 0 };
    this.freezeCharge = false; // preset screenshot: meter tampil tanpa lepas
    this.garudaTrail = [];
    this.stats = this.freshStats();
    this.crowd = 0.25;
    this.rainDrops = [];
    for (let i = 0; i < 130; i++) this.rainDrops.push({ x: this.rng() * W, y: this.rng() * H, s: 500 + this.rng() * 300 });
    this.penalty = null;
    this.standings = [];
    this.medals = [];
    this.winner = null;
    this.events = [];
    this.onEvent = null; // diisi main.js: (type, data) => suara
  }

  freshStats() {
    return { goals: {}, assists: {}, saves: {}, shots: {}, tackles: {} };
  }

  get mode() { return MODES[this.modeIdx]; }
  get homeTeam() { return TEAMS[this.homeIdx]; }
  get awayTeam() { return TEAMS[this.awayIdx]; }
  get stadium() { return STADIUMS[this.stadiumIdx]; }
  get weather() { return WEATHERS[this.weatherIdx]; }
  get formation() { return FORMATIONS[this.formationIdx]; }

  emit(type, data) { if (this.onEvent) this.onEvent(type, data); this.events.push({ type, ...data }); }

  say(kind, vars = {}) {
    const base = { timA: this.homeTeam.name, timB: this.awayTeam.name, stadion: this.stadium.name,
      tim: this.homeTeam.name, skor: `${this.score[0]} - ${this.score[1]}` };
    this.comment = fillLine(pickLine(LINES[kind], this.rng), { ...base, ...vars });
    this.commentTimer = 5;
  }

  buildTeam(side, teamIdx) {
    const team = TEAMS[teamIdx];
    const n = this.mode.players;
    const slots = this.formation[n === 3 ? 'three' : 'five'];
    const out = [];
    const flip = side === 1 ? -1 : 1;
    const cx = PITCH.x + PITCH.w / 2;
    const cy = PITCH.y + PITCH.h / 2;
    // Kiper
    out.push(this.makePlayer(side, 0, 'GK', team, side === 0 ? PITCH.x + 26 : PITCH.x + PITCH.w - 26, cy));
    for (let i = 0; i < slots.length; i++) {
      const [fx, fy] = slots[i];
      const role = i === slots.length - 1 && n === 5 ? 'FW' : (i === 0 ? 'DF' : 'MF');
      const hx = side === 0 ? PITCH.x + fx * PITCH.w : PITCH.x + (1 - fx) * PITCH.w;
      const hy = PITCH.y + fy * PITCH.h;
      out.push(this.makePlayer(side, i + 1, role, team, hx, hy));
    }
    return out;
  }

  makePlayer(side, idx, role, team, x, y) {
    const name = PLAYER_NAMES[(this.rng() * PLAYER_NAMES.length) | 0] + ' ' + team.short;
    const base = role === 'GK' ? 200 : 205 + (team.speed - 82) * 1.2;
    return { side, idx, name, role, team, x, y, vx: 0, vy: 0, homeX: x, homeY: y,
      stamina: 100, speed: base, facing: side === 0 ? 1 : -1, controlled: false };
  }

  startMatch() {
    this.players = [...this.buildTeam(0, this.homeIdx), ...this.buildTeam(1, this.awayIdx)];
    this.ball = { x: 640, y: 360, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null, prevTouch: null };
    this.score = [0, 0];
    this.clockMin = 0;
    this.realElapsed = 0;
    this.stats = this.freshStats();
    this.garudaTrail = [];
    this.charge = { active: false, level: 0, ticked: 0 };
    this.crowd = 0.25;
    this.winner = null;
    this.medals = [];
    this.kickoffTimer = 1.2;
    if (this.mode.id === 'penalti') { this.startPenalty(); return; }
    this.screen = 'match';
    this.say('kickoff');
    if (this.weather.id === 'hujan') this.say('rain');
    this.emit('whistle', {});
    this.pickControlled();
  }

  pickControlled() {
    for (const p of this.players) p.controlled = false;
    const home = this.players.filter((p) => p.side === 0 && p.role !== 'GK');
    let best = home[0], bd = 1e9;
    for (const p of home) { const d = dist(p.x, p.y, this.ball.x, this.ball.y); if (d < bd) { bd = d; best = p; } }
    if (best) best.controlled = true;
  }

  controlledPlayer() { return this.players.find((p) => p.controlled) || null; }

  // ---- Tendangan Garuda: tahan = charge, lepas = tembak ----
  garudaShoot(player, power01) {
    const w = this.weather;
    const power = (430 + power01 * 560) * w.shotPower;
    const aim = player.side === 0 ? 1 : -1;
    const targetY = 360 + (this.rng() - 0.5) * 70;
    const dx = (aim > 0 ? PITCH.x + PITCH.w : PITCH.x) - player.x;
    const dy = targetY - player.y;
    const base = Math.atan2(dy, dx);
    const spread = power01 * 0.34 * (this.rng() < 0.5 ? -1 : 1) + (this.rng() - 0.5) * 0.08;
    const ang = base + spread;
    this.ball.vx = Math.cos(ang) * power;
    this.ball.vy = Math.sin(ang) * power;
    this.ball.vz = 160 + power01 * 260;
    this.ball.z = 0;
    this.ball.owner = null;
    this.ball.lastTouch = player;
    this.stats.shots[player.name] = (this.stats.shots[player.name] || 0) + 1;
    this.garudaTrail = [{ x: player.x, y: player.y, life: 0.6, hot: power01 > 0.55 }];
    this.say('garuda', { pemain: player.name, tim: player.team.name });
    this.emit('kick', { power: power01 });
    if (power01 > 0.85) this.emit('garuda', {});
  }

  passBall(player) {
    const mates = this.players.filter((p) => p.side === player.side && p !== player);
    let best = mates[0], bd = 1e9;
    const fwd = player.side === 0 ? 1 : -1;
    for (const m of mates) {
      const ahead = (m.x - player.x) * fwd;
      const d = dist(m.x, m.y, player.x, player.y) - Math.max(0, ahead) * 0.4;
      if (d < bd) { bd = d; best = m; }
    }
    if (!best) return;
    const dx = best.x - this.ball.x, dy = best.y - this.ball.y;
    const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    this.ball.vx = (dx / d) * 560;
    this.ball.vy = (dy / d) * 560;
    this.ball.vz = 60;
    this.ball.owner = null;
    this.ball.prevTouch = this.ball.lastTouch;
    this.ball.lastTouch = player;
    this.say('pass', { pemain: player.name, tim: player.team.name });
    this.emit('pass', {});
  }

  // ---- update utama ----
  update(dt, input) {
    dt = Math.min(dt, 0.05);
    if (this.commentTimer > 0) this.commentTimer -= dt;
    if (this.crowd > 0.25) this.crowd = Math.max(0.25, this.crowd - dt * 0.08);
    if (this.screen === 'match') this.updateMatch(dt, input);
    else if (this.screen === 'penalty') this.updatePenalty(dt, input);
    // hujan selalu bergerak
    if (this.weather.rain) for (const d of this.rainDrops) { d.y += d.s * dt; d.x -= d.s * dt * 0.25; if (d.y > H) { d.y = -10; d.x = this.rng() * (W + 200); } }
    for (const t of this.garudaTrail) t.life -= dt;
    this.garudaTrail = this.garudaTrail.filter((t) => t.life > 0);
  }

  updateMatch(dt, input) {
    const w = this.weather;
    this.realElapsed += dt;
    this.clockMin = (this.realElapsed / this.mode.realSeconds) * this.mode.minutes;
    if (this.kickoffTimer > 0) { this.kickoffTimer -= dt; return; }
    if (this.goalBanner > 0) this.goalBanner -= dt;

    const me = this.controlledPlayer();
    // --- input pemain ---
    if (me) {
      let ax = 0, ay = 0;
      if (input.left) ax -= 1;
      if (input.right) ax += 1;
      if (input.up) ay -= 1;
      if (input.down) ay += 1;
      const mag = Math.hypot(ax, ay) || 1;
      const sprint = input.sprint && me.stamina > 5 && (ax || ay);
      if (sprint) me.stamina = Math.max(0, me.stamina - 26 * dt);
      else me.stamina = Math.min(100, me.stamina + 9 * dt);
      const tired = me.stamina < 20 ? 0.72 : 1;
      const sp = me.speed * (sprint ? 1.45 : 1) * w.playerSpeed * tired * (this.ball.owner === me ? 0.92 : 1);
      me.vx += (ax / mag) * sp * 6 * dt;
      me.vy += (ay / mag) * sp * 6 * dt;
      if (ax || ay) me.facing = ax !== 0 ? Math.sign(ax) : me.facing;
      // Tendangan Garuda: tahan Spasi untuk charge
      if (input.spaceHeld && this.ball.owner === me && !this.charge.active) {
        this.charge.active = true; this.charge.level = 0; this.charge.ticked = 0;
      }
      if (this.charge.active && !this.freezeCharge) {
        if (input.spaceHeld && this.ball.owner === me) {
          this.charge.level = Math.min(1, this.charge.level + dt / 1.15);
          const tick = Math.floor(this.charge.level * 8);
          if (tick > this.charge.ticked) { this.charge.ticked = tick; this.emit('chargeTick', { level: this.charge.level }); }
        } else {
          const lvl = this.charge.level;
          this.charge.active = false; this.charge.level = 0;
          if (this.ball.owner === me) this.garudaShoot(me, lvl);
        }
      }
      if (input.passPressed) { input.passPressed = false; if (this.ball.owner === me) this.passBall(me); }
    }
    if (input.spaceReleased) input.spaceReleased = false;

    // --- AI ---
    this.updateAI(dt);

    // --- gerak pemain ---
    for (const p of this.players) {
      p.vx *= Math.pow(0.12, dt);
      p.vy *= Math.pow(0.12, dt);
      p.x = clamp(p.x + p.vx * dt, PITCH.x + 12, PITCH.x + PITCH.w - 12);
      p.y = clamp(p.y + p.vy * dt, PITCH.y + 12, PITCH.y + PITCH.h - 12);
    }

    // --- bola ---
    this.updateBall(dt);

    // --- akhir laga ---
    if (this.realElapsed >= this.mode.realSeconds) this.finishMatch();
  }

  updateAI(dt) {
    const w = this.weather;
    const ball = this.ball;
    const ownerSide = ball.owner ? ball.owner.side : null;
    for (const p of this.players) {
      if (p.controlled) continue;
      let tx = p.homeX, ty = p.homeY;
      const isChaser = this.nearestOutfield(p.side, ball.x, ball.y) === p;
      if (p.role === 'GK') {
        // Kiper: ikuti garis bola, maju bila bola dekat
        tx = p.side === 0 ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
        ty = clamp(ball.y, 360 - 70, 360 + 70);
        if (dist(ball.x, ball.y, tx, ty) < 190) { tx = ball.x + (p.side === 0 ? 14 : -14); ty = ball.y; }
      } else if (ownerSide === null || ownerSide !== p.side) {
        if (isChaser) { tx = ball.x; ty = ball.y; }
        else { tx = p.homeX + (ball.x - p.homeX) * 0.32; ty = p.homeY + (ball.y - p.homeY) * 0.32; }
      } else {
        // Tim menguasai bola: buka ruang ke depan
        const fwd = p.side === 0 ? 1 : -1;
        tx = clamp(p.homeX + fwd * 70 + (ball.x - p.homeX) * 0.18, PITCH.x + 20, PITCH.x + PITCH.w - 20);
        ty = clamp(p.homeY + (ball.y - p.homeY) * 0.22, PITCH.y + 20, PITCH.y + PITCH.h - 20);
      }
      const dx = tx - p.x, dy = ty - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const sp = p.speed * 0.82 * w.playerSpeed * (p.stamina < 20 ? 0.72 : 1);
        p.vx += (dx / d) * sp * 5 * dt;
        p.vy += (dy / d) * sp * 5 * dt;
        p.facing = dx !== 0 ? Math.sign(dx) : p.facing;
      }
      p.stamina = Math.min(100, p.stamina + 6 * dt);
    }
  }

  nearestOutfield(side, x, y) {
    let best = null, bd = 1e9;
    for (const p of this.players) {
      if (p.side !== side || p.role === 'GK') continue;
      const d = dist(p.x, p.y, x, y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  updateBall(dt) {
    const b = this.ball;
    const w = this.weather;
    if (b.owner) {
      // Dribel: bola menempel di depan pemilik
      const o = b.owner;
      b.x = o.x + o.facing * 17;
      b.y = o.y + 4;
      b.vx = 0; b.vy = 0;
      // Rebut: lawan yang menempel bisa mencuri
      for (const p of this.players) {
        if (p.side === o.side) continue;
        if (dist(p.x, p.y, b.x, b.y) < 19 && this.rng() < dt * 1.1) {
          const prev = b.owner;
          b.owner = p;
          this.stats.tackles[p.name] = (this.stats.tackles[p.name] || 0) + 1;
          this.say('tackle', { pemain: p.name });
          this.emit('tackle', {});
          if (p.side === 0) this.pickControlled();
          break;
        }
      }
      return;
    }
    // Fisika: gesekan tergantung cuaca (hujan = bola lebih licin, meluncur jauh)
    const damp = Math.pow(w.friction, dt * 10);
    b.vx *= damp; b.vy *= damp;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.z > 0 || b.vz > 0) {
      b.vz -= 520 * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) { b.z = 0; b.vz = 0; }
    }
    if (this.garudaTrail.length && (Math.abs(b.vx) > 200 || Math.abs(b.vy) > 200)) {
      this.garudaTrail.push({ x: b.x, y: b.y, life: 0.45, hot: true });
      if (this.garudaTrail.length > 26) this.garudaTrail.shift();
    }
    // Pantul dinding, kecuali mulut gawang
    const inMouth = Math.abs(b.y - 360) < GOAL_HALF;
    if (b.y < PITCH.y + 9) { b.y = PITCH.y + 9; b.vy = Math.abs(b.vy) * 0.7; }
    if (b.y > PITCH.y + PITCH.h - 9) { b.y = PITCH.y + PITCH.h - 9; b.vy = -Math.abs(b.vy) * 0.7; }
    if (b.x < PITCH.x + 9 && !inMouth) { b.x = PITCH.x + 9; b.vx = Math.abs(b.vx) * 0.7; }
    if (b.x > PITCH.x + PITCH.w - 9 && !inMouth) { b.x = PITCH.x + PITCH.w - 9; b.vx = -Math.abs(b.vx) * 0.7; }

    // Gol?
    if (b.x < PITCH.x - GOAL_DEPTH && inMouth) { this.registerGoal(1); return; }
    if (b.x > PITCH.x + PITCH.w + GOAL_DEPTH && inMouth) { this.registerGoal(0); return; }
    // Bola mati di luar mulut gawang: tendang kembali
    if (b.x < PITCH.x - 4 || b.x > PITCH.x + PITCH.w + 4) { b.x = clamp(b.x, PITCH.x + 20, PITCH.x + PITCH.w - 20); b.vx = -b.vx * 0.4; }

    // Kiper menyelamatkan tembakan keras
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 380) {
      for (const p of this.players) {
        if (p.role !== 'GK') continue;
        if (dist(p.x, p.y, b.x, b.y) < 42) {
          b.vx = -b.vx * 0.45 + (this.rng() - 0.5) * 200;
          b.vy = (this.rng() - 0.5) * 320;
          b.vz = 120;
          this.stats.saves[p.name] = (this.stats.saves[p.name] || 0) + 1;
          this.say('save', { tim: p.team.name });
          this.emit('save', {});
          this.crowd = Math.max(this.crowd, 0.6);
          break;
        }
      }
    }
    // Rebut bola lepas / kuasai bola lambat
    if (speed < 420) {
      let best = null, bd = 1e9;
      for (const p of this.players) {
        const d = dist(p.x, p.y, b.x, b.y);
        if (d < bd) { bd = d; best = p; }
      }
      if (best && bd < 20) {
        b.prevTouch = b.lastTouch;
        b.lastTouch = best;
        b.owner = best;
        b.vx = 0; b.vy = 0;
        if (best.side === 0) this.pickControlled();
      }
    }
    // Tembakan melenceng jauh dari gawang = nyaris
    if (speed > 500 && (b.x < PITCH.x + 4 || b.x > PITCH.x + PITCH.w - 4) && !inMouth && this.rng() < 0.02) {
      this.say('nearMiss', { pemain: (b.lastTouch && b.lastTouch.name) || 'Striker' });
    }
  }

  registerGoal(side) {
    this.score[side] += 1;
    const scorer = this.ball.lastTouch;
    const assister = this.ball.prevTouch && this.ball.prevTouch.side === side && this.ball.prevTouch !== scorer ? this.ball.prevTouch : null;
    if (scorer && scorer.side === side) {
      this.stats.goals[scorer.name] = (this.stats.goals[scorer.name] || 0) + 1;
      if (assister) this.stats.assists[assister.name] = (this.stats.assists[assister.name] || 0) + 1;
    }
    this.goalBanner = 2.6;
    this.goalText = 'GOOOL!';
    this.crowd = 1;
    this.say('goal', { pemain: scorer ? scorer.name : 'Striker', tim: side === 0 ? this.homeTeam.name : this.awayTeam.name });
    this.emit('goal', { side, score: [...this.score] });
    this.resetKickoff();
  }

  resetKickoff() {
    for (const p of this.players) { p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.stamina = Math.min(100, p.stamina + 15); }
    this.ball = { x: 640, y: 360, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null, prevTouch: null };
    this.charge = { active: false, level: 0, ticked: 0 };
    this.kickoffTimer = 1.0;
    this.pickControlled();
  }

  finishMatch() {
    this.winner = this.score[0] === this.score[1] ? null : (this.score[0] > this.score[1] ? 0 : 1);
    this.computeMedals();
    this.buildStandings();
    this.screen = 'fulltime';
    this.say('fulltime', { tim: this.winner === null ? 'Kedua tim' : (this.winner === 0 ? this.homeTeam.name : this.awayTeam.name) });
    this.emit('whistleLong', {});
    this.emit('fulltime', { score: [...this.score] });
  }

  computeMedals() {
    const top = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1])[0] || null;
    const g = top(this.stats.goals), s = top(this.stats.saves), a = top(this.stats.assists);
    this.medals = [];
    if (g) this.medals.push({ ...MEDALS[0], winner: g[0], value: g[1] });
    if (s) this.medals.push({ ...MEDALS[1], winner: s[0], value: s[1] });
    if (a) this.medals.push({ ...MEDALS[2], winner: a[0], value: a[1] });
  }

  buildStandings() {
    // Klasemen Piala Nusantara: laga lain disimulasi deterministik (seeded),
    // hasil tim pemain diambil dari laga yang baru dimainkan.
    const table = TEAMS.map((t, i) => ({ name: t.name, short: t.short, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, idx: i }));
    const srng = mulberry32(this.seed + 77);
    const add = (a, b, ga, gb) => {
      table[a].p++; table[b].p++;
      table[a].gf += ga; table[a].ga += gb; table[b].gf += gb; table[b].ga += ga;
      if (ga > gb) { table[a].w++; table[b].l++; table[a].pts += 3; }
      else if (ga < gb) { table[b].w++; table[a].l++; table[b].pts += 3; }
      else { table[a].d++; table[b].d++; table[a].pts++; table[b].pts++; }
    };
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
      if ((i === this.homeIdx && j === this.awayIdx) || (i === this.awayIdx && j === this.homeIdx)) continue;
      if (srng() < 0.3) continue; // tidak semua pasangan sudah main
      const ga = Math.floor(srng() * 4), gb = Math.floor(srng() * 4);
      add(i, j, ga, gb);
    }
    add(this.homeIdx, this.awayIdx, this.score[0], this.score[1]);
    table.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
    this.standings = table;
  }

  // ---- Adu Penalti ----
  startPenalty() {
    this.screen = 'penalty';
    this.players = [...this.buildTeam(0, this.homeIdx), ...this.buildTeam(1, this.awayIdx)];
    this.score = [0, 0];
    this.penalty = {
      round: 1, turn: 'shoot', phase: 'aim', aimX: 0, aimY: 0, power: 0, charging: false,
      gkX: 0, result: null, timer: 0, log: [], suddenDeath: false, shooter: null, keeper: null,
    };
    this.setupPenaltyTurn();
    this.say('kickoff');
  }

  setupPenaltyTurn() {
    const pen = this.penalty;
    pen.phase = 'aim';
    pen.aimX = 0; pen.aimY = 0; pen.power = 0; pen.charging = false; pen.result = null; pen.gkX = 0;
    const gx = PITCH.x + PITCH.w - 26;
    if (pen.turn === 'shoot') {
      pen.shooter = this.players.find((p) => p.side === 0 && p.role === 'FW') || this.players[1];
      pen.keeper = this.players.find((p) => p.side === 1 && p.role === 'GK');
      pen.shooter.x = 640; pen.shooter.y = 470;
      pen.keeper.x = gx; pen.keeper.y = 360;
      this.ball.x = 640; this.ball.y = 440; this.ball.vx = 0; this.ball.vy = 0; this.ball.z = 0;
    } else {
      pen.shooter = this.players.find((p) => p.side === 1 && p.role === 'FW') || this.players[6];
      pen.keeper = this.players.find((p) => p.side === 0 && p.role === 'GK');
      pen.shooter.x = 640; pen.shooter.y = 470;
      pen.keeper.x = PITCH.x + 26; pen.keeper.y = 360;
      this.ball.x = 640; this.ball.y = 440; this.ball.vx = 0; this.ball.vy = 0; this.ball.z = 0;
    }
  }

  updatePenalty(dt, input) {
    const pen = this.penalty;
    if (!pen) return;
    if (pen.phase === 'aim') {
      if (pen.turn === 'shoot') {
        if (input.left) pen.aimX = clamp(pen.aimX - dt * 1.6, -1, 1);
        if (input.right) pen.aimX = clamp(pen.aimX + dt * 1.6, -1, 1);
        if (input.up) pen.aimY = clamp(pen.aimY - dt * 1.4, -1, 1);
        if (input.down) pen.aimY = clamp(pen.aimY + dt * 1.4, -1, 1);
        if (input.spaceHeld) { pen.charging = true; pen.power = Math.min(1, pen.power + dt / 1.1); }
        else if (pen.charging) { pen.charging = false; this.resolvePlayerShot(); }
      } else {
        // Bertahan: gerakkan kiper, Spasi = loncat
        if (input.left) pen.gkX = clamp(pen.gkX - dt * 2.2, -1, 1);
        if (input.right) pen.gkX = clamp(pen.gkX + dt * 2.2, -1, 1);
        if (input.spacePressed) { input.spacePressed = false; this.resolveAiShot(); }
      }
    } else if (pen.phase === 'flight') {
      pen.timer -= dt;
      this.ball.x += this.ball.vx * dt;
      this.ball.y += this.ball.vy * dt;
      if (pen.timer <= 0) this.afterPenaltyKick();
    } else if (pen.phase === 'done') {
      pen.timer -= dt;
      if (pen.timer <= 0) this.nextPenaltyTurn();
    }
    if (input.spacePressed) input.spacePressed = false;
    if (input.passPressed) input.passPressed = false;
  }

  resolvePlayerShot() {
    const pen = this.penalty;
    const dive = (this.rng() * 2 - 1); // kiper AI menebak arah
    pen.gkX = dive;
    const targetX = PITCH.x + PITCH.w + 10;
    const targetY = 360 + pen.aimX * 46 + pen.aimY * 20;
    const miss = Math.abs(pen.aimX) > 0.92 || pen.power < 0.12;
    const saved = !miss && Math.abs(dive - pen.aimX) < 0.3;
    const scored = !miss && !saved;
    this.ball.vx = (targetX - this.ball.x) * 3.2;
    this.ball.vy = (targetY - this.ball.y) * 3.2;
    this.ball.vz = 90;
    pen.phase = 'flight'; pen.timer = 0.55;
    pen.result = scored ? 'GOL' : (saved ? 'DITEPIS' : 'MELENCENG');
    if (scored) { this.score[0]++; this.say('penaltyGoal', { pemain: pen.shooter.name, tim: this.homeTeam.name }); this.emit('goal', { side: 0, score: [...this.score] }); }
    else { this.say('penaltySave', { tim: this.awayTeam.name }); this.emit('save', {}); }
    pen.log.push(`Ronde ${pen.round} • ${this.homeTeam.short} tendang: ${pen.result}`);
  }

  resolveAiShot() {
    const pen = this.penalty;
    const aim = (this.rng() * 2 - 1);
    const targetX = PITCH.x - 10;
    const targetY = 360 + aim * 46;
    const saved = Math.abs(pen.gkX - aim) < 0.32;
    const scored = !saved;
    this.ball.vx = (targetX - this.ball.x) * 3.2;
    this.ball.vy = (targetY - this.ball.y) * 3.2;
    this.ball.vz = 90;
    pen.phase = 'flight'; pen.timer = 0.55;
    pen.result = scored ? 'GOL' : 'DITEPIS';
    if (scored) { this.score[1]++; this.say('penaltyGoal', { pemain: pen.shooter.name, tim: this.awayTeam.name }); this.emit('goal', { side: 1, score: [...this.score] }); }
    else {
      this.stats.saves[pen.keeper.name] = (this.stats.saves[pen.keeper.name] || 0) + 1;
      this.say('penaltySave', { tim: this.homeTeam.name }); this.emit('save', {});
    }
    pen.log.push(`Ronde ${pen.round} • ${this.awayTeam.short} tendang: ${pen.result}`);
  }

  afterPenaltyKick() {
    const pen = this.penalty;
    pen.phase = 'done'; pen.timer = 1.1;
  }

  nextPenaltyTurn() {
    const pen = this.penalty;
    if (pen.turn === 'shoot') { pen.turn = 'defend'; this.setupPenaltyTurn(); return; }
    pen.turn = 'shoot';
    pen.round++;
    if (pen.round > 5) {
      if (this.score[0] !== this.score[1]) { this.finishPenalty(); return; }
      pen.suddenDeath = true;
      pen.round = 6; // sudden death memakai ronde 6+
      if (pen.log.length > 2 && pen.log[pen.log.length - 1].includes('sudden')) { /* lanjut */ }
      pen.log.push('Sudden death! Tendangan penentuan.');
    }
    if (pen.suddenDeath && pen.round > 6) {
      // sudden death: tiap pasangan tendangan selesai, cek pemenang
      if (this.score[0] !== this.score[1]) { this.finishPenalty(); return; }
    }
    this.setupPenaltyTurn();
  }

  finishPenalty() {
    this.winner = this.score[0] > this.score[1] ? 0 : 1;
    this.computeMedals();
    this.buildStandings();
    this.screen = 'fulltime';
    this.say('fulltime', { tim: this.winner === 0 ? this.homeTeam.name : this.awayTeam.name });
    this.emit('whistleLong', {});
    this.emit('fulltime', { score: [...this.score] });
  }

  // ---- menu ----
  menuMove(dir) {
    const order = ['mode', 'home', 'away', 'stadium', 'weather', 'formation', 'start'];
    this.menuFocus = (this.menuFocus + dir + order.length) % order.length;
    this.emit('click', {});
  }

  menuAdjust(dir) {
    const f = this.menuFocus;
    if (f === 0) this.modeIdx = (this.modeIdx + dir + MODES.length) % MODES.length;
    else if (f === 1) this.homeIdx = (this.homeIdx + dir + TEAMS.length) % TEAMS.length;
    else if (f === 2) this.awayIdx = (this.awayIdx + dir + TEAMS.length) % TEAMS.length;
    else if (f === 3) this.stadiumIdx = (this.stadiumIdx + dir + STADIUMS.length) % STADIUMS.length;
    else if (f === 4) this.weatherIdx = (this.weatherIdx + dir + WEATHERS.length) % WEATHERS.length;
    else if (f === 5) this.formationIdx = (this.formationIdx + dir + FORMATIONS.length) % FORMATIONS.length;
    else if (f === 6 && dir !== 0) this.startMatch();
    if (this.homeIdx === this.awayIdx) this.awayIdx = (this.awayIdx + 1) % TEAMS.length;
    this.emit('click', {});
  }

  menuClick(x, y) {
    for (let i = 0; i < MENU.modeCards.length; i++) {
      const c = MENU.modeCards[i];
      if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) { this.modeIdx = i; this.menuFocus = 0; this.emit('click', {}); return; }
    }
    const b = MENU.startBtn;
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { this.startMatch(); return; }
    // Klik baris tim/stadion/cuaca/formasi: geser pilihan
    if (y >= MENU.teamRowY && y <= MENU.teamRowY + MENU.teamRowH * 5) {
      const row = Math.floor((y - MENU.teamRowY) / MENU.teamRowH);
      this.menuFocus = row + 1;
      this.menuAdjust(1);
    }
  }

  // ---- hook uji (dipakai playtest headless, bukan jalan pintas main) ----
  debugSetClock(min) {
    if (this.screen !== 'match') return;
    this.realElapsed = (min / this.mode.minutes) * this.mode.realSeconds;
  }
  debugGoal(side) {
    if (this.screen !== 'match') return;
    this.ball.lastTouch = this.players.find((p) => p.side === side && p.role === 'FW') || null;
    this.ball.prevTouch = null;
    this.registerGoal(side);
  }
  debugEnd() { if (this.screen === 'match') this.finishMatch(); }
  debugPenaltyFinish() {
    if (this.screen !== 'penalty' || !this.penalty) return;
    while (this.screen === 'penalty') {
      const pen = this.penalty;
      if (pen.phase === 'aim' && pen.turn === 'shoot') this.resolvePlayerShot();
      else if (pen.phase === 'aim' && pen.turn === 'defend') this.resolveAiShot();
      else if (pen.phase === 'flight') this.afterPenaltyKick();
      else if (pen.phase === 'done') this.nextPenaltyTurn();
    }
  }
}

export { GARUDA, MEDALS };
