// Liga Nusantara — data: 8 tim, 2 stadion, 3 formasi, 2 cuaca, medali.
// Semua nama, warna, dan rating ditulis tangan untuk entri ini.

export const TEAMS = [
  { name: 'Garuda Merah', short: 'GRD', home: '#c8102e', away: '#ffffff', trim: '#ffd700', attack: 88, defense: 82, speed: 86, star: 'Bima Sakti', motto: 'Terbang tinggi, tendang keras!' },
  { name: 'Komodo Biru', short: 'KMD', home: '#0b5fa5', away: '#ffffff', trim: '#7fd4ff', attack: 84, defense: 86, speed: 82, star: 'Raka Komodo', motto: 'Gigitan sekali, gol tercipta.' },
  { name: 'Elang Jawa', short: 'ELJ', home: '#1d7a3a', away: '#ffe45e', trim: '#ffffff', attack: 86, defense: 80, speed: 90, star: 'Jaka Elang', motto: 'Menyambar dari sayap kiri.' },
  { name: 'Banteng Suroboyo', short: 'BNT', home: '#7a1010', away: '#ffb703', trim: '#ffffff', attack: 90, defense: 78, speed: 84, star: 'Surya Banteng', motto: 'Tanduk dulu, gol kemudian.' },
  { name: 'Harimau Sumatra', short: 'HRM', home: '#e07b00', away: '#1c1c1c', trim: '#ffffff', attack: 87, defense: 83, speed: 88, star: 'Rimba Harimau', motto: 'Mengendap, menerkam, merayakan.' },
  { name: 'Cendrawasih Papua', short: 'CND', home: '#7b2fbe', away: '#ffd700', trim: '#ffffff', attack: 85, defense: 84, speed: 89, star: 'Yosep Cendera', motto: 'Warna-warni, golnya pasti.' },
  { name: 'Badak Banten', short: 'BDK', home: '#5b6770', away: '#e63946', trim: '#ffffff', attack: 80, defense: 92, speed: 78, star: 'Agus Badak', motto: 'Tembok yang tak bisa ditembus.' },
  { name: 'Naga Kalimantan', short: 'NGA', home: '#0e7c6b', away: '#ffd166', trim: '#ffffff', attack: 83, defense: 85, speed: 85, star: 'Dayak Naga', motto: 'Dari sungai, menuju gawang.' },
];

export const STADIUMS = [
  { name: 'Stadion Nusantara', desc: 'Rumput hijau Senayan di siang cerah', grass: '#0a7a3d', grass2: '#0d8a46', sky: '#8ec9ff', night: false, crowd: 42000 },
  { name: 'Stadion Bahari', desc: 'Lampu sorot tepi laut di malam hari', grass: '#0a6a45', grass2: '#0c7a4e', sky: '#0b1e3a', night: true, crowd: 38000 },
];

export const WEATHERS = [
  { id: 'cerah', name: 'Cerah', desc: 'Langit biru, bola normal', friction: 0.92, shotPower: 1.0, playerSpeed: 1.0, rain: 0 },
  { id: 'hujan', name: 'Hujan Deras', desc: 'Bola licin meluncur jauh, pemain lebih lambat', friction: 0.975, shotPower: 0.92, playerSpeed: 0.88, rain: 1 },
];

// Formasi: slot sebagai fraksi lapangan (0..1), tim kandang menyerang ke kanan.
// 5v5 = kiper + 4; 3v3 = kiper + 2.
export const FORMATIONS = [
  { id: 'serang', name: 'Garuda Menyerang', shape: '2-1-1', desc: 'Dua bek, satu gelandang, satu striker',
    five: [[0.26, 0.28], [0.26, 0.72], [0.52, 0.5], [0.76, 0.5]],
    three: [[0.30, 0.5], [0.72, 0.5]] },
  { id: 'seimbang', name: 'Seimbang Nusantara', shape: '1-2-1', desc: 'Satu bek, dua gelandang, satu striker',
    five: [[0.24, 0.5], [0.48, 0.28], [0.48, 0.72], [0.74, 0.5]],
    three: [[0.30, 0.5], [0.72, 0.5]] },
  { id: 'bertahan', name: 'Tembok Bahari', shape: '1-1-2', desc: 'Satu bek, satu gelandang, dua striker',
    five: [[0.24, 0.5], [0.50, 0.5], [0.72, 0.28], [0.72, 0.72]],
    three: [[0.30, 0.28], [0.30, 0.72]] },
];

export const MEDALS = [
  { id: 'topskor', name: 'Top Skor', desc: 'Pencetak gol terbanyak di laga ini' },
  { id: 'tembok', name: 'Tembok Baja', desc: 'Kiper dengan penyelamatan terbanyak' },
  { id: 'assist', name: 'Raja Assist', desc: 'Pengumpan terbanyak di laga ini' },
];

export const MODES = [
  { id: 'piala', name: '5v5 Piala', desc: 'Laga penuh 90 menit • 5 lawan 5 • perebutan Piala Nusantara', players: 5, minutes: 90, realSeconds: 180 },
  { id: 'kilat', name: '3v3 Kilat', desc: 'Laga kilat 45 menit • 3 lawan 3 • tempo cepat, ruang lebar', players: 3, minutes: 45, realSeconds: 90 },
  { id: 'penalti', name: 'Adu Penalti', desc: 'Lima tendangan tiap tim • tebak arah kiper • sudden death', players: 1, minutes: 0, realSeconds: 0 },
];

// Nama pemain cadangan untuk susunan tim (dipakai bergiliran per tim).
export const PLAYER_NAMES = [
  'Bima', 'Raka', 'Jaka', 'Surya', 'Rimba', 'Yosep', 'Agus', 'Dayak',
  'Fajar', 'Gilang', 'Hendra', 'Irfan', 'Krisna', 'Made', 'Putu', 'Rizky',
];

export const GARUDA = {
  name: 'Tendangan Garuda',
  desc: 'Tahan Spasi: meter terisi, lepas untuk tendangan keras berjejak batik. Makin lama charge, makin keras — tapi makin tidak akurat.',
};
