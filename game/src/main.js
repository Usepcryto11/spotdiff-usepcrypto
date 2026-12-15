// Dua Warung, Satu Beda — game logic.
//
// Two canvases show the same scene; Gambar B carries seven deliberate
// changes (see scenes.js). Click either picture on a change to mark it:
// a ring appears on both pictures and the "Sisa beda" counter drops.
// Wrong clicks cost 5 seconds and 30 points. Three levels, hints,
// stars, pause/restart, WebAudio blips — all offline, no assets.

import { LEVELS, W, H, drawScene } from './scenes.js';

const $ = (id) => document.getElementById(id);
const cvA = $('cv-a');
const cvB = $('cv-b');
const ctxA = cvA.getContext('2d');
const ctxB = cvB.getContext('2d');
const overlay = $('overlay');
const toast = $('toast');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'title', // title | playing | paused | level-done | win
  level: 0,
  found: new Set(),
  mistakes: 0,
  score: 0,
  levelScoreStart: 0,
  hintsLeft: 3,
  elapsed: 0, // seconds in the current level, penalties included
  totalTime: 0,
  totalMistakes: 0,
  hint: null, // { index, until }
  wrongFlash: null, // { side, x, y, until }
  pop: null, // { index, since } ring pop animation
  muted: false,
  frozen: false, // screenshot staging freezes the clock
  lastTick: performance.now(),
  toastTimer: 0,
};

// --------------------------------------------------------------- audio

let audioCtx = null;
function beep(freq, dur, type = 'sine', gain = 0.16, when = 0) {
  if (state.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch (e) { /* audio is decoration; never break the game for it */ }
}
const sndFound = () => { beep(880, 0.14); beep(1318, 0.22, 'sine', 0.14, 0.09); };
const sndWrong = () => beep(160, 0.22, 'sawtooth', 0.08);
const sndHint = () => { beep(1046, 0.12); beep(1046, 0.12, 'sine', 0.12, 0.16); };
const sndWin = () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.3, 'triangle', 0.16, i * 0.14));

// --------------------------------------------------------------- helpers

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function showToast(msg, ms = 1900) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove('show'), ms);
}

function starsFor() {
  if (state.mistakes === 0 && state.elapsed <= 150) return 3;
  if (state.mistakes <= 3 && state.elapsed <= 300) return 2;
  return 1;
}

function updateHud() {
  const total = LEVELS[state.level].diffs.length;
  $('hud-remain').textContent = String(total - state.found.size);
  $('hud-time').textContent = fmtTime(state.elapsed);
  $('hud-score').textContent = String(state.score);
  $('hud-miss').textContent = String(state.mistakes);
  $('hint-left').textContent = String(state.hintsLeft);
  $('btn-hint').disabled = state.hintsLeft <= 0 || state.screen !== 'playing';
  const dots = $('dots');
  dots.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const d = document.createElement('div');
    d.className = 'dot' + (state.found.has(i) ? ' on' : '');
    dots.appendChild(d);
  }
}

// --------------------------------------------------------------- flow

function startLevel(idx, keepScore) {
  state.level = idx;
  state.found = new Set();
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.elapsed = 0;
  state.hint = null;
  state.wrongFlash = null;
  state.pop = null;
  if (!keepScore) { state.score = 0; state.totalTime = 0; state.totalMistakes = 0; }
  state.levelScoreStart = state.score;
  state.screen = 'playing';
  overlay.classList.remove('show');
  $('level-title').textContent = `Level ${idx + 1} · ${LEVELS[idx].name}`;
  $('level-sub').textContent = LEVELS[idx].sub;
  $('btn-pause').textContent = 'Jeda';
  updateHud();
}

