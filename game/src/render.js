// Liga Nusantara — render kanvas 2D: lapangan, pemain, bola berjejak batik,
// hujan, papan skor, menu, adu penalti, klasemen + medali.

import { PITCH, GOAL_HALF, GOAL_DEPTH, W, H, MENU } from './engine.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function render(ctx, game) {
  ctx.clearRect(0, 0, W, H);
  if (game.screen === 'menu') return drawMenu(ctx, game);
  drawStadium(ctx, game);
  drawPitch(ctx, game);
  if (game.screen === 'match' || game.screen === 'fulltime') drawMatch(ctx, game);
  if (game.screen === 'penalty') drawPenalty(ctx, game);
  if (game.screen === 'fulltime') drawFulltime(ctx, game);
  if (game.screen === 'table') drawTable(ctx, game);
  if (game.screen !== 'table') drawScoreboard(ctx, game);
  drawCommentary(ctx, game);
  if (game.screen === 'match' && game.charge.active) drawChargeMeter(ctx, game);
  if (game.screen === 'match' && game.kickoffTimer > 0) drawCenterText(ctx, 'KICK-OFF!', '#ffffff');
  if (game.screen === 'match' && game.goalBanner > 0) drawCenterText(ctx, game.goalText, '#ffd700');
  if (game.weather.rain && game.screen !== 'menu') drawRain(ctx, game);
}

function drawStadium(ctx, game) {
  const st = game.stadium;
  ctx.fillStyle = st.night ? '#0b1e3a' : '#8ec9ff';
  ctx.fillRect(0, 0, W, H);
  // Tribun + penonton (titik-titik acak tapi tetap per frame lewat seed posisi)
  ctx.fillStyle = st.night ? '#12294d' : '#3d7a4d';
  ctx.fillRect(0, 0, W, 78);
  ctx.fillRect(0, 648, W, 72);
  for (let i = 0; i < 420; i++) {
    const x = (i * 97.3) % W;
    const y = (i * 57.7) % 70 + (i % 2 === 0 ? 4 : 652);
    const jump = game.crowd > 0.6 && (i % 7 === 0) ? -3 : 0;
    ctx.fillStyle = ['#ff5a5a', '#ffd700', '#ffffff', '#7fd4ff', '#ff9f1c'][(i * 13) % 5];
    ctx.fillRect(x, y + jump, 3, 3);
  }
  if (st.night) {
    for (const fx of [140, 1140]) {
      ctx.fillStyle = 'rgba(255,244,180,0.10)';
      ctx.beginPath(); ctx.moveTo(fx, 0); ctx.lineTo(fx + 60, 0); ctx.lineTo(fx + 120, 130); ctx.lineTo(fx - 60, 130); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff4b4'; ctx.fillRect(fx, 6, 60, 10);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🏟 ${st.name}  •  ${st.crowd.toLocaleString('id-ID')} penonton`, 24, 36);
  ctx.textAlign = 'right';
  ctx.fillText(game.weather.id === 'hujan' ? '🌧 Hujan Deras' : '☀ Cerah', W - 24, 36);
  ctx.textAlign = 'left';
}

function drawPitch(ctx, game) {
  const st = game.stadium;
  const { x, y, w, h } = PITCH;
  // Rumput belang
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? st.grass : st.grass2;
    ctx.fillRect(x + (w / 10) * i, y, w / 10, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Garis tengah + lingkaran tengah
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
  // Kotak penalti + kotak gawang
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 150), y + h / 2 - 150, 150, 300);
    ctx.strokeRect(Math.min(gx, gx + dir * 62), y + h / 2 - 88, 62, 176);
    ctx.beginPath(); ctx.arc(gx + dir * 104, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Sudut
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.stroke();
  }
  // Gawang: tiang + jaring
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? -1 : 1;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL_DEPTH), y + h / 2 - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, y + h / 2 - GOAL_HALF); ctx.lineTo(gx + dir * GOAL_DEPTH, y + h / 2 - GOAL_HALF);
    ctx.lineTo(gx + dir * GOAL_DEPTH, y + h / 2 + GOAL_HALF); ctx.lineTo(gx, y + h / 2 + GOAL_HALF);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(gx + dir * (GOAL_DEPTH * i / 4), y + h / 2 - GOAL_HALF); ctx.lineTo(gx + dir * (GOAL_DEPTH * i / 4), y + h / 2 + GOAL_HALF); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
  }
}

