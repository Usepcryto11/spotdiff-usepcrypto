// Dua Warung, Satu Beda — the three hand-drawn scenes.
//
// Every scene is painted twice from the same code: variant 0 is Gambar A,
// variant 1 is Gambar B, where exactly seven deliberate changes are applied
// (a missing cat, a swapped sign, a recolored jar...). The difference list
// below is the single source of truth for where those changes sit, so the
// click targets always match what the player sees. All decoration uses a
// seeded generator that is reset for every paint, which keeps the two
// pictures identical apart from the seven changes.

export const W = 560;
export const H = 440;

export const LEVELS = [
  {
    name: 'Warung Kopi Pagi',
    sub: 'Tujuh perbedaan bersembunyi di antara toples dan bangku.',
    diffs: [
      { x: 225, y: 99, r: 46, label: 'Papan nama warung berganti menu' },
      { x: 225, y: 197, r: 27, label: 'Lampu gantung tengah hilang' },
      { x: 250, y: 238, r: 27, label: 'Isi toples berubah warna' },
      { x: 340, y: 280, r: 31, label: 'Kucing di meja hilang' },
      { x: 205, y: 384, r: 31, label: 'Bangku tengah hilang' },
      { x: 527, y: 326, r: 25, label: 'Bunga di keranjang sepeda hilang' },
      { x: 372, y: 108, r: 23, label: 'Burung di atap hilang' },
    ],
  },
  {
    name: 'Pasar Sayur Subuh',
    sub: 'Payung, pisang, ayam — tujuh beda di keramaian pasar.',
    diffs: [
      { x: 195, y: 108, r: 52, label: 'Payung pasar berubah warna' },
      { x: 322, y: 190, r: 29, label: 'Setandan pisang hilang' },
      { x: 122, y: 252, r: 38, label: 'Harga tomat turun diam-diam' },
      { x: 210, y: 204, r: 27, label: 'Topi penjual berubah warna' },
      { x: 432, y: 394, r: 27, label: 'Ayam di tanah hilang' },
      { x: 472, y: 96, r: 25, label: 'Lampion gantung hilang' },
      { x: 466, y: 290, r: 36, label: 'Isi keranjang buah berubah' },
    ],
  },
  {
    name: 'Dermaga Senja',
    sub: 'Matahari turun, tujuh beda ikut berlayar.',
    diffs: [
      { x: 72, y: 104, r: 27, label: 'Lampu mercusuar padam' },
      { x: 166, y: 394, r: 29, label: 'Tong kayu hilang' },
      { x: 452, y: 252, r: 34, label: 'Garis layar berubah warna' },
      { x: 456, y: 78, r: 25, label: 'Camar hilang dari langit' },
      { x: 449, y: 210, r: 23, label: 'Bendera perahu hilang' },
      { x: 502, y: 416, r: 23, label: 'Bintang laut hilang' },
      { x: 352, y: 296, r: 26, label: 'Lentera dermaga padam' },
    ],
  },
];

// ------------------------------------------------------------ tiny helpers

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function circ(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function ell(c, x, y, rx, ry, fill) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function line(c, x1, y1, x2, y2, stroke, width) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.stroke();
}

function text(c, str, x, y, size, fill, weight = 900, align = 'center') {
  c.fillStyle = fill;
  c.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", Verdana, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
}

function cloud(c, x, y, s, fill) {
  ell(c, x, y, 34 * s, 15 * s, fill);
  ell(c, x - 26 * s, y + 5 * s, 24 * s, 12 * s, fill);
  ell(c, x + 27 * s, y + 5 * s, 25 * s, 12 * s, fill);
  ell(c, x + 2 * s, y - 9 * s, 23 * s, 14 * s, fill);
}

function bird(c, x, y, s, stroke) {
  c.beginPath();
  c.arc(x - 7 * s, y, 7 * s, Math.PI * 1.15, Math.PI * 1.95);
  c.arc(x + 7 * s, y, 7 * s, Math.PI * 1.05, Math.PI * 1.85);
  c.strokeStyle = stroke;
  c.lineWidth = 2.4 * s;
  c.lineCap = 'round';
  c.stroke();
}

function leaves(c, rand, x, y, spread, n, colors) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const d = rand() * spread;
    ell(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72, 9 + rand() * 9, 6 + rand() * 6,
      colors[Math.floor(rand() * colors.length)]);
  }
}

function jar(c, x, y, w, h, contents, lid) {
  rr(c, x - w / 2, y - h, w, h, 6);
  c.fillStyle = 'rgba(255,255,255,.82)';
  c.fill();
  rr(c, x - w / 2 + 3, y - h + 9, w - 6, h - 12, 5);
  c.fillStyle = contents;
  c.fill();
  const rand = rng(Math.round(x * 7 + y));
  for (let i = 0; i < 7; i++) {
    circ(c, x - w / 2 + 6 + rand() * (w - 12), y - h + 14 + rand() * (h - 22), 3.2, 'rgba(255,255,255,.35)');
  }
  rr(c, x - w / 2 - 2, y - h - 8, w + 4, 10, 4);
  c.fillStyle = lid;
  c.fill();
  line(c, x - w / 2 + 6, y - h + 6, x - w / 2 + 6, y - 8, 'rgba(255,255,255,.75)', 3);
}

function stool(c, x, y, seat) {
  ell(c, x, y + 30, 27, 6, 'rgba(90,50,15,.28)');
  line(c, x - 17, y + 4, x - 21, y + 30, '#6b4423', 5);
  line(c, x + 17, y + 4, x + 21, y + 30, '#6b4423', 5);
  line(c, x - 19, y + 20, x + 19, y + 20, '#8a5a2b', 4);
  rr(c, x - 26, y - 7, 52, 13, 6);
  c.fillStyle = seat;
  c.fill();
  rr(c, x - 26, y - 7, 52, 5, 3);
  c.fillStyle = 'rgba(255,255,255,.28)';
  c.fill();
}

function person(c, x, y, s, shirt, skin, hat) {
  // y is the ground line under the feet; s scales a ~92px figure.
  ell(c, x, y + 3, 22 * s, 5 * s, 'rgba(90,50,15,.3)');
  line(c, x - 6 * s, y - 34 * s, x - 9 * s, y, '#3f3a52', 8 * s);
  line(c, x + 6 * s, y - 34 * s, x + 10 * s, y, '#3f3a52', 8 * s);
  rr(c, x - 15 * s, y - 72 * s, 30 * s, 42 * s, 11 * s);
  c.fillStyle = shirt;
  c.fill();
  line(c, x - 14 * s, y - 64 * s, x - 24 * s, y - 38 * s, shirt, 8 * s);
  line(c, x + 14 * s, y - 64 * s, x + 24 * s, y - 40 * s, shirt, 8 * s);
  circ(c, x - 24 * s, y - 36 * s, 5 * s, skin);
  circ(c, x + 24 * s, y - 38 * s, 5 * s, skin);
  circ(c, x, y - 84 * s, 13 * s, skin);
  if (hat) {
    ell(c, x, y - 93 * s, 21 * s, 6 * s, hat);
    c.beginPath();
    c.arc(x, y - 93 * s, 12 * s, Math.PI, 0);
    c.fillStyle = hat;
    c.fill();
  } else {
    c.beginPath();
    c.arc(x, y - 87 * s, 13 * s, Math.PI * 1.02, Math.PI * 1.98);
    c.fillStyle = '#2d1b0e';
    c.fill();
  }
  circ(c, x - 4.5 * s, y - 84 * s, 1.6 * s, '#2d1b0e');
  circ(c, x + 4.5 * s, y - 84 * s, 1.6 * s, '#2d1b0e');
  c.beginPath();
  c.arc(x, y - 79 * s, 5 * s, Math.PI * 0.15, Math.PI * 0.85);
  c.strokeStyle = '#2d1b0e';
  c.lineWidth = 1.8 * s;
  c.stroke();
}