function showTitle() {
  state.screen = 'title';
  overlay.innerHTML = `
    <div class="card">
      <h2>Dua Warung,<br><span class="accent">Satu Beda</span></h2>
      <p>Di tiap level ada dua gambar yang nyaris sama — tapi <b>tujuh hal</b>
      diam-diam berubah di Gambar B. Temukan semuanya sebelum kopimu dingin.</p>
      <div class="how">
        <div><span class="big">👀</span>Bandingkan Gambar A dan B pelan-pelan, sudut ke sudut.</div>
        <div><span class="big">🖱️</span>Klik bedanya di gambar mana pun. Lingkaran merah menandainya.</div>
        <div><span class="big">⏱️</span>Klik salah = +5 detik. Petunjuk ada 3 per level.</div>
      </div>
      <p>3 level: Warung Kopi Pagi · Pasar Sayur Subuh · Dermaga Senja</p>
      <div class="row"><button class="primary" id="ov-start">Mulai Main</button></div>
    </div>`;
  overlay.classList.add('show');
  $('ov-start').addEventListener('click', () => { beep(784, 0.15); startLevel(0, false); });
}

function levelComplete() {
  state.totalTime += state.elapsed;
  state.totalMistakes += state.mistakes;
  const timeBonus = Math.max(0, 300 - Math.floor(state.elapsed)) * 2;
  state.score += timeBonus;
  const stars = starsFor();
  const last = state.level === LEVELS.length - 1;
  state.screen = last ? 'win' : 'level-done';
  sndWin();
  updateHud();
  const starHtml = [1, 2, 3].map((i) => `<span class="${i <= stars ? '' : 'off'}">★</span>`).join('');
  overlay.innerHTML = `
    <div class="card">
      <h2>${last ? 'Semua Beda <span class="accent">Ketemu!</span>' : 'Level Selesai!'}</h2>
      <div class="stars">${starHtml}</div>
      <p>${last
        ? 'Mata jeli kelas warung kopi. Tiga tempat, 21 perbedaan, semua beres.'
        : `“${LEVELS[state.level].name}” bersih. Lanjut ke tempat berikutnya?`}</p>
      <div class="stats">
        <div><b>${fmtTime(last ? state.totalTime : state.elapsed)}</b><span>${last ? 'Total waktu' : 'Waktu level'}</span></div>
        <div><b>${last ? state.totalMistakes : state.mistakes}</b><span>Salah klik</span></div>
        <div><b>+${timeBonus}</b><span>Bonus waktu</span></div>
        <div><b>${state.score}</b><span>Skor</span></div>
      </div>
      <div class="row">
        ${last
          ? '<button class="primary" id="ov-again">Main Lagi</button>'
          : '<button class="primary" id="ov-next">Level Berikutnya</button><button id="ov-replay">Ulangi Level Ini</button>'}
      </div>
    </div>`;
  overlay.classList.add('show');
  if (last) {
    $('ov-again').addEventListener('click', () => startLevel(0, false));
  } else {
    $('ov-next').addEventListener('click', () => startLevel(state.level + 1, true));
    $('ov-replay').addEventListener('click', () => {
      state.score = state.levelScoreStart;
      state.totalTime -= state.elapsed;
      state.totalMistakes -= state.mistakes;
      startLevel(state.level, true);
    });
  }
}

function togglePause(force) {
  if (state.screen !== 'playing' && state.screen !== 'paused') return;
  const pause = force !== undefined ? force : state.screen === 'playing';
  state.screen = pause ? 'paused' : 'playing';
  $('btn-pause').textContent = pause ? 'Lanjut' : 'Jeda';
  if (pause) {
    overlay.innerHTML = `
      <div class="card">
        <h2>Jeda Dulu ☕</h2>
        <p>Waktu berhenti. Seruput kopi, tarik napas, lalu lanjut berburu beda.</p>
        <div class="row"><button class="primary" id="ov-resume">Lanjut Main</button>
        <button id="ov-restart">Ulangi Level</button></div>
      </div>`;
    overlay.classList.add('show');
    $('ov-resume').addEventListener('click', () => togglePause(false));
    $('ov-restart').addEventListener('click', () => restartLevel());
  } else {
    overlay.classList.remove('show');
  }
  updateHud();
}

function restartLevel() {
  state.score = state.levelScoreStart;
  const idx = state.level;
  startLevel(idx, true);
  state.levelScoreStart = state.score;
  showToast('Level diulang dari awal.');
}