function drawPlayers(ctx, game, list = null) {
  for (const p of list || game.players) {
    const team = p.team;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = p.role === 'GK' ? '#222222' : team.home;
    ctx.fill();
    ctx.lineWidth = p.controlled ? 4 : 2;
    ctx.strokeStyle = p.controlled ? '#ffd700' : team.trim;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.idx + 1), p.x, p.y + 0.5);
    ctx.textBaseline = 'alphabetic';
    if (p.controlled) {
      // Nama + stamina pemain yang dikendalikan
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillStyle = '#ffd700';
      ctx.fillText(p.name, p.x, p.y - 24);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(p.x - 20, p.y - 20, 40, 5);
      ctx.fillStyle = p.stamina < 20 ? '#ff4444' : '#37d67a';
      ctx.fillRect(p.x - 20, p.y - 20, 40 * (p.stamina / 100), 5);
    }
    if (p.role === 'GK') {
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.fillStyle = '#ffd700';
      ctx.fillText('GK', p.x, p.y + 24);
    }
  }
}

function drawBall(ctx, game) {
  const b = game.ball;
  // Jejak batik Tendangan Garuda
  for (const t of game.garudaTrail) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, t.life * 1.6);
    ctx.translate(t.x, t.y);
    ctx.rotate(0.6);
    ctx.fillStyle = t.hot ? '#c8102e' : '#ffd700';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }
  // Bayangan (makin tinggi bola, makin kecil + pudar)
  const shScale = Math.max(0.4, 1 - b.z / 320);
  ctx.fillStyle = `rgba(0,0,0,${0.35 * shScale})`;
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 12, 10 * shScale, 4 * shScale, 0, 0, Math.PI * 2); ctx.fill();
  const by = b.y - b.z * 0.35;
  const r = 9 + b.z * 0.012;
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#222222'; ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath(); ctx.arc(b.x - 2, by - 1, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 4, by + 3, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 3, by - 4, 2, 0, Math.PI * 2); ctx.fill();
}

function drawMatch(ctx, game) {
  drawPlayers(ctx, game);
  drawBall(ctx, game);
}

