# Dua Warung, Satu Beda

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Usepcryto11/spotdiff-usepcrypto/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Usepcryto11/spotdiff-usepcrypto/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Game **cari perbedaan** (spot-the-difference) original bertema pagi di
Indonesia: dua gambar nyaris identik berdampingan, tujuh hal diam-diam
berubah di gambar kedua. Klik bedanya — lingkaran merah menandai yang sudah
ketemu di kedua gambar, dan penghitung **"Sisa beda"** menunjukkan yang
masih bersembunyi.

Entry untuk bounty make.fun
[best-spot-the-difference-game-20261215-0400](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
($100, gratis). Repo: `spotdiff-usepcrypto`.

## Cara main

1. Bandingkan **Gambar A** dan **Gambar B** pelan-pelan, sudut ke sudut.
2. Klik perbedaan di gambar mana pun — target kliknya longgar, tidak perlu
   presisi piksel.
3. Klik yang salah menambah **5 detik** dan mengurangi skor, lengkap dengan
   getaran panel dan tanda silang merah.
4. Kehabisan akal? Tombol **Petunjuk** (3 per level) memunculkan lingkaran
   kuning berdenyut di daerah salah satu beda yang belum ketemu.
5. Selesaikan level untuk dapat bintang (dari waktu + salah klik) dan bonus
   waktu, lalu lanjut ke level berikutnya.

## Level

| Level | Tempat | Beda yang bersembunyi |
|---|---|---|
| 1 | **Warung Kopi Pagi** | papan nama, lampu gantung, toples, kucing, bangku, bunga sepeda, burung |
| 2 | **Pasar Sayur Subuh** | payung, pisang, harga tomat, topi penjual, ayam, lampion, keranjang buah |
| 3 | **Dermaga Senja** | mercusuar, tong kayu, layar perahu, camar, bendera, bintang laut, lentera |

## Kontrol

- **Mouse** — klik perbedaan di Gambar A atau B.
- **H** — petunjuk · **R** — ulangi level · **P / Esc** — jeda ·
  **M** — suara nyala/mati · **1–3** — lompat level · **Enter** — mulai.

Efek suara (denting ketemu, dengung salah, jingle menang) dibuat langsung
dengan WebAudio oscillator — tanpa file audio.

## Teknologi

- HTML/CSS/JavaScript statis murni, **offline**, tanpa library, tanpa font
  atau aset eksternal, tanpa request jaringan.
- Semua gambar digambar prosedural dengan Canvas 2D (`game/src/scenes.js`):
  tiap adegan dilukis dua kali dari kode yang sama, dan Gambar B menerapkan
  tepat tujuh perubahan yang terdaftar — jadi target klik selalu cocok
  dengan yang terlihat.
- `main.ts` (Node, standard library saja) menyalin `game/` dan
  `screenshots/` ke folder output dan menulis `dossier.json` memakai
  library vendored make.fun di `vendor/makefun-game.ts`.

## Menjalankan

```sh
# main lokal (server statis apa pun)
cd game && python3 -m http.server 8080   # lalu buka http://localhost:8080

# atau server bawaan repo
node serve.ts                            # http://localhost:8080

# hasilkan output entry seperti grader
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Parameter staging screenshot (render asli dari kode yang sama):
`?shot=cover`, `?shot=level2`, `?shot=hint`, `?shot=win`, `?shot=title`.