function cat(c, x, y, fur, stripe) {
  ell(c, x, y + 4, 26, 6, 'rgba(90,50,15,.3)');
  c.beginPath();
  c.arc(x + 24, y - 12, 15, Math.PI * 0.4, Math.PI * 1.5);
  c.strokeStyle = fur;
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.stroke();
  ell(c, x, y - 14, 22, 17, fur);
  circ(c, x - 13, y - 34, 14, fur);
  poly(c, [[x - 24, y - 42], [x - 20, y - 56], [x - 11, y - 45]], fur);
  poly(c, [[x - 8, y - 46], [x - 2, y - 58], [x + 2, y - 43]], fur);
  poly(c, [[x - 21, y - 44], [x - 19, y - 52], [x - 14, y - 45]], '#f9a8d4');
  poly(c, [[x - 6, y - 46], [x - 3, y - 53], [x, y - 44]], '#f9a8d4');
  for (let i = 0; i < 3; i++) line(c, x + 2 + i * 8, y - 29, x + 4 + i * 8, y - 18, stripe, 3.5);
  circ(c, x - 18, y - 35, 2.2, '#2d1b0e');
  circ(c, x - 8, y - 35, 2.2, '#2d1b0e');
  poly(c, [[x - 15, y - 29], [x - 11, y - 29], [x - 13, y - 26]], '#e11d63');
  line(c, x - 26, y - 28, x - 34, y - 30, 'rgba(45,27,14,.55)', 1.6);
  line(c, x - 26, y - 25, x - 34, y - 23, 'rgba(45,27,14,.55)', 1.6);
  ell(c, x - 14, y - 1, 9, 5, fur);
  ell(c, x + 8, y - 1, 9, 5, fur);
}

function lamp(c, x, y, lit, t) {
  line(c, x, y - 34, x, y - 12, '#4a3220', 3);
  if (lit) {
    const glow = c.createRadialGradient(x, y, 2, x, y, 34);
    glow.addColorStop(0, 'rgba(255,214,120,.75)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    circ(c, x, y, 34, glow);
  }
  poly(c, [[x - 15, y - 8], [x + 15, y - 8], [x + 8, y - 20], [x - 8, y - 20]], '#0f766e');
  circ(c, x, y, 9, lit ? '#ffd166' : '#9aa5a1');
  circ(c, x - 3, y - 3, 3, lit ? '#fff3c4' : '#c3ccc9');
}

function potPlant(c, x, y, s, seed) {
  const rand = rng(seed);
  poly(c, [[x - 16 * s, y], [x + 16 * s, y], [x + 12 * s, y + 24 * s], [x - 12 * s, y + 24 * s]], '#b45309');
  rr(c, x - 18 * s, y - 6 * s, 36 * s, 9 * s, 3);
  c.fillStyle = '#92400e';
  c.fill();
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.7;
    const len = (26 + rand() * 22) * s;
    const tx = x + Math.cos(a) * len;
    const ty = y - 6 * s + Math.sin(a) * len;
    line(c, x, y - 5 * s, tx, ty, '#15803d', 3.4 * s);
    ell(c, tx, ty, 8 * s, 4.6 * s, i % 2 ? '#22c55e' : '#16a34a');
  }
}

function crate(c, x, y, w, h, fill, rim) {
  rr(c, x, y, w, h, 5);
  c.fillStyle = fill;
  c.fill();
  for (let i = 1; i < 4; i++) line(c, x + 4, y + (h / 4) * i, x + w - 4, y + (h / 4) * i, 'rgba(0,0,0,.18)', 2.5);
  rr(c, x - 3, y - 6, w + 6, 11, 4);
  c.fillStyle = rim;
  c.fill();
}

function pile(c, x, y, w, colors, seed, rMin = 8, rMax = 12) {
  const rand = rng(seed);
  const rows = [0, 1, 2];
  for (const row of rows) {
    const n = Math.max(2, Math.round(w / (rMax * 1.55)) - row);
    for (let i = 0; i < n; i++) {
      const px = x + (w / Math.max(1, n - 1 || 1)) * i + (rand() - 0.5) * 5 + row * 7;
      const py = y - row * (rMax * 1.25) + (rand() - 0.5) * 3;
      const r = rMin + rand() * (rMax - rMin);
      circ(c, px, py, r, colors[Math.floor(rand() * colors.length)]);
      circ(c, px - r * 0.32, py - r * 0.34, r * 0.3, 'rgba(255,255,255,.4)');
    }
  }
}

// ------------------------------------------------------- level 1: warung

