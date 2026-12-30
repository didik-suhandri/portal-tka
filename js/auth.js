/* auth.js: Masuk, Daftar Akun (menunggu persetujuan admin), perbaiki pendaftaran yang ditolak. */
'use strict';
const Auth = {
  publik: Simpan.get('tka_publik', null),
  kepala() {
    return h('div.masuk-kepala', h('img', { src: 'img/logo.png', alt: 'Logo SMPN 1 Purworejo' }), h('div', h('b', 'Portal Belajar TKA Matematika'), h('small', 'SMPN 1 Purworejo')));
  },
  hiasan() {
    const s = (d, gaya) => { const e = Grafik.el('svg', { viewBox: '0 0 200 200', width: 180, height: 180, class: 'hias', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }); e.innerHTML = d; Object.assign(e.style, gaya); return e; };
    return [
      s('<path d="M10 20 L10 160 L190 160 Z"/><path d="M10 145 h15 v15"/><circle cx="190" cy="160" r="5" fill="#FF5A36" stroke="none"/>', { left: '3%', top: '9%' }),
      s('<circle cx="100" cy="100" r="80"/><path d="M100 20 V100 L170 140"/><circle cx="100" cy="100" r="6" fill="#22D3EE" stroke="none"/>', { right: '4%', top: '10%' }),
      s('<path d="M100 20 L170 55 L170 135 L100 170 L30 135 L30 55 Z M30 55 L100 90 L170 55 M100 90 V170"/><circle cx="100" cy="90" r="6" fill="#FACC15" stroke="none"/>', { left: '7%', bottom: '8%' }),
      s('<path d="M20 10 V190 M10 170 H195"/><path d="M20 160 C70 160 90 40 130 40 C160 40 170 90 195 100"/><circle cx="130" cy="40" r="6" fill="#FACC15" stroke="none"/>', { right: '4%', bottom: '6%' })
    ];
  },
  tampil(pesan, tab) {
    document.documentElement.classList.remove('tema-siswa');
    const akar = kosongkan($('#akar'));
    document.title = 'Masuk · Portal Belajar TKA SMPN 1 Purworejo';
    const isi = h('div.masuk-isi');
    const tombolMode = h('button.btn.ikon-saja.tombol-mode', { type: 'button', 'aria-label': 'Mode terang atau gelap', onclick: () => App.gantiMode(tombolMode) }, ikon(document.documentElement.getAttribute('data-mode') === 'gelap' ? 'sun' : 'moon'));
    const tka = h('div.masuk-tka');
    const kartu = h('div.masuk-kartu', this.kepala(), isi);
    akar.appendChild(h('div.masuk-latar', this.hiasan(), tombolMode, kartu, tka, h('p.redup.kecil-t', { style: { position: 'relative' } }, '© SMPN 1 Purworejo')));
    const gambarTka = () => { kosongkan(tka); if (this.publik && this.publik.tka_mulai) tka.appendChild(hitungTka(this.publik.tka_mulai, this.publik.tka_selesai)); };
    gambarTka();
    Api.panggil('infoPublik', {}, { ulang: 1, diam: true }).then(r => { if (r.ok) { this.publik = r.data; Simpan.set('tka_publik', r.data); gambarTka(); if (this._segarkanDaftar) this._segarkanDaftar(); } });
    const pilihTab = (t) => {
      kosongkan(isi);
      kartu.classList.toggle('lebar', t === 'daftar');
      isi.appendChild(h('div.segmen', { role: 'tablist' },
        h('button' + (t === 'masuk' ? '.aktif' : ''), { type: 'button', role: 'tab', 'aria-selected': t === 'masuk', onclick: () => pilihTab('masuk') }, 'Masuk'),
        h('button' + (t === 'daftar' ? '.aktif' : ''), { type: 'button', role: 'tab', 'aria-selected': t === 'daftar', onclick: () => pilihTab('daftar') }, 'Daftar Akun')));
      if (t === 'masuk') this.formMasuk(isi, pesan); else this.formDaftar(isi, null);
      pesan = null;
    };
    pilihTab(tab || 'masuk');
  },
  formMasuk(isi, pesan) {
    const info = h('div');
    const form = h('form', { novalidate: true },
      UI.medan({ nama: 'username', label: 'Username', ikon: 'user', placeholder: 'Masukkan username', auto: 'username', atribut: { autocapitalize: 'none', spellcheck: false } }),
      UI.medan({ nama: 'sandi', label: 'Sandi', tipe: 'password', ikon: 'lock', placeholder: 'Masukkan sandi', auto: 'current-password' }),
      h('button.btn.kuning.lebar', { type: 'submit' }, ikon('login'), 'Masuk'),
      h('p.redup.kecil-t', { style: { textAlign: 'center', marginTop: '14px' } }, 'Lupa sandi? Hubungi admin sekolah untuk reset sandi.'));
    isi.appendChild(h('h2', 'Masuk ke portal'));
    isi.appendChild(h('p.redup', 'Gunakan username dan sandi Anda.'));
    if (pesan) isi.appendChild(h('div', { style: { marginBottom: '14px' } }, UI.pesan('info', pesan)));
    isi.appendChild(info);
    isi.appendChild(form);
    form.onsubmit = async (e) => {
      e.preventDefault();
      kosongkan(info);
      const d = UI.dataForm(form), salah = {};
      d.username = String(d.username || '').trim().toLowerCase();
      if (!d.username) salah.username = 'Isi username.';
      if (!d.sandi) salah.sandi = 'Isi sandi.';
      if (UI.galatForm(form, salah)) return;
      const r = await UI.jalankan(form.querySelector('button[type=submit]'), async () => {
        const x = await Api.panggil('masuk', { username: d.username, sandi: d.sandi, _sesudah: [['cekSesi'], ['berandaSaya']] }, { ulang: 2 });
        return x.ok || x.kode === 'MENUNGGU' || x.kode === 'DITOLAK' ? Object.assign({}, x, { pesan: '' }) : x;
      });
      if (!r) return;
      if (r.ok) return App.setelahMasuk(r);
      if (r.kode === 'MENUNGGU') info.appendChild(h('div', { style: { marginBottom: '14px' } }, UI.pesan('peringatan', 'Akun Anda masih menunggu persetujuan admin. Coba masuk lagi setelah disetujui.')));
      else if (r.kode === 'DITOLAK') {
        info.appendChild(h('div', { style: { marginBottom: '14px' } }, UI.pesan('galat', r.pesan),
          h('button.btn.garis.lebar', { type: 'button', style: { marginTop: '10px' }, onclick: () => { kosongkan(isi); this.formDaftar(isi, { username: d.username, sandi: d.sandi, data: r.rinci || {} }); } }, ikon('edit'), 'Perbaiki data pendaftaran')));
      } else if (r.pesan) info.appendChild(h('div', { style: { marginBottom: '14px' } }, UI.pesan('galat', r.pesan)));
    };
    setTimeout(() => { const u = form.querySelector('input[name=username]'); if (u) u.focus(); }, 30);
  },
  /** Daftar baru, atau perbaiki (perbaikan = {username, sandi, data}). */
  formDaftar(isi, perbaikan) {
    const pub = this.publik || {};
    if (!perbaikan && pub.daftar_dibuka === 'tidak') {
      isi.appendChild(h('div', { style: { marginTop: '18px' } }, UI.pesan('info', 'Pendaftaran akun sedang ditutup. Hubungi admin sekolah untuk dibuatkan akun.')));
      return;
    }
    const lama = perbaikan ? perbaikan.data : {};
    const kelas = pub.kelas && pub.kelas.length ? pub.kelas : ['9A', '9B', '9C', '9D', '9E', '9F'];
    const peranAwal = lama.peran || 'siswa';
    const form = h('form', { novalidate: true });
    const bagianPeran = h('div.medan', { 'data-medan': 'peran' }, h('span.label', 'Saya mendaftar sebagai'),
      h('div.peran-pilih', [['siswa', 'Siswa'], ['ortu', 'Orang Tua'], ['guru', 'Guru Mapel'], ['wali', 'Wali Kelas']].map(p =>
        h('label', h('input', { type: 'radio', name: 'peran', value: p[0], checked: p[0] === peranAwal, disabled: !!perbaikan, onchange: () => gambar() }), p[1]))));
    const dinamis = h('div');
    const akun = h('div',
      UI.medan({ nama: 'username', label: 'Username', ikon: 'user', bantu: '4 sampai 20 huruf kecil, angka, titik, atau garis bawah.', auto: 'username', atribut: { autocapitalize: 'none', spellcheck: false } }),
      h('div.baris-form',
        UI.medan({ nama: 'sandi', label: 'Sandi', tipe: 'password', ikon: 'lock', auto: 'new-password', bantu: 'Minimal 8 karakter, huruf dan angka.' }),
        UI.medan({ nama: 'ulang', label: 'Ulangi sandi', tipe: 'password', ikon: 'lock', auto: 'new-password' })));
    const gambar = () => {
      const peran = (form.querySelector('input[name=peran]:checked') || {}).value || peranAwal;
      const simpanNilai = UI.dataForm(dinamis.closest('form') || form);
      kosongkan(dinamis);
      const nilai = (k) => simpanNilai[k] !== undefined ? simpanNilai[k] : (lama[k] !== undefined ? lama[k] : '');
      dinamis.appendChild(UI.medan({ nama: 'nama', label: peran === 'ortu' ? 'Nama orang tua atau wali' : 'Nama lengkap', nilai: nilai('nama') || '', auto: 'name' }));
      const baris = h('div.baris-form');
      if (peran === 'siswa' || peran === 'ortu') baris.appendChild(UI.medan({ nama: 'nis', label: peran === 'ortu' ? 'NIS anak' : 'NIS', nilai: nilai('nis'), atribut: { inputmode: 'numeric' } }));
      if (peran === 'siswa' || peran === 'wali') baris.appendChild(UI.medan({ nama: 'kelas', label: peran === 'wali' ? 'Kelas yang diwalikan' : 'Kelas', tipe: 'select', nilai: nilai('kelas'), pilihan: [['', 'Pilih kelas']].concat(kelas.map(k => [k, k])) }));
      if (peran !== 'siswa') baris.appendChild(UI.medan({ nama: 'no_hp', label: 'Nomor HP', nilai: nilai('no_hp'), placeholder: '08xxxxxxxxxx', atribut: { inputmode: 'tel' }, auto: 'tel' }));
      dinamis.appendChild(baris);
      if (peran === 'guru') {
        const dipilih = String(lama.kelas || '').split(',');
        dinamis.appendChild(h('div.medan', { 'data-medan': 'kelas_ajar' }, h('span.label', 'Kelas yang diajar'), h('div.pilihan-chip', kelas.map(k => h('label.chip', h('input', { type: 'checkbox', name: 'kelas_ajar', value: k, checked: dipilih.indexOf(k) >= 0 }), k)))));
      }
    };
    tambah(form, [bagianPeran, dinamis, perbaikan ? null : akun,
      h('button.btn.kuning.lebar', { type: 'submit' }, ikon(perbaikan ? 'send' : 'user-plus'), perbaikan ? 'Kirim perbaikan' : 'Daftar'),
      h('p.redup.kecil-t', { style: { textAlign: 'center', marginTop: '12px' } }, 'Akun aktif setelah disetujui admin sekolah.')]);
    isi.appendChild(h('h2', perbaikan ? 'Perbaiki pendaftaran' : 'Daftar akun'));
    isi.appendChild(h('p.redup', perbaikan ? 'Periksa lagi data Anda, lalu kirim untuk diperiksa admin.' : 'Isi data dengan benar agar admin dapat memeriksanya.'));
    isi.appendChild(form);
    gambar();
    this._segarkanDaftar = null;
    form.onsubmit = async (e) => {
      e.preventDefault();
      const d = UI.dataForm(form), salah = {};
      d.peran = perbaikan ? peranAwal : d.peran;
      d.kelas_ajar = [].concat(d.kelas_ajar || []);
      if (String(d.nama || '').trim().length < 3) salah.nama = 'Tulis nama lengkap.';
      if ((d.peran === 'siswa' || d.peran === 'ortu') && !/^\d{3,20}$/.test(String(d.nis || '').trim())) salah.nis = 'NIS hanya berisi angka.';
      if ((d.peran === 'siswa' || d.peran === 'wali') && !d.kelas) salah.kelas = 'Pilih kelas.';
      if (d.peran === 'guru' && !d.kelas_ajar.length) salah.kelas_ajar = 'Pilih minimal satu kelas.';
      if (d.peran !== 'siswa' && !/^(08|\+?628)\d{7,11}$/.test(String(d.no_hp || '').replace(/[\s-]/g, ''))) salah.no_hp = 'Isi nomor HP yang benar.';
      if (!perbaikan) {
        d.username = String(d.username || '').trim().toLowerCase();
        if (!/^[a-z0-9][a-z0-9._]{3,19}$/.test(d.username)) salah.username = '4 sampai 20 huruf kecil, angka, titik, atau garis bawah.';
        if (!(String(d.sandi).length >= 8 && /[A-Za-z]/.test(d.sandi) && /\d/.test(d.sandi))) salah.sandi = 'Minimal 8 karakter, berisi huruf dan angka.';
        if (d.sandi !== d.ulang) salah.ulang = 'Sandi tidak sama.';
      }
      if (UI.galatForm(form, salah)) return;
      const kirim = { peran: d.peran, nama: d.nama, nis: d.nis, kelas: d.kelas, no_hp: d.no_hp, kelas_ajar: d.kelas_ajar.join(',') };
      const r = await UI.jalankan(form.querySelector('button[type=submit]'), () => perbaikan
        ? Api.panggil('perbaikiPendaftaran', Object.assign(kirim, { username: perbaikan.username, sandi: perbaikan.sandi }), { ulang: 2 })
        : Api.panggil('daftarBaru', Object.assign(kirim, { username: d.username, sandi: d.sandi }), { ulang: 2 }), form);
      if (r && r.ok) {
        kosongkan(isi).appendChild(h('div.kosong', h('div.ilus', ikon('check', 'besar')), h('b', perbaikan ? 'Perbaikan terkirim' : 'Pendaftaran terkirim'),
          h('p', 'Admin sekolah akan memeriksa data Anda. Setelah disetujui, masuk dengan username ' + (perbaikan ? perbaikan.username : d.username) + '.'),
          h('button.btn', { type: 'button', onclick: () => Auth.tampil() }, ikon('login'), 'Ke halaman masuk')));
      }
    };
  }
};
