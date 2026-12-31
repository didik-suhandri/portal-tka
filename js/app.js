/* app.js: kerangka aplikasi, menu tiap peran, router, prefetch, dan boot (F5 langsung tampil dari cache). */
'use strict';
window.HALAMAN = window.HALAMAN || {};

const MENU = {
  siswa: [['Belajar', [['beranda', 'Beranda', 'home'], ['materi', 'Pelajari Materi', 'book'], ['peta', 'Peta Petualangan', 'map'], ['simulasi', 'Simulasi TKA', 'timer'], ['nilai', 'Nilai Saya', 'chart'], ['tugas', 'Tugas', 'clipboard'], ['materi-khusus', 'Materi Khusus', 'video']]], ['Sekolah', [['kalender', 'Kalender', 'calendar']]]],
  guru: [['Mengajar', [['beranda', 'Beranda', 'home'], ['soal', 'Bank Soal', 'book'], ['paket', 'Paket Latihan', 'layers'], ['nilai-kelas', 'Nilai', 'bar'], ['kelola-materi', 'Kelola Materi', 'file'], ['materi-khusus', 'Materi Khusus', 'video'], ['tautan', 'Latihan Tautan', 'send']]], ['Sekolah', [['kalender', 'Kalender', 'calendar']]]],
  wali: [['Kelas', [['beranda', 'Beranda', 'home'], ['siswa', 'Siswa Kelas', 'users'], ['nilai-kelas', 'Nilai', 'bar']]], ['Sekolah', [['kalender', 'Kalender', 'calendar']]]],
  ortu: [['Anak', [['beranda', 'Beranda', 'home'], ['nilai', 'Nilai Anak', 'chart'], ['tugas', 'Tugas Anak', 'clipboard'], ['materi', 'Materi Anak', 'book'], ['materi-khusus', 'Materi Khusus', 'video']]], ['Sekolah', [['kalender', 'Kalender', 'calendar']]]],
  admin: [['Kelola', [['beranda', 'Beranda', 'home'], ['persetujuan', 'Persetujuan Akun', 'user-check'], ['akun', 'Akun', 'users'], ['siswa', 'Data Siswa', 'grad']]], ['Belajar', [['soal', 'Bank Soal', 'book'], ['paket', 'Paket Latihan', 'layers'], ['nilai-kelas', 'Nilai', 'bar'], ['kelola-materi', 'Edit Materi', 'file'], ['materi-khusus', 'Materi Khusus', 'video'], ['tautan', 'Latihan Tautan', 'send']]], ['Sekolah', [['kalender', 'Jadwal TKA dan Agenda', 'calendar'], ['pengaturan', 'Pengaturan', 'settings']]]]
};
const INDUK = { 'materi-baca': 'materi', 'edit-materi': 'kelola-materi' }; // halaman tanpa menu sendiri
const BERANDA_AKSI = { siswa: 'berandaSiswa', guru: 'berandaGuru', wali: 'berandaWali', ortu: 'berandaOrtu', admin: 'berandaAdmin' };