function drawWarung(c, diff, t) {
  const rand = rng(1207);
  const sky = c.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, '#fde68a');
  sky.addColorStop(0.55, '#fed7aa');
  sky.addColorStop(1, '#ffedd5');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);

  // sun + clouds + birds
  const sunGlow = c.createRadialGradient(496, 58, 6, 496, 58, 74);
  sunGlow.addColorStop(0, 'rgba(255,190,60,.85)');
  sunGlow.addColorStop(1, 'rgba(255,190,60,0)');
  circ(c, 496, 58, 74, sunGlow);
  circ(c, 496, 58, 29, '#fbbf24');
  circ(c, 496, 58, 23, '#fcd34d');
  cloud(c, 86 + Math.sin(t * 0.11) * 4, 52, 0.95, 'rgba(255,251,235,.92)');
  cloud(c, 300, 34, 0.7, 'rgba(255,251,235,.8)');
  cloud(c, 430, 118, 0.62, 'rgba(255,243,214,.85)');
  bird(c, 150, 88, 1, '#7c4a1e');
  bird(c, 188, 72, 0.8, '#7c4a1e');
  bird(c, 468, 150, 0.9, '#96622c');

  // distant rooftops
  const roofs = [[-10, 252, 120, '#c2703d'], [392, 238, 96, '#b85c33'], [470, 258, 110, '#cd7a45']];
  for (const [x, y, w, col] of roofs) {
    c.fillStyle = '#e8c39a';
    c.fillRect(x + 8, y, w - 16, 92);
    poly(c, [[x - 4, y + 4], [x + w / 2, y - 34], [x + w + 4, y + 4]], col);
    for (let i = 0; i < 3; i++) {
      rr(c, x + 18 + i * (w / 3.2), y + 22, 17, 24, 3);
      c.fillStyle = '#8a5a2b';
      c.fill();
      rr(c, x + 20 + i * (w / 3.2), y + 24, 13, 20, 2);
      c.fillStyle = '#fde68a';
      c.fill();
    }
  }

  // tree, left
  line(c, 30, 340, 38, 236, '#6b4423', 13);
  line(c, 36, 262, 8, 216, '#6b4423', 8);
  line(c, 37, 252, 72, 208, '#6b4423', 8);
  leaves(c, rand, 36, 196, 52, 34, ['#15803d', '#16a34a', '#22c55e', '#4ade80']);
  for (let i = 0; i < 9; i++) circ(c, 4 + rand() * 72, 162 + rand() * 62, 4, '#f97316');

  // ground pavement
  const gnd = c.createLinearGradient(0, 332, 0, H);
  gnd.addColorStop(0, '#e7b77e');
  gnd.addColorStop(1, '#cf9457');
  c.fillStyle = gnd;
  c.fillRect(0, 332, W, H - 332);
  for (let i = 0; i < 7; i++) line(c, 0, 348 + i * 15, W, 348 + i * 15, 'rgba(124,74,30,.22)', 2);
  for (let i = 0; i < 12; i++) line(c, i * 52 - 20, 332, i * 44 - 34, H, 'rgba(124,74,30,.16)', 2);
  for (let i = 0; i < 46; i++) circ(c, rand() * W, 340 + rand() * 94, 1.8, 'rgba(124,74,30,.3)');

  // warung back wall + posts
  rr(c, 78, 168, 294, 142, 6);
  c.fillStyle = '#fff3d6';
  c.fill();
  for (let i = 0; i < 6; i++) line(c, 84, 190 + i * 22, 366, 190 + i * 22, 'rgba(217,183,124,.5)', 2);
  c.fillStyle = '#7c4a1e';
  c.fillRect(66, 158, 13, 196);
  c.fillRect(371, 158, 13, 196);
  c.fillStyle = '#96622c';
  c.fillRect(69, 158, 4, 196);
  c.fillRect(374, 158, 4, 196);

  // shelf with jars (diff: one jar's contents change colour)
  c.fillStyle = '#8a5a2b';
  c.fillRect(94, 256, 262, 9);
  c.fillRect(94, 214, 262, 8);
  jar(c, 122, 214, 30, 38, '#f59e0b', '#0f766e');
  jar(c, 162, 214, 30, 38, '#e11d48', '#7c2d12');
  jar(c, 202, 214, 30, 38, '#84cc16', '#365314');
  jar(c, 242, 214, 30, 38, '#06b6d4', '#155e75');
  jar(c, 322, 214, 30, 38, '#a855f7', '#581c87');
  // wall clock between the top jars
  circ(c, 284, 196, 17, '#fffdf6');
  c.beginPath(); c.arc(284, 196, 17, 0, Math.PI * 2);
  c.strokeStyle = '#7c4a1e'; c.lineWidth = 3.5; c.stroke();
  line(c, 284, 196, 284, 185, '#2d1b0e', 3);
  line(c, 284, 196, 293, 200, '#2d1b0e', 3);
  circ(c, 284, 196, 2.6, '#c2410c');
  // lower shelf jars — the changed one is the 4th from the left
  jar(c, 118, 256, 34, 42, '#fb923c', '#9a3412');
  jar(c, 162, 256, 34, 42, '#facc15', '#854d0e');
  jar(c, 206, 256, 34, 42, '#38bdf8', '#075985');
  jar(c, 250, 256, 34, 42, diff ? '#22c55e' : '#f97316', '#7c2d12');
  jar(c, 284, 256, 34, 42, '#f472b6', '#9d174d');
  jar(c, 328, 256, 34, 42, '#a3e635', '#3f6212');

  // hanging snack strings + calendar
  for (let s = 0; s < 3; s++) {
    const x = 100 + s * 16;
    line(c, x, 168, x, 196, 'rgba(90,50,15,.6)', 1.6);
    for (let i = 0; i < 3; i++) rr(c, x - 6, 172 + i * 10, 12, 9, 3), c.fillStyle = ['#fbbf24', '#f87171', '#4ade80'][i], c.fill();
  }
  rr(c, 332, 172, 30, 38, 3);
  c.fillStyle = '#fffdf6'; c.fill();
  c.fillStyle = '#c2410c'; c.fillRect(332, 172, 30, 11);
  text(c, '15', 347, 196, 17, '#2d1b0e');
  text(c, 'DES', 347, 177.5, 8, '#ffffff');

  // awning, striped
  const awnY = 124;
  for (let i = 0; i < 10; i++) {
    const x0 = 48 + i * 35.4;
    poly(c, [[x0, awnY], [x0 + 35.4, awnY], [x0 + 41, awnY + 48], [x0 - 5.6, awnY + 48]],
      i % 2 ? '#fff3d6' : '#c2410c');
  }
  for (let i = 0; i < 10; i++) {
    c.beginPath();
    c.arc(48 + i * 35.4 + 17.7, awnY + 48, 17.7, 0, Math.PI);
    c.fillStyle = i % 2 ? '#f7e3ba' : '#a83a0c';
    c.fill();
  }
  line(c, 48, awnY, 402, awnY, '#7c2d12', 4);

  // sign board (diff: menu word changes)
  line(c, 168, 84, 168, 122, '#4a3220', 3.5);
  line(c, 282, 84, 282, 122, '#4a3220', 3.5);
  rr(c, 138, 76, 174, 46, 10);
  c.fillStyle = diff ? '#9a3412' : '#0f766e';
  c.fill();
  rr(c, 144, 82, 162, 34, 7);
  c.strokeStyle = 'rgba(255,246,229,.85)';
  c.lineWidth = 2.5;
  c.stroke();
  text(c, diff ? 'WARUNG TEH' : 'WARUNG KOPI', 225, 100, 25, '#fff6e5');
  circ(c, 152, 99, 4, '#fbbf24');
  circ(c, 298, 99, 4, '#fbbf24');

  // bird on the awning (diff: missing in B)
  if (!diff) {
    ell(c, 372, 112, 13, 9, '#0ea5e9');
    circ(c, 383, 104, 7.5, '#38bdf8');
    poly(c, [[389, 104], [399, 107], [389, 110]], '#f59e0b');
    poly(c, [[361, 108], [346, 100], [358, 117]], '#0369a1');
    ell(c, 370, 111, 8, 5.5, '#0369a1');
    circ(c, 385, 102, 1.8, '#082f49');
    line(c, 370, 120, 370, 126, '#7c4a1e', 2);
    line(c, 377, 120, 377, 126, '#7c4a1e', 2);
  }

  // hanging lamps (diff: middle one missing in B)
  lamp(c, 120, 200, true, t);
  if (!diff) lamp(c, 225, 200, true, t);
  else line(c, 225, 166, 225, 182, '#4a3220', 3);
  lamp(c, 330, 200, true, t);

  // counter
  rr(c, 58, 298, 334, 62, 7);
  c.fillStyle = '#a06a35';
  c.fill();
  for (let i = 0; i < 8; i++) line(c, 66 + i * 42, 304, 66 + i * 42, 354, 'rgba(90,50,15,.35)', 2.5);
  rr(c, 50, 288, 350, 15, 6);
  c.fillStyle = '#7c4a1e';
  c.fill();
  rr(c, 50, 288, 350, 6, 3);
  c.fillStyle = '#96622c';
  c.fill();

  // kettle with steam
  ell(c, 104, 276, 21, 16, '#64748b');
  ell(c, 104, 268, 15, 11, '#94a3b8');
  poly(c, [[120, 272], [138, 260], [124, 282]], '#64748b');
  c.beginPath(); c.arc(104, 262, 13, Math.PI * 1.05, Math.PI * 1.95);
  c.strokeStyle = '#334155'; c.lineWidth = 4; c.stroke();
  circ(c, 104, 256, 4, '#334155');
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.5 + i / 3) % 1;
    ell(c, 134 + Math.sin(ph * 6) * 4, 252 - ph * 30, 5 + ph * 6, 4 + ph * 5,
      `rgba(255,255,255,${0.55 * (1 - ph)})`);
  }
  // cups + cake dome + bottles
  for (let i = 0; i < 3; i++) {
    rr(c, 146 + i * 26, 274, 19, 14, 3);
    c.fillStyle = ['#0f766e', '#c2410c', '#f59e0b'][i];
    c.fill();
    ell(c, 155.5 + i * 26, 274, 9.5, 3.4, '#5b3413');
  }
  ell(c, 252, 290, 30, 5, '#cbd5e1');
  c.beginPath(); c.arc(252, 290, 27, Math.PI, 0);
  c.fillStyle = 'rgba(186,230,253,.45)'; c.fill();
  c.strokeStyle = 'rgba(100,116,139,.7)'; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < 4; i++) {
    rr(c, 232 + i * 11, 276 - (i % 2) * 7, 10, 13, 3);
    c.fillStyle = ['#f59e0b', '#e11d48', '#84cc16', '#f97316'][i];
    c.fill();
  }
  circ(c, 252, 261, 4, '#64748b');
  for (let i = 0; i < 3; i++) {
    rr(c, 292 + i * 15, 264, 10, 25, 3);
    c.fillStyle = ['#16a34a', '#dc2626', '#2563eb'][i];
    c.fill();
    c.fillRect(295 + i * 15, 256, 4, 9);
  }

  // cat on the counter (diff: missing in B)
  if (!diff) cat(c, 352, 288, '#d97706', '#92400e');

  // menu board leaning by the post
  c.save();
  c.translate(36, 338);
  c.rotate(-0.06);
  rr(c, -24, -42, 48, 78, 5);
  c.fillStyle = '#334155'; c.fill();
  rr(c, -24, -42, 48, 78, 5);
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 5; c.stroke();
  text(c, 'MENU', 0, -30, 13, '#fbbf24');
  text(c, 'kopi 5', 0, -12, 11, '#f1f5f9', 700);
  text(c, 'teh 4', 0, 3, 11, '#f1f5f9', 700);
  text(c, 'mie 10', 0, 18, 11, '#f1f5f9', 700);
  c.restore();

  // stools (diff: middle stool missing in B) + seated customer
  stool(c, 120, 376, '#0f766e');
  if (!diff) stool(c, 205, 376, '#c2410c');
  stool(c, 290, 376, '#b45309');
  // customer on the left stool, holding a cup
  circ(c, 120, 318, 13, '#b07a4a');
  c.beginPath(); c.arc(120, 314, 13, Math.PI * 1.02, Math.PI * 1.98);
  c.fillStyle = '#2d1b0e'; c.fill();
  rr(c, 105, 330, 30, 40, 11);
  c.fillStyle = '#2563eb'; c.fill();
  line(c, 132, 342, 152, 356, '#2563eb', 8);
  circ(c, 154, 357, 5, '#b07a4a');
  rr(c, 150, 346, 15, 11, 3);
  c.fillStyle = '#f59e0b'; c.fill();
  line(c, 112, 368, 104, 398, '#3f3a52', 8);
  line(c, 128, 368, 138, 398, '#3f3a52', 8);
  // standing customer with a bag
  person(c, 416, 404, 0.98, '#e11d63', '#8a5a33', '#f59e0b');
  rr(c, 436, 356, 20, 26, 4);
  c.fillStyle = '#fbbf24'; c.fill();
  c.beginPath(); c.arc(446, 356, 8, Math.PI, 0);
  c.strokeStyle = '#92400e'; c.lineWidth = 3; c.stroke();

  // bicycle with a flower basket (diff: flowers missing in B)
  const bx = 486, by = 388;
  for (const wx of [bx - 38, bx + 38]) {
    c.beginPath(); c.arc(wx, by, 27, 0, Math.PI * 2);
    c.strokeStyle = '#334155'; c.lineWidth = 4.5; c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      line(c, wx, by, wx + Math.cos(a) * 25, by + Math.sin(a) * 25, 'rgba(100,116,139,.8)', 1.8);
    }
    circ(c, wx, by, 4, '#64748b');
  }
  line(c, bx - 38, by, bx - 8, by - 38, '#0f766e', 5);
  line(c, bx - 8, by - 38, bx + 30, by - 40, '#0f766e', 5);
  line(c, bx + 30, by - 40, bx + 38, by, '#0f766e', 5);
  line(c, bx - 8, by - 38, bx + 2, by, '#0f766e', 5);
  line(c, bx + 2, by, bx + 30, by - 40, '#0f766e', 5);
  line(c, bx + 30, by - 40, bx + 34, by - 56, '#334155', 4.5);
  line(c, bx + 22, by - 58, bx + 44, by - 54, '#334155', 4.5);
  ell(c, bx - 12, by - 44, 13, 5, '#7c2d12');
  circ(c, bx + 2, by, 8, '#94a3b8');
  // basket
  poly(c, [[bx + 26, by - 52], [bx + 58, by - 52], [bx + 52, by - 26], [bx + 32, by - 26]], '#b45309');
  for (let i = 0; i < 4; i++) line(c, bx + 30 + i * 7, by - 52, bx + 34 + i * 6, by - 27, 'rgba(90,50,15,.5)', 2.2);
  line(c, bx + 26, by - 40, bx + 56, by - 40, 'rgba(90,50,15,.5)', 2.2);
  if (!diff) {
    const cols = ['#e11d63', '#f59e0b', '#a855f7', '#ef4444', '#f472b6'];
    for (let i = 0; i < 7; i++) {
      const fx = bx + 30 + i * 4.6;
      const fy = by - 58 - (i % 3) * 5;
      line(c, fx, by - 50, fx, fy + 4, '#15803d', 2.4);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        circ(c, fx + Math.cos(a) * 4.4, fy + Math.sin(a) * 4.4, 3.6, cols[i % cols.length]);
      }
      circ(c, fx, fy, 3, '#fde68a');
    }
  }

  // pots + string lights
  potPlant(c, 30, 402, 1, 41);
  potPlant(c, 392, 408, 0.85, 97);
  c.beginPath();
  c.moveTo(60, 128);
  c.quadraticCurveTo(280, 176, 500, 96);
  c.strokeStyle = 'rgba(74,50,32,.65)';
  c.lineWidth = 2;
  c.stroke();
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const x = (1 - u) * (1 - u) * 60 + 2 * (1 - u) * u * 280 + u * u * 500;
    const y = (1 - u) * (1 - u) * 128 + 2 * (1 - u) * u * 176 + u * u * 96;
    circ(c, x, y + 6, 4.6, ['#fbbf24', '#f87171', '#4ade80', '#38bdf8'][i % 4]);
    circ(c, x - 1.4, y + 4.4, 1.6, 'rgba(255,255,255,.85)');
  }
}

