/* alat.js: alat peraga yang bisa digerakkan siswa (SVG buatan sendiri, tanpa pustaka luar).
   Dipanggil dari isi materi lewat [alat:nama | kunci=nilai; ...]. Setiap alat bisa dipakai dengan jari, tetikus, dan papan ketik. */
'use strict';

function svgEl(tag, attrs, ...anak) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs || {}) if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) el.setAttribute(k, attrs[k]);
  anak.flat(3).forEach(a => { if (a !== null && a !== undefined && a !== false) el.appendChild(a instanceof Node ? a : document.createTextNode(String(a))); });
  return el;
}
const nf = (n, d) => { const v = Number(Number(n).toFixed(d === undefined ? 2 : d)); return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('id-ID', { maximumFractionDigits: d === undefined ? 2 : d }); };
/** bilangan negatif di tengah operasi diberi kurung */
const nk = (n, d) => n < 0 ? '(' + nf(n, d) + ')' : nf(n, d);
const fpb = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
/** pecahan paling sederhana dalam penanda rumus */
const pch = (a, b) => { if (b < 0) { a = -a; b = -b; } const f = fpb(a, b); a /= f; b /= f; return b === 1 ? nf(a) : (a < 0 ? '−' : '') + '{' + Math.abs(a) + '/' + b + '}'; };
/** suku bertanda: +3x, − x, dst. */
const suku = (n, v, awal) => { if (!n) return ''; const a = Math.abs(n), t = (a === 1 && v ? '' : nf(a)) + v; return awal ? (n < 0 ? '−' : '') + t : (n < 0 ? ' − ' : ' + ') + t; };
const rad = d => d * Math.PI / 180;
const T = (x, y, t, o) => svgEl('text', Object.assign({ x, y, 'text-anchor': 'middle' }, o || {}), t);
const G = (x1, y1, x2, y2, o) => svgEl('line', Object.assign({ x1, y1, x2, y2, stroke: 'currentColor', 'stroke-width': 1.5 }, o || {}));
const POLI = (p, o) => svgEl('polygon', Object.assign({ points: p.map(a => a.map(v => v.toFixed(1)).join(',')).join(' '), 'stroke-linejoin': 'round' }, o || {}));
const W = 360;

/** Bidang koordinat −n..n pada kotak persegi; hasil {el, X, Y, invers}. */
function bidang(n, H) {
  const p = 14, sk = (H - 2 * p) / (2 * n), cx = W / 2, cy = H / 2, X = x => cx + x * sk, Y = y => cy - y * sk, m = Math.floor((W / 2 - 8) / sk), g = svgEl('g', {});
  for (let i = -m; i <= m; i++) g.appendChild(G(X(i), Y(n), X(i), Y(-n), { class: 'a-kisi' }));
  for (let j = -n; j <= n; j++) g.appendChild(G(X(-m), Y(j), X(m), Y(j), { class: 'a-kisi' }));
  g.append(G(X(-m), Y(0), X(m), Y(0), { class: 'a-sumbu' }), G(X(0), Y(n), X(0), Y(-n), { class: 'a-sumbu' }), T(X(m) - 4, Y(0) - 5, 'x', { class: 'a-kecil' }), T(X(0) + 9, Y(n) + 9, 'y', { class: 'a-kecil' }));
  for (let i = -m; i <= m; i += 2) if (i) g.appendChild(T(X(i), Y(0) + 12, nf(i), { class: 'a-angka' }));
  for (let j = -n + (n % 2); j <= n; j += 2) if (j) g.appendChild(T(X(0) - 9, Y(j) + 3, nf(j), { class: 'a-angka' }));
  return { el: g, X, Y, m, ix: x => (x - cx) / sk, iy: y => (cy - y) / sk };
}
const garisFungsi = (b, m, c, n, o) => {
  let x1 = -b.m, x2 = b.m; const y = x => m * x + c;
  if (m) { const u = [(n - c) / m, (-n - c) / m].sort((p, q) => p - q); x1 = Math.max(x1, u[0]); x2 = Math.min(x2, u[1]); }
  return x1 < x2 && (m || Math.abs(c) <= n) ? G(b.X(x1), b.Y(y(x1)), b.X(x2), b.Y(y(x2)), Object.assign({ 'stroke-width': 3 }, o)) : null;
};
const persGaris = (m, c) => 'y = ' + (m ? suku(m, 'x', true) + (c ? suku(c, '') : '') : nf(c));
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));

