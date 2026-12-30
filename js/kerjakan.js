/* kerjakan.js: mengerjakan latihan dan simulasi TKA.
   Jawaban tersimpan di perangkat tiap klik, hitung mundur memakai jam server, kirim otomatis saat waktu habis
   (jeda acak 0–60 detik), dan kiriman yang gagal karena internet dicoba lagi otomatis saat tersambung. */
'use strict';
const Kerjakan = {
  aktif: null, el: null, timer: null,
  kunci(id) { return 'tka_uj_' + (Sesi.me ? Sesi.me.id : '-') + '_' + id; },
  kunciTertunda() { return 'tka_tertunda_' + (Sesi.me ? Sesi.me.id : '-'); },
  dijawab(s, v) { if (v === null || v === undefined || v === '') return false; if (s.bentuk === 'pgk') return Array.isArray(v) && v.length > 0; if (s.bentuk === 'kat') return Array.isArray(v) && v.length === s.opsi.pernyataan.length && v.every(x => x); return true; },
  berjalan() {
    if (!Sesi.me) return [];
    const awal = 'tka_uj_' + Sesi.me.id + '_', out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k.indexOf(awal) !== 0) continue;
        const st = Simpan.get(k, null);
        if (!st || st.terkirim) continue;
        out.push({ id: st.id, judul: st.paket.judul, jenis: st.paket.jenis, total: st.soal.length, dijawab: st.soal.filter(s => this.dijawab(s, st.jawab[s.id])).length, dibuat: st.dibuat });
      }
    } catch (e) { }
    return out.sort((a, b) => b.dibuat - a.dibuat);
  },
  simpan() { if (this.aktif) Simpan.set(this.kunci(this.aktif.id), this.aktif); },
  tutup() {
    clearInterval(this.timer); this.timer = null;
    if (this.el) { this.el.remove(); this.el = null; }
    document.body.classList.remove('sedang-ujian');
    this.aktif = null;
    document.removeEventListener('keydown', this._kunciTombol);
  },
  sisa() { const st = this.aktif; return st && st.batas ? st.batas - (Date.now() + st.offset) : null; },

  async buka(p) {
    this.tutup();
    if (!Sesi.me || Sesi.me.peran !== 'siswa') { location.hash = '#/beranda'; return; }
    let st = Simpan.get(this.kunci(p.id), null);
    this.el = h('div.ujian', { role: 'application', 'aria-label': 'Mengerjakan soal' });
    document.body.appendChild(this.el);
    document.body.classList.add('sedang-ujian');
    if (!st) {
      this.el.appendChild(h('div.ujian-atas', h('div.judul', 'Menyiapkan soal...')));
      this.el.appendChild(h('div', { style: { padding: '20px', maxWidth: '900px', margin: '0 auto', width: '100%' } }, UI.kerangka([80, 260, 60])));
      const r = await Api.panggil('mulaiPaket', { id: p.id });
      if (!this.el) return;
      if (!r.ok) { this.tutup(); UI.toast(r.pesan, 'galat'); history.length > 1 ? history.back() : (location.hash = '#/peta'); return; }
      const d = r.data;
      st = { id: p.id, token: d.tokenMulai, mulai: d.mulai, batas: d.batas, offset: d.waktuServer - Date.now(), paket: d.paket, soal: d.soal, jawab: {}, ragu: {}, no: 0, dibuat: Date.now() };
      Simpan.set(this.kunci(p.id), st);
    }
    this.aktif = st;
    if (st.terkirim) return this.layarKirim(st.hasil || null);
    this.gambar();
    this.timer = setInterval(() => this.detak(), 1000);
    this.detak();
    this._kunciTombol = (e) => {
      if (!this.aktif || e.target.closest('input,textarea,select') && e.target.type !== 'radio' && e.target.type !== 'checkbox') return;
      if (document.querySelector('.modal-latar')) return;
      if (e.key === 'ArrowRight') this.ke(this.aktif.no + 1); else if (e.key === 'ArrowLeft') this.ke(this.aktif.no - 1);
    };
    document.addEventListener('keydown', this._kunciTombol);
  },
  detak() {
    const st = this.aktif, w = this.el && this.el.querySelector('.waktu');
    if (!st || !w || !st.batas) return;
    const s = this.sisa();
    if (s <= 0) { w.textContent = '00:00'; clearInterval(this.timer); this.waktuHabis(); return; }
    const t = Math.floor(s / 1000), jam = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), d = t % 60;
    kosongkan(w).appendChild(ikon('clock', 'kecil'));
    w.appendChild(document.createTextNode((jam ? jam + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(d).padStart(2, '0')));
    w.classList.toggle('genting', s < 5 * 60000);
    if (s < 5 * 60000 && !st._ingat5) { st._ingat5 = true; UI.toast('Sisa waktu 5 menit. Periksa jawaban yang ragu-ragu.', 'peringatan'); }
  },
  gambar() {
    const st = this.aktif;
    kosongkan(this.el);
    const atas = h('div.ujian-atas',
      h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Keluar sementara', style: { background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.3)' }, onclick: () => this.keluar() }, ikon('x')),
      h('div.judul', st.paket.judul),
      st.batas ? h('div.waktu', { 'aria-live': 'off' }, '--:--') : null,
      h('button.btn.kuning.kecil', { type: 'button', onclick: () => this.konfirmasiKirim() }, ikon('send', 'kecil'), 'Kirim'));
    this.panelSoal = h('div.ujian-soal');
    this.panelNav = h('div.ujian-nav');
    this.el.appendChild(atas);
    this.el.appendChild(h('div.ujian-badan', this.panelSoal, this.panelNav));
    this.gambarSoal(); this.gambarNav();
  },
  gambarNav() {
    const st = this.aktif, dij = st.soal.filter(s => this.dijawab(s, st.jawab[s.id])).length;
    kosongkan(this.panelNav).appendChild(h('div.kartu',
      h('div.baris.antara', { style: { marginBottom: '10px' } }, h('b', 'Nomor soal'), h('span.kecil-t.redup', dij + ' / ' + st.soal.length + ' dijawab')),
      h('div', { style: { marginBottom: '12px' } }, UI.progres(dij / st.soal.length * 100)),
      h('div.nomor-kisi', st.soal.map((s, i) => h('button' + (st.ragu[s.id] ? '.ragu' : (this.dijawab(s, st.jawab[s.id]) ? '.dijawab' : '')) + (i === st.no ? '.kini' : ''), { type: 'button', 'aria-label': 'Soal ' + (i + 1), onclick: () => this.ke(i) }, i + 1))),
      h('div.legenda', { style: { marginTop: '12px' } }, h('span', h('i', { style: { background: 'var(--ungu)' } }), 'Dijawab'), h('span', h('i', { style: { background: 'var(--kuning)' } }), 'Ragu-ragu'), h('span', h('i', { style: { background: 'var(--permukaan-2)', border: '1px solid var(--garis)' } }), 'Belum')),
      h('button.btn.kuning.lebar', { type: 'button', style: { marginTop: '14px' }, onclick: () => this.konfirmasiKirim() }, ikon('send'), 'Kirim jawaban'),
      h('p.redup.kecil-t', { style: { marginTop: '10px' } }, ikon('check', 'kecil'), ' Jawaban tersimpan otomatis di perangkat ini.')));
  },
  ke(i) { const st = this.aktif; if (!st || i < 0 || i >= st.soal.length) return; st.no = i; this.simpan(); this.gambarSoal(); this.gambarNav(); this.panelSoal.scrollTop = 0; window.scrollTo(0, 0); },
  pilih(s, v) { const st = this.aktif; st.jawab[s.id] = v; this.simpan(); this.gambarNav(); },
  gambarSoal() {
    const st = this.aktif, s = st.soal[st.no], v = st.jawab[s.id];
    const kartu = h('div.kartu');
    kartu.appendChild(h('div.baris.antara', h('div.baris', { style: { gap: '8px' } }, h('b', 'Soal ' + (st.no + 1) + ' dari ' + st.soal.length), UI.lencana(ELEMEN[s.elemen] || '', 'ungu'), UI.lencana({ pg: 'Pilih satu', pgk: 'Pilih semua yang benar', kat: 'Tentukan kategori' }[s.bentuk], 'info')),
      h('label.cek', h('input', { type: 'checkbox', checked: !!st.ragu[s.id], onchange: (e) => { st.ragu[s.id] = e.target.checked; this.simpan(); this.gambarNav(); } }), ikon('flag', 'kecil'), 'Ragu-ragu')));
    if (s.stimulus) kartu.appendChild(h('div.stimulus', { style: { marginTop: '14px' } }, rumus(s.stimulus.teks), Gambar.el(s.stimulus.gambar_id)));
    kartu.appendChild(h('div.soal-teks', rumus(s.pertanyaan)));
    if (s.gambar_id) kartu.appendChild(Gambar.el(s.gambar_id));
    const nama = 'j-' + s.id;
    if (s.bentuk === 'pg' || s.bentuk === 'pgk') {
      const pilihan = s.bentuk === 'pgk' ? [].concat(v || []) : [v];
      kartu.appendChild(h('div.opsi' + (s.bentuk === 'pgk' ? '.pgk' : ''), { role: s.bentuk === 'pg' ? 'radiogroup' : 'group' }, s.opsi.map((o, i) => {
        const hrf = 'ABCDE'[i];
        return h('label', h('input', { type: s.bentuk === 'pg' ? 'radio' : 'checkbox', name: nama, value: hrf, checked: pilihan.indexOf(hrf) >= 0, onchange: () => {
          if (s.bentuk === 'pg') this.pilih(s, hrf);
          else this.pilih(s, $$('input[name="' + nama + '"]:checked', kartu).map(x => x.value));
        } }), h('span.huruf', hrf), h('span', rumus(o)));
      })));
    } else {
      const arr = Array.isArray(v) ? v.slice() : s.opsi.pernyataan.map(() => null);
      kartu.appendChild(h('div.tabel-wadah', h('table.tabel.kat-tabel', h('thead', h('tr', h('th', 'Pernyataan'), s.opsi.kategori.map(k => h('th.tengah', k)))),
        h('tbody', s.opsi.pernyataan.map((p, i) => h('tr', h('td', rumus(p)), s.opsi.kategori.map((k, j) => h('td.tengah', h('label', h('input', { type: 'radio', name: nama + '-' + i, 'aria-label': k + ' untuk pernyataan ' + (i + 1), checked: arr[i] === j + 1, onchange: () => { arr[i] = j + 1; this.pilih(s, arr.slice()); } }))))))))));
    }
    kartu.appendChild(h('div.ujian-kaki',
      h('button.btn.hantu', { type: 'button', disabled: st.no === 0, onclick: () => this.ke(st.no - 1) }, ikon('chev-l'), 'Sebelumnya'),
      st.no < st.soal.length - 1 ? h('button.btn', { type: 'button', onclick: () => this.ke(st.no + 1) }, 'Berikutnya', ikon('chev-r')) : h('button.btn.kuning', { type: 'button', onclick: () => this.konfirmasiKirim() }, ikon('send'), 'Selesai dan kirim')));
    kosongkan(this.panelSoal).appendChild(kartu);
  },
  async keluar() {
    const st = this.aktif;
    const ok = await UI.konfirmasi('Keluar sementara?', st.batas ? 'Jawaban tersimpan di perangkat ini. Waktu tetap berjalan, dan jawaban dikirim otomatis saat waktu habis bila halaman ini terbuka lagi.' : 'Jawaban tersimpan di perangkat ini. Anda dapat melanjutkan dari Beranda.', 'Keluar');
    if (!ok) return;
    const tujuan = st.paket.jenis === 'simulasi' ? '#/simulasi' : '#/peta';
    this.tutup();
    location.hash = tujuan;
  },
  async konfirmasiKirim() {
    const st = this.aktif;
    const belum = st.soal.filter(s => !this.dijawab(s, st.jawab[s.id])).length, ragu = st.soal.filter(s => st.ragu[s.id]).length;
    const pesan = (belum ? belum + ' soal belum dijawab. ' : 'Semua soal sudah dijawab. ') + (ragu ? ragu + ' soal ditandai ragu-ragu. ' : '') + 'Setelah dikirim, jawaban tidak bisa diubah.';
    if (await UI.konfirmasi('Kirim jawaban?', pesan, 'Kirim sekarang')) this.kirim();
  },
  async waktuHabis() {
    const st = this.aktif;
    if (!st || st._habis) return;
    st._habis = true;
    $$('input,button', this.el).forEach(x => { x.disabled = true; });
    const jeda = Math.round(Math.random() * 60), lambat = Date.now() + st.offset - st.batas > 60000;
    const tunda = lambat ? Math.round(Math.random() * 5) : jeda;
    const teks = h('p');
    const latar = h('div.modal-latar', h('div.modal', h('div.m-kepala', h('h2', 'Waktu habis')), h('div.m-isi', h('p', 'Jawaban Anda sudah tersimpan dan sedang dikirim.'), teks, h('div', { style: { height: '14px' } }))));
    document.body.appendChild(latar);
    for (let n = tunda; n > 0 && this.aktif === st; n--) { teks.textContent = 'Dikirim dalam ' + n + ' detik (dibuat bergantian agar server tidak penuh).'; await tunggu(1000); }
    latar.remove();
    if (this.aktif === st) this.kirim();
  },
  tambahTertunda(item) { const k = this.kunciTertunda(), d = Simpan.get(k, []).filter(x => x.token !== item.token); d.push(item); Simpan.set(k, d); },
  hapusTertunda(token) { const k = this.kunciTertunda(); Simpan.set(k, Simpan.get(k, []).filter(x => x.token !== token)); },
  async kirim() {
    const st = this.aktif;
    if (!st) return;
    clearInterval(this.timer);
    st.terkirim = true; this.simpan();
    this.tambahTertunda({ token: st.token, jawaban: st.jawab, id: st.id, judul: st.paket.judul });
    this.layarKirim(null);
    const r = await Api.panggil('kirimJawaban', { tokenMulai: st.token, jawaban: st.jawab }, { ulang: 8, waktuHabis: 45000 });
    if (this.aktif !== st) return;
    if (r.ok) {
      this.hapusTertunda(st.token);
      Simpan.hapus(this.kunci(st.id));
      Data.basi();
      this.layarHasil(r.data);
    } else if (r.kode === 'JARINGAN' || r.kode === 'SERVER_SIBUK' || r.kode === 'SERVER') {
      this.layarKirim(r);
    } else {
      this.hapusTertunda(st.token);
      Simpan.hapus(this.kunci(st.id));
      this.layarKirim(r, true);
    }
  },
  layarKirim(gagal, final) {
    const st = this.aktif;
    kosongkan(this.el);
    this.el.appendChild(h('div.ujian-atas', h('div.judul', st.paket.judul)));
    const isi = h('div.kartu.hasil-besar', { style: { maxWidth: '560px', margin: '40px auto', width: 'calc(100% - 24px)' } });
    if (!gagal) tambah(isi, [h('div.kerangka', { style: { width: '72px', height: '72px', borderRadius: '50%', margin: '0 auto 16px' } }), h('h2', 'Mengirim jawaban...'), h('p.redup', 'Jangan tutup halaman ini sebentar.')]);
    else if (final) tambah(isi, [h('div.gagal-muat', h('div.ilus', ikon('alert', 'besar')), h('b', 'Kiriman ditolak'), h('p', gagal.pesan)), h('a.btn', { href: '#/beranda' }, 'Ke beranda')]);
    else tambah(isi, [h('div.gagal-muat', h('div.ilus', ikon('wifi-off', 'besar')), h('b', 'Jawaban tersimpan di perangkat'), h('p', 'Belum terkirim karena ' + (navigator.onLine ? 'server sibuk' : 'internet terputus') + '. Portal akan mengirim otomatis begitu tersambung, termasuk saat portal dibuka lagi.')),
      h('div.baris', { style: { justifyContent: 'center' } }, h('button.btn', { type: 'button', onclick: () => this.kirim() }, ikon('refresh'), 'Kirim sekarang'), h('a.btn.hantu', { href: '#/beranda', onclick: () => this.tutup() }, 'Ke beranda'))]);
    this.el.appendChild(isi);
  },
  layarHasil(d) {
    const st = this.aktif;
    kosongkan(this.el);
    const simulasi = st.paket.jenis === 'simulasi';
    this.el.appendChild(h('div.ujian-atas', h('div.judul', st.paket.judul), h('a.btn.kuning.kecil', { href: simulasi ? '#/simulasi' : '#/peta' }, 'Selesai')));
    const badan = h('div', { style: { overflowY: 'auto', flex: 1, padding: '20px 12px' } });
    const isi = h('div', { style: { maxWidth: '860px', margin: '0 auto' } });
    const pesan = d.nilai >= 90 ? 'Luar biasa!' : d.nilai >= 75 ? 'Bagus sekali!' : d.nilai >= 60 ? 'Kerja bagus, terus berlatih!' : 'Jangan menyerah, baca pembahasannya lalu coba lagi!';
    isi.appendChild(h('div.kartu.hasil-besar.hasil-akhir', h('div.label-kecil', simulasi ? 'Hasil simulasi' : 'Hasil latihan'), h('div.angka', { style: { margin: '10px 0' } }, fmtAngka(d.nilai)), bintangEl(d.bintang), h('h2', { style: { margin: '10px 0 4px' } }, pesan),
      h('p.redup', d.benar + ' dari ' + d.total + ' soal benar' + (d.exp ? ' · +' + d.exp + ' EXP' : (simulasi ? '' : ' · EXP bertambah bila nilai lebih tinggi dari sebelumnya'))),
      d.antre ? h('p.redup.kecil-t', { style: { marginTop: '8px' } }, 'Nilai sedang dicatat dan akan muncul di riwayat beberapa saat lagi.') : null,
      h('div.baris', { style: { justifyContent: 'center', marginTop: '16px' } },
        !simulasi ? h('button.btn.garis', { type: 'button', onclick: () => { this.tutup(); Simpan.hapus(this.kunci(st.id)); Router.tampil(); } }, ikon('refresh'), 'Ulangi') : null,
        h('a.btn', { href: '#/beranda' }, ikon('home'), 'Beranda'))));
    if (d.pembahasan) { isi.appendChild(h('h2', { style: { margin: '20px 0 12px' } }, 'Pembahasan')); isi.appendChild(daftarPembahasan(d.pembahasan)); }
    else isi.appendChild(h('div', { style: { marginTop: '16px' } }, UI.pesan('info', 'Pembahasan simulasi dibuka setelah jadwal simulasi selesai, agar adil untuk teman yang belum mengerjakan.')));
    badan.appendChild(isi);
    this.el.appendChild(badan);
    clearInterval(this.timer);
    this.aktif = Object.assign({}, st, { selesai: true });
  },
  /** Kirim ulang jawaban yang tertunda (saat boot dan saat internet kembali). */
  async kirimTertunda() {
    if (!Sesi.token || !Sesi.me || this._kirimJalan) return;
    const daftar = Simpan.get(this.kunciTertunda(), []);
    if (!daftar.length) return;
    this._kirimJalan = true;
    try {
      for (const it of daftar) {
        if (this.aktif && this.aktif.token === it.token) continue;
        const r = await Api.panggil('kirimJawaban', { tokenMulai: it.token, jawaban: it.jawaban }, { ulang: 2, diam: true });
        if (r.ok || (r.kode && ['JARINGAN', 'SERVER_SIBUK', 'SERVER', 'SESI_HABIS'].indexOf(r.kode) < 0)) {
          this.hapusTertunda(it.token);
          Simpan.hapus(this.kunci(it.id));
          if (r.ok) { Data.basi(); UI.toast('Jawaban "' + it.judul + '" berhasil dikirim. Nilai ' + fmtAngka(r.data.nilai) + '.', 'sukses', 6000); }
        }
      }
    } finally { this._kirimJalan = false; }
  }
};