function useHint() {
  if (state.screen !== 'playing' || state.hintsLeft <= 0) return;
  const left = LEVELS[state.level].diffs
    .map((d, i) => i)
    .filter((i) => !state.found.has(i));
  if (!left.length) return;
  const pick = left[Math.floor(Math.random() * left.length)];
  state.hintsLeft -= 1;
  state.score = Math.max(state.levelScoreStart, state.score - 50);
  state.hint = { index: pick, until: performance.now() + 2600 };
  sndHint();
  showToast('Petunjuk: lingkaran kuning menunjukkan daerahnya…');
  updateHud();
}

// --------------------------------------------------------------- clicking

function onCanvasClick(side) {
  return (ev) => {
    if (state.screen !== 'playing') return;
    const cv = side === 0 ? cvA : cvB;
    const rect = cv.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * W;
    const y = ((ev.clientY - rect.top) / rect.height) * H;
    const diffs = LEVELS[state.level].diffs;
    let best = -1;
    let bestDist = Infinity;
    diffs.forEach((d, i) => {
      if (state.found.has(i)) return;
      const dist = Math.hypot(x - d.x, y - d.y);
      if (dist <= d.r + 14 && dist < bestDist) { best = i; bestDist = dist; }
    });
    if (best >= 0) {
      state.found.add(best);
      state.score += 150;
      state.pop = { index: best, since: performance.now() };
      if (state.hint && state.hint.index === best) state.hint = null;
      sndFound();
      const remain = diffs.length - state.found.size;
      showToast(remain > 0 ? `Ketemu! ${diffs[best].label}. Sisa ${remain} lagi.` : 'Ketemu yang terakhir!');
      updateHud();
      if (remain === 0) setTimeout(levelComplete, 650);
    } else {
      // Clicking an already-found ring is forgiven, not punished.
      const onFound = diffs.some((d, i) => state.found.has(i) && Math.hypot(x - d.x, y - d.y) <= d.r + 10);
      if (onFound) { showToast('Itu sudah ketemu — cari yang lain.'); return; }
      state.mistakes += 1;
      state.elapsed += 5;
      state.score = Math.max(state.levelScoreStart, state.score - 30);
      state.wrongFlash = { side, x, y, until: performance.now() + 550 };
      sndWrong();
      const panel = side === 0 ? $('panel-a') : $('panel-b');
      panel.classList.remove('shake');
      void panel.offsetWidth;
      panel.classList.add('shake');
      showToast('Bukan di situ. +5 detik!');
      updateHud();
    }
  };
}
cvA.addEventListener('click', onCanvasClick(0));
cvB.addEventListener('click', onCanvasClick(1));

// --------------------------------------------------------------- drawing

