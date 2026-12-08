# Liga Nusantara — 8 Tim, 3 Mode, Tendangan Garuda

![Liga Nusantara](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/backburner036-prog/best-soccer-game-20261207-v2/rank.svg)
![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/backburner036-prog/best-soccer-game-20261207-v2/reward.svg)

Game sepak bola 2D orisinal untuk bounty [best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600) di make.fun. Berjalan offline di desktop Chrome dari file statis, tanpa network request.

## Yang ada di dalam game

- **3 mode:** 5v5 Piala (laga penuh 90 menit), 3v3 Kilat (45 menit, tempo cepat), Adu Penalti (5 tendangan tiap tim + sudden death).
- **8 tim bernama Nusantara:** Garuda Merah, Komodo Biru, Elang Jawa, Banteng Suroboyo, Harimau Sumatra, Cendrawasih Papua, Badak Banten, Naga Kalimantan — masing-masing dengan rating serang/bertahan/kecepatan dan pemain bintang.
- **2 stadion bernama:** Stadion Nusantara (siang) dan Stadion Bahari (malam, lampu sorot).
- **2 cuaca yang mengubah fisika bola:** Cerah (normal) dan Hujan Deras (bola lebih licin, meluncur lebih jauh; pemain lebih lambat; tembakan sedikit lebih lemah).
- **Sistem medali + klasemen:** medali per laga — Top Skor, Tembok Baja, Raja Assist — plus klasemen Piala Nusantara 8 tim.
- **6 sistem:** formasi (3 pilihan), stamina pemain, cuaca, medali + klasemen, AI posisi (kiper, bek, gelandang, striker), komentator Bahasa Indonesia — plus suara synth WebAudio dan papan skor + jam.
- **Mekanik khas: Tendangan Garuda** — tahan Spasi, meter terisi, lepas untuk tendangan keras berjejak batik. Makin lama charge, makin keras — tapi makin tidak akurat.

## Cara main

| Tombol | Aksi |
|---|---|
| WASD / panah | Gerak (pemain terdekat bola dikendalikan otomatis) |
| Shift | Sprint (menguras stamina) |
| X | Umpan ke rekan setim |
| Spasi (tahan → lepas) | Tendangan Garuda (charge shot) |
| Enter | Mulai / lanjut |
| T / R / M | Klasemen / main lagi / menu |
| Klik mouse | Pilih mode & tombol di menu |

## Menjalankan lokal

```sh
node serve.ts
# buka http://localhost:8080 di desktop Chrome
```

Preset screenshot (render deterministik dari kode game): `?shot=menu`, `?shot=rain`, `?shot=penalty`, `?shot=table`.

## Struktur kode

- `game/index.html` — halaman game (kanvas 1280×720)
- `game/src/data.js` — 8 tim, 2 stadion, 3 formasi, 2 cuaca, medali, mode
- `game/src/engine.js` — mesin laga: fisika bola, AI posisi, stamina, Tendangan Garuda, adu penalti, medali + klasemen
- `game/src/render.js` — render kanvas 2D (lapangan, pemain, bola berjejak batik, hujan, papan skor, menu, klasemen)
- `game/src/commentary.js` — komentator Bahasa Indonesia
- `game/src/audio.js` — suara synth WebAudio (tanpa file audio)
- `game/src/main.js` — bootstrap, input, loop, preset screenshot
- `main.ts` — program penyerahan (menulis `/output` + `dossier.json`)
- `vendor/makefun-game.ts` — library kit make.fun, tanpa diubah

## Lisensi

MIT — lihat `LICENSE`.
