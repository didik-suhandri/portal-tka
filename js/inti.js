/* inti.js: DOM, API (fetch text/plain ke GAS), data SWR + cache sesi, router, UI, grafik, rumus.
   Pola gas-pro-api + gas-scale-turbo2: tanpa google.script.run, 1 permintaan per klik, 0 saat kembali ke menu. */
'use strict';
window.HALAMAN = window.HALAMAN || {};

/* ================================================================ DOM */
function h(tag, attrs, ...anak) {
  const m = tag.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
  const el = document.createElement(m[1] || 'div');
  (m[2].match(/[.#][\w-]+/g) || []).forEach(s => s[0] === '.' ? el.classList.add(s.slice(1)) : (el.id = s.slice(1)));
  if (attrs !== null && attrs !== undefined && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { anak.unshift(attrs); attrs = null; }
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') throw new Error('html tidak dipakai');
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  tambah(el, anak);
  return el;
}
function tambah(el, anak) {
  anak.forEach(c => {
    if (c === null || c === undefined || c === false || c === '') return;
    if (Array.isArray(c)) tambah(el, c);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  });
  return el;
}
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
function kosongkan(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
function ikon(nama, kelas) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'ikon' + (kelas ? ' ' + kelas : ''));
  s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', '#i-' + nama);
  s.appendChild(u);
  return s;
}
const tunggu = ms => new Promise(r => setTimeout(r, ms));

/* ================================================================ format */
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ELEMEN = { U: 'Umum', B: 'Bilangan', A: 'Aljabar', G: 'Geometri dan Pengukuran', D: 'Data dan Peluang', X: 'Campuran' };
const IKON_ELEMEN = { U: 'info', B: 'hash', A: 'sigma', G: 'triangle', D: 'pie', X: 'layers' };
const PERAN = { siswa: 'Siswa', guru: 'Guru Mapel', wali: 'Wali Kelas', ortu: 'Orang Tua', admin: 'Admin' };
function tglObj(s) { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
function fmtTgl(s, opsi) {
  const d = tglObj(s); if (!d) return '';
  opsi = opsi || {};
  const t = d.getDate() + ' ' + (opsi.pendek ? BULAN[d.getMonth()].slice(0, 3) : BULAN[d.getMonth()]) + (opsi.tahun === false ? '' : ' ' + d.getFullYear());
  const jam = String(s).slice(11, 16);
  return (opsi.hari ? HARI[d.getDay()] + ', ' : '') + t + (jam && opsi.jam !== false ? ' ' + jam.replace(':', '.') : '');
}
const fmtAngka = n => (n === null || n === undefined || n === '') ? '–' : Number(n).toLocaleString('id-ID');
function hariIniStr() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function selisihHari(a, b) { return Math.round((tglObj(b) - tglObj(a)) / 864e5); }
function inisial(nama) { return String(nama || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase(); }
function bintangEl(n, maks) { const w = h('span.bintang', { 'aria-label': n + ' bintang' }); for (let i = 1; i <= (maks || 3); i++) w.appendChild(ikon('star', i <= n ? '' : 'b-kosong')); return w; }

/* ================================================================ rumus sederhana: {a/b}, x^{2}, x^2, a_{n}, √(x) */
const bacaPecahan = s => s.replace(/√\(/g, 'akar (').replace(/[{}_]/g, ' ').replace(/\^/g, ' pangkat ').trim();
function rumus(teks) {
  const s = String(teks === null || teks === undefined ? '' : teks), frag = document.createDocumentFragment();
  let i = 0, buf = '';
  const flush = (el) => { if (buf) { el.appendChild(document.createTextNode(buf)); buf = ''; } };
  const ambilKurung = (buka, tutup) => { let d = 1, j = i + 1; while (j < s.length && d) { if (s[j] === buka) d++; else if (s[j] === tutup) d--; j++; } const isi = s.slice(i + 1, j - 1); i = j; return isi; };
  while (i < s.length) {
    const c = s[i];
    if (c === '{') {
      const isi = ambilKurung('{', '}'), p = isi.split('/');
      if (p.length === 2 && p[0] && p[1]) { flush(frag); frag.appendChild(h('span.pecahan', { role: 'img', 'aria-label': bacaPecahan(p[0]) + ' per ' + bacaPecahan(p[1]) }, h('span', rumus(p[0].trim())), h('span', rumus(p[1].trim())))); }
      else buf += '{' + isi + '}';
    } else if ((c === '^' || c === '_') && i + 1 < s.length) {
      flush(frag);
      let isi;
      if (s[i + 1] === '{') { i++; isi = ambilKurung('{', '}'); } else { const m = s.slice(i + 1).match(/^(-?[0-9]+|[A-Za-z])/); isi = m ? m[0] : ''; i += 1 + isi.length; if (!isi) { buf += c; continue; } }
      frag.appendChild(h(c === '^' ? 'sup' : 'sub', rumus(isi)));
    } else if (c === '√' && s[i + 1] === '(') {
      flush(frag); i++;
      const isi = ambilKurung('(', ')');
      frag.appendChild(h('span.akar', '√', h('span', rumus(isi))));
    } else { buf += c; i++; }
  }
  flush(frag);
  return frag;
}

/** Teks dengan **tebal** dan rumus. */
function teksTebal(s) {
  const frag = document.createDocumentFragment();
  String(s === null || s === undefined ? '' : s).split(/\*\*/).forEach((bag, i) => { if (!bag) return; if (i % 2) frag.appendChild(h('b', rumus(bag))); else frag.appendChild(rumus(bag)); });
  return frag;
}

/* ================================================================ uraian: satu tanda "=" per baris, tanda berikutnya di bawahnya dan sejajar */
/** Potong teks di kedalaman kurung 0 dan di luar **tebal**. uji(i) → panjang pemisah atau 0. Hasil: [{t, p}] (p = pemisah sesudahnya). */
function potongDatar(s, uji) {
  const out = []; let d = 0, tebal = false, awal = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '*' && s[i + 1] === '*') { tebal = !tebal; i++; continue; }
    if ('({['.indexOf(c) >= 0) d++; else if (')}]'.indexOf(c) >= 0) d = Math.max(0, d - 1);
    if (d || tebal) continue;
    const n = uji(s, i);
    if (n) { out.push({ t: s.slice(awal, i), p: s.slice(i, i + n) }); awal = i + n; i += n - 1; }
  }
  out.push({ t: s.slice(awal), p: '' });
  return out;
}
const RE_SAMA = /^[=≈]/;
const rapat = s => s.replace(/([=≈]) /g, '$1\u00a0'); // tanda sama dengan tidak tertinggal di ujung baris
const ujiSama = (s, i) => /[=≈]/.test(s[i]) ? 1 : 0;
const hitungSama = s => potongDatar(s, ujiSama).length - 1;
const ujiKalimat = (s, i) => {
  const c = s[i], n = s[i + 1];
  if ((c === '.' || c === ',' || c === ';') && n === ' ') return 2;
  if (c === ' ') { const m = s.slice(i, i + 12).match(/^ (?=(dan|jadi|maka|sehingga|lalu) )/i); if (m) return 1; }
  return 0;
};
/** "Samakan penyebutnya: a + b" → ['Samakan penyebutnya:', 'a + b']. Titik dua pembagian ditulis dengan spasi di depannya, jadi tidak ikut terpotong. */
function pisahPengantar(s) {
  const b = potongDatar(s, (x, i) => x[i] === ':' && x[i + 1] === ' ' && i > 0 && x[i - 1] !== ' ' ? 2 : 0);
  if (b.length < 2) return ['', s];
  const akhir = b.pop().t;
  return [b.map(x => x.t + x.p).join('').trim(), akhir.trim()];
}
/** Deret perhitungan. baris: [{kiri, op, kanan, alasan}]; kiri hanya terisi di baris pertama. */
function deretEl(baris, kelas) {
  const isi = [], kiri = baris[0].kiri || '', panjang = kiri.replace(/[{}^_*]/g, '').length > 22;
  const alasan = baris.some(b => b.alasan);
  if (panjang) isi.push(h('div.u-kiri.penuh', teksTebal(kiri)));
  baris.forEach((b, i) => {
    if (!b.op) { if (!panjang) isi.push(h('div.u-kiri.penuh', teksTebal(kiri))); if (b.alasan) isi.push(h('div.u-alasan.penuh', teksTebal(b.alasan))); return; }
    isi.push(h('div.u-kiri', i === 0 && !panjang ? teksTebal(kiri) : ''), h('div.u-op', b.op), h('div.u-kanan', teksTebal(b.kanan), b.alasan ? h('span.u-alasan', teksTebal(b.alasan)) : null));
  });
  return h('div.u-deret' + (kelas ? '.' + kelas : '') + (alasan ? '.ber-alasan' : '') + (panjang ? '.panjang' : ''), isi);
}
/** Satu pernyataan ber-"=" → baris deret. */
function barisDeret(s) {
  const b = potongDatar(s, ujiSama), out = [];
  for (let i = 1; i < b.length; i++) out.push({ kiri: i === 1 ? b[0].t.trim() : '', op: b[i - 1].p, kanan: b[i].t.trim() });
  return out;
}
/**
 * Penjelasan bertahap. Paling banyak satu "=" per baris: rangkaian a = b = c dipecah ke bawah dan disejajarkan.
 * Baris yang diawali "=" melanjutkan baris sebelumnya. Teks biasa (≤ 1 "=") kembali sebagai fragmen sebaris.
 */
function uraian(teks, opsi) {
  opsi = opsi || {};
  const asal = String(teks === null || teks === undefined ? '' : teks).replace(/\r/g, '').split('\n').map(x => x.trim()).filter(Boolean);
  if (asal.length <= 1 && hitungSama(asal[0] || '') <= 1 && !opsi.blok) return teksTebal(rapat(asal[0] || ''));
  const akar = h('div.uraian');
  const teksBaris = t => { if (t) akar.appendChild(h('div.u-teks', teksTebal(rapat(t)))); };
  for (let i = 0; i < asal.length; i++) {
    const s = asal[i], lanjut = [];
    while (i + 1 < asal.length && RE_SAMA.test(asal[i + 1])) lanjut.push(asal[++i]);
    const jml = hitungSama(s);
    if (RE_SAMA.test(s)) { akar.appendChild(deretEl(barisDeret(s).concat(...lanjut.map(barisDeret)))); continue; }
    if (jml <= 1 && !lanjut.length) { teksBaris(s); continue; }
    // pecah menjadi pernyataan; potongan tanpa "=" menempel ke pernyataan sebelumnya kecuali memulai kalimat baru
    const p = []; let sela = '';
    (jml > 1 ? potongDatar(s, ujiKalimat) : [{ t: s, p: '' }]).forEach(x => {
      const ada = hitungSama(x.t) > 0, akhir = p[p.length - 1], titik = sela[0] === '.';
      if (akhir && !ada && (!titik || !akhir.ada)) akhir.t += sela + x.t;
      else { if (akhir && titik) akhir.t += '.'; else if (akhir && !akhir.ada && sela.trim()) akhir.t += sela.trim(); p.push({ t: x.t, ada }); }
      sela = x.p;
    });
    p.forEach((x, k) => {
      const akhir = k === p.length - 1, terus = akhir ? lanjut : [];
      const n = hitungSama(x.t);
      if (n <= 1 && !terus.length) { teksBaris(x.t.trim()); return; }
      // pengantar hanya dicari di depan "=" pertama
      const kepala = potongDatar(x.t, ujiSama), [antar, kiri] = pisahPengantar(kepala[0].t.trim());
      teksBaris(antar);
      const utama = n ? barisDeret(kiri + x.t.slice(kepala[0].t.length)) : [{ kiri, op: '', kanan: '' }];
      const semua = utama.concat(...terus.map(barisDeret));
      if (!n && semua.length > 1) { semua.shift(); semua[0].kiri = kiri; }
      akar.appendChild(deretEl(semua));
    });
  }
  return akar;
}
/** Paragraf: <p> bila sebaris, <div> bila memuat deret. */
function paragraf(teks, kelas) { const u = uraian(teks); return h((u.nodeType === 11 ? 'p' : 'div') + (kelas ? '.' + kelas : ''), u); }

/* ================================================================ penyimpanan */
const Simpan = {
  get(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  hapus(k) { try { localStorage.removeItem(k); } catch (e) { } },
  sget(k, def) { try { const v = sessionStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  sset(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { try { sessionStorage.clear(); } catch (x) { } } }
};

/* ================================================================ sesi */
const Sesi = {
  token: Simpan.get('tka_token', ''),
  me: Simpan.get('tka_me', null),
  pengaturan: Simpan.get('tka_pengaturan', {}),
  badge: {},
  setToken(t) { this.token = t; Simpan.set('tka_token', t); },
  setMe(me) {
    this.me = me; Simpan.set('tka_me', me);
    document.documentElement.classList.toggle('tema-siswa', !!me && me.peran === 'siswa');
  },
  bersih() {
    this.token = ''; this.me = null; this.badge = {};
    ['tka_token', 'tka_me'].forEach(Simpan.hapus);
    try { sessionStorage.clear(); } catch (e) { }
    Data.mem = {};
    document.documentElement.classList.remove('tema-siswa');
  },
  habis(pesan) {
    const kembali = location.hash && !/^#\/(masuk|daftar)/.test(location.hash) ? location.hash : '';
    this.bersih();
    if (kembali) Simpan.set('tka_kembali', kembali);
    App.layarMasuk(pesan || 'Sesi Anda sudah berakhir. Silakan masuk lagi.');
  }
};

/* ================================================================ API */
const Api = {
  url: (window.APP_CONFIG || {}).GAS_URL || '',
  aktif: 0,
  antre: [],
  garis(n) { this.aktif += n; const g = $('#garis-muat'); if (g) g.classList.toggle('jalan', this.aktif > 0); },
  async kirim(body, waktuHabis) {
    if (!this.url || /GANTI_DENGAN/.test(this.url)) throw Object.assign(new Error('URL server belum diisi di js/config.js.'), { kode: 'KONFIG' });
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), waktuHabis || 30000);
    try {
      const r = await fetch(this.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctrl.signal, redirect: 'follow' });
      if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { jaringan: true });
      return await r.json();
    } catch (e) {
      if (e.kode) throw e;
      throw Object.assign(new Error(navigator.onLine ? 'Server tidak menjawab.' : 'Tidak ada koneksi internet.'), { jaringan: true });
    } finally { clearTimeout(t); }
  },
  /** Satu permintaan dengan ulang otomatis (maks 5 kali, jeda bertambah + acak) saat jaringan putus atau server sibuk. */
  async panggil(aksi, data, opsi) {
    opsi = opsi || {};
    const maks = opsi.ulang === undefined ? 5 : opsi.ulang;
    this.garis(1);
    try {
      for (let n = 0; ; n++) {
        let res;
        const tk = Sesi.token;
        try { res = await this.kirim({ aksi, token: tk, data: data || {} }, opsi.waktuHabis); }
        catch (e) {
          if (e.kode === 'KONFIG' || n >= maks) return { ok: false, kode: e.kode || 'JARINGAN', pesan: e.message };
          if (n === 1 && !opsi.diam) UI.toast(navigator.onLine ? 'Koneksi lambat. Mencoba ulang...' : 'Menunggu koneksi internet...', 'peringatan');
          await tunggu(Math.min(15000, 800 * Math.pow(2, n)) * (0.75 + Math.random() / 2));
          continue;
        }
        if (res.tokenBaru) Sesi.setToken(res.tokenBaru);
        // token diganti (mis. ganti sandi) saat permintaan ini berjalan: ulang dengan token baru, jangan keluarkan pengguna
        if (tk !== Sesi.token && !res.tokenBaru && n < maks && [res].concat(Array.isArray(res.data) ? res.data : []).some(r => r && r.kode === 'SESI_HABIS')) continue;
        if (res.kode === 'SERVER_SIBUK' && n < maks) { await tunggu(Math.min(15000, 1000 * Math.pow(2, n)) * (0.75 + Math.random() / 2)); continue; }
        this.periksa(res, aksi);
        return res;
      }
    } finally { this.garis(-1); }
  },
  periksa(res, aksi) {
    const daftar = [res].concat(Array.isArray(res.data) && aksi === 'batch' ? res.data : []).concat(res.sesudah || []);
    if (daftar.some(r => r && r.kode === 'SESI_HABIS') && aksi !== 'masuk') { setTimeout(() => Sesi.habis(), 0); }
    else if (daftar.some(r => r && r.kode === 'WAJIB_GANTI_SANDI')) { if (location.hash !== '#/sandi') location.hash = '#/sandi'; }
  },
  /** Baca: digabung per detak menjadi satu panggilan batch (maks 10). */
  baca(aksi, data) {
    return new Promise(res => {
      this.antre.push({ aksi, data: data || {}, res });
      if (this.antre.length === 1) setTimeout(() => this.kuras(), 0);
    });
  },
  async kuras() {
    const semua = this.antre; this.antre = [];
    for (let i = 0; i < semua.length; i += 10) {
      const kel = semua.slice(i, i + 10);
      if (kel.length === 1) { kel[0].res(await this.panggil(kel[0].aksi, kel[0].data, { diam: true })); continue; }
      const r = await this.panggil('batch', { panggilan: kel.map(k => ({ aksi: k.aksi, data: k.data })) }, { diam: true });
      kel.forEach((k, j) => k.res(r.ok && r.data && r.data[j] ? r.data[j] : r));
    }
  },
  /** Tulis + baca lanjutan dalam satu panggilan. Semua cache ditandai basi, lanjutan disimpan segar. */
  async tulis(aksi, data, sesudah, opsi) {
    const d = Object.assign({}, data || {});
    if (sesudah && sesudah.length) d._sesudah = sesudah;
    const r = await this.panggil(aksi, d, opsi);
    if (r.ok) {
      Data.basi();
      (r.sesudah || []).forEach((x, i) => { if (x && x.ok) Data.taruh(sesudah[i][0], sesudah[i][1] || {}, x.data); });
    }
    return r;
  }
};

/* ================================================================ data: SWR + dedupe + epoch tulis + cache sesi per pengguna */
const Data = {
  mem: {},
  epoch: Simpan.sget('tka_epoch', 0),
  jalan: {},
  kunci(aksi, data) { return (Sesi.me ? Sesi.me.id : '-') + '|' + aksi + '|' + JSON.stringify(data || {}); },
  lihat(aksi, data) {
    const k = this.kunci(aksi, data);
    return this.mem[k] || (this.mem[k] = Simpan.sget('tka_c_' + k, null)) || null;
  },
  segar(e) { return !!e && e.e === this.epoch && Date.now() - e.t < 30000; },
  taruh(aksi, data, v) {
    const k = this.kunci(aksi, data), e = { t: Date.now(), e: this.epoch, v };
    this.mem[k] = e; Simpan.sset('tka_c_' + k, e);
    return e;
  },
  basi() { this.epoch++; Simpan.sset('tka_epoch', this.epoch); },
  /** Ambil data segar (dedupe permintaan yang sama). Hasil: {ok, data, kode, pesan}. */
  ambil(aksi, data) {
    const k = this.kunci(aksi, data);
    if (this.jalan[k]) return this.jalan[k];
    const p = Api.baca(aksi, data).then(r => { delete this.jalan[k]; if (r.ok) this.taruh(aksi, data, r.data); return r; });
    this.jalan[k] = p;
    return p;
  },
  /** Muat beberapa sekaligus bila belum segar (dipakai prefetch). */
  siapkan(daftar) { daftar.forEach(([a, d]) => { if (!this.segar(this.lihat(a, d))) this.ambil(a, d); }); }
};

/* ================================================================ UI */
const UI = {
  toast(pesan, jenis, lama) {
    const w = $('#toast'); if (!w) return;
    const ik = { sukses: 'check', galat: 'alert', peringatan: 'alert' }[jenis] || 'info';
    const t = h('div.toast' + (jenis ? '.' + jenis : ''), ikon(ik), h('div', pesan));
    w.appendChild(t);
    while (w.children.length > 3) w.removeChild(w.firstChild);
    setTimeout(() => t.remove(), lama || (jenis === 'galat' ? 6000 : 3500));
  },
  kerangka(baris) {
    return h('div.tumpuk', (baris || [120, 220, 180]).map(t => h('div.kerangka', { style: { height: t + 'px' } })));
  },
  kosong(judul, pesan, aksi) {
    return h('div.kosong', h('div.ilus', ikon('layers', 'besar')), h('b', judul), pesan ? h('p', pesan) : null, aksi || null);
  },
  gagal(res, ulang) {
    const luring = !navigator.onLine;
    return h('div.gagal-muat', h('div.ilus', ikon(luring ? 'wifi-off' : 'alert', 'besar')),
      h('b', luring ? 'Anda sedang luring' : (res && res.kode === 'TIDAK_BERHAK' ? 'Tidak berhak' : 'Gagal memuat')),
      h('p', (res && res.pesan) || 'Coba lagi sebentar lagi.'),
      ulang && (!res || res.kode !== 'TIDAK_BERHAK') ? h('button.btn', { onclick: ulang }, ikon('refresh'), 'Coba lagi') : null);
  },
  pesan(jenis, teks) { return h('div.pesan-kotak.' + jenis, ikon(jenis === 'sukses' ? 'check' : jenis === 'info' ? 'info' : 'alert'), h('div', teks)); },
  /** Modal. isi: Node. tombol: [{teks, kelas, nilai, aksi(async → false = tetap terbuka)}]. Hasil: Promise nilai tombol. */
  modal(judul, isi, tombol, opsi) {
    opsi = opsi || {};
    return new Promise(selesai => {
      const tutup = (v) => { latar.remove(); document.removeEventListener('keydown', esc); selesai(v); };
      const esc = (e) => { if (!latar.isConnected) { document.removeEventListener('keydown', esc); return; } if (e.key === 'Escape' && !opsi.wajib && $$('.modal-latar').pop() === latar) tutup(null); };
      const kaki = h('div.m-kaki');
      (tombol || [{ teks: 'Tutup', kelas: 'hantu', nilai: null }]).forEach(b => {
        const el = h('button.btn' + (b.kelas ? '.' + b.kelas.split(' ').join('.') : ''), { type: 'button' }, b.ikon ? ikon(b.ikon) : null, b.teks);
        el.onclick = async () => {
          if (b.aksi) {
            el.disabled = true; el.setAttribute('aria-busy', 'true');
            let r; try { r = await b.aksi(m); } finally { el.disabled = false; el.removeAttribute('aria-busy'); }
            if (r === false) return;
            tutup(r === undefined ? b.nilai : r);
          } else tutup(b.nilai);
        };
        kaki.appendChild(el);
      });
      const m = h('div.modal' + (opsi.lebar ? '.lebar' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': judul },
        h('div.m-kepala', h('h2', judul), opsi.wajib ? null : h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Tutup', onclick: () => tutup(null) }, ikon('x'))),
        h('div.m-isi', isi), kaki);
      const latar = h('div.modal-latar', { onclick: (e) => { if (e.target === latar && !opsi.wajib) tutup(null); } }, m);
      document.body.appendChild(latar);
      document.addEventListener('keydown', esc);
      setTimeout(() => { const f = m.querySelector('input:not([type=hidden]),select,textarea'); if (f && !opsi.tanpaFokus) f.focus(); }, 30);
    });
  },
  konfirmasi(judul, pesan, teksYa, bahaya) {
    return this.modal(judul, h('p', pesan), [{ teks: 'Batal', kelas: 'hantu', nilai: false }, { teks: teksYa || 'Ya', kelas: bahaya ? 'bahaya' : '', nilai: true }]);
  },
  /** Medan form. opsi: {nama, label, tipe, nilai, bantu, pilihan:[[v,l]], wajib, atribut} */
  medan(o) {
    let input;
    if (o.tipe === 'select') input = h('select.input', { name: o.nama, id: 'f-' + o.nama }, (o.pilihan || []).map(p => h('option', { value: p[0], selected: String(p[0]) === String(o.nilai) }, p[1])));
    else if (o.tipe === 'textarea') { input = h('textarea.input', Object.assign({ name: o.nama, id: 'f-' + o.nama, rows: o.baris || 4, placeholder: o.placeholder || '' }, o.atribut || {})); input.value = o.nilai || ''; }
    else input = h('input.input', Object.assign({ name: o.nama, id: 'f-' + o.nama, type: o.tipe || 'text', value: o.nilai === undefined || o.nilai === null ? '' : o.nilai, placeholder: o.placeholder || '', autocomplete: o.auto || 'off' }, o.atribut || {}));
    let isi = input;
    if (o.ikon) {
      isi = h('div.input-ikon', ikon(o.ikon), input);
      if (o.tipe === 'password') isi.appendChild(h('button.lihat', { type: 'button', 'aria-label': 'Tampilkan sandi', onclick: (e) => { input.type = input.type === 'password' ? 'text' : 'password'; kosongkan(e.currentTarget).appendChild(ikon(input.type === 'password' ? 'eye' : 'eye-off')); } }, ikon('eye')));
    }
    return h('div.medan', { 'data-medan': o.nama }, o.label ? h('label', { for: 'f-' + o.nama }, o.label) : null, isi, o.bantu ? h('div.bantu', o.bantu) : null);
  },
  galatForm(form, kolom) {
    $$('.medan', form).forEach(m => { m.classList.remove('salah'); const g = m.querySelector('.galat'); if (g) g.remove(); });
    let pertama = null;
    Object.keys(kolom || {}).forEach(k => {
      const m = form.querySelector('[data-medan="' + k + '"]');
      if (!m) return;
      m.classList.add('salah'); m.appendChild(h('div.galat', kolom[k]));
      if (!pertama) pertama = m;
    });
    if (pertama) { const i = pertama.querySelector('input,select,textarea'); if (i) i.focus(); }
    return !!pertama;
  },
  dataForm(form) { const o = {}; new FormData(form).forEach((v, k) => { if (o[k] !== undefined) o[k] = [].concat(o[k], v); else o[k] = v; }); return o; },
  /** Jalankan aksi tombol: sibuk, toast hasil, galat form. Hasil: respons. */
  async jalankan(tombol, fn, form) {
    if (tombol) { tombol.disabled = true; tombol.setAttribute('aria-busy', 'true'); }
    try {
      const r = await fn();
      if (r && !r.ok) {
        if (form && r.rinci && r.rinci.kolom) UI.galatForm(form, r.rinci.kolom);
        UI.toast(r.pesan || 'Gagal.', 'galat');
      } else if (r && r.pesan) UI.toast(r.pesan, 'sukses');
      return r;
    } finally { if (tombol) { tombol.disabled = false; tombol.removeAttribute('aria-busy'); } }
  },
  lencana(teks, kelas) { return h('span.lencana' + (kelas ? '.' + String(kelas).replace(/\s+/g, '-') : ''), teks); },
  progres(persen, kelas) { return h('div.progres' + (kelas ? '.' + kelas : ''), { role: 'progressbar', 'aria-valuenow': Math.round(persen) }, h('i', { style: { width: Math.max(0, Math.min(100, persen)) + '%' } })); },
  unduhCSV(nama, baris) {
    const teks = baris.map(r => r.map(v => { const s = v === null || v === undefined ? '' : String(v); return /[;"\n,]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');
    const a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + teks], { type: 'text/csv;charset=utf-8' })), download: nama + '.csv' });
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  },
  /** Tempelan dari Excel/Sheets (tab) atau CSV → array baris. */
  bacaTempel(teks) {
    const baris = String(teks || '').replace(/\r/g, '').split('\n').filter(b => b.trim());
    const pisah = baris.some(b => b.includes('\t')) ? '\t' : (baris.some(b => b.includes(';')) ? ';' : ',');
    return baris.map(b => b.split(pisah).map(x => x.trim()));
  }
};

/* ================================================================ grafik SVG */
const Grafik = {
  ns: 'http://www.w3.org/2000/svg',
  el(tag, a, teks) { const e = document.createElementNS(this.ns, tag); for (const k in a) e.setAttribute(k, a[k]); if (teks !== undefined) e.textContent = teks; return e; },
  /** Garis dengan area. titik: [{label, n}] (n null = kosong). */
  garis(titik, opsi) {
    opsi = Object.assign({ min: 0, max: 100, tinggi: 220, warna: 'var(--aksen)', label: true, langkah: 20 }, opsi || {});
    const L = 640, T = opsi.tinggi, kiri = 34, kanan = 16, atas = 22, bawah = 26;
    const svg = this.el('svg', { viewBox: `0 0 ${L} ${T}`, class: 'grafik', role: 'img', 'aria-label': opsi.judul || 'Grafik' });
    const y = v => atas + (T - atas - bawah) * (1 - (v - opsi.min) / ((opsi.max - opsi.min) || 1));
    const n = titik.length, x = i => kiri + (n <= 1 ? (L - kiri - kanan) / 2 : i * (L - kiri - kanan) / (n - 1));
    for (let v = opsi.min; v <= opsi.max; v += opsi.langkah) { svg.appendChild(this.el('line', { x1: kiri, x2: L - kanan, y1: y(v), y2: y(v), class: 'sumbu' })); svg.appendChild(this.el('text', { x: kiri - 8, y: y(v) + 4, 'text-anchor': 'end' }, Math.round(v))); }
    const ada = titik.map((t, i) => ({ t, i })).filter(o => o.t.n !== null && o.t.n !== undefined);
    if (ada.length) {
      const d = ada.map((o, k) => (k ? 'L' : 'M') + x(o.i) + ' ' + y(o.t.n)).join(' ');
      svg.appendChild(this.el('path', { d: d + ` L${x(ada[ada.length - 1].i)} ${y(opsi.min)} L${x(ada[0].i)} ${y(opsi.min)} Z`, fill: opsi.warna, opacity: .12 }));
      svg.appendChild(this.el('path', { d, fill: 'none', stroke: opsi.warna, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
      ada.forEach(o => {
        svg.appendChild(this.el('circle', { cx: x(o.i), cy: y(o.t.n), r: 5, fill: 'var(--permukaan)', stroke: opsi.warna, 'stroke-width': 3 }));
        if (opsi.label && n <= 14) svg.appendChild(this.el('text', { x: x(o.i), y: y(o.t.n) - 10, 'text-anchor': 'middle', class: 'label-nilai' }, fmtAngka(Math.round(o.t.n * 10) / 10)));
        const tt = this.el('title', {}, (o.t.judul ? o.t.judul + ': ' : '') + o.t.n); svg.lastChild.appendChild(tt);
      });
    }
    const lompat = Math.ceil(n / 7);
    titik.forEach((t, i) => { if ((i % lompat === 0 && (n - 1 - i >= lompat / 2 + .5 || lompat === 1)) || i === n - 1) svg.appendChild(this.el('text', { x: x(i), y: T - 6, 'text-anchor': 'middle' }, t.label)); });
    return svg;
  },
  /** Batang mendatar. data: [{label, n, warna}] */
  batang(data, opsi) {
    opsi = Object.assign({ max: 100, satuan: '' }, opsi || {});
    return h('div.batang-h', data.map(d => h('div.b', h('span', d.label), h('div.jalur', h('i', { style: { width: (d.n === null || d.n === undefined ? 0 : Math.max(2, d.n / opsi.max * 100)) + '%', background: d.warna || 'var(--aksen)' } })), h('span.n', d.n === null || d.n === undefined ? '–' : fmtAngka(d.n) + opsi.satuan))));
  }
};
const WARNA_EL = { B: 'var(--biru)', A: 'var(--ungu)', G: 'var(--pink)', D: 'var(--hijau)', X: '#64748B' };

/* ================================================================ gambar soal (dimuat lewat API, di-cache) */
const Gambar = {
  mem: {},
  el(id, alt) {
    if (!id) return null;
    if (this.mem[id]) return h('img.gambar-soal', { src: this.mem[id], alt: alt || 'Gambar soal' });
    const tunggu = h('div.kerangka.gambar-tunggu');
    Data.ambil('ambilGambar', { id }).then(r => {
      if (r.ok) { this.mem[id] = r.data.src; tunggu.replaceWith(h('img.gambar-soal', { src: r.data.src, alt: alt || 'Gambar soal' })); }
      else tunggu.replaceWith(h('div.redup.kecil-t', 'Gambar tidak dapat dimuat.'));
    });
    return tunggu;
  },
  /** Perkecil gambar di browser (maks 1000 px, sekitar 200 KB) sebelum diunggah. */
  async perkecil(file) {
    const url = URL.createObjectURL(file);
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const skala = Math.min(1, 1000 / Math.max(img.width, img.height));
    const c = h('canvas', { width: Math.round(img.width * skala), height: Math.round(img.height * skala) });
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    let q = .85, data = c.toDataURL('image/jpeg', q);
    while (data.length > 270000 && q > .4) { q -= .1; data = c.toDataURL('image/jpeg', q); }
    return data;
  }
};

/* ================================================================ kalender bulan */
const WARNA_JENIS = { tka: 'j-tka', tenggat: 'j-tenggat', simulasi: 'j-simulasi', sekolah: 'j-sekolah', kelas: 'j-kelas', ujian: 'j-ujian', libur: 'j-libur' };
const LABEL_JENIS = { tka: 'TKA', tenggat: 'Tenggat', simulasi: 'Simulasi', sekolah: 'Sekolah', kelas: 'Kelas', ujian: 'Ujian', libur: 'Libur' };
function acaraPadaTgl(acara, tgl) { return acara.filter(a => String(a.mulai).slice(0, 10) <= tgl && String(a.selesai || a.mulai).slice(0, 10) >= tgl); }
function kalenderBulan(acara, opsi) {
  opsi = opsi || {};
  const awal = tglObj(opsi.bulan || hariIniStr());
  let th = awal.getFullYear(), bl = awal.getMonth(), pilih = opsi.pilih || null;
  const wadah = h('div');
  const gambar = () => {
    kosongkan(wadah);
    const judul = h('div.baris.antara', { style: { marginBottom: '10px' } }, h('h3', { style: { margin: 0 } }, BULAN[bl] + ' ' + th),
      h('div.baris', h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Bulan sebelumnya', onclick: () => { bl--; if (bl < 0) { bl = 11; th--; } gambar(); } }, ikon('chev-l')),
        h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Bulan berikutnya', onclick: () => { bl++; if (bl > 11) { bl = 0; th++; } gambar(); } }, ikon('chev-r'))));
    const kisi = h('div.kal');
    ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].forEach(d => kisi.appendChild(h('div.hari', d)));
    const pertama = new Date(th, bl, 1), geser = (pertama.getDay() + 6) % 7, ini = hariIniStr();
    for (let i = 0; i < 42; i++) {
      const d = new Date(th, bl, 1 - geser + i);
      if (i >= 35 && d.getMonth() !== bl) break;
      const s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const ac = acaraPadaTgl(acara, s), jenis = [...new Set(ac.map(a => a.jenis))].slice(0, 3);
      kisi.appendChild(h('button' + (d.getMonth() !== bl ? '.luar' : '') + (s === ini ? '.ini' : '') + (s === pilih ? '.pilih' : ''), { type: 'button', 'aria-label': fmtTgl(s, { hari: true }) + (ac.length ? ', ' + ac.length + ' agenda' : ''), onclick: () => { pilih = s; gambar(); if (opsi.onPilih) opsi.onPilih(s, ac); } },
        d.getDate(), h('span.titik', jenis.map(j => h('i.' + (WARNA_JENIS[j] || 'j-sekolah'))))));
    }
    wadah.appendChild(judul); wadah.appendChild(kisi);
    wadah.appendChild(h('div.legenda', ['tka', 'simulasi', 'tenggat', 'sekolah', 'kelas'].map(j => h('span', h('i.' + WARNA_JENIS[j]), LABEL_JENIS[j]))));
  };
  gambar();
  return wadah;
}
function daftarAgenda(acara, kosongTeks) {
  if (!acara.length) return h('p.redup.kecil-t', kosongTeks || 'Tidak ada agenda.');
  return h('div', acara.map(a => h('div.agenda-item', h('span.pita.' + (WARNA_JENIS[a.jenis] || 'j-sekolah')), h('div', h('b', a.judul),
    h('small', fmtTgl(a.mulai, { hari: true, tahun: false }) + (a.selesai && String(a.selesai).slice(0, 10) !== String(a.mulai).slice(0, 10) ? ' sampai ' + fmtTgl(a.selesai, { tahun: false }) : '') + (a.keterangan ? ' · ' + a.keterangan : ''))))));
}
function hitungTka(tgl, selesai) {
  const sisa = selisihHari(hariIniStr(), tgl);
  return h('div.hitung-tka', h('div.angka', sisa > 0 ? sisa : (sisa === 0 ? '0' : '✓')),
    h('div', h('b', sisa > 0 ? 'hari menuju TKA' : (sisa === 0 ? 'TKA dimulai hari ini' : 'TKA sudah berlangsung')), h('small', fmtTgl(tgl, { tahun: false }) + (selesai ? ' sampai ' + fmtTgl(selesai) : ''))));
}