// -------------------------------------------------------- level 2: pasar

function drawPasar(c, diff, t) {
  const rand = rng(2409);
  const sky = c.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#bae6fd');
  sky.addColorStop(0.6, '#fef3c7');
  sky.addColorStop(1, '#ffedd5');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  circ(c, 52, 50, 25, '#fcd34d');
  circ(c, 52, 50, 31, 'rgba(251,191,36,.35)');
  cloud(c, 210, 40, 0.8, 'rgba(255,255,255,.9)');
  cloud(c, 470, 36, 0.7, 'rgba(255,255,255,.85)');
  bird(c, 330, 66, 0.9, '#475569');
  bird(c, 366, 52, 0.75, '#475569');

  // shop houses behind
  const houses = [[-6, 196, 108, '#fca5a5'], [356, 182, 96, '#fcd34d'], [452, 200, 116, '#a7f3d0']];
  for (const [x, y, w, col] of houses) {
    c.fillStyle = col;
    c.fillRect(x, y, w, 140);
    poly(c, [[x - 6, y + 4], [x + w / 2, y - 30], [x + w + 6, y + 4]], '#9a3412');
    for (let i = 0; i < 2; i++) {
      rr(c, x + 14 + i * (w / 2.1), y + 24, 26, 34, 3);
      c.fillStyle = '#fff7e0'; c.fill();
      line(c, x + 27 + i * (w / 2.1), y + 24, x + 27 + i * (w / 2.1), y + 58, '#b45309', 2.5);
    }
  }
  // PASAR sign on the middle house
  rr(c, 396, 196, 72, 24, 5);
  c.fillStyle = '#0f766e'; c.fill();
  text(c, 'PASAR', 432, 209, 16, '#fff6e5');

  // ground
  const gnd = c.createLinearGradient(0, 330, 0, H);
  gnd.addColorStop(0, '#d9c39a');
  gnd.addColorStop(1, '#bfa071');
  c.fillStyle = gnd;
  c.fillRect(0, 330, W, H - 330);
  for (let i = 0; i < 60; i++) circ(c, rand() * W, 336 + rand() * 98, 2, 'rgba(120,90,50,.35)');
  for (let i = 0; i < 14; i++) ell(c, rand() * W, 348 + rand() * 84, 9, 3, 'rgba(120,90,50,.18)');

  // big market umbrella (diff: stripe colour changes)
  const ux = 195, uy = 162;
  line(c, ux, uy, ux, 336, '#6b4423', 7);
  for (let i = 0; i < 8; i++) {
    const a0 = Math.PI + (i / 8) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 8) * Math.PI;
    c.beginPath();
    c.moveTo(ux, uy - 84);
    c.lineTo(ux + Math.cos(a0) * 154, uy + Math.sin(a0) * 84);
    c.quadraticCurveTo(ux + Math.cos((a0 + a1) / 2) * 160, uy + Math.sin((a0 + a1) / 2) * 92,
      ux + Math.cos(a1) * 154, uy + Math.sin(a1) * 84);
    c.closePath();
    c.fillStyle = i % 2 ? '#fff6e5' : (diff ? '#7e22ce' : '#15803d');
    c.fill();
    c.strokeStyle = 'rgba(90,50,15,.25)';
    c.lineWidth = 1.6;
    c.stroke();
  }
  line(c, ux, uy - 84, ux, uy - 102, '#6b4423', 4);
  circ(c, ux, uy - 105, 5, '#f59e0b');

  // vendor behind the counter (diff: hat colour)
  person(c, 210, 316, 1.12, '#f97316', '#8a5a33', diff ? '#dc2626' : '#facc15');

  // main counter + vegetable crates
  rr(c, 44, 302, 316, 58, 7);
  c.fillStyle = '#96622c'; c.fill();
  for (let i = 0; i < 7; i++) line(c, 56 + i * 46, 308, 56 + i * 46, 354, 'rgba(90,50,15,.35)', 2.5);
  rr(c, 38, 292, 328, 14, 6);
  c.fillStyle = '#7c4a1e'; c.fill();
  crate(c, 52, 268, 78, 30, '#b45309', '#92400e');
  pile(c, 60, 266, 62, ['#dc2626', '#ef4444', '#b91c1c'], 11);
  crate(c, 140, 268, 78, 30, '#a16207', '#854d0e');
  pile(c, 148, 266, 62, ['#22c55e', '#16a34a', '#4ade80'], 23, 7, 10);
  crate(c, 228, 268, 78, 30, '#b45309', '#92400e');
  // carrots
  for (let i = 0; i < 6; i++) {
    const x = 240 + i * 11;
    poly(c, [[x, 252], [x + 9, 252], [x + 4.5, 270]], '#f97316');
    line(c, x + 4.5, 252, x + 1, 240, '#16a34a', 3);
    line(c, x + 4.5, 252, x + 8, 241, '#22c55e', 3);
  }
  // eggplants in a basket on the counter end
  poly(c, [[316, 272], [356, 272], [348, 298], [324, 298]], '#a16207');
  for (let i = 0; i < 4; i++) {
    ell(c, 326 + i * 8, 266 - (i % 2) * 5, 6, 11, '#7e22ce');
    ell(c, 326 + i * 8, 256 - (i % 2) * 5, 4.5, 3.5, '#16a34a');
  }

  // price sign (diff: the price changes)
  line(c, 122, 272, 122, 292, '#6b4423', 4);
  rr(c, 84, 230, 76, 44, 6);
  c.fillStyle = '#fffdf6'; c.fill();
  rr(c, 84, 230, 76, 44, 6);
  c.strokeStyle = '#c2410c'; c.lineWidth = 3; c.stroke();
  text(c, 'TOMAT', 122, 243, 14, '#7c4a1e');
  text(c, diff ? '5 rb' : '8 rb', 122, 262, 19, '#c2410c');

  // hanging bananas (diff: missing in B) + garlic strings
  if (!diff) {
    line(c, 322, 150, 322, 168, '#6b4423', 3);
    for (let i = 0; i < 6; i++) {
      const a = -0.9 + i * 0.36;
      c.beginPath();
      c.arc(322 + Math.sin(a) * 16, 182, 17, Math.PI * 0.15 + a * 0.4, Math.PI * 0.95 + a * 0.4);
      c.strokeStyle = i % 2 ? '#facc15' : '#eab308';
      c.lineWidth = 8;
      c.lineCap = 'round';
      c.stroke();
    }
    circ(c, 322, 168, 5, '#854d0e');
  }
  for (let s = 0; s < 2; s++) {
    const x = 62 + s * 20;
    line(c, x, 158, x, 226, 'rgba(90,50,15,.6)', 1.8);
    for (let i = 0; i < 5; i++) {
      ell(c, x + (i % 2 ? 5 : -5), 168 + i * 13, 7, 9, '#fff7e0');
      poly(c, [[x + (i % 2 ? 5 : -5) - 3, 160 + i * 13], [x + (i % 2 ? 5 : -5) + 3, 160 + i * 13],
        [x + (i % 2 ? 5 : -5), 152 + i * 13]], '#d6c9a8');
    }
  }
  // hanging chilies
  line(c, 348, 158, 348, 214, 'rgba(90,50,15,.6)', 1.8);
  for (let i = 0; i < 6; i++) {
    ell(c, 348 + (i % 2 ? 6 : -6), 166 + i * 9, 4, 8, i % 2 ? '#dc2626' : '#b91c1c');
  }

  // weighing scale on the counter
  line(c, 296, 292, 296, 252, '#475569', 4);
  line(c, 268, 254, 324, 254, '#475569', 4);
  line(c, 268, 254, 258, 272, '#64748b', 2);
  line(c, 268, 254, 278, 272, '#64748b', 2);
  c.beginPath(); c.arc(268, 272, 13, 0, Math.PI);
  c.fillStyle = '#94a3b8'; c.fill();
  circ(c, 262, 268, 6, '#dc2626');
  circ(c, 274, 268, 6, '#ef4444');
  line(c, 324, 254, 314, 272, '#64748b', 2);
  line(c, 324, 254, 334, 272, '#64748b', 2);
  c.beginPath(); c.arc(324, 272, 13, 0, Math.PI);
  c.fillStyle = '#94a3b8'; c.fill();
  circ(c, 324, 266, 6, '#334155');

  // right stall: awning, fruit crate (diff: fruit changes), sacks
  c.fillStyle = '#7c4a1e';
  c.fillRect(382, 168, 11, 176);
  c.fillRect(532, 168, 11, 176);
  for (let i = 0; i < 6; i++) {
    const x0 = 372 + i * 30;
    poly(c, [[x0, 128], [x0 + 30, 128], [x0 + 35, 168], [x0 - 5, 168]],
      i % 2 ? '#fff6e5' : '#0369a1');
  }
  line(c, 372, 128, 552, 128, '#075985', 4);
  rr(c, 380, 318, 168, 42, 7);
  c.fillStyle = '#96622c'; c.fill();
  rr(c, 374, 308, 180, 13, 6);
  c.fillStyle = '#7c4a1e'; c.fill();
  crate(c, 424, 282, 84, 30, '#b45309', '#92400e');
  pile(c, 432, 280, 68, diff ? ['#84cc16', '#a3e635', '#65a30d'] : ['#f97316', '#fb923c', '#ea580c'], 37);
  crate(c, 386, 282, 34, 30, '#a16207', '#854d0e');
  pile(c, 390, 280, 26, ['#e11d63', '#f472b6'], 41, 6, 9);
  // sacks of rice / shallots
  for (const [x, col, top] of [[398, '#e7d8b7', '#fff7e0'], [442, '#e7c9b7', '#f3c6a5']]) {
    ell(c, x, 392, 27, 30, col);
    ell(c, x, 366, 21, 9, top);
    c.beginPath(); c.ellipse(x, 366, 21, 9, 0, 0, Math.PI * 2);
    c.strokeStyle = '#b45309'; c.lineWidth = 3; c.stroke();
    for (let i = 0; i < 8; i++) circ(c, x - 14 + rand() * 28, 362 + rand() * 7, 2.6, 'rgba(146,64,14,.5)');
  }
  // baskets on the ground, left
  for (const [x, cols, seed] of [[74, ['#facc15', '#eab308'], 53], [140, ['#a855f7', '#7e22ce'], 59]]) {
    poly(c, [[x - 30, 392], [x + 30, 392], [x + 22, 424], [x - 22, 424]], '#b45309');
    for (let i = 0; i < 5; i++) line(c, x - 24 + i * 12, 394, x - 18 + i * 9, 422, 'rgba(90,50,15,.45)', 2.4);
    line(c, x - 28, 406, x + 28, 406, 'rgba(90,50,15,.45)', 2.4);
    pile(c, x - 20, 390, 40, cols, seed, 7, 10);
  }
  // broom + bucket
  line(c, 196, 362, 214, 424, '#8a5a2b', 4.5);
  for (let i = 0; i < 6; i++) line(c, 196, 362, 182 + i * 6, 340 - (i % 2) * 4, '#d9a441', 3.4);
  poly(c, [[238, 398], [268, 398], [263, 426], [243, 426]], '#0369a1');
  ell(c, 253, 398, 15, 4.5, '#7dd3fc');

  // chickens (diff: one missing in B)
  const chicken = (x, y, flip) => {
    ell(c, x, y, 17, 13, '#fff7e0');
    circ(c, x + 15 * flip, y - 12, 8, '#fff7e0');
    poly(c, [[x + 22 * flip, y - 12], [x + 31 * flip, y - 9], [x + 22 * flip, y - 6]], '#f59e0b');
    circ(c, x + 13 * flip, y - 21, 4.5, '#dc2626');
    circ(c, x + 18 * flip, y - 20, 4, '#dc2626');
    circ(c, x + 16 * flip, y - 13, 1.8, '#2d1b0e');
    poly(c, [[x - 14 * flip, y - 6], [x - 28 * flip, y - 20], [x - 10 * flip, y + 2]], '#e7d8b7');
    ell(c, x - 2, y - 2, 10, 7, '#f3e5c3');
    line(c, x - 5, y + 12, x - 5, y + 22, '#f59e0b', 3);
    line(c, x + 6, y + 12, x + 6, y + 22, '#f59e0b', 3);
  };
  if (!diff) chicken(432, 394, 1);
  chicken(492, 410, -1);
  for (let i = 0; i < 7; i++) circ(c, 414 + rand() * 44, 420 + rand() * 10, 2.4, '#facc15');

  // lantern string, top right (diff: one lantern missing in B)
  c.beginPath();
  c.moveTo(352, 66);
  c.quadraticCurveTo(452, 108, 556, 58);
  c.strokeStyle = 'rgba(74,50,32,.65)';
  c.lineWidth = 2;
  c.stroke();
  const lanternAt = (x, y, col) => {
    line(c, x, y - 12, x, y - 4, '#4a3220', 2.4);
    ell(c, x, y + 9, 12, 14, col);
    for (let i = -1; i <= 1; i++) {
      c.beginPath();
      c.ellipse(x, y + 9, Math.abs(i) * 6 + 3, 14, 0, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(0,0,0,.22)';
      c.lineWidth = 1.8;
      c.stroke();
    }
    c.fillStyle = '#7c2d12';
    c.fillRect(x - 6, y - 6, 12, 4);
    c.fillRect(x - 6, y + 21, 12, 4);
    line(c, x, y + 25, x, y + 33, '#c2410c', 2.4);
  };
  lanternAt(392, 82, '#f59e0b');
  if (!diff) lanternAt(472, 87, '#dc2626');
  lanternAt(532, 66, '#0f766e');

  potPlant(c, 318, 404, 0.9, 71);
  // shopper in the foreground, right, with a shopping bag
  person(c, 530, 432, 0.92, '#0ea5e9', '#b07a4a', null);
  rr(c, 500, 388, 19, 25, 4);
  c.fillStyle = '#f472b6'; c.fill();
  c.beginPath(); c.arc(509.5, 388, 7.5, Math.PI, 0);
  c.strokeStyle = '#9d174d'; c.lineWidth = 3; c.stroke();
}