const ALAT = {
  'garis-bilangan': {
    judul: 'Garis bilangan', ajakan: 'Geser titik biru dan titik oranye. Ke arah mana lompatannya bila yang ditambahkan negatif?', awal: { a: -3, b: 5 }, H: 130,
    kendali: () => [['a', 'Mulai dari', -6, 6], ['b', 'Ditambah', -6, 6]],
    gambar(s, H) {
      const X = v => W / 2 + v * 13.6, y = 86, g = svgEl('g', {}, G(X(-12.6), y, X(12.6), y, { class: 'a-sumbu' })), c = s.a + s.b, tg = (X(s.a) + X(c)) / 2, t = Math.min(62, 18 + Math.abs(s.b) * 8);
      for (let i = -12; i <= 12; i++) g.append(G(X(i), y - 5, X(i), y + 5, { class: 'a-sumbu' }), i % 2 ? '' : T(X(i), y + 20, nf(i), { class: 'a-angka', 'font-weight': i ? 400 : 800 }));
      if (s.b) { g.append(svgEl('path', { d: 'M' + X(s.a) + ' ' + (y - 10) + ' Q' + tg + ' ' + (y - 10 - t * 1.5) + ' ' + X(c) + ' ' + (y - 10), fill: 'none', stroke: 'var(--oranye)', 'stroke-width': 3, 'marker-end': 'url(#a-panah)' }), T(tg, y - 18 - t * .75, (s.b > 0 ? '+' : '−') + Math.abs(s.b), { class: 'a-tebal', fill: 'var(--oranye-teks)' })); }
      return g;
    },
    pegangan: s => [{ n: 'a', x: W / 2 + s.a * 13.6, y: 86, w: 'var(--biru)' }, { n: 'b', x: W / 2 + (s.a + s.b) * 13.6, y: 86, w: 'var(--oranye)' }],
    geser: (n, x, y, s) => { const v = Math.round((x - W / 2) / 13.6); return n === 'a' ? { a: jepit(v, -6, 6) } : { b: jepit(v - s.a, -6, 6) }; },
    hasil: s => [nf(s.a) + ' + ' + nk(s.b) + ' = ' + nf(s.a + s.b), s.b < 0 ? 'Ditambah bilangan negatif: lompat ke kiri.' : s.b > 0 ? 'Ditambah bilangan positif: lompat ke kanan.' : 'Ditambah nol: tidak bergerak.']
  },
  pecahan: {
    judul: 'Bandingkan dua pecahan', ajakan: 'Ubah pembilang dan penyebutnya. Kapan dua pecahan sama besar?', awal: { bentuk: 'batang', p: 3, q: 4, r: 2, s: 3 }, H: 170,
    pilihan: { bentuk: [['batang', 'Batang'], ['lingkaran', 'Lingkaran']] },
    kendali: s => [['p', 'Pembilang 1', 0, s.q], ['q', 'Penyebut 1', 1, 12], ['r', 'Pembilang 2', 0, s.s], ['s', 'Penyebut 2', 1, 12]],
    baku: s => ({ p: Math.min(s.p, s.q), r: Math.min(s.r, s.s) }),
    gambar(s) {
      const g = svgEl('g', {});
      [[s.p, s.q, 'var(--biru)'], [s.r, s.s, 'var(--pink)']].forEach(([p, q, w], k) => {
        if (s.bentuk === 'batang') for (let i = 0; i < q; i++) g.appendChild(svgEl('rect', { x: 12 + i * 336 / q, y: 14 + k * 80, width: 336 / q, height: 58, fill: i < p ? w : 'transparent', stroke: 'currentColor', 'stroke-width': 1.5 }));
        else { const cx = 95 + k * 170, cy = 85, R = 72; if (q === 1) g.appendChild(svgEl('circle', { cx, cy, r: R, fill: p ? w : 'transparent', stroke: 'currentColor', 'stroke-width': 1.5 })); else for (let i = 0; i < q; i++) { const a = rad(i * 360 / q - 90), b = rad((i + 1) * 360 / q - 90); g.appendChild(svgEl('path', { d: 'M' + cx + ' ' + cy + 'L' + (cx + R * Math.cos(a)) + ' ' + (cy + R * Math.sin(a)) + 'A' + R + ' ' + R + ' 0 0 1 ' + (cx + R * Math.cos(b)) + ' ' + (cy + R * Math.sin(b)) + 'Z', fill: i < p ? w : 'transparent', stroke: 'currentColor', 'stroke-width': 1.5 })); } }
      });
      return g;
    },
    hasil: s => { const a = s.p * s.s, b = s.r * s.q, f = (x, y) => { const v = x / y, bulat = Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-9; return '{' + x + '/' + y + '} ' + (bulat ? '= ' : '≈ ') + nf(v, 3); }; return [f(s.p, s.q), f(s.r, s.s), '{' + s.p + '/' + s.q + '} ' + (a > b ? 'lebih besar daripada' : a < b ? 'lebih kecil daripada' : 'sama besar dengan') + ' {' + s.r + '/' + s.s + '}']; }
  },
  'petak-seratus': {
    judul: 'Petak seratus', ajakan: 'Ketuk petak atau geser jumlahnya. Satu petak adalah satu persen.', awal: { n: 75 }, H: 214, lebar: 214,
    kendali: () => [['n', 'Petak berwarna', 0, 100]],
    gambar: s => svgEl('g', {}, Array.from({ length: 100 }, (_, i) => svgEl('rect', { x: 7 + (i % 10) * 20, y: 7 + Math.floor(i / 10) * 20, width: 18, height: 18, rx: 3, fill: i < s.n ? 'var(--biru)' : 'transparent', stroke: 'currentColor', 'stroke-width': i < s.n ? 0 : .8 }))),
    ketuk: (x, y) => { const k = Math.floor((x - 7) / 20), b = Math.floor((y - 7) / 20); return k >= 0 && k < 10 && b >= 0 && b < 10 ? { n: b * 10 + k + 1 } : null; },
    hasil: s => { const p = pch(s.n, 100); return ['{' + s.n + '/100}' + (p !== '{' + s.n + '/100}' ? '\n= ' + p : '') + '\n= ' + nf(s.n / 100) + '\n= ' + s.n + '%']; }
  },
  'persegi-akar': {
    judul: 'Persegi dan akar kuadrat', ajakan: 'Ubah panjang sisinya. Berapa petak satuan di dalamnya?', awal: { s: 7 }, H: 200, lebar: 200,
    kendali: () => [['s', 'Panjang sisi', 1, 12]],
    gambar(s) { const u = 15, g = svgEl('g', {}), o = (200 - s.s * u) / 2; for (let i = 0; i < s.s * s.s; i++) g.appendChild(svgEl('rect', { x: o + (i % s.s) * u, y: o + Math.floor(i / s.s) * u, width: u - 1, height: u - 1, fill: 'var(--ungu)', opacity: .8 })); return g; },
    hasil: s => [s.s + '^{2} = ' + s.s + ' × ' + s.s + '\n= ' + s.s * s.s, '√(' + s.s * s.s + ') = ' + s.s]
  },
  perbandingan: {
    judul: 'Senilai dan berbalik nilai', ajakan: 'Geser banyaknya, lalu lihat batang yang lain. Ikut naik atau malah turun?', awal: { mode: 'senilai', x: 4 }, H: 130,
    pilihan: { mode: [['senilai', 'Senilai: buku dan harga'], ['berbalik', 'Berbalik nilai: pekerja dan hari']] },
    kendali: s => [['x', s.mode === 'senilai' ? 'Banyak buku' : 'Banyak pekerja', 1, 12]],
    gambar(s) {
      const sen = s.mode === 'senilai', y = sen ? s.x * 4500 : 72 / s.x, my = sen ? 54000 : 72, bar = (yy, v, m, w, t) => [svgEl('rect', { x: 12, y: yy, width: 336, height: 26, rx: 6, fill: 'var(--permukaan-2)', stroke: 'var(--garis)' }), svgEl('rect', { x: 12, y: yy, width: Math.max(4, 336 * v / m), height: 26, rx: 6, fill: w }), T(12, yy - 5, t, { 'text-anchor': 'start', class: 'a-tebal' })];
      return svgEl('g', {}, bar(24, s.x, 12, 'var(--biru)', sen ? s.x + ' buku' : s.x + ' pekerja'), bar(84, y, my, 'var(--oranye)', sen ? 'Rp' + nf(y) : 'selesai dalam ' + nf(y) + ' hari'));
    },
    hasil: s => s.mode === 'senilai' ? ['Harga 1 buku tetap: {' + nf(s.x * 4500) + '/' + s.x + '} = 4.500', 'Keduanya naik bersama, jadi senilai.'] : ['Hasil kalinya tetap: ' + s.x + ' × ' + (72 % s.x ? pch(72, s.x) : 72 / s.x) + ' = 72', 'Pekerja bertambah, hari berkurang, jadi berbalik nilai.']
  },
  'ubin-aljabar': {
    judul: 'Ubin aljabar', ajakan: 'Ubah banyak ubinnya. Ubin mana saja yang boleh digabung?', awal: { p: 1, a: 3, b: -1, n: 4 }, H: 180,
    kendali: () => [['p', 'Ubin x²', 0, 3], ['a', 'Ubin x (kelompok 1)', -5, 5], ['b', 'Ubin x (kelompok 2)', -5, 5], ['n', 'Ubin satuan', -8, 8]],
    gambar(s) {
      const g = svgEl('g', {}), ub = (x, y, w, h, neg, wr) => svgEl('rect', { x, y, width: w, height: h, rx: 3, fill: neg ? 'transparent' : wr, stroke: neg ? 'var(--bahaya)' : wr, 'stroke-width': 2, 'stroke-dasharray': neg ? '4 3' : null });
      for (let i = 0; i < s.p; i++) g.appendChild(ub(8 + i * 52, 8, 46, 46, false, 'var(--ungu)'));
      [[s.a, 170], [s.b, 268]].forEach(([k, x0]) => { for (let i = 0; i < Math.abs(k); i++) g.appendChild(ub(x0 + i * 17, 8, 12, 46, k < 0, 'var(--biru)')); });
      for (let i = 0; i < Math.abs(s.n); i++) g.appendChild(ub(8 + i * 17, 72, 12, 12, s.n < 0, 'var(--hijau)'));
      const j = s.a + s.b;
      g.append(G(8, 100, 352, 100, { class: 'a-kisi' }), T(8, 118, 'Setelah ubin x digabung:', { 'text-anchor': 'start', class: 'a-kecil' }));
      for (let i = 0; i < Math.abs(j); i++) g.appendChild(ub(8 + i * 17, 126, 12, 46, j < 0, 'var(--biru)'));
      return g;
    },
    hasil: s => { const depan = suku(s.p, 'x^{2}', true), a = suku(s.a, 'x', !depan), b = suku(s.b, 'x', !(depan + a)), n = suku(s.n, '', !(depan + a + b)), j = suku(s.a + s.b, 'x', !depan); const kiri = depan + a + b + n || '0', kanan = depan + j + suku(s.n, '', !(depan + j)) || '0'; return [kiri + '\n= ' + kanan, 'Ubin bergaris putus-putus bernilai negatif. Satu ubin positif dan satu ubin negatif saling menghapus.']; }
  },
  timbangan: {
    judul: 'Timbangan persamaan', ajakan: 'Temukan x: lakukan hal yang sama di kedua sisi sampai tersisa satu kotak x.', awal: { a: 3, b: 4, c: 19 }, H: 170, riwayat: true,
    gambar(s) {
      const g = svgEl('g', {}, POLI([[180, 60], [160, 160], [200, 160]], { fill: 'var(--teks-2)' }), svgEl('rect', { x: 30, y: 54, width: 300, height: 7, rx: 3, fill: 'var(--oranye)' }));
      const isi = (cx, kx, ks) => { const it = []; for (let i = 0; i < Math.min(kx, 6); i++) it.push(['x']); for (let i = 0; i < ks && i < 24; i++) it.push([1]); const per = 9; let x = 0, y = 0; const el = []; it.forEach(k => { if (k[0] === 'x') { el.push(svgEl('rect', { x: cx - 74 + x * 25, y: 30, width: 22, height: 22, rx: 4, fill: 'var(--ungu)' }), T(cx - 63 + x * 25, 46, 'x', { fill: '#fff', 'font-weight': 800 })); x++; } }); let n = 0; for (let i = 0; i < ks && i < 27; i++) { const kol = n % per, br = Math.floor(n / per), yy = (kx ? 22 : 46) - br * 13; el.push(svgEl('circle', { cx: cx - 66 + kol * 16, cy: yy, r: 5.5, fill: 'var(--hijau)' })); n++; y = br; } return el; };
      g.append(...isi(105, s.a, s.b), ...isi(258, 0, s.c), T(105, 84, (s.a ? suku(s.a, 'x', true) : '') + (s.b ? suku(s.b, '', !s.a) : s.a ? '' : '0'), { class: 'a-besar' }), T(258, 84, nf(s.c), { class: 'a-besar' }));
      return g;
    },
    tombol: s => [
      s.b > 0 && s.c > 0 ? ['Kurangi 1 di kedua sisi', { b: s.b - 1, c: s.c - 1 }] : null, s.b > 1 && s.c >= s.b ? ['Kurangi ' + s.b + ' di kedua sisi', { b: 0, c: s.c - s.b }] : null,
      s.c < 24 && s.a > 1 ? ['Tambah 1 di kedua sisi', { b: s.b + 1, c: s.c + 1 }] : null, s.a > 1 && s.b % s.a === 0 && s.c % s.a === 0 ? ['Bagi kedua sisi dengan ' + s.a, { a: 1, b: s.b / s.a, c: s.c / s.a }] : null],
    hasil: s => [suku(s.a, 'x', true) + suku(s.b, '') + ' = ' + nf(s.c)].concat(s.a === 1 && !s.b ? ['Ketemu! Nilai x adalah ' + nf(s.c) + '.'] : [])
  },
  'grafik-garis': {
    judul: 'Garis y = mx + c', ajakan: 'Geser m sampai garisnya mendatar. Berapa nilai m? Lalu geser c, bagian mana yang berpindah?', awal: { m: 2, c: 1 }, H: 280,
    kendali: () => [['m', 'Gradien m', -4, 4, .5], ['c', 'Konstanta c', -6, 6]],
    gambar(s, H) { const b = bidang(7, H), g = svgEl('g', {}, b.el, garisFungsi(b, s.m, s.c, 7, { stroke: 'var(--ungu)' })); if (s.m && Math.abs(s.m + s.c) <= 7) g.append(G(b.X(0), b.Y(s.c), b.X(1), b.Y(s.c), { stroke: 'var(--oranye)', 'stroke-width': 3 }), G(b.X(1), b.Y(s.c), b.X(1), b.Y(s.c + s.m), { stroke: 'var(--oranye)', 'stroke-width': 3 })); return g; },
    pegangan(s, H) { const b = bidang(7, H); return [{ n: 'c', x: b.X(0), y: b.Y(s.c), w: 'var(--ungu)' }, { n: 'm', x: b.X(1), y: b.Y(jepit(s.c + s.m, -7, 7)), w: 'var(--oranye)' }]; },
    geser(n, x, y, s, H) { const b = bidang(7, H), v = b.iy(y); return n === 'c' ? { c: jepit(Math.round(v), -6, 6) } : { m: jepit(Math.round((v - s.c) * 2) / 2, -4, 4) }; },
    hasil: s => [persGaris(s.m, s.c), s.m ? 'Setiap bergeser 1 ke kanan, garis ' + (s.m > 0 ? 'naik ' : 'turun ') + nf(Math.abs(s.m)) + '.' : 'Gradiennya 0, jadi garisnya mendatar.', 'Memotong sumbu-y di (0, ' + nf(s.c) + ').']
  },
  pola: {
    judul: 'Pola gambar', ajakan: 'Tambah urutannya. Bisakah kamu menebak banyaknya sebelum digambar?', awal: { jenis: 'korek', n: 4 }, H: 170,
    pilihan: { jenis: [['korek', 'Batang korek'], ['persegi', 'Persegi'], ['segitiga', 'Segitiga']] },
    kendali: () => [['n', 'Pola ke-', 1, 10]],
    gambar(s) {
      const g = svgEl('g', {}), n = s.n;
      if (s.jenis === 'korek') { const u = Math.min(60, 330 / n), x0 = (W - n * u) / 2, y = 60, k = (a, b, c, d) => G(a, b, c, d, { stroke: 'var(--oranye)', 'stroke-width': 5, 'stroke-linecap': 'round' }); g.appendChild(k(x0, y, x0, y + u)); for (let i = 0; i < n; i++) g.append(k(x0 + i * u, y, x0 + (i + 1) * u, y), k(x0 + i * u, y + u, x0 + (i + 1) * u, y + u), k(x0 + (i + 1) * u, y, x0 + (i + 1) * u, y + u)); }
      else { const u = Math.min(24, 156 / n); for (let i = 0; i < n; i++) { const m = s.jenis === 'persegi' ? n : i + 1; for (let j = 0; j < m; j++) g.appendChild(svgEl('circle', { cx: W / 2 + (j - (m - 1) / 2) * u, cy: 14 + i * u, r: u * .4, fill: s.jenis === 'persegi' ? 'var(--biru)' : 'var(--hijau)' })); } }
      return g;
    },
    hasil: s => { const n = s.n, U = 'U_{' + n + '}'; return s.jenis === 'korek' ? ['U_{n} = 3n + 1', U + ' = 3 × ' + n + ' + 1\n= ' + (3 * n + 1), 'Setiap menambah satu persegi, bertambah 3 batang korek.'] : s.jenis === 'persegi' ? ['U_{n} = n^{2}', U + ' = ' + n + ' × ' + n + '\n= ' + n * n] : ['U_{n} = {n(n + 1)/2}', U + ' = {' + n + ' × ' + (n + 1) + '/2}\n= ' + n * (n + 1) / 2]; }
  },
  'dua-garis': {
    judul: 'Dua garis dan titik potongnya', ajakan: 'Ubah kedua garis. Kapan keduanya tidak pernah berpotongan?', awal: { m: 1, c: 1, k: -1, d: 5 }, H: 280,
    kendali: () => [['m', 'Gradien garis 1', -3, 3], ['c', 'Konstanta garis 1', -6, 6], ['k', 'Gradien garis 2', -3, 3], ['d', 'Konstanta garis 2', -6, 6]],
    gambar(s, H) { const b = bidang(7, H), g = svgEl('g', {}, b.el, garisFungsi(b, s.m, s.c, 7, { stroke: 'var(--biru)' }), garisFungsi(b, s.k, s.d, 7, { stroke: 'var(--pink)' })); if (s.m !== s.k) { const x = (s.d - s.c) / (s.m - s.k), y = s.m * x + s.c; if (Math.abs(x) <= b.m && Math.abs(y) <= 7) g.appendChild(svgEl('circle', { cx: b.X(x), cy: b.Y(y), r: 7, fill: 'var(--kuning)', stroke: 'currentColor', 'stroke-width': 2 })); } return g; },
    pegangan(s, H) { const b = bidang(7, H); return [{ n: 'c', x: b.X(0), y: b.Y(s.c), w: 'var(--biru)' }, { n: 'd', x: b.X(0), y: b.Y(s.d), w: 'var(--pink)' }]; },
    geser(n, x, y, s, H) { return { [n]: jepit(Math.round(bidang(7, H).iy(y)), -6, 6) }; },
    hasil(s) { const l = ['Garis 1: ' + persGaris(s.m, s.c), 'Garis 2: ' + persGaris(s.k, s.d)]; if (s.m === s.k) return l.concat(s.c === s.d ? 'Kedua garis berimpit, penyelesaiannya tak terhingga.' : 'Gradiennya sama, garisnya sejajar. Tidak ada penyelesaian.'); const x = pch(s.d - s.c, s.m - s.k), y = pch(s.m * (s.d - s.c) + s.c * (s.m - s.k), s.m - s.k); return l.concat('Titik potongnya (' + x + ', ' + y + '). Itulah penyelesaian kedua persamaan.'); }
  },
  segitiga: {
    judul: 'Jumlah sudut segitiga', ajakan: 'Tarik ketiga titiknya. Coba buat segitiga siku-siku dan segitiga tumpul.', awal: { ax: 60, ay: 170, bx: 300, by: 170, cx: 200, cy: 40 }, H: 210,
    kendali: () => [['cx', 'Titik C mendatar', 20, 340, 5], ['cy', 'Titik C tegak', 20, 160, 5], ['ax', 'Titik A mendatar', 20, 340, 5], ['bx', 'Titik B mendatar', 20, 340, 5]], tanpaAngka: true,
    sudut(s) { const P = [[s.ax, s.ay], [s.bx, s.by], [s.cx, s.cy]], d = (i, j) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]), a = d(1, 2), b = d(0, 2), c = d(0, 1), ac = (p, q, r) => Math.acos(jepit((q * q + r * r - p * p) / (2 * q * r || 1), -1, 1)) * 180 / Math.PI; const A = Math.round(ac(a, b, c)), B = Math.round(ac(b, a, c)); return [A, B, 180 - A - B]; },
    gambar(s) {
      const P = [[s.ax, s.ay], [s.bx, s.by], [s.cx, s.cy]], M = [(s.ax + s.bx + s.cx) / 3, (s.ay + s.by + s.cy) / 3], D = this.sudut(s), w = ['var(--biru)', 'var(--hijau)', 'var(--pink)'];
      return svgEl('g', {}, POLI(P, { fill: 'var(--ungu)', 'fill-opacity': .15, stroke: 'var(--ungu)', 'stroke-width': 3 }), P.map((p, i) => { const v = [M[0] - p[0], M[1] - p[1]], L = Math.hypot(...v) || 1; return [T(p[0] + v[0] / L * 34, p[1] + v[1] / L * 34 + 5, D[i] + '°', { class: 'a-tebal', fill: w[i] }), T(p[0] - v[0] / L * 19, p[1] - v[1] / L * 19 + 5, 'ABC'[i], { class: 'a-tebal' })]; }));
    },
    pegangan: s => [{ n: 'a', x: s.ax, y: s.ay, w: 'var(--biru)' }, { n: 'b', x: s.bx, y: s.by, w: 'var(--hijau)' }, { n: 'c', x: s.cx, y: s.cy, w: 'var(--pink)' }],
    geser(n, x, y, s) { const b = Object.assign({}, s, { [n + 'x']: jepit(x, 20, 340), [n + 'y']: jepit(y, 20, 190) }); const L = Math.abs((b.bx - b.ax) * (b.cy - b.ay) - (b.cx - b.ax) * (b.by - b.ay)); return L > 2600 ? b : null; },
    hasil(s) { const D = this.sudut(s), m = Math.max(...D); return [D[0] + '° + ' + D[1] + '° + ' + D[2] + '° = 180°', 'Jenisnya: segitiga ' + (m === 90 ? 'siku-siku' : m > 90 ? 'tumpul' : 'lancip') + '.']; }
  },
  pythagoras: {
    judul: 'Bukti Pythagoras', ajakan: 'Ubah kedua sisi siku-sikunya. Bandingkan luas dua persegi kecil dengan persegi besar.', awal: { a: 3, b: 4 }, H: 260,
    kendali: () => [['a', 'Sisi a', 1, 12], ['b', 'Sisi b', 1, 12]],
    gambar(s, H) {
      // siku-siku di A; b mendatar, a tegak. Persegi pada c menonjol sejauh a ke kanan dan b ke atas.
      const u = Math.min((W - 16) / (2 * s.a + s.b), (H - 16) / (s.a + 2 * s.b)), a = s.a * u, b = s.b * u, x0 = (W - 2 * a - b) / 2 + a, yA = (H - a - 2 * b) / 2 + b + a;
      const A = [x0, yA], B = [x0 + b, yA], C = [x0, yA - a], q = (p, r) => { const dx = r[0] - p[0], dy = r[1] - p[1]; return [p, r, [r[0] - dy, r[1] + dx], [p[0] - dy, p[1] + dx]]; };
      const sq = (p, t, w) => [POLI(p, { fill: w, 'fill-opacity': .25, stroke: w, 'stroke-width': 2 }), T((p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2 + 5, t, { class: 'a-tebal' })];
      return svgEl('g', {}, sq(q(A, B), s.b + '²', 'var(--hijau)'), sq(q(C, A), s.a + '²', 'var(--biru)'), sq(q(B, C), 'c²', 'var(--pink)'), POLI([A, B, C], { fill: 'var(--kuning)', stroke: 'currentColor', 'stroke-width': 2 }));
    },
    hasil: s => { const c = s.a * s.a + s.b * s.b, r = Math.sqrt(c); return ['c^{2} = ' + s.a + '^{2} + ' + s.b + '^{2}\n= ' + s.a * s.a + ' + ' + s.b * s.b + '\n= ' + c, Number.isInteger(r) ? 'c = √(' + c + ')\n= ' + r : 'c = √(' + c + '), kira-kira ' + nf(r)].concat(Number.isInteger(r) ? ['Ini tripel Pythagoras: ' + [s.a, s.b, r].sort((x, y) => x - y).join('-') + '.'] : []); }
  },
  'bangun-datar': {
    judul: 'Luas dan keliling bangun datar', ajakan: 'Pilih bangunnya, lalu ubah ukurannya. Apa yang terjadi pada luasnya bila tingginya dua kali lipat?', awal: { bentuk: 'trapesium', a: 12, b: 6, t: 6, r: 7, u: 90 }, H: 180,
    pilihan: { bentuk: [['persegi-panjang', 'Persegi panjang'], ['segitiga', 'Segitiga'], ['jajargenjang', 'Jajargenjang'], ['trapesium', 'Trapesium'], ['belah-ketupat', 'Belah ketupat'], ['lingkaran', 'Lingkaran'], ['juring', 'Juring']] },
    kendali: s => ({ 'persegi-panjang': [['a', 'Panjang', 1, 20], ['t', 'Lebar', 1, 10]], segitiga: [['a', 'Alas', 1, 20], ['t', 'Tinggi', 1, 10]], jajargenjang: [['a', 'Alas', 1, 16], ['t', 'Tinggi', 1, 10]], trapesium: [['a', 'Sisi sejajar bawah', 1, 20], ['b', 'Sisi sejajar atas', 1, 20], ['t', 'Tinggi', 1, 10]], 'belah-ketupat': [['a', 'Diagonal 1', 2, 20, 2], ['b', 'Diagonal 2', 2, 10, 2]], lingkaran: [['r', 'Jari-jari', 1, 14]], juring: [['r', 'Jari-jari', 1, 14], ['u', 'Sudut', 10, 360, 10]] })[s.bentuk],
    baku: s => s.bentuk === 'belah-ketupat' ? { a: s.a % 2 ? s.a + 1 : s.a, b: Math.min(10, s.b % 2 ? s.b + 1 : s.b) } : s.bentuk === 'jajargenjang' ? { a: Math.min(16, s.a) } : {},
    gambar(s, H) {
      const u = 14, cx = W / 2, bw = 160, o = { fill: 'var(--pink)', 'fill-opacity': .22, stroke: 'var(--pink)', 'stroke-width': 3 }, a = s.a * u, b = s.b * u, t = s.t * u, kiri = cx - a / 2, k = [], lab = (x, y, v) => k.push(T(x, y, v, { class: 'a-tebal' })), tg = (x) => { k.push(G(x, bw, x, bw - t, { 'stroke-dasharray': '5 4' })); lab(x + 14, bw - t / 2 + 5, s.t); };
      let el;
      switch (s.bentuk) {
        case 'persegi-panjang': el = POLI([[kiri, bw], [kiri + a, bw], [kiri + a, bw - t], [kiri, bw - t]], o); lab(kiri + a + 13, bw - t / 2 + 5, s.t); lab(cx, bw + 16, s.a); break;
        case 'segitiga': el = POLI([[kiri, bw], [kiri + a, bw], [kiri + a * .35, bw - t]], o); tg(kiri + a * .35); lab(cx, bw + 16, s.a); break;
        case 'jajargenjang': el = POLI([[kiri - 28, bw], [kiri + a - 28, bw], [kiri + a + 28, bw - t], [kiri + 28, bw - t]], o); tg(kiri + 28); lab(cx - 28, bw + 16, s.a); break;
        case 'trapesium': el = POLI([[kiri, bw], [kiri + a, bw], [cx + b / 2, bw - t], [cx - b / 2, bw - t]], o); tg(cx); lab(cx, bw + 16, s.a); lab(cx, bw - t - 6, s.b); break;
        case 'belah-ketupat': el = POLI([[cx - a / 2, 88], [cx, 88 - b / 2], [cx + a / 2, 88], [cx, 88 + b / 2]], o); k.push(G(cx - a / 2, 88, cx + a / 2, 88, { 'stroke-dasharray': '5 4' }), G(cx, 88 - b / 2, cx, 88 + b / 2, { 'stroke-dasharray': '5 4' })); lab(cx + a / 4 + 4, 83, s.a); lab(cx + 12, 88 - b / 4 + 5, s.b); break;
        default: { const R = s.r * 5.8, cy = 90, x = s.bentuk === 'juring' ? s.u : 360; el = x === 360 ? svgEl('circle', Object.assign({ cx, cy, r: R }, o)) : svgEl('g', {}, svgEl('circle', { cx, cy, r: R, fill: 'none', class: 'a-kisi' }), svgEl('path', Object.assign({ d: 'M' + cx + ' ' + cy + 'L' + (cx + R) + ' ' + cy + 'A' + R + ' ' + R + ' 0 ' + (x > 180 ? 1 : 0) + ' 0 ' + (cx + R * Math.cos(rad(x))) + ' ' + (cy - R * Math.sin(rad(x))) + 'Z' }, o))); if (x === 360) k.push(G(cx, cy, cx + R, cy, { 'stroke-dasharray': '5 4' })); lab(cx + R / 2, cy + 15, s.r); }
      }
      return svgEl('g', {}, el, k);
    },
    hasil(s) {
      const p7 = s.r % 7 === 0, P = p7 ? '{22/7}' : '3,14', pi = p7 ? 22 / 7 : 3.14, r = s.r;
      switch (s.bentuk) {
        case 'persegi-panjang': return ['L = ' + s.a + ' × ' + s.t + '\n= ' + s.a * s.t, 'K = 2 × (' + s.a + ' + ' + s.t + ')\n= ' + 2 * (s.a + s.t)];
        case 'segitiga': return ['L = {1/2} × ' + s.a + ' × ' + s.t + '\n= ' + nf(s.a * s.t / 2)];
        case 'jajargenjang': return ['L = ' + s.a + ' × ' + s.t + '\n= ' + s.a * s.t];
        case 'trapesium': return ['L = {1/2} × (' + s.a + ' + ' + s.b + ') × ' + s.t + '\n= ' + nf((s.a + s.b) * s.t / 2)];
        case 'belah-ketupat': return ['L = {1/2} × ' + s.a + ' × ' + s.b + '\n= ' + nf(s.a * s.b / 2)];
        case 'lingkaran': return ['L = ' + P + ' × ' + r + ' × ' + r + '\n= ' + nf(pi * r * r), 'K = 2 × ' + P + ' × ' + r + '\n= ' + nf(2 * pi * r)];
        default: return ['Luas juring = {' + s.u + '/360} × ' + P + ' × ' + r + '^{2}\n= ' + nf(s.u / 360 * pi * r * r), 'Panjang busur = {' + s.u + '/360} × 2 × ' + P + ' × ' + r + '\n= ' + nf(s.u / 360 * 2 * pi * r)];
      }
    }
  },
  'bangun-ruang': {
    judul: 'Bangun ruang dan jaring-jaringnya', ajakan: 'Tarik bangunnya untuk memutar, lalu geser "Buka jaring-jaring".', awal: { bentuk: 'balok', p: 6, l: 4, t: 5, r: 3, buka: 0, px: 25, py: -35 }, H: 270,
    pilihan: { bentuk: [['kubus', 'Kubus'], ['balok', 'Balok'], ['prisma', 'Prisma segitiga'], ['limas', 'Limas persegi'], ['tabung', 'Tabung'], ['kerucut', 'Kerucut'], ['bola', 'Bola']] },
    kendali: s => ({ kubus: [['p', 'Rusuk', 1, 8]], balok: [['p', 'Panjang', 1, 8], ['l', 'Lebar', 1, 8], ['t', 'Tinggi', 1, 8]], prisma: [['p', 'Sisi alas', 1, 8], ['t', 'Tinggi', 1, 8]], limas: [['p', 'Sisi alas', 1, 8], ['t', 'Tinggi', 1, 8]], tabung: [['r', 'Jari-jari', 1, 7], ['t', 'Tinggi', 1, 10]], kerucut: [['r', 'Jari-jari', 1, 7], ['t', 'Tinggi', 1, 10]], bola: [['r', 'Jari-jari', 1, 7]] })[s.bentuk]
      .concat(s.bentuk === 'bola' ? [] : [['buka', 'Buka jaring-jaring (%)', 0, 100, 5]]).concat([['py', 'Putar mendatar (°)', -180, 180, 5], ['px', 'Putar tegak (°)', -90, 90, 5]]),
    /** daftar sisi: {p: [[x,y,z]...], w} dengan y ke atas */
    sisi(s) {
      const B = s.bentuk, f = s.buka / 100, out = [], n24 = 28;
      if (B === 'bola') return out;
      if (B === 'tabung') {
        const r = s.r, t = s.t, L = 2 * Math.PI * r, k = (1 - f) / r, pt = u => k < 1e-4 ? [u, 0] : [Math.sin(k * u) / k, (1 - Math.cos(k * u)) / k];
        for (let i = 0; i < n24; i++) { const a = pt(-L / 2 + i * L / n24), b = pt(-L / 2 + (i + 1) * L / n24); out.push({ p: [[a[0], 0, -a[1]], [b[0], 0, -b[1]], [b[0], t, -b[1]], [a[0], t, -a[1]]], w: 'var(--biru)', halus: 1 }); }
        [[0, -1], [t, 1]].forEach(([y, d]) => { const b = rad(90 * f), P = []; for (let i = 0; i < n24; i++) { const a = i * 2 * Math.PI / n24, v = r - r * Math.cos(a), x = r * Math.sin(a); P.push([x, y + d * v * Math.sin(b), -v * Math.cos(b)]); } out.push({ p: P, w: 'var(--oranye)' }); });
        return out.map(q => ({ ...q, p: q.p.map(([x, y, z]) => [x, y - t / 2, z + r * (1 - f)]) }));
      }
      if (B === 'kerucut') {
        const r = s.r, t = s.t, g = Math.hypot(r, t), F = 2 * Math.PI * r / g, sn = r / g + (1 - r / g) * f, cs = Math.sqrt(Math.max(0, 1 - sn * sn)), q = u => { const a = u / sn; return [g * sn * Math.cos(a), -g * cs, g * sn * Math.sin(a)]; }, puncak = [0, 0, 0];
        for (let i = 0; i < n24; i++) out.push({ p: [puncak, q(-F / 2 + i * F / n24), q(-F / 2 + (i + 1) * F / n24)], w: 'var(--biru)', halus: 1 });
        const ar = Math.PI * (1 + f), E = [g * sn, -g * cs], P = []; for (let i = 0; i < n24; i++) { const a = i * 2 * Math.PI / n24, v = r - r * Math.cos(a); P.push([E[0] + v * Math.cos(ar), E[1] + v * Math.sin(ar), r * Math.sin(a)]); } out.push({ p: P, w: 'var(--oranye)' });
        return out.map(o => ({ ...o, p: o.p.map(([x, y, z]) => [x - f * g * .5, y + t / 2 * (1 - f), z]) }));
      }
      const a = s.p, l = B === 'balok' ? s.l : s.p, t = B === 'kubus' ? s.p : s.t;
      const alas = B === 'prisma' ? [0, 1, 2].map(i => { const R = a / Math.sqrt(3), q = rad(90 + 120 * i + 60); return [R * Math.cos(q), R * Math.sin(q)]; }) : [[-a / 2, -l / 2], [a / 2, -l / 2], [a / 2, l / 2], [-a / 2, l / 2]];
      out.push({ p: alas.map(q => [q[0], 0, q[1]]), w: 'var(--oranye)' });
      const w = ['var(--biru)', 'var(--hijau)', 'var(--ungu)', 'var(--pink)'];
      alas.forEach((A, i) => {
        const C = alas[(i + 1) % alas.length], M = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2], ex = C[0] - A[0], ez = C[1] - A[1], pj = Math.hypot(ex, ez); let nx = ez / pj, nz = -ex / pj; if (nx * M[0] + nz * M[1] < 0) { nx = -nx; nz = -nz; }
        const ke = (q, v, th) => [q[0] + nx * v * Math.cos(th), v * Math.sin(th), q[1] + nz * v * Math.cos(th)];
        if (B === 'limas') { const d = Math.hypot(M[0], M[1]), L = Math.hypot(d, t), th = (Math.PI - Math.atan2(t, d)) * (1 - f); out.push({ p: [[A[0], 0, A[1]], [C[0], 0, C[1]], ke(M, L, th)], w: w[i % 4] }); return; }
        const th = Math.PI / 2 * (1 - f), a2 = ke(A, t, th), c2 = ke(C, t, th);
        out.push({ p: [[A[0], 0, A[1]], [C[0], 0, C[1]], c2, a2], w: w[i % 4] });
        if (i === 0) out.push({ p: alas.map(q => { const v = -((q[0] - A[0]) * nx + (q[1] - A[1]) * nz), sx = ((q[0] - A[0]) * ex + (q[1] - A[1]) * ez) / pj, b0 = [A[0] + ex / pj * sx, A[1] + ez / pj * sx], d = ke(b0, t, th); return [d[0] + nx * v * Math.cos(2 * th), d[1] + v * Math.sin(2 * th), d[2] + nz * v * Math.cos(2 * th)]; }), w: 'var(--oranye)' });
      });
      return out.map(o => ({ ...o, p: o.p.map(([x, y, z]) => [x, y - t / 2 * (1 - f), z]) }));
    },
    gambar(s, H) {
      const g = svgEl('g', {});
      if (s.bentuk === 'bola') { const R = 40 + s.r * 11, cx = W / 2, cy = H / 2, ry = R * Math.abs(Math.sin(rad(s.px))); g.append(svgEl('circle', { cx, cy, r: R, fill: 'var(--biru)', 'fill-opacity': .3, stroke: 'var(--biru)', 'stroke-width': 3 }), svgEl('ellipse', { cx, cy, rx: R, ry, fill: 'none', stroke: 'var(--biru)', 'stroke-width': 2, 'stroke-dasharray': '6 5' }), G(cx, cy, cx + R, cy, { 'stroke-width': 2 }), T(cx + R / 2, cy - 7, 'r = ' + s.r, { class: 'a-tebal' })); return g; }
      const a = rad(s.py), b = rad(s.px), pr = ([x, y, z]) => { const x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a); return [x1, y * Math.cos(b) - z1 * Math.sin(b), y * Math.sin(b) + z1 * Math.cos(b)]; };
      const F = this.sisi(s).map(o => ({ ...o, q: o.p.map(pr) })), sm = F.flatMap(o => o.q), x = sm.map(v => v[0]), y = sm.map(v => v[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), k = Math.min(22, (W - 40) / (x1 - x0 || 1), (H - 30) / (y1 - y0 || 1));
      F.map(o => ({ o, z: o.q.reduce((t, v) => t + v[2], 0) / o.q.length })).sort((p, q) => p.z - q.z).forEach(({ o }) => g.appendChild(POLI(o.q.map(v => [W / 2 + (v[0] - (x0 + x1) / 2) * k, H / 2 - (v[1] - (y0 + y1) / 2) * k]), { fill: o.w, 'fill-opacity': .55, stroke: o.halus ? o.w : 'currentColor', 'stroke-width': o.halus ? .6 : 1.8 })));
      return g;
    },
    pegangan: (s, H) => [{ n: 'putar', kotak: [0, 0, W, H] }],
    geser: (n, x, y, s, H, mula) => ({ py: Math.round(((mula.s.py + (x - mula.x) * .7 + 540) % 360 + 360) % 360 - 180), px: jepit(Math.round(mula.s.px + (y - mula.y) * .6), -90, 90) }),
    hasil(s) {
      const pi = s.r % 7 === 0 ? 22 / 7 : 3.14, P = s.r % 7 === 0 ? '{22/7}' : '3,14', { p, l, t, r } = s;
      switch (s.bentuk) {
        case 'kubus': return ['V = ' + p + ' × ' + p + ' × ' + p + '\n= ' + p ** 3, 'Luas permukaan = 6 × ' + p + '^{2}\n= ' + 6 * p * p];
        case 'balok': return ['V = ' + p + ' × ' + l + ' × ' + t + '\n= ' + p * l * t, 'Luas permukaan = 2 × (' + p * l + ' + ' + p * t + ' + ' + l * t + ')\n= ' + 2 * (p * l + p * t + l * t)];
        case 'prisma': return ['V = luas alas × ' + t, 'Sisinya 5: dua segitiga dan tiga persegi panjang.'];
        case 'limas': return ['V = {1/3} × ' + p + '^{2} × ' + t + '\n= ' + pch(p * p * t, 3), 'Sisinya 5: satu persegi dan empat segitiga.'];
        case 'tabung': return ['V = ' + P + ' × ' + r + '^{2} × ' + t + '\n= ' + nf(pi * r * r * t), 'Selimutnya persegi panjang dengan panjang 2πr dan lebar t.'];
        case 'kerucut': return ['V = {1/3} × ' + P + ' × ' + r + '^{2} × ' + t + '\n= ' + nf(pi * r * r * t / 3), 'Selimutnya juring lingkaran berjari-jari s (garis pelukis).'];
        default: return ['V = {4/3} × ' + P + ' × ' + r + '^{3}\n= ' + nf(4 / 3 * pi * r ** 3), 'Bola tidak memiliki jaring-jaring.'];
      }
    }
  },
  transformasi: {
    judul: 'Transformasi di bidang koordinat', ajakan: 'Pilih jenisnya. Mana yang mengubah ukuran bangun?', awal: { jenis: 'translasi', a: 4, b: -3, cermin: 'x', sudut: '90', k: 2 }, H: 280,
    pilihan: s => Object.assign({ jenis: [['translasi', 'Translasi'], ['refleksi', 'Refleksi'], ['rotasi', 'Rotasi'], ['dilatasi', 'Dilatasi']] }, s.jenis === 'refleksi' ? { cermin: [['x', 'Sumbu-x'], ['y', 'Sumbu-y'], ['yx', 'Garis y = x']] } : s.jenis === 'rotasi' ? { sudut: [['90', '90°'], ['180', '180°'], ['270', '270°']] } : {}),
    kendali: s => s.jenis === 'translasi' ? [['a', 'Geser mendatar', -8, 8], ['b', 'Geser tegak', -8, 8]] : s.jenis === 'dilatasi' ? [['k', 'Faktor skala k', -2, 3, .5]] : [],
    peta: (s, [x, y]) => s.jenis === 'translasi' ? [x + s.a, y + s.b] : s.jenis === 'dilatasi' ? [s.k * x, s.k * y] : s.jenis === 'refleksi' ? ({ x: [x, -y], y: [-x, y], yx: [y, x] })[s.cermin] : ({ 90: [-y, x], 180: [-x, -y], 270: [y, -x] })[s.sudut],
    TT: [[1, 1], [4, 1], [2, 3]],
    gambar(s, H) {
      const b = bidang(9, H), P = this.TT, Q = P.map(p => this.peta(s, p)), po = (p, w, t) => [POLI(p.map(v => [b.X(v[0]), b.Y(v[1])]), { fill: w, 'fill-opacity': .3, stroke: w, 'stroke-width': 2.5 }), p.map((v, i) => T(b.X(v[0]) + (i === 0 ? -8 : 8), b.Y(v[1]) + (i === 2 ? -5 : 12), 'ABC'[i] + t, { class: 'a-kecil a-tebal' }))];
      return svgEl('g', {}, b.el, s.jenis === 'refleksi' ? (s.cermin === 'x' ? G(b.X(-b.m), b.Y(0), b.X(b.m), b.Y(0), { stroke: 'var(--oranye)', 'stroke-width': 3 }) : s.cermin === 'y' ? G(b.X(0), b.Y(9), b.X(0), b.Y(-9), { stroke: 'var(--oranye)', 'stroke-width': 3 }) : G(b.X(-9), b.Y(-9), b.X(9), b.Y(9), { stroke: 'var(--oranye)', 'stroke-width': 3 })) : null, po(P, 'var(--biru)', ''), po(Q, 'var(--pink)', '′'));
    },
    hasil(s) { const f = v => '(' + nf(v[0]) + ', ' + nf(v[1]) + ')'; return this.TT.map((p, i) => 'ABC'[i] + f(p) + ' → ' + 'ABC'[i] + '′' + f(this.peta(s, p))).concat(s.jenis === 'dilatasi' ? 'Ukuran sisinya menjadi ' + nf(Math.abs(s.k)) + ' kali.' : 'Bentuk dan ukurannya tetap.'); }
  },
  diagram: {
    judul: 'Satu data, tiga diagram', ajakan: 'Ubah datanya, lalu ganti jenis diagramnya. Mana yang paling mudah dibaca?', awal: { jenis: 'batang', a: 12, b: 8, c: 14, d: 6 }, H: 200, N: ['Basket', 'Voli', 'Futsal', 'Renang'], WR: ['var(--biru)', 'var(--oranye)', 'var(--hijau)', 'var(--pink)'],
    pilihan: { jenis: [['batang', 'Batang'], ['garis', 'Garis'], ['lingkaran', 'Lingkaran']] },
    kendali() { return this.N.map((n, i) => ['abcd'[i], n, 0, 20]); },
    gambar(s) {
      const v = [s.a, s.b, s.c, s.d], tot = v.reduce((x, y) => x + y, 0), g = svgEl('g', {});
      if (s.jenis === 'lingkaran') {
        let a0 = -90; v.forEach((n, i) => { if (!n) return; const d = n / tot * 360, a = rad(a0), b = rad(a0 + d), R = 84, cx = 110, cy = 100; g.appendChild(d > 359.9 ? svgEl('circle', { cx, cy, r: R, fill: this.WR[i] }) : svgEl('path', { d: 'M' + cx + ' ' + cy + 'L' + (cx + R * Math.cos(a)) + ' ' + (cy + R * Math.sin(a)) + 'A' + R + ' ' + R + ' 0 ' + (d > 180 ? 1 : 0) + ' 1 ' + (cx + R * Math.cos(b)) + ' ' + (cy + R * Math.sin(b)) + 'Z', fill: this.WR[i], stroke: 'var(--permukaan)', 'stroke-width': 2 })); a0 += d; });
        this.N.forEach((n, i) => g.append(svgEl('rect', { x: 215, y: 38 + i * 32, width: 14, height: 14, rx: 3, fill: this.WR[i] }), T(236, 50 + i * 32, n + (tot ? ' ' + nf(v[i] / tot * 360, 1) + '°' : ''), { 'text-anchor': 'start' })));
        return g;
      }
      const Y = n => 170 - n * 7.4, X = i => 78 + i * 76;
      for (let n = 0; n <= 20; n += 5) g.append(G(34, Y(n), 350, Y(n), { class: 'a-kisi' }), T(20, Y(n) + 4, n, { class: 'a-angka' }));
      if (s.jenis === 'garis') g.appendChild(svgEl('polyline', { points: v.map((n, i) => X(i) + ',' + Y(n)).join(' '), fill: 'none', stroke: 'var(--ungu)', 'stroke-width': 3 }));
      v.forEach((n, i) => g.append(s.jenis === 'batang' ? svgEl('rect', { x: X(i) - 22, y: Y(n), width: 44, height: 170 - Y(n), rx: 3, fill: this.WR[i] }) : svgEl('circle', { cx: X(i), cy: Y(n), r: 5, fill: 'var(--ungu)' }), T(X(i), Y(n) - 7, n, { class: 'a-tebal' }), T(X(i), 188, this.N[i])));
      return g;
    },
    hasil(s) { const v = [s.a, s.b, s.c, s.d], t = v.reduce((x, y) => x + y, 0), m = v.indexOf(Math.max(...v)); return t ? ['Jumlah siswa = ' + t, 'Sudut juring ' + this.N[m] + ' = {' + v[m] + '/' + t + '} × 360°\n= ' + nf(v[m] / t * 360, 1) + '°', 'Persennya = {' + v[m] + '/' + t + '} × 100%\n= ' + nf(v[m] / t * 100, 1) + '%'] : ['Isi dulu datanya.']; }
  },
  'pusat-data': {
    judul: 'Rata-rata, median, dan modus', ajakan: 'Jauhkan satu titik ke ujung kanan. Mana yang ikut bergeser: rata-rata atau median?', awal: { a: 2, b: 4, c: 4, d: 7, e: 8 }, H: 150, K: 'abcde',
    kendali() { return [...this.K].map((k, i) => [k, 'Data ' + (i + 1), 0, 10]); },
    X: v => 30 + v * 30,
    gambar(s) {
      const v = [...this.K].map(k => s[k]), u = [...v].sort((a, b) => a - b), r = v.reduce((a, b) => a + b, 0) / 5, g = svgEl('g', {}, G(20, 110, 340, 110, { class: 'a-sumbu' }));
      for (let i = 0; i <= 10; i++) g.append(G(this.X(i), 105, this.X(i), 115, { class: 'a-sumbu' }), T(this.X(i), 142, i, { class: 'a-angka' }));
      g.append(POLI([[this.X(r), 114], [this.X(r) - 8, 128], [this.X(r) + 8, 128]], { fill: 'var(--oranye)' }), G(this.X(u[2]), 12, this.X(u[2]), 104, { stroke: 'var(--hijau)', 'stroke-width': 3, 'stroke-dasharray': '6 4' }));
      return g;
    },
    pegangan(s) { const n = {}; return [...this.K].map(k => { const t = n[s[k]] = (n[s[k]] || 0) + 1; return { n: k, x: this.X(s[k]), y: 114 - t * 19, w: 'var(--biru)' }; }); },
    geser: (n, x) => ({ [n]: jepit(Math.round((x - 30) / 30), 0, 10) }),
    hasil(s) { const v = [...this.K].map(k => s[k]), u = [...v].sort((a, b) => a - b), j = v.reduce((a, b) => a + b, 0), f = {}; v.forEach(x => { f[x] = (f[x] || 0) + 1; }); const mx = Math.max(...Object.values(f)), md = Object.keys(f).filter(k => f[k] === mx); return ['Data urut: ' + u.join(', '), 'Rata-rata = {' + u.join(' + ') + '/5}\n= {' + j + '/5}\n= ' + nf(j / 5), 'Median = ' + u[2], mx > 1 ? 'Modus = ' + md.join(' dan ') : 'Tidak ada modus karena semua muncul sekali.', 'Segitiga oranye: rata-rata. Garis hijau: median.']; }
  },
  peluang: {
    judul: 'Percobaan peluang', ajakan: 'Lempar 1 kali, 10 kali, lalu 100 kali. Apa yang terjadi pada tinggi batangnya?', awal: { benda: 'dadu', n: 0, h: '' }, H: 180,
    pilihan: { benda: [['koin', 'Koin'], ['dadu', 'Satu dadu'], ['dua', 'Dua dadu (jumlah)']] },
    data: s => s.benda === 'koin' ? { l: ['Angka', 'Gambar'], p: [[1, 2], [1, 2]] } : s.benda === 'dadu' ? { l: [1, 2, 3, 4, 5, 6], p: Array(6).fill([1, 6]) } : { l: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], p: [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1].map(x => [x, 36]) },
    saatPilih: () => ({ n: 0, h: '' }),
    lempar(s, k) { const d = this.data(s), h = s.h ? s.h.split(',').map(Number) : d.l.map(() => 0), a = m => Math.floor(Math.random() * m); for (let i = 0; i < k; i++) h[s.benda === 'koin' ? a(2) : s.benda === 'dadu' ? a(6) : a(6) + a(6)]++; return { n: s.n + k, h: h.join(',') }; },
    tombol(s) { return [1, 10, 100].map(k => ['Lempar ' + k + ' kali', () => this.lempar(s, k)]).concat([['Mulai lagi', { n: 0, h: '' }]]); },
    gambar(s) {
      const d = this.data(s), h = s.h ? s.h.split(',').map(Number) : d.l.map(() => 0), mx = Math.max(s.benda === 'koin' ? .7 : .32, ...h.map(x => s.n ? x / s.n : 0)), u = 330 / d.l.length, Y = v => 150 - v / mx * 128, g = svgEl('g', {}, G(12, 150, 350, 150, { class: 'a-sumbu' }));
      d.l.forEach((l, i) => { const x = 15 + i * u, f = s.n ? h[i] / s.n : 0; g.append(svgEl('rect', { x: x + u * .15, y: Y(f), width: u * .7, height: 150 - Y(f), fill: 'var(--biru)', rx: 2 }), G(x + u * .05, Y(d.p[i][0] / d.p[i][1]), x + u * .95, Y(d.p[i][0] / d.p[i][1]), { stroke: 'var(--oranye)', 'stroke-width': 3 }), T(x + u / 2, 167, l), s.n ? T(x + u / 2, Y(f) - 4, h[i], { class: 'a-angka' }) : ''); });
      return g;
    },
    hasil(s) { const d = this.data(s), i = s.benda === 'dua' ? 5 : 0, h = s.h ? s.h.split(',').map(Number) : [], nm = s.benda === 'koin' ? 'muncul angka' : s.benda === 'dadu' ? 'muncul mata 1' : 'berjumlah 7'; return ['Peluang teoretis ' + nm + ' = {' + d.p[i][0] + '/' + d.p[i][1] + '}'].concat(s.n ? ['Hasil percobaan = {' + h[i] + '/' + s.n + '}\n≈ ' + nf(h[i] / s.n, 3)] : [], 'Batang biru: hasil percobaan. Garis oranye: peluang teoretis.'); }
  }
};
const ALAT_DAFTAR = Object.keys(ALAT).map(k => [k, ALAT[k].judul]);