function drawScoreboard(ctx, game) {
  const w = 460;
  const x = (W - w) / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  roundRect(ctx, x, 84, w, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const clock = game.mode.id === 'penalti' ? `PENALTI R${game.penalty ? game.penalty.round : 1}` : fmtClock(game.clockMin);
  ctx.fillText(`${game.homeTeam.short}  ${game.score[0]} - ${game.score[1]}  ${game.awayTeam.short}`, x + w / 2, 106);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd700';
  ctx.fillText(`${clock}  •  ${game.mode.name}  •  ${game.stadium.name}`, x + w / 2, 124);
  ctx.textAlign = 'left';
}

function fmtClock(min) {
  const m = Math.floor(min);
  const s = Math.floor((min - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawCommentary(ctx, game) {
  ctx.fillStyle = 'rgba(0,0,0,0.66)';
  roundRect(ctx, 90, 664, 1100, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe45e';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🎙 KOMENTATOR:', 104, 689);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(game.comment.slice(0, 95), 236, 689);
}

function drawChargeMeter(ctx, game) {
  const lvl = game.charge.level;
  const w = 360, x = (W - w) / 2, y = 596;
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  roundRect(ctx, x - 10, y - 26, w + 20, 62, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚡ TENDANGAN GARUDA — lepas Spasi untuk menembak!', x + w / 2, y - 8);
  ctx.fillStyle = '#333333';
  ctx.fillRect(x, y, w, 16);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#37d67a'); grad.addColorStop(0.6, '#ffd700'); grad.addColorStop(1, '#c8102e');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * lvl, 16);
  ctx.strokeStyle = '#ffffff';
  ctx.strokeRect(x, y, w, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(lvl > 0.85 ? 'MAKSIMAL! Akurasi turun!' : lvl > 0.5 ? 'KERAS!' : 'Mengisi…', x + w / 2, y + 30);
  ctx.textAlign = 'left';
}

function drawCenterText(ctx, text, color) {
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText(text, W / 2, 350);
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, 350);
  ctx.textAlign = 'left';
}

function drawRain(ctx, game) {
  ctx.strokeStyle = 'rgba(180,210,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const d of game.rainDrops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 6, d.y + 18);
  }
  ctx.stroke();
}

function drawMenu(ctx, game) {
  ctx.fillStyle = '#06281a';
  ctx.fillRect(0, 0, W, H);
  // Latar: lapangan mini (hanya di belakang kartu mode)
  ctx.fillStyle = '#0a7a3d';
  ctx.fillRect(0, 150, W, 190);
  ctx.fillStyle = '#0d8a46';
  for (let i = 0; i < 8; i++) if (i % 2 === 0) ctx.fillRect((W / 8) * i, 150, W / 8, 190);
  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚽ LIGA NUSANTARA', W / 2, 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('8 Tim  •  3 Mode  •  Tendangan Garuda  •  2 Stadion  •  2 Cuaca  •  Medali & Klasemen', W / 2, 132);
  // Kartu mode
  const modes = [{ id: 'piala' }, { id: 'kilat' }, { id: 'penalti' }];
  modes.forEach((m, i) => {
    const c = MENU.modeCards[i];
    const sel = game.modeIdx === i;
    ctx.fillStyle = sel ? '#ffd700' : 'rgba(0,0,0,0.72)';
    roundRect(ctx, c.x, c.y, c.w, c.h, 12);
    ctx.fill();
    if (sel) { ctx.strokeStyle = '#c8102e'; ctx.lineWidth = 4; roundRect(ctx, c.x, c.y, c.w, c.h, 12); ctx.stroke(); }
    ctx.fillStyle = sel ? '#111111' : '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(game.mode && i === game.modeIdx ? `▶ ${m.id === 'piala' ? '5v5 Piala' : m.id === 'kilat' ? '3v3 Kilat' : 'Adu Penalti'}` : (m.id === 'piala' ? '5v5 Piala' : m.id === 'kilat' ? '3v3 Kilat' : 'Adu Penalti'), c.x + c.w / 2, c.y + 42);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = sel ? '#333333' : '#cfe8d8';
    const desc = m.id === 'piala' ? 'Laga penuh 90 menit, 5 lawan 5' : m.id === 'kilat' ? 'Laga kilat 45 menit, 3 lawan 3' : '5 tendangan tiap tim, sudden death';
    ctx.fillText(desc, c.x + c.w / 2, c.y + 70);
    ctx.fillText(i === game.modeIdx ? '◀ ▶ untuk ganti • Enter untuk mulai' : '', c.x + c.w / 2, c.y + 92);
  });
  // Baris pilihan
  const rows = [
    ['Kandang', game.homeTeam.name, `${game.homeTeam.star} • Serang ${game.homeTeam.attack}`],
    ['Tandang', game.awayTeam.name, `${game.awayTeam.star} • Bertahan ${game.awayTeam.defense}`],
    ['Stadion', game.stadium.name, game.stadium.desc],
    ['Cuaca', game.weather.name, game.weather.desc],
    ['Formasi', `${game.formation.name} (${game.formation.shape})`, game.formation.desc],
  ];
  ctx.textAlign = 'left';
  rows.forEach((r, i) => {
    const y = MENU.teamRowY + i * MENU.teamRowH;
    const focused = game.menuFocus === i + 1;
    ctx.fillStyle = focused ? 'rgba(255,215,0,0.25)' : 'rgba(0,0,0,0.45)';
    roundRect(ctx, 110, y, 1060, 40, 8);
    ctx.fill();
    if (focused) { ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 2; roundRect(ctx, 110, y, 1060, 40, 8); ctx.stroke(); }
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(r[0], 126, y + 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`◀  ${r[1]}  ▶`, 260, y + 26);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8d8';
    ctx.fillText(r[2], 640, y + 26);
  });
  // Tombol mulai + penjelasan Garuda
  const b = MENU.startBtn;
  ctx.fillStyle = game.menuFocus === 6 ? '#ffd700' : '#c8102e';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.fillStyle = game.menuFocus === 6 ? '#111111' : '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  MULAI LAGA', b.x + b.w / 2, b.y + 37);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('⚡ Tendangan Garuda: TAHAN Spasi sampai meter penuh, lepas untuk tembakan keras berjejak batik — makin lama makin keras, makin tak akurat.', W / 2, 676);
  ctx.textAlign = 'left';
}

function drawPenalty(ctx, game) {
  const pen = game.penalty;
  // Adu penalti: hanya eksekutor + kiper yang tampil di lapangan
  if (pen && pen.shooter && pen.keeper) drawPlayers(ctx, game, [pen.shooter, pen.keeper]);
  drawBall(ctx, game);
  // Sasaran bidik saat menendang
  if (pen && pen.phase === 'aim' && pen.turn === 'shoot') {
    const tx = PITCH.x + PITCH.w + 2;
    const ty = 360 + pen.aimX * 46 + pen.aimY * 20;
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tx - 14, ty, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx - 26, ty); ctx.lineTo(tx - 2, ty); ctx.moveTo(tx - 14, ty - 12); ctx.lineTo(tx - 14, ty + 12); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    roundRect(ctx, 240, 616, 800, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Arahkan dengan ← → ↑ ↓, TAHAN Spasi untuk tenaga, lepas untuk menendang', W / 2, 640);
    ctx.textAlign = 'left';
  }
  if (pen && pen.phase === 'aim' && pen.turn === 'defend') {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    roundRect(ctx, 240, 616, 800, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Giliran bertahan! Gerakkan kiper dengan ← →, tekan Spasi untuk meloncat!', W / 2, 640);
    ctx.textAlign = 'left';
  }
  if (pen && pen.result) {
    drawCenterText(ctx, pen.result, pen.result === 'GOL' ? '#ffd700' : '#ffffff');
  }
  // Log tendangan
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, 90, 84, 300, 120, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`ADU PENALTI — Ronde ${pen ? pen.round : 1}${pen && pen.suddenDeath ? ' (sudden death)' : ''}`, 104, 106);
  const logs = pen ? pen.log.slice(-4) : [];
  logs.forEach((l, i) => ctx.fillText(l, 104, 128 + i * 18));
  // Meter tenaga penalti
  if (pen && pen.charging) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(490, 596, 300, 20);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(490, 596, 300 * pen.power, 20);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(490, 596, 300, 20);
  }
}

function drawFulltime(ctx, game) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL TIME', W / 2, 190);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${game.homeTeam.name}  ${game.score[0]} - ${game.score[1]}  ${game.awayTeam.name}`, W / 2, 250);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd700';
  const winText = game.winner === null ? 'Laga berakhir imbang!' : `${game.winner === 0 ? game.homeTeam.name : game.awayTeam.name} menang!`;
  ctx.fillText(winText, W / 2, 290);
  // Medali
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('🏅 MEDALI LAGA', W / 2, 350);
  if (game.medals.length === 0) {
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Belum ada medali — mainkan laga penuh untuk meraihnya.', W / 2, 390);
  } else {
    game.medals.forEach((m, i) => {
      const y = 386 + i * 34;
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillStyle = '#ffd700';
      ctx.fillText(`🏅 ${m.name}: ${m.winner} (${m.value}) — ${m.desc}`, W / 2, y);
    });
  }
  // Tombol
  const btns = [
    { label: 'Klasemen [T]', x: 290 },
    { label: 'Main Lagi [R]', x: 560 },
    { label: 'Menu [M]', x: 830 },
  ];
  btns.forEach((b) => {
    ctx.fillStyle = '#c8102e';
    roundRect(ctx, b.x, 600, 160, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(b.label, b.x + 80, 634);
  });
  ctx.textAlign = 'left';
}

function drawTable(ctx, game) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏆 KLASEMEN PIALA NUSANTARA', W / 2, 150);
  // Medali di atas klasemen
  if (game.medals.length) {
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText(game.medals.map((m) => `🏅 ${m.name}: ${m.winner} (${m.value})`).join('   •   '), W / 2, 182);
  }
  // Tabel
  const x0 = 240, y0 = 210, rowH = 34;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const heads = ['#', 'Tim', 'M', 'W', 'D', 'L', 'GF', 'GA', 'Pts'];
  const colX = [x0, x0 + 40, x0 + 330, x0 + 370, x0 + 410, x0 + 450, x0 + 490, x0 + 540, x0 + 600];
  ctx.fillStyle = '#ffd700';
  heads.forEach((h, i) => ctx.fillText(h, colX[i], y0));
  game.standings.forEach((t, i) => {
    const y = y0 + (i + 1) * rowH;
    const isPlayer = t.idx === game.homeIdx || t.idx === game.awayIdx;
    if (isPlayer) { ctx.fillStyle = 'rgba(255,215,0,0.18)'; ctx.fillRect(x0 - 10, y - 20, 680, rowH); }
    ctx.fillStyle = isPlayer ? '#ffd700' : '#ffffff';
    ctx.font = (isPlayer ? 'bold ' : '') + '15px system-ui, sans-serif';
    const vals = [String(i + 1), t.name, String(t.p), String(t.w), String(t.d), String(t.l), String(t.gf), String(t.ga), String(t.pts)];
    vals.forEach((v, j) => ctx.fillText(v, colX[j], y));
  });
  ctx.fillStyle = '#c8102e';
  roundRect(ctx, 490, 600, 300, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Menu [M]  •  Main Lagi [R]', W / 2, 634);
  ctx.textAlign = 'left';
}
