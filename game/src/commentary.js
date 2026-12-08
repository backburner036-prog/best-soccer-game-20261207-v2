// Liga Nusantara — komentator Bahasa Indonesia.
// Baris dipilih acak (seeded) tiap kejadian; {tim}, {pemain}, {skor} diganti engine.

export const LINES = {
  kickoff: [
    'Peluit dibunyikan! {timA} lawan {timB} dimulai!',
    'Laga dimulai di {stadion}! Suasana luar biasa!',
    'Kick-off! {timA} langsung menekan dari awal.',
  ],
  goal: [
    'GOOOL! {pemain} mencetak gol untuk {tim}! Skor {skor}!',
    'GOOOLLL! Tendangan keras {pemain} tak terbendung! {skor}!',
    'MASUK! {pemain} membobol gawang! Penonton bersorak! {skor}!',
    'GOOOL! {tim} menambah keunggulan! {skor}!',
  ],
  garuda: [
    'TENDANGAN GARUDA! {pemain} melepaskan tembakan berjejak batik!',
    'Itu dia Tendangan Garuda! Keras sekali dari {pemain}!',
    'Garuda terbang! {pemain} menghantam bola dengan kekuatan penuh!',
  ],
  save: [
    'Penyelamatan gemilang! Kiper {tim} menepis bola!',
    'Ditepis! Kiper {tim} seperti tembok baja!',
    'Gagal! Kiper {tim} membaca arah bola dengan sempurna!',
  ],
  pass: [
    'Umpan cantik dari {pemain}!',
    'Operan satu-dua yang rapi oleh {tim}.',
    'Bola mengalir dari kaki ke kaki. {tim} menguasai permainan.',
  ],
  tackle: [
    'Rebut! {pemain} merebut bola dengan tekel bersih!',
    'Tekel keras! Bola berpindah tangan!',
  ],
  rain: [
    'Hujan deras mengguyur lapangan! Bola makin licin!',
    'Lapangan basah! Pemain harus ekstra hati-hati!',
  ],
  penaltyGoal: [
    'GOOL penalti! {pemain} dingin sekali!',
    'Masuk! Eksekutor {tim} tak memberi ampun!',
  ],
  penaltySave: [
    'DITEPIS! Kiper {tim} pahlawan adu penalti!',
    'Gagal! Kiper membaca arah tendangan!',
  ],
  fulltime: [
    'Peluit panjang! Laga berakhir {skor}!',
    'FULL TIME! {tim} keluar sebagai pemenang!',
  ],
  nearMiss: [
    'Tipis sekali! Bola melenceng dari gawang!',
    'Hampir! Tendangan {pemain} membentur tiang!',
  ],
};

export function pickLine(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

export function fillLine(text, vars) {
  let out = text;
  for (const k of Object.keys(vars)) out = out.split(`{${k}}`).join(vars[k]);
  return out;
}