function uraiAtur(def, atur) {
  const s = Object.assign({}, def.awal);
  String(atur || '').split(';').forEach(x => { const m = x.match(/^\s*(\w+)\s*=\s*(.+?)\s*$/); if (!m || !(m[1] in s)) return; if (typeof s[m[1]] === 'number') { const n = Number(m[2].replace(',', '.').replace('−', '-')); if (!isNaN(n)) s[m[1]] = n; } else s[m[1]] = m[2]; });
  return bakuAlat(def, s);
}
/** pilihan yang tidak dikenal kembali ke bawaan; angka dijepit ke batas kendalinya */
function bakuAlat(def, s) {
  const p = typeof def.pilihan === 'function' ? def.pilihan(s) : def.pilihan || {};
  Object.keys(p).forEach(k => { if (!p[k].some(o => o[0] === s[k])) s[k] = def.awal[k]; });
  if (def.baku) Object.assign(s, def.baku(s));
  if (def.kendali) def.kendali(s).forEach(k => { s[k[0]] = jepit(s[k[0]], k[2], k[3]); });
  return s;
}

/** Alat peraga siap pakai. saatUbah(state) dipakai editor untuk menyimpan angka awal. */
function alatEl(nama, atur, opsi) {
  opsi = opsi || {};
  const def = ALAT[nama];
  if (!def) return h('div.m-alat.gagal', h('p.redup', 'Alat peraga "' + nama + '" tidak dikenal.'));
  const mula = uraiAtur(def, atur), H = def.H, L = def.lebar || W;
  let s = Object.assign({}, mula), tanda = '', riwayat = [];
  const svg = svgEl('svg', { viewBox: '0 0 ' + L + ' ' + H, role: 'img', class: 'a-svg', style: 'max-width:' + Math.round(L * 1.5) + 'px' });
  const gGambar = svgEl('g', {}), gPeg = svgEl('g', {}), pegang = {};
  svg.append(svgEl('defs', {}, svgEl('marker', { id: 'a-panah', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, svgEl('path', { d: 'M0 0L10 5L0 10z', fill: 'var(--oranye)' }))), gGambar, gPeg);
  const wPilih = h('div.a-pilihan'), wKendali = h('div.a-kendali'), wTombol = h('div.a-tombol'), hasil = h('div.a-hasil', { 'aria-live': 'polite' });
  const ubah = (patch) => { if (!patch) return; if (def.riwayat) riwayat.push(Object.assign({}, s)); s = bakuAlat(def, Object.assign({}, s, patch)); segar(); if (opsi.saatUbah) opsi.saatUbah(s); };
  const segar = () => {
    kosongkan(gGambar).appendChild(def.gambar(s, H));
    if (def.pegangan) def.pegangan(s, H).forEach(p => {
      let el = pegang[p.n];
      if (!el) { el = pegang[p.n] = p.kotak ? svgEl('rect', { x: p.kotak[0], y: p.kotak[1], width: p.kotak[2], height: p.kotak[3], fill: 'transparent', 'data-geser': p.n }) : svgEl('g', { 'data-geser': p.n }, svgEl('circle', { r: 20, fill: 'transparent' }), svgEl('circle', { r: 8.5, fill: p.w, stroke: '#fff', 'stroke-width': 2.5 })); gPeg.appendChild(el); }
      if (!p.kotak) el.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
    });
    const pil = typeof def.pilihan === 'function' ? def.pilihan(s) : def.pilihan || {}, ken = def.kendali ? def.kendali(s) : [];
    const t = JSON.stringify([Object.keys(pil), ken.map(k => k[0] + k[1])]);
    if (t !== tanda) {
      tanda = t; kosongkan(wPilih); kosongkan(wKendali);
      Object.keys(pil).forEach(k => wPilih.appendChild(h('div.pilihan-chip', { role: 'group' }, pil[k].map(o => h('button.chip', { type: 'button', 'data-k': k, 'data-v': o[0], onclick: () => ubah(Object.assign({ [k]: o[0] }, def.saatPilih ? def.saatPilih() : {})) }, o[1])))));
      ken.forEach(([k, label, a, b, st]) => {
        const r = h('input', { type: 'range', min: String(a), max: String(b), step: String(st || 1), 'aria-label': label, 'data-k': k, oninput: (e) => ubah({ [k]: Number(e.target.value) }) });
        const tb = (d, ik, nm) => h('button.btn.hantu.ikon-saja.kecil', { type: 'button', 'aria-label': nm + ' ' + label, onclick: () => ubah({ [k]: jepit(s[k] + d * (st || 1), Number(r.min), Number(r.max)) }) }, ik);
        wKendali.appendChild(h('div.a-geser', h('div.baris.antara', h('span', label), h('b', { 'data-n': k })), h('div.a-jalur', tb(-1, '−', 'Kurangi'), r, tb(1, '+', 'Tambah'))));
      });
    }
    ken.forEach(([k, , a, b]) => { const r = wKendali.querySelector('input[data-k="' + k + '"]'); r.min = a; r.max = b; r.value = s[k]; wKendali.querySelector('[data-n="' + k + '"]').textContent = def.tanpaAngka ? '' : nf(s[k]); });
    $$('.chip', wPilih).forEach(c => { const ya = s[c.dataset.k] === c.dataset.v; c.classList.toggle('aktif', ya); c.setAttribute('aria-pressed', ya ? 'true' : 'false'); });
    kosongkan(wTombol);
    (def.tombol ? def.tombol(s) : []).filter(Boolean).forEach(([t, p]) => wTombol.appendChild(h('button.btn.garis.kecil', { type: 'button', onclick: () => ubah(typeof p === 'function' ? p() : p) }, t)));
    const baris = (def.riwayat ? riwayat.map(r => def.hasil(r)[0]) : []).concat(def.hasil(s));
    kosongkan(hasil).append(uraian(baris.join('\n'), { rumus: true, blok: true }));
    svg.setAttribute('aria-label', def.judul + '. ' + def.hasil(s).join('. ').replace(/[{}^_√]/g, ' ').replace(/\n/g, ' '));
  };
  let aktif = null;
  const pos = (e) => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * L / r.width, (e.clientY - r.top) * H / r.height]; };
  svg.addEventListener('pointerdown', (e) => { const t = e.target.closest('[data-geser]'); if (!t) return; const [x, y] = pos(e); aktif = { n: t.dataset.geser, x, y, s: Object.assign({}, s) }; try { svg.setPointerCapture(e.pointerId); } catch (x2) { } e.preventDefault(); });
  svg.addEventListener('pointermove', (e) => { if (!aktif) return; const [x, y] = pos(e); ubah(def.geser(aktif.n, x, y, s, H, aktif)); });
  ['pointerup', 'pointercancel'].forEach(n => svg.addEventListener(n, () => { aktif = null; }));
  if (def.ketuk) svg.addEventListener('click', (e) => { const [x, y] = pos(e); ubah(def.ketuk(x, y, s)); });
  segar();
  return h('figure.m-alat', { 'data-alat': nama },
    h('div.baris.antara', h('span.m-label', ikon('target', 'kecil'), 'Coba gerakkan'), h('button.btn.hantu.kecil', { type: 'button', onclick: () => { s = Object.assign({}, mula); riwayat = []; segar(); if (opsi.saatUbah) opsi.saatUbah(s); } }, ikon('refresh', 'kecil'), 'Ulangi dari awal')),
    h('h4', def.judul), h('p.a-ajakan', def.ajakan), wPilih, h('div.a-bingkai', svg), wKendali, wTombol, hasil);
}
/** Angka awal → teks pengaturan (hanya yang berbeda dari bawaan). */
function tulisAtur(nama, s) { const a = ALAT[nama].awal; return Object.keys(a).filter(k => s[k] !== a[k] && !(nama === 'peluang' && k !== 'benda')).map(k => k + '=' + (typeof s[k] === 'number' ? Math.round(s[k] * 100) / 100 : s[k])).join('; '); }