function ring(ctx, d, now, isPop) {
  const popScale = isPop ? 1 + 0.55 * Math.max(0, 1 - (now - state.pop.since) / 380) : 1;
  const r = (d.r + 7) * popScale;
  ctx.beginPath();
  ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,.95)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#e11d2e';
  ctx.lineWidth = 4;
  ctx.stroke();
  // little check badge at the top of the ring
  const bx = d.x + r * 0.72;
  const by = d.y - r * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#e11d2e';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 4.5, by);
  ctx.lineTo(bx - 1.2, by + 3.6);
  ctx.lineTo(bx + 5, by - 3.8);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawMarkers(ctx, now) {
  const diffs = LEVELS[state.level].diffs;
  diffs.forEach((d, i) => {
    if (state.found.has(i)) ring(ctx, d, now, state.pop && state.pop.index === i);
  });
  if (state.hint && now < state.hint.until) {
    const d = diffs[state.hint.index];
    const pulse = 1 + 0.16 * Math.sin(now / 130);
    ctx.beginPath();
    ctx.arc(d.x, d.y, (d.r + 20) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(245,158,11,.95)';
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 9]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(d.x, d.y, (d.r + 20) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.65)';
    ctx.lineWidth = 9;
    ctx.globalCompositeOperation = 'destination-over';
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawWrong(ctx, side, now) {
  const f = state.wrongFlash;
  if (!f || f.side !== side || now >= f.until) return;
  const a = Math.max(0, (f.until - now) / 550);
  ctx.strokeStyle = `rgba(220,38,38,${a})`;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(f.x - 13, f.y - 13); ctx.lineTo(f.x + 13, f.y + 13);
  ctx.moveTo(f.x + 13, f.y - 13); ctx.lineTo(f.x - 13, f.y + 13);
  ctx.stroke();
}

const shotTime = 4.2;
function frame(now) {
  const dt = Math.min(0.1, (now - state.lastTick) / 1000);
  state.lastTick = now;
  if (state.screen === 'playing' && !state.frozen) {
    state.elapsed += dt;
    $('hud-time').textContent = fmtTime(state.elapsed);
  }
  const t = state.frozen ? shotTime : now / 1000;
  drawScene(ctxA, state.level, 0, t);
  drawScene(ctxB, state.level, 1, t);
  drawMarkers(ctxA, now);
  drawMarkers(ctxB, now);
  drawWrong(ctxA, 0, now);
  drawWrong(ctxB, 1, now);
  requestAnimationFrame(frame);
}

// --------------------------------------------------------------- controls

$('btn-hint').addEventListener('click', useHint);
$('btn-restart').addEventListener('click', () => {
  if (state.screen === 'playing' || state.screen === 'paused') restartLevel();
});
$('btn-pause').addEventListener('click', () => togglePause());
$('btn-sound').addEventListener('click', toggleSound);

function toggleSound() {
  state.muted = !state.muted;
  $('btn-sound').textContent = state.muted ? 'Suara: Mati' : 'Suara: Nyala';
  if (!state.muted) beep(880, 0.12);
}

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'r' && (state.screen === 'playing' || state.screen === 'paused')) restartLevel();
  else if (k === 'p' || k === 'escape') togglePause();
  else if (k === 'm') toggleSound();
  else if (['1', '2', '3'].includes(k)) {
    startLevel(Number(k) - 1, state.screen !== 'title');
    showToast(`Level ${k}: ${LEVELS[Number(k) - 1].name}`);
  } else if (k === 'enter' && state.screen === 'title') startLevel(0, false);
});

// --------------------------------------------------- screenshot staging
// ?shot=cover | level2 | hint | win | title stages an exact, frozen state
// so screenshots are real renders of this same code.

function stageShot(name) {
  state.frozen = true;
  if (name === 'title') {
    startLevel(0, false);
    showTitle();
    return;
  }
  if (name === 'cover') {
    startLevel(0, false);
    state.found = new Set([0, 3, 5]);
    state.elapsed = 83;
    state.score = 450;
    state.mistakes = 1;
    state.hintsLeft = 3;
  } else if (name === 'level2') {
    startLevel(1, false);
    state.found = new Set([0, 4]);
    state.elapsed = 127;
    state.score = 1180;
    state.mistakes = 2;
    state.hintsLeft = 2;
  } else if (name === 'hint') {
    startLevel(2, false);
    state.found = new Set([0, 2, 5]);
    state.elapsed = 96;
    state.score = 2140;
    state.mistakes = 1;
    state.hintsLeft = 2;
    state.hint = { index: 6, until: performance.now() + 600000 };
  } else if (name === 'win') {
    startLevel(2, false);
    state.found = new Set([0, 1, 2, 3, 4, 5, 6]);
    state.elapsed = 141;
    state.score = 2680;
    state.mistakes = 2;
    state.totalTime = 251;
    state.totalMistakes = 3;
    levelComplete();
    // levelComplete adds its time bonus on top; pin the staged score.
    state.score = 2998;
  }
  updateHud();
}

if (shot) stageShot(shot);
else {
  startLevel(0, false);
  showTitle();
}
updateHud();
requestAnimationFrame(frame);

// Exposed for headless play-tests; harmless in normal play.
window.__spotdiff = { state, startLevel, LEVELS };