const Router = {
  n: 0,
  urai(hash) {
    const m = String(hash || '').replace(/^#\/?/, '').split('?');
    const p = {};
    new URLSearchParams(m[1] || '').forEach((v, k) => { p[k] = v; });
    return { nama: m[0] || 'beranda', p };
  },
  ke(nama, p) { const q = new URLSearchParams(p || {}).toString(); location.hash = '#/' + nama + (q ? '?' + q : ''); },
  async tampil(opsi) {
    opsi = opsi || {};
    if (!Sesi.token || !Sesi.me) return App.layarMasuk();
    const { nama, p } = this.urai(location.hash);
    if (nama === 'kerjakan') { App.tutupLaci(); return Kerjakan.buka(p); }
    Kerjakan.tutup();
    if (Sesi.me.wajibGanti && nama !== 'sandi') { location.hash = '#/sandi'; return; }
    const hal = HALAMAN[nama];
    if (!hal || (hal.peran && hal.peran.indexOf(Sesi.me.peran) < 0)) { location.hash = '#/beranda'; return; }
    if (hal.tanpaKerangka) { App.shell = null; const akar = kosongkan($('#akar')); hal.render(akar, [], p); return; }
    App.pastikanShell();
    App.tandaiMenu(nama);
    App.judul(typeof hal.judul === 'function' ? hal.judul(Sesi.me, p) : hal.judul);
    App.tutupLaci();
    const nav = ++this.n, el = App.isi;
    if (el.dataset.hal !== nama) el.dataset.hal = '';
    const muat = hal.muat ? hal.muat(p, Sesi.me) : [];
    const entri = muat.map(([a, d]) => Data.lihat(a, d));
    const adaCache = entri.every(Boolean);
    const gambar = (vals, pertahanGulir) => {
      if (nav !== this.n) return;
      const gulir = window.scrollY;
      kosongkan(el);
      try { hal.render(el, vals, p); el.dataset.hal = nama; }
      catch (e) { console.error(e); kosongkan(el).appendChild(UI.gagal({ pesan: 'Halaman gagal ditampilkan. ' + e.message }, () => this.tampil())); }
      if (pertahanGulir) window.scrollTo(0, gulir);
    };
    if (!opsi.tetapGulir) window.scrollTo(0, 0);
    let t = null;
    if (adaCache) { gambar(entri.map(e => e.v), opsi.tetapGulir); if (entri.every(e => Data.segar(e))) return; }
    else if (!muat.length) { gambar([]); return; }
    else t = setTimeout(() => { if (nav === this.n) kosongkan(el).appendChild(UI.kerangka(hal.kerangka)); }, 90);
    const hasil = await Promise.all(muat.map(([a, d]) => Data.ambil(a, d)));
    clearTimeout(t);
    if (nav !== this.n) return;
    const gagal = hasil.find(r => !r.ok);
    if (gagal) {
      if (!adaCache) kosongkan(el).appendChild(UI.gagal(gagal, () => this.tampil()));
      else if (gagal.kode !== 'JARINGAN') UI.toast(gagal.pesan, 'galat');
      return;
    }
    const baru = hasil.map(r => r.data);
    if (adaCache && JSON.stringify(baru) === JSON.stringify(entri.map(e => e.v))) return;
    if (adaCache && el.querySelector('[data-sunting="1"]')) return;
    gambar(baru, adaCache || opsi.tetapGulir);
  },
  segarkan() { return this.tampil({ tetapGulir: true }); }
};

const App = {
  shell: null, isi: null,
  pastikanShell() {
    if (this.shell && document.body.contains(this.shell) && this.shell.dataset.u === Sesi.me.id) return;
    const me = Sesi.me, akar = kosongkan($('#akar'));
    const menu = MENU[me.peran] || [];
    const tautan = (it, kelas) => {
      const a = h('a', { href: '#/' + it[0], 'data-nama': it[0], onpointerenter: () => App.siapkan(it[0]), ontouchstart: () => App.siapkan(it[0]), onclick: () => { if (Router.urai(location.hash).nama === it[0]) Router.segarkan(); } }, ikon(it[2]), h('span', kelas === 'bawah' ? (it[0] === 'materi-khusus' ? 'Video' : it[1].split(' ')[0]) : it[1]));
      if (it[0] === 'persetujuan') a.appendChild(h('span.hitung', { 'data-badge': 'pendaftar', hidden: true }));
      return a;
    };
    const sisi = h('aside.sisi', { 'aria-label': 'Menu utama' },
      h('a.merek', { href: '#/beranda' }, h('img', { src: 'img/logo.png', alt: 'Logo SMPN 1 Purworejo' }), h('div', h('b', 'Portal Belajar TKA'), h('small', 'SMPN 1 Purworejo'))),
      h('nav', menu.map(g => [h('div.grup', g[0]), g[1].map(it => tautan(it))])),
      h('div.profil', h('div.avatar', inisial(me.nama)), h('div', { style: { minWidth: 0, flex: 1 } }, h('b', me.nama), h('small', me.peran === 'siswa' ? 'Kelas ' + (me.kelas || '') : PERAN[me.peran])),
        h('a.btn.ikon-saja.kecil', { href: '#/sandi', title: 'Ganti sandi', 'aria-label': 'Ganti sandi', style: { background: 'transparent', color: 'inherit', borderColor: 'rgba(255,255,255,.2)' } }, ikon('key'))));
    const datar = menu.reduce((a, g) => a.concat(g[1]), []).slice(0, 5);
    const bawah = h('nav.bawah', { 'aria-label': 'Menu bawah' }, datar.map(it => tautan(it, 'bawah')));
    const judul = h('h1', '');
    const tombolMode = h('button.btn.ikon-saja', { type: 'button', 'aria-label': 'Mode terang atau gelap', onclick: () => App.gantiMode(tombolMode) }, ikon(document.documentElement.getAttribute('data-mode') === 'gelap' ? 'sun' : 'moon'));
    const atas = h('header.atas',
      h('button.btn.ikon-saja.menu-btn', { type: 'button', 'aria-label': 'Buka menu', onclick: () => this.shell.classList.add('laci-buka') }, ikon('menu')),
      judul, tombolMode,
      h('button.btn.ikon-saja', { type: 'button', 'aria-label': 'Keluar', title: 'Keluar', onclick: () => App.keluar() }, ikon('logout')));
    const luring = h('div.spanduk.luring', { hidden: navigator.onLine }, ikon('wifi-off', 'kecil'), 'Anda luring. Data terakhir tetap ditampilkan; perubahan dikirim saat tersambung.');
    this.isi = h('main.isi', { id: 'isi', tabindex: '-1' });
    this.shell = h('div.app', { 'data-u': me.id }, sisi, h('div.kerudung', { hidden: true, onclick: () => this.tutupLaci() }), h('div.utama', atas, luring, this.isi), bawah);
    this.shell._judul = judul; this.shell._luring = luring;
    akar.appendChild(this.shell);
    this.terapkanBadge();
    new MutationObserver(() => { const k = this.shell.querySelector('.kerudung'); if (k) k.hidden = !this.shell.classList.contains('laci-buka'); }).observe(this.shell, { attributes: true, attributeFilter: ['class'] });
  },
  tutupLaci() { if (this.shell) this.shell.classList.remove('laci-buka'); },
  judul(t) { if (this.shell) this.shell._judul.textContent = t || ''; document.title = (t ? t + ' · ' : '') + 'Portal Belajar TKA SMPN 1 Purworejo'; },
  tandaiMenu(nama) { if (!this.shell) return; $$('a[data-nama]', this.shell).forEach(a => { const ya = a.dataset.nama === (INDUK[nama] || nama); a.classList.toggle('aktif', ya); if (ya) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); },
  terapkanBadge() {
    if (!this.shell) return;
    const n = (Sesi.badge || {}).pendaftar || 0;
    $$('[data-badge="pendaftar"]', this.shell).forEach(b => { b.textContent = n; b.hidden = !n; });
  },
  terapkanSesi(d) {
    if (!d) return;
    const lama = Sesi.me;
    Sesi.setMe(d.me); Sesi.pengaturan = d.pengaturan || {}; Simpan.set('tka_pengaturan', Sesi.pengaturan);
    Sesi.badge = d.badge || {};
    if (lama && (lama.nama !== d.me.nama || lama.kelas !== d.me.kelas)) { this.shell = null; Router.segarkan(); }
    else this.terapkanBadge();
    if (d.me.wajibGanti && location.hash !== '#/sandi') location.hash = '#/sandi';
  },
  gantiMode(tombol) {
    const gelap = document.documentElement.getAttribute('data-mode') !== 'gelap';
    if (gelap) document.documentElement.setAttribute('data-mode', 'gelap'); else document.documentElement.removeAttribute('data-mode');
    Simpan.set('tka_mode', gelap ? 'gelap' : '');
    if (!gelap) Simpan.hapus('tka_mode');
    if (tombol) kosongkan(tombol).appendChild(ikon(gelap ? 'sun' : 'moon'));
  },
  siapkan(nama) {
    const hal = HALAMAN[nama];
    if (hal && hal.muat && Sesi.me && (!hal.peran || hal.peran.indexOf(Sesi.me.peran) >= 0)) Data.siapkan(hal.muat({}, Sesi.me));
  },
  /** Prefetch semua menu peran saat browser senggang (satu panggilan batch). */
  prefetch() {
    if (!Sesi.me) return;
    const jalan = () => (MENU[Sesi.me.peran] || []).forEach(g => g[1].forEach(it => this.siapkan(it[0])));
    (window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(jalan, { timeout: 2500 });
  },
  async keluar() {
    if (Kerjakan.aktif && !(await UI.konfirmasi('Keluar dari portal?', 'Anda sedang mengerjakan soal. Jawaban tetap tersimpan di perangkat ini.', 'Keluar'))) return;
    Api.panggil('keluar', {}, { ulang: 0, diam: true });
    Sesi.bersih(); this.shell = null;
    history.replaceState(null, '', location.pathname);
    this.layarMasuk();
  },
  layarMasuk(pesan) { this.shell = null; Auth.tampil(pesan); },
  /** Setelah masuk: simpan boot (cekSesi + beranda) lalu tampilkan tanpa panggilan tambahan. */
  setelahMasuk(r) {
    Sesi.setToken(r.data.token); Sesi.setMe(r.data.me);
    const [sesi, beranda] = r.sesudah || [];
    if (sesi && sesi.ok) this.terapkanSesi(sesi.data);
    if (beranda && beranda.ok) Data.taruh(BERANDA_AKSI[r.data.me.peran], {}, beranda.data);
    const kembali = Simpan.get('tka_kembali', '');
    Simpan.hapus('tka_kembali');
    const tujuan = r.data.me.wajibGanti ? '#/sandi' : (kembali && !/^#\/kerjakan/.test(kembali) ? kembali : '#/beranda');
    if (location.hash === tujuan) Router.tampil(); else location.hash = tujuan;
    this.prefetch();
  },
  mulai() {
    window.addEventListener('hashchange', () => Router.tampil());
    window.addEventListener('online', () => { if (this.shell) this.shell._luring.hidden = true; Kerjakan.kirimTertunda(); UI.toast('Tersambung lagi.', 'sukses'); });
    window.addEventListener('offline', () => { if (this.shell) this.shell._luring.hidden = false; });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Sesi.token && !Kerjakan.aktif && Date.now() - (this._cek || 0) > 60000) this.cekSesi(); });
    setInterval(() => { if (!document.hidden && Sesi.token && !Kerjakan.aktif) this.cekSesi(); }, 120000);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
    Kerjakan.kirimTertunda();
    if (!Sesi.token || !Sesi.me) return this.layarMasuk();
    Router.tampil();
    this.cekSesi();
    this.prefetch();
  },
  cekSesi() {
    this._cek = Date.now();
    return Data.ambil('cekSesi', {}).then(r => { if (r.ok) this.terapkanSesi(r.data); });
  }
};

/* ---------------------------------------------------------------- halaman ganti sandi */
HALAMAN.sandi = {
  judul: 'Ganti sandi',
  get tanpaKerangka() { return !!(Sesi.me && Sesi.me.wajibGanti); },
  render(el) {
    const wajib = Sesi.me.wajibGanti;
    const form = h('form', { novalidate: true },
      wajib ? UI.pesan('info', 'Akun Anda dibuat oleh sekolah. Ganti sandi awal sebelum memakai portal.') : null,
      h('div', { style: { height: '14px' } }),
      UI.medan({ nama: 'lama', label: wajib ? 'Sandi awal' : 'Sandi lama', tipe: 'password', ikon: 'lock', auto: 'current-password' }),
      UI.medan({ nama: 'baru', label: 'Sandi baru', tipe: 'password', ikon: 'lock', auto: 'new-password', bantu: 'Minimal 8 karakter, berisi huruf dan angka.' }),
      UI.medan({ nama: 'ulang', label: 'Ulangi sandi baru', tipe: 'password', ikon: 'lock', auto: 'new-password' }),
      h('button.btn.kuning.lebar', { type: 'submit' }, ikon('check'), 'Simpan sandi baru'),
      wajib ? h('p.redup.kecil-t', { style: { textAlign: 'center', marginTop: '14px' } }, h('a', { href: '#', onclick: (e) => { e.preventDefault(); App.keluar(); } }, 'Keluar')) : null);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const d = UI.dataForm(form), salah = {};
      if (!d.lama) salah.lama = 'Isi sandi lama.';
      if (!(d.baru.length >= 8 && /[A-Za-z]/.test(d.baru) && /\d/.test(d.baru))) salah.baru = 'Minimal 8 karakter, berisi huruf dan angka.';
      if (d.baru !== d.ulang) salah.ulang = 'Sandi tidak sama.';
      if (UI.galatForm(form, salah)) return;
      const r = await UI.jalankan(form.querySelector('button[type=submit]'), () => Api.tulis('gantiSandi', { lama: d.lama, baru: d.baru }, [['cekSesi'], ['berandaSaya']]), form);
      if (r && r.ok) {
        Sesi.setToken(r.data.token); Sesi.setMe(r.data.me);
        const [s, b] = r.sesudah || [];
        if (s && s.ok) App.terapkanSesi(s.data);
        if (b && b.ok) Data.taruh(BERANDA_AKSI[r.data.me.peran], {}, b.data);
        App.shell = null;
        location.hash = '#/beranda';
        App.prefetch();
      }
    };
    if (wajib) {
      el.appendChild(h('div.masuk-latar', h('div.masuk-kartu', Auth.kepala(), h('div.masuk-isi', h('h2', 'Ganti sandi awal'), h('p.redup', 'Halo, ' + Sesi.me.nama + '. Buat sandi baru yang hanya Anda ketahui.'), form))));
    } else el.appendChild(h('div.kartu', { style: { maxWidth: '520px' } }, h('h2', 'Ganti sandi'), h('p.redup', { style: { marginBottom: '14px' } }, 'Setelah sandi diganti, sesi di perangkat lain otomatis berakhir.'), form));
  }
};

document.addEventListener('DOMContentLoaded', () => App.mulai());