// ------------------------------------------------------ level 3: dermaga

function drawDermaga(c, diff, t) {
  const rand = rng(3301);
  const sky = c.createLinearGradient(0, 0, 0, 262);
  sky.addColorStop(0, '#312e5f');
  sky.addColorStop(0.45, '#9d4e6e');
  sky.addColorStop(0.78, '#f07f4f');
  sky.addColorStop(1, '#fbbf24');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, 264);
  for (let i = 0; i < 42; i++) {
    const y = rand() * 110;
    circ(c, rand() * W, y, 1.5, `rgba(255,255,255,${0.85 - y / 150})`);
  }
  cloud(c, 150, 66, 0.85, 'rgba(76,45,92,.75)');
  cloud(c, 392, 44, 0.7, 'rgba(76,45,92,.65)');
  cloud(c, 500, 128, 0.62, 'rgba(190,90,90,.7)');
  cloud(c, 96, 150, 0.6, 'rgba(220,110,90,.65)');

  // low sun + sea
  const sunGlow = c.createRadialGradient(282, 248, 8, 282, 248, 110);
  sunGlow.addColorStop(0, 'rgba(255,200,90,.9)');
  sunGlow.addColorStop(1, 'rgba(255,160,60,0)');
  circ(c, 282, 248, 110, sunGlow);
  circ(c, 282, 248, 42, '#ffd166');
  circ(c, 282, 248, 34, '#ffe29a');
  const sea = c.createLinearGradient(0, 258, 0, 372);
  sea.addColorStop(0, '#7c4a72');
  sea.addColorStop(0.35, '#4c4a7d');
  sea.addColorStop(1, '#2e3a5f');
  c.fillStyle = sea;
  c.fillRect(0, 258, W, 116);
  // sun reflection path
  for (let i = 0; i < 26; i++) {
    const y = 264 + i * 4.2;
    const wdt = 16 + i * 2.6 + Math.sin(t * 2 + i) * 5;
    rr(c, 282 - wdt / 2 + (rand() - 0.5) * 14, y, wdt, 2.6, 1.3);
    c.fillStyle = `rgba(255,${190 - i * 2},90,${0.75 - i * 0.02})`;
    c.fill();
  }
  for (let i = 0; i < 40; i++) {
    const x = rand() * W, y = 266 + rand() * 100;
    line(c, x, y, x + 12 + rand() * 22, y, 'rgba(255,220,190,.28)', 2);
  }
  // distant headland
  poly(c, [[398, 258], [470, 222], [560, 244], [560, 258]], 'rgba(49,46,95,.85)');
  poly(c, [[0, 258], [0, 240], [54, 252], [90, 258]], 'rgba(49,46,95,.7)');

  // seagulls (diff: one missing in B)
  bird(c, 196, 92, 1.1, '#2e2a52');
  bird(c, 240, 70, 0.9, '#2e2a52');
  bird(c, 352, 108, 1, '#3b3663');
  if (!diff) bird(c, 456, 78, 1.15, '#2e2a52');

  // lighthouse on the rocks (diff: its lamp goes dark in B)
  poly(c, [[18, 330], [44, 288], [96, 288], [126, 330]], '#3f3a52');
  poly(c, [[30, 330], [56, 300], [92, 300], [112, 330]], '#57516e');
  for (let i = 0; i < 8; i++) circ(c, 34 + rand() * 72, 306 + rand() * 20, 3, 'rgba(255,255,255,.25)');
  const lx = 72;
  poly(c, [[lx - 21, 292], [lx - 15, 140], [lx + 15, 140], [lx + 21, 292]], '#fff7e0');
  c.save();
  c.beginPath();
  c.moveTo(lx - 21, 292); c.lineTo(lx - 15, 140); c.lineTo(lx + 15, 140); c.lineTo(lx + 21, 292);
  c.closePath(); c.clip();
  c.fillStyle = '#dc2626';
  c.fillRect(lx - 24, 168, 48, 30);
  c.fillRect(lx - 24, 228, 48, 30);
  c.restore();
  rr(c, lx - 8, 262, 16, 28, 7);
  c.fillStyle = '#334155'; c.fill();
  rr(c, lx - 6, 206, 12, 16, 4);
  c.fillStyle = '#fde68a'; c.fill();
  c.fillStyle = '#334155';
  c.fillRect(lx - 22, 130, 44, 10);
  for (let i = 0; i < 5; i++) c.fillRect(lx - 20 + i * 10, 118, 3, 13);
  if (!diff) {
    const beam = c.createLinearGradient(lx, 104, lx + 190, 78);
    beam.addColorStop(0, 'rgba(255,236,170,.55)');
    beam.addColorStop(1, 'rgba(255,236,170,0)');
    poly(c, [[lx + 8, 96], [lx + 196, 62], [lx + 196, 122], [lx + 8, 114]], beam);
    const glow = c.createRadialGradient(lx, 104, 2, lx, 104, 40);
    glow.addColorStop(0, 'rgba(255,226,140,.95)');
    glow.addColorStop(1, 'rgba(255,226,140,0)');
    circ(c, lx, 104, 40, glow);
  }
  rr(c, lx - 13, 90, 26, 28, 4);
  c.fillStyle = diff ? '#475569' : '#ffd166';
  c.fill();
  rr(c, lx - 13, 90, 26, 28, 4);
  c.strokeStyle = '#1e293b'; c.lineWidth = 3.5; c.stroke();
  line(c, lx, 90, lx, 118, '#1e293b', 3);
  poly(c, [[lx - 18, 92], [lx, 70], [lx + 18, 92]], '#b91c1c');
  circ(c, lx, 68, 4, '#7f1d1d');

  // small boat, left
  const boat = (x, y, s, hull, sailCol, stripeCol, flag) => {
    ell(c, x, y + 26 * s, 62 * s, 7 * s, 'rgba(20,16,48,.4)');
    line(c, x, y - 96 * s, x, y + 8 * s, '#4a3220', 5 * s);
    poly(c, [[x + 4 * s, y - 92 * s], [x + 4 * s, y - 6 * s], [x + 52 * s, y - 6 * s]], sailCol);
    poly(c, [[x + 4 * s, y - 58 * s], [x + 4 * s, y - 38 * s], [x + 34 * s, y - 38 * s], [x + 24 * s, y - 58 * s]], stripeCol);
    poly(c, [[x - 4 * s, y - 84 * s], [x - 4 * s, y - 6 * s], [x - 38 * s, y - 6 * s]], 'rgba(255,247,224,.92)');
    if (flag) poly(c, [[x, y - 98 * s], [x + 26 * s, y - 91 * s], [x, y - 83 * s]], '#0f766e');
    poly(c, [[x - 58 * s, y], [x + 58 * s, y], [x + 42 * s, y + 24 * s], [x - 40 * s, y + 24 * s]], hull);
    c.fillStyle = 'rgba(255,255,255,.85)';
    c.fillRect(x - 58 * s, y, 116 * s, 5 * s);
    circ(c, x - 24 * s, y + 13 * s, 5 * s, '#fde68a');
    circ(c, x, y + 13 * s, 5 * s, '#fde68a');
    circ(c, x + 24 * s, y + 13 * s, 5 * s, '#fde68a');
  };
  boat(186, 306, 0.62, '#7c2d12', '#fff7e0', '#0369a1', true);
  // big boat, right (diffs: sail stripe colour + flag missing in B)
  boat(436, 302, 1.02, '#0b4f4a', '#fff7e0', diff ? '#dc2626' : '#0f766e', !diff);
  // fisherman silhouette on the big boat
  circ(c, 408, 282, 8, '#2e2a52');
  rr(c, 399, 289, 18, 20, 7);
  c.fillStyle = '#2e2a52'; c.fill();
  ell(c, 408, 276, 13, 4, '#2e2a52');
  line(c, 414, 294, 448, 262, '#2e2a52', 3);
  line(c, 448, 262, 448, 292, 'rgba(255,255,255,.7)', 1.6);
  circ(c, 448, 296, 3, '#f87171');

  // pier foreground
  const pier = c.createLinearGradient(0, 352, 0, H);
  pier.addColorStop(0, '#8a5a2b');
  pier.addColorStop(1, '#6b4423');
  c.fillStyle = pier;
  c.fillRect(0, 352, W, H - 352);
  for (let i = 0; i < 5; i++) line(c, 0, 368 + i * 17, W, 368 + i * 17, 'rgba(45,27,14,.45)', 3);
  for (let i = 0; i < 10; i++) line(c, i * 62 - 8, 352, i * 56 - 22, H, 'rgba(45,27,14,.35)', 3);
  for (let i = 0; i < 30; i++) circ(c, rand() * W, 358 + rand() * 76, 2, 'rgba(45,27,14,.4)');
  c.fillStyle = '#5b3a1c';
  c.fillRect(0, 346, W, 10);
  // mooring posts + rope
  for (const x of [140, 300, 512]) {
    rr(c, x - 7, 322, 14, 40, 5);
    c.fillStyle = '#5b3a1c'; c.fill();
    ell(c, x, 323, 8, 4, '#8a5a2b');
  }
  c.beginPath();
  c.moveTo(140, 332); c.quadraticCurveTo(220, 356, 300, 332);
  c.strokeStyle = '#d9c39a'; c.lineWidth = 3.5; c.stroke();
  c.beginPath();
  c.moveTo(300, 332); c.quadraticCurveTo(406, 358, 512, 332);
  c.stroke();

  // barrels (diff: one barrel missing in B)
  const barrel = (x, y) => {
    ell(c, x, y + 30, 24, 6, 'rgba(45,27,14,.45)');
    rr(c, x - 20, y - 26, 40, 56, 12);
    c.fillStyle = '#a06a35'; c.fill();
    for (let i = -1; i <= 1; i++) line(c, x + i * 12, y - 24, x + i * 13, y + 28, 'rgba(90,50,15,.5)', 2.6);
    c.fillStyle = '#475569';
    c.fillRect(x - 21, y - 14, 42, 6);
    c.fillRect(x - 21, y + 14, 42, 6);
    ell(c, x, y - 26, 20, 6, '#c08b4d');
  };
  barrel(118, 392);
  if (!diff) barrel(166, 398);

  // fish crate + nets + bucket
  crate(c, 292, 398, 72, 32, '#96622c', '#7c4a1e');
  for (let i = 0; i < 4; i++) {
    const x = 306 + i * 16, y = 394 - (i % 2) * 5;
    ell(c, x, y, 12, 5.5, '#cbd5e1');
    poly(c, [[x + 10, y], [x + 19, y - 6], [x + 19, y + 6]], '#94a3b8');
    circ(c, x - 7, y - 1.5, 1.8, '#1e293b');
  }
  c.strokeStyle = 'rgba(217,195,154,.8)';
  c.lineWidth = 1.8;
  for (let i = 0; i < 6; i++) {
    line(c, 196 + i * 12, 392, 206 + i * 12, 428, 'rgba(217,195,154,.75)', 1.8);
    line(c, 196, 396 + i * 6, 262, 392 + i * 6, 'rgba(217,195,154,.55)', 1.6);
  }
  poly(c, [[386, 404], [416, 404], [411, 432], [391, 432]], '#c2410c');
  ell(c, 401, 404, 15, 4.5, '#fdba74');
  // crab
  ell(c, 252, 424, 11, 7, '#dc2626');
  circ(c, 238, 416, 6, '#b91c1c');
  circ(c, 266, 416, 6, '#b91c1c');
  circ(c, 248, 418, 2, '#fff');
  circ(c, 256, 418, 2, '#fff');
  for (let i = 0; i < 3; i++) {
    line(c, 242, 426 + i * 3, 230, 430 + i * 3, '#b91c1c', 2.6);
    line(c, 262, 426 + i * 3, 274, 430 + i * 3, '#b91c1c', 2.6);
  }
  // shells
  for (let i = 0; i < 8; i++) {
    ell(c, 30 + rand() * 500, 414 + rand() * 20, 6, 4, i % 2 ? '#fbcfe8' : '#fde68a');
  }
  // starfish (diff: missing in B)
  if (!diff) {
    c.save();
    c.translate(502, 416);
    c.rotate(0.4);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 7 : 16;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.fillStyle = '#f97316';
    c.fill();
    circ(c, 0, 0, 3.4, '#fdba74');
    c.restore();
  }

  // pier lanterns (diff: the right one is dark in B)
  const pierLamp = (x, lit) => {
    line(c, x, 352, x, 306, '#3f2a16', 6);
    if (lit) {
      const glow = c.createRadialGradient(x, 296, 2, x, 296, 44);
      glow.addColorStop(0, 'rgba(255,205,100,.8)');
      glow.addColorStop(1, 'rgba(255,205,100,0)');
      circ(c, x, 296, 44, glow);
    }
    rr(c, x - 12, 282, 24, 28, 5);
    c.fillStyle = lit ? '#ffd166' : '#5b6470';
    c.fill();
    rr(c, x - 12, 282, 24, 28, 5);
    c.strokeStyle = '#2d1b0e'; c.lineWidth = 3; c.stroke();
    line(c, x, 282, x, 310, '#2d1b0e', 2.4);
    poly(c, [[x - 16, 284], [x, 268], [x + 16, 284]], '#7c2d12');
  };
  pierLamp(238, true);
  pierLamp(352, !diff);
}

const PAINTERS = [drawWarung, drawPasar, drawDermaga];

/** Paint one picture: level index, variant 0 (A) or 1 (B), time in seconds. */
export function drawScene(ctx, level, variant, t) {
  ctx.clearRect(0, 0, W, H);
  PAINTERS[level](ctx, variant === 1, t);
}
