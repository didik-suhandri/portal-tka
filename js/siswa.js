/* siswa.js: beranda siswa & orang tua, peta petualangan, simulasi, nilai, pembahasan, kalender (semua peran). */
'use strict';

function kartuPemain(me, r, profilNama) {
  const ke = r.rankBerikutMin, persen = ke ? Math.min(100, (r.exp - r.rankMin) / (ke - r.rankMin) * 100) : 100;
  return h('section.pemain', { 'aria-label': 'Kartu pemain' },
    h('div.avatar', inisial(profilNama || me.nama)),
    h('div', h('h2', 'Halo, ' + String(profilNama || me.nama).split(' ')[0] + '!'),
      h('div.baris', { style: { gap: '6px' } }, UI.lencana('Kelas ' + (me.kelas || '')), h('span.lencana.rank', ikon('award', 'kecil'), 'Rank ' + r.rank), r.streak ? h('span.lencana.api', ikon('flame', 'kecil'), 'Streak ' + r.streak + ' hari') : null, h('span.lencana', ikon('star', 'kecil'), r.bintang + ' bintang'), UI.lencana('Level ' + r.level))),
    h('div.exp', h('div.baris.antara', h('b', { style: { fontSize: '20px' } }, fmtAngka(r.exp) + ' EXP'), h('small', ke ? r.rankBerikut + ' ' + fmtAngka(ke) : 'Rank tertinggi')),
      h('div', { style: { margin: '8px 0 6px' } }, UI.progres(persen)),
      h('small', ke ? fmtAngka(ke - r.exp) + ' EXP lagi ke ' + r.rankBerikut : 'Hebat! Kamu sudah Juara TKA.')));
}
function grafikTren(tren, judul) {
  if (!tren || !tren.length) return UI.kosong('Belum ada nilai', 'Nilai akan muncul setelah latihan pertama dikirim.');
  return Grafik.garis(tren.map(t => ({ label: fmtTgl(t.t, { pendek: true, tahun: false, jam: false }), n: t.n, judul: t.p })), { judul: judul || 'Perkembangan nilai', warna: 'var(--ungu)' });
}
function grafikElemen(per) {
  return Grafik.batang(['B', 'A', 'G', 'D'].map(k => ({ label: ELEMEN[k], n: per && per[k] !== undefined ? per[k] : null, warna: WARNA_EL[k] })));
}
function tabelRiwayat(riwayat, opsi) {
  opsi = opsi || {};
  if (!riwayat.length) return UI.kosong('Belum ada riwayat', 'Kerjakan latihan untuk mulai mengumpulkan nilai dan EXP.', opsi.siswa ? h('a.btn', { href: '#/peta' }, ikon('map'), 'Buka Peta Petualangan') : null);
  return h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', 'Waktu'), h('th', 'Paket'), h('th', 'Jenis'), h('th.kanan', 'Nilai'), h('th', 'Bintang'), h('th', ''))),
    h('tbody', riwayat.slice().reverse().map(r => h('tr', h('td', fmtTgl(r.waktu, { pendek: true })), h('td', r.paket, r.status === 'Diulang' ? h('span', ' ', UI.lencana('Dibuka ulang', 'Diulang')) : null),
      h('td', UI.lencana(r.jenis === 'simulasi' ? 'Simulasi' : r.jenis === 'tautan' ? 'Tautan' : 'Latihan', r.jenis === 'simulasi' ? 'ungu' : r.jenis === 'tautan' ? 'Menunggu' : 'info')), h('td.kanan.nilai-sel' + (r.nilai < 60 ? '.rendah' : ''), fmtAngka(r.nilai)), h('td', bintangEl(r.bintang)),
      h('td.kanan', r.pembahasan ? h('a.btn.hantu.kecil', { href: '#/pembahasan?id=' + r.id }, 'Pembahasan') : h('span.redup.kecil-t', r.jenis === 'tautan' ? 'Dinilai guru' : 'Setelah jadwal')))))));
}
function kartuKalenderMini(agenda, acaraSemua) {
  return h('div.kartu', kalenderBulan(acaraSemua || agenda, {}));
}

/* ---------------------------------------------------------------- beranda siswa */
HALAMAN.beranda = {
  judul: 'Beranda',
  muat: (p, me) => [[BERANDA_AKSI[me.peran], me.peran === 'ortu' && p.nis ? { nis: p.nis } : {}]],
  kerangka: [160, 140, 220, 260],
  render(el, [d], p) {
    const r = { siswa: berandaSiswaRender, guru: berandaGuruRender, wali: berandaWaliRender, ortu: berandaOrtuRender, admin: berandaAdminRender }[Sesi.me.peran];
    r(el, d, p);
  }
};
function berandaSiswaRender(el, d) {
  const me = Sesi.me, r = d.ringkasan;
  const kiri = h('div.tumpuk'), kanan = h('div.tumpuk');
  kiri.appendChild(kartuPemain(me, r, d.siswa.nama));
  const lokal = Kerjakan.berjalan();
  if (lokal.length) {
    const l = lokal[0];
    kiri.appendChild(h('div.kartu', h('div.label-kecil', 'Lanjutkan ' + (l.jenis === 'simulasi' ? 'simulasi' : 'latihan')), h('div.baris.antara', { style: { marginTop: '6px' } },
      h('div', { style: { flex: 1, minWidth: '200px' } }, h('h3', { style: { margin: '0 0 10px' } }, l.judul), h('div.baris', h('div', { style: { flex: 1 } }, UI.progres(l.dijawab / l.total * 100)), h('span.kecil-t.tebal', l.dijawab + ' / ' + l.total))),
      h('a.btn', { href: '#/kerjakan?id=' + l.id }, ikon('play'), 'Lanjutkan'))));
  } else if (d.lanjut.length) {
    const l = d.lanjut[0];
    kiri.appendChild(h('div.kartu', h('div.label-kecil', 'Latihan berikutnya'), h('div.baris.antara', { style: { marginTop: '6px' } },
      h('div', h('h3', { style: { margin: '0 0 4px' } }, l.judul), h('p.redup.kecil-t', ELEMEN[l.elemen || 'X'] + ' · ' + l.nSoal + ' soal' + (l.tenggat ? ' · tenggat ' + fmtTgl(l.tenggat, { tahun: false }) : ''))),
      h('a.btn', { href: '#/kerjakan?id=' + l.id }, ikon('play'), 'Mulai'))));
  }
  if (d.simulasi) {
    const s = d.simulasi;
    kiri.appendChild(h('div.kartu', h('div.baris.antara', h('div', h('div.label-kecil', 'Simulasi TKA'), h('h3', { style: { margin: '6px 0 4px' } }, s.judul), h('p.redup.kecil-t', s.nSoal + ' soal · ' + s.durasi_menit + ' menit' + (s.buka ? ' · dibuka ' + fmtTgl(s.buka, { tahun: false }) : ''))),
      h('a.btn' + (s.dibuka ? '' : '.garis'), { href: '#/simulasi' }, ikon('timer'), s.dibuka ? 'Lihat simulasi' : 'Jadwal'))));
  }
  kiri.appendChild(h('div.bagian-judul', h('h2', 'Pilih materi'), h('a.kecil-t.tebal', { href: '#/materi' }, 'Pelajari materi dulu')));
  kiri.appendChild(h('div.pulau-kisi', ['B', 'A', 'G', 'D'].map(k => h('a.pulau.el-' + k, { href: '#/peta?el=' + k },
    h('div.ikon-bulat', ikon(IKON_ELEMEN[k])), h('h3', ELEMEN[k]),
    h('div.baris.antara', h('small', r.perElemen[k] !== undefined ? 'Nilai ' + r.perElemen[k] : 'Belum ada nilai'), bintangEl(r.perElemen[k] >= 90 ? 3 : r.perElemen[k] >= 75 ? 2 : r.perElemen[k] >= 60 ? 1 : 0))
    , h('span.btn.kecil', 'Mulai')))));
  if (d.elemenLemah && d.elemenLemah.nilai < 75) kiri.appendChild(UI.pesan('info', 'Materi yang paling perlu kamu latih: ' + d.elemenLemah.nama + ' (nilai ' + d.elemenLemah.nilai + '). Coba satu latihan lagi hari ini.'));
  kiri.appendChild(h('div.kartu', h('div.kepala', h('h2', 'Nilai terakhir'), h('a.kecil-t.tebal', { href: '#/nilai' }, 'Lihat semua nilai')), grafikTren(d.tren)));
  kanan.appendChild(hitungTka(d.tka_mulai, (Sesi.pengaturan || {}).tka_selesai));
  kanan.appendChild(h('div.kartu', kalenderBulan(d.agenda, {})));
  kanan.appendChild(h('div.kartu', h('h2', 'Agenda terdekat'), daftarAgenda(d.agenda, 'Belum ada agenda dekat.')));
  const t = d.tantangan;
  kanan.appendChild(h('div.kartu', h('h2', { style: { marginBottom: '4px' } }, 'Tantangan kelas ' + t.kelas), h('p.redup.kecil-t', 'EXP gabungan kelas minggu ini'), h('div', { style: { margin: '12px 0 8px' } }, UI.progres(t.exp / Math.max(1, t.target) * 100, 'cyan')), h('div.baris.antara.kecil-t', h('b', fmtAngka(t.exp)), h('span.redup', fmtAngka(t.target) + ' EXP'))));
  el.appendChild(h('div.kisi.kisi-utama', kiri, kanan));
}

/* ---------------------------------------------------------------- beranda orang tua */
function pilihAnak(anak, dipilih, ke) {
  if (!anak || anak.length < 2) return document.createDocumentFragment();
  return h('div.pilihan-chip', { style: { marginBottom: '14px' } }, anak.map(a => h('button.chip' + (a.nis === dipilih ? '.aktif' : ''), { type: 'button', onclick: () => Router.ke(ke, { nis: a.nis }) }, a.nama + ' (' + a.kelas + ')')));
}
function berandaOrtuRender(el, d) {
  if (d.kosong) { el.appendChild(h('div.kartu', UI.kosong('Data anak belum terhubung', 'Hubungi admin sekolah agar akun Anda dihubungkan dengan NIS anak.'))); return; }
  const r = d.ringkasan, a = d.dipilih;
  el.appendChild(pilihAnak(d.anak, a.nis, 'beranda'));
  const kiri = h('div.tumpuk'), kanan = h('div.tumpuk');
  kiri.appendChild(h('div.kartu', h('div.baris', h('div.avatar', inisial(a.nama)), h('div', h('h2', { style: { margin: 0 } }, a.nama), h('p.redup', 'Kelas ' + a.kelas + ' · NIS ' + a.nis + (d.punyaAkun ? '' : ' · belum punya akun portal')))),
    h('div.kisi.kisi-4', { style: { marginTop: '18px' } },
      statistik('chart', 'Rata-rata nilai', r.rata === null ? '–' : fmtAngka(r.rata)), statistik('award', 'Rank', r.rank), statistik('star', 'Bintang', r.bintang), statistik('flame', 'Streak', r.streak + ' hari'))));
  kiri.appendChild(h('div.kartu', h('div.kepala', h('h2', 'Perkembangan nilai'), h('a.kecil-t.tebal', { href: '#/nilai?nis=' + a.nis }, 'Riwayat lengkap')), grafikTren(d.tren)));
  kiri.appendChild(h('div.kisi.kisi-2', h('div.kartu', h('h2', 'Nilai per materi'), grafikElemen(r.perElemen)),
    h('div.kartu', h('h2', { style: { marginBottom: '4px' } }, 'Keaktifan 14 hari'), h('p.redup.kecil-t', { style: { marginBottom: '12px' } }, d.keaktifan.filter(k => k.n).length + ' dari 14 hari membuka portal'),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(14, 1fr)', gap: '4px' } }, d.keaktifan.map(k => h('div', { title: fmtTgl(k.t, { hari: true }), style: { height: '36px', borderRadius: '6px', background: k.n ? 'var(--hijau)' : 'var(--permukaan-2)', border: '1px solid var(--garis)' } }))))));
  kiri.appendChild(h('div.kartu', h('h2', 'Hasil terakhir'), tabelRiwayat(d.terakhir.slice().reverse())));
  kanan.appendChild(hitungTka(d.tka_mulai, (Sesi.pengaturan || {}).tka_selesai));
  kanan.appendChild(h('div.kartu', kalenderBulan(d.agenda, {})));
  kanan.appendChild(h('div.kartu', h('h2', 'Agenda terdekat'), daftarAgenda(d.agenda)));
  el.appendChild(h('div.kisi.kisi-utama', kiri, kanan));
}
function statistik(ik, label, nilai, sub) {
  return h('div.statistik', h('div.ikon-bulat', ikon(ik)), h('span.redup.kecil-t', label), h('span.angka-besar', nilai), sub ? h('span.redup.kecil-t', sub) : null);
}

/* ---------------------------------------------------------------- peta petualangan */
HALAMAN.peta = {
  judul: 'Peta Petualangan', peran: ['siswa'],
  muat: () => [['petaSiswa', {}]],
  render(el, [d], p) {
    el.appendChild(h('div.pulau-kisi', { style: { marginBottom: '20px' } }, d.pulau.filter(x => x.kode !== 'X').map(pl => h('a.pulau.el-' + pl.kode, { href: '#/peta?el=' + pl.kode },
      h('div.ikon-bulat', ikon(IKON_ELEMEN[pl.kode])), h('h3', 'Pulau ' + pl.nama),
      h('small', pl.selesai + ' dari ' + pl.paket.length + ' latihan selesai'),
      h('div', { style: { background: 'rgba(255,255,255,.25)', borderRadius: '999px', height: '8px' } }, h('div', { style: { width: (pl.paket.length ? pl.selesai / pl.paket.length * 100 : 0) + '%', height: '100%', background: '#fff', borderRadius: '999px' } })),
      h('div.baris', ikon('star', 'kecil'), h('small', pl.bintang + ' / ' + pl.bintangMaks + ' bintang'))))));
    const urut = p.el ? d.pulau.filter(x => x.kode === p.el).concat(d.pulau.filter(x => x.kode !== p.el)) : d.pulau;
    let ada = false;
    urut.forEach(pl => {
      if (!pl.paket.length) return;
      ada = true;
      el.appendChild(h('div.kartu', { style: { marginBottom: '16px' }, id: 'pulau-' + pl.kode }, h('div.kepala', h('h2', 'Pulau ' + pl.nama), UI.lencana(pl.selesai + '/' + pl.paket.length + ' selesai', pl.selesai === pl.paket.length ? 'Selesai' : '')),
        h('div.daftar-paket', pl.paket.map(pk => h('div.item-paket', h('div.tanda.el-' + pl.kode, { style: { color: '#fff' } }, ikon(pk.nilai !== null ? 'check' : IKON_ELEMEN[pl.kode])),
          h('div.tengah', h('b', pk.judul), h('span.redup.kecil-t', pk.nSoal + ' soal' + (pk.durasi_menit ? ' · ' + pk.durasi_menit + ' menit' : '') + (pk.tenggat ? ' · tenggat ' + fmtTgl(pk.tenggat, { tahun: false }) : '') + (pk.percobaan ? ' · ' + pk.percobaan + 'x dikerjakan' : ''))),
          pk.nilai !== null ? h('div.baris', { style: { gap: '6px' } }, h('b', fmtAngka(pk.nilai)), bintangEl(pk.bintang)) : (pk.lewat ? UI.lencana('Lewat tenggat', 'Menunggu') : null),
          pk.idHasil ? h('a.btn.hantu.kecil', { href: '#/pembahasan?id=' + pk.idHasil }, 'Pembahasan') : null,
          h('a.btn.kecil', { href: '#/kerjakan?id=' + pk.id }, ikon('play', 'kecil'), pk.nilai !== null ? 'Ulangi' : 'Mulai'))))));
    });
    if (!ada) el.appendChild(h('div.kartu', UI.kosong('Belum ada latihan', 'Guru belum menerbitkan latihan untuk kelasmu. Cek lagi nanti, ya.')));
    if (p.el) setTimeout(() => { const t = document.getElementById('pulau-' + p.el); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
  }
};

/* ---------------------------------------------------------------- simulasi */
HALAMAN.simulasi = {
  judul: 'Simulasi TKA', peran: ['siswa'],
  muat: () => [['daftarSimulasi', {}]],
  render(el, [d]) {
    const kiri = h('div.tumpuk'), kanan = h('div.tumpuk');
    if (!d.simulasi.length) kiri.appendChild(h('div.kartu', UI.kosong('Belum ada jadwal simulasi', 'Jadwal simulasi TKA dari guru akan muncul di sini.')));
    const lokal = Kerjakan.berjalan();
    d.simulasi.forEach(s => {
      const sedang = lokal.find(l => l.id === s.id);
      const status = { dibuka: ['Dibuka', 'Terbit'], akan: ['Akan datang', 'info'], selesai: ['Selesai', 'Selesai'], terlewat: ['Terlewat', 'Ditolak'] }[s.status];
      kiri.appendChild(h('div.kartu', h('div.baris.antara', h('div', { style: { flex: 1, minWidth: '220px' } }, h('div.baris', { style: { gap: '8px', marginBottom: '6px' } }, UI.lencana(status[0], status[1]), sedang ? UI.lencana('Sedang dikerjakan', 'Menunggu') : null), h('h3', { style: { margin: '0 0 4px' } }, s.judul),
        h('p.redup.kecil-t', s.nSoal + ' soal · ' + s.durasi_menit + ' menit' + (s.buka ? ' · dibuka ' + fmtTgl(s.buka, { hari: true }) : '') + (s.tenggat ? ' · ditutup ' + fmtTgl(s.tenggat, { hari: true }) : ''))),
        s.status === 'selesai' ? h('div.baris', h('div', { style: { textAlign: 'right' } }, h('div.angka-besar', fmtAngka(s.nilai)), bintangEl(s.bintang)), s.pembahasanDibuka ? h('a.btn.hantu', { href: '#/pembahasan?id=' + s.idHasil }, 'Pembahasan') : h('span.redup.kecil-t', 'Pembahasan dibuka setelah jadwal selesai'))
          : s.status === 'dibuka' ? h('button.btn', { type: 'button', onclick: async () => { if (sedang || await UI.konfirmasi('Mulai simulasi?', 'Simulasi berisi ' + s.nSoal + ' soal dengan waktu ' + s.durasi_menit + ' menit. Waktu terus berjalan walaupun halaman ditutup, dan simulasi hanya dapat dikerjakan sekali.', 'Mulai sekarang')) location.hash = '#/kerjakan?id=' + s.id; } }, ikon('play'), sedang ? 'Lanjutkan' : 'Mulai simulasi') : null)));
    });
    kanan.appendChild(hitungTka(d.tka_mulai, (Sesi.pengaturan || {}).tka_selesai));
    kanan.appendChild(h('div.kartu', h('h2', 'Tips simulasi'), h('ul', { style: { margin: 0, paddingLeft: '18px', lineHeight: 1.8 } },
      h('li', 'Jawaban tersimpan otomatis di perangkat ini.'), h('li', 'Tandai ragu-ragu untuk soal yang ingin dicek lagi.'), h('li', 'Saat waktu habis, jawaban dikirim otomatis.'), h('li', 'Jika internet putus, kirim ulang terjadi otomatis saat tersambung.'))));
    if (d.riwayat.length) kiri.appendChild(h('div.kartu', h('h2', 'Riwayat simulasi'), h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', 'Waktu'), h('th', 'Simulasi'), h('th.kanan', 'Nilai'), h('th', 'Status'))),
      h('tbody', d.riwayat.map(r => h('tr', h('td', fmtTgl(r.waktu, { pendek: true })), h('td', r.judul), h('td.kanan.nilai-sel', fmtAngka(r.nilai)), h('td', UI.lencana(r.status === 'Diulang' ? 'Dibuka ulang' : r.status, r.status)))))))));
    el.appendChild(h('div.kisi.kisi-utama', kiri, kanan));
  }
};

/* ---------------------------------------------------------------- nilai siswa / anak */
HALAMAN.nilai = {
  judul: (me) => me.peran === 'ortu' ? 'Nilai Anak' : 'Nilai Saya', peran: ['siswa', 'ortu'],
  muat: (p) => [['nilaiSiswa', p.nis ? { nis: p.nis } : {}]],
  render(el, [d], p) {
    if (d.kosong) { el.appendChild(h('div.kartu', UI.kosong('Data anak belum terhubung', 'Hubungi admin sekolah.'))); return; }
    const r = d.ringkasan;
    if (Sesi.me.peran === 'ortu') el.appendChild(pilihAnak(d.anak, d.siswa.nis, 'nilai'));
    const sah = d.riwayat.filter(x => x.status !== 'Diulang');
    el.appendChild(h('div.kisi.kisi-4', { style: { marginBottom: '20px' } },
      h('div.kartu', statistik('chart', 'Rata-rata nilai', r.rata === null ? '–' : fmtAngka(r.rata), 'dari nilai terbaik tiap paket')),
      h('div.kartu', statistik('clipboard', 'Paket dikerjakan', new Set(sah.map(x => x.id_paket)).size, sah.length + ' kali kiriman')),
      h('div.kartu', statistik('star', 'Bintang', r.bintang)),
      h('div.kartu', statistik('award', 'EXP', fmtAngka(r.exp), 'Level ' + r.level + ' · ' + r.rank))));
    el.appendChild(h('div.kisi.kisi-2', { style: { marginBottom: '20px' } },
      h('div.kartu', h('h2', 'Perkembangan nilai'), grafikTren(sah.slice(-12).map(x => ({ t: x.waktu, n: x.nilai, p: x.paket })))),
      h('div.kartu', h('h2', 'Nilai per materi'), grafikElemen(r.perElemen))));
    el.appendChild(h('div.kartu', h('div.kepala', h('h2', 'Riwayat'), d.riwayat.length ? h('button.btn.hantu.kecil', { type: 'button', onclick: () => UI.unduhCSV('nilai-' + d.siswa.nis, [['Waktu', 'Paket', 'Jenis', 'Nilai', 'Bintang', 'Status']].concat(d.riwayat.map(x => [x.waktu, x.paket, x.jenis, x.nilai, x.bintang, x.status]))) }, ikon('download', 'kecil'), 'Unduh') : null),
      tabelRiwayat(d.riwayat, { siswa: Sesi.me.peran === 'siswa' })));
  }
};

/* ---------------------------------------------------------------- pembahasan */
function teksJawaban(s, v) {
  if (v === null || v === undefined || v === '') return 'Tidak dijawab';
  if (s.bentuk === 'kat') return String(v).split(',').map((k, i) => (i + 1) + '. ' + ((s.opsi.kategori || [])[k - 1] || '?')).join('; ');
  return String(v);
}
function daftarPembahasan(soal) {
  return h('div.tumpuk', soal.map(s => {
    if (s.hilang) return h('div.pembahasan-item', 'Soal nomor ' + s.no + ' sudah tidak tersedia.');
    const jaw = s.jawaban === null || s.jawaban === undefined ? '' : String(s.jawaban);
    let opsiEl;
    if (s.bentuk === 'kat') {
      const kunci = String(s.kunci).split(','), pilih = jaw.split(',');
      opsiEl = h('div.tabel-wadah', { style: { margin: '10px 0' } }, h('table.tabel', h('thead', h('tr', h('th', 'Pernyataan'), h('th', 'Jawabanmu'), h('th', 'Kunci'))),
        h('tbody', s.opsi.pernyataan.map((p, i) => h('tr', h('td', rumus(p)), h('td', { style: { color: pilih[i] === kunci[i] ? '#166534' : 'var(--bahaya)', fontWeight: 600 } }, s.opsi.kategori[pilih[i] - 1] || '–'), h('td', s.opsi.kategori[kunci[i] - 1]))))));
    } else {
      const kunci = String(s.kunci).split(','), pilih = jaw.split(',');
      opsiEl = h('div.opsi-kecil', s.opsi.map((o, i) => { const hrf = 'ABCDE'[i], k = kunci.indexOf(hrf) >= 0, p = pilih.indexOf(hrf) >= 0; return h('div' + (k ? '.kunci' : (p ? '.pilih-salah' : '')), h('b', hrf + '.'), h('span', rumus(o)), p ? h('span', { style: { marginLeft: 'auto' } }, k ? ikon('check', 'kecil') : ikon('x', 'kecil')) : null); }));
    }
    return h('div.pembahasan-item.' + (s.benar ? 'benar' : 'salah'),
      h('div.baris.antara', h('b', 'Soal ' + s.no), h('div.baris', { style: { gap: '6px' } }, UI.lencana(ELEMEN[s.elemen] || ''), UI.lencana(s.benar ? 'Benar' : 'Belum tepat', s.benar ? 'Selesai' : 'Ditolak'))),
      s.stimulus ? h('div.stimulus', { style: { marginTop: '10px' } }, rumus(s.stimulus.teks), Gambar.el(s.stimulus.gambar_id)) : null,
      h('div.soal-teks', { style: { fontSize: '15px', margin: '8px 0' } }, rumus(s.pertanyaan)), Gambar.el(s.gambar_id),
      opsiEl,
      s.bentuk !== 'kat' ? h('p.kecil-t', h('span.redup', 'Jawabanmu: '), h('b', teksJawaban(s, s.jawaban)), h('span.redup', ' · Kunci: '), h('b', s.kunci)) : null,
      s.pembahasan ? h('div.bahas', { style: { marginTop: '10px' } }, h('b', 'Pembahasan: '), uraian(s.pembahasan)) : null);
  }));
}
HALAMAN.pembahasan = {
  judul: 'Pembahasan',
  muat: (p) => [['ambilPembahasan', { id: p.id }]],
  render(el, [d]) {
    const benar = d.soal.filter(s => s.benar).length;
    el.appendChild(h('div.kartu', { style: { marginBottom: '16px' } }, h('div.baris.antara',
      h('div', h('div.label-kecil', d.paket.jenis === 'simulasi' ? 'Simulasi' : 'Latihan'), h('h2', { style: { margin: '6px 0 4px' } }, d.paket.judul), h('p.redup.kecil-t', (d.siswa.nama ? d.siswa.nama + ' · ' : '') + fmtTgl(d.waktu, { hari: true }) + ' · percobaan ke-' + d.percobaan)),
      h('div', { style: { textAlign: 'right' } }, h('div.angka-besar', fmtAngka(d.nilai)), bintangEl(d.bintang), h('div.redup.kecil-t', benar + ' dari ' + d.soal.length + ' benar')))));
    el.appendChild(daftarPembahasan(d.soal));
    el.appendChild(h('div.baris', { style: { marginTop: '16px' } }, h('button.btn.hantu', { type: 'button', onclick: () => history.back() }, ikon('chev-l'), 'Kembali'), Sesi.me.peran === 'siswa' && d.paket.jenis !== 'simulasi' ? h('a.btn', { href: '#/kerjakan?id=' + d.paket.id }, ikon('refresh'), 'Ulangi latihan') : null));
  }
};

/* ---------------------------------------------------------------- kalender (semua peran) */
HALAMAN.kalender = {
  judul: (me) => me.peran === 'admin' ? 'Jadwal TKA dan Agenda' : 'Kalender',
  muat: () => [['kalender', {}]],
  render(el, [d]) {
    const hariIni = d.hariIni || hariIniStr();
    const daftarHari = h('div');
    const tampilHari = (tgl) => {
      kosongkan(daftarHari);
      const ac = acaraPadaTgl(d.acara, tgl);
      daftarHari.appendChild(h('h3', fmtTgl(tgl, { hari: true })));
      daftarHari.appendChild(ac.length ? h('div', ac.map(a => itemAgenda(a))) : h('p.redup.kecil-t', 'Tidak ada agenda pada tanggal ini.'));
    };
    const itemAgenda = (a) => h('div.agenda-item', h('span.pita.' + (WARNA_JENIS[a.jenis] || 'j-sekolah')), h('div', { style: { flex: 1 } }, h('b', a.judul),
      h('small', (LABEL_JENIS[a.jenis] || a.jenis) + ' · ' + fmtTgl(a.mulai, { tahun: false }) + (a.selesai && String(a.selesai).slice(0, 10) !== String(a.mulai).slice(0, 10) ? ' sampai ' + fmtTgl(a.selesai, { tahun: false }) : '') + (a.kelas && a.kelas !== 'SEMUA' ? ' · ' + a.kelas : '') + (a.keterangan ? ' · ' + a.keterangan : ''))),
      a.bolehUbah ? h('div.baris', { style: { gap: '4px' } }, h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Ubah agenda', onclick: () => formAgenda(d, a) }, ikon('edit', 'kecil')),
        h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Hapus agenda', onclick: async () => { if (await UI.konfirmasi('Hapus agenda?', '"' + a.judul + '" akan dihapus dari kalender.', 'Hapus', true)) { const r = await UI.jalankan(null, () => Api.tulis('hapusAgenda', { id: a.id }, [['kalender', {}]])); if (r.ok) Router.segarkan(); } } }, ikon('trash', 'kecil'))) : null);
    const kiri = h('div.tumpuk', h('div.kartu', kalenderBulan(d.acara, { pilih: hariIni, onPilih: (t) => tampilHari(t) })), h('div.kartu', daftarHari));
    tampilHari(hariIni);
    const mendatang = d.acara.filter(a => String(a.selesai || a.mulai).slice(0, 10) >= hariIni);
    const kanan = h('div.tumpuk', hitungTka(d.tka_mulai, d.tka_selesai),
      h('div.kartu', h('div.kepala', h('h2', 'Agenda mendatang'), d.bolehTambah ? h('button.btn.kecil', { type: 'button', onclick: () => formAgenda(d, null) }, ikon('plus', 'kecil'), 'Tambah') : null),
        mendatang.length ? h('div', mendatang.slice(0, 30).map(itemAgenda)) : h('p.redup.kecil-t', 'Belum ada agenda mendatang.')));
    el.appendChild(h('div.kisi.kisi-utama', kiri, kanan));
  }
};
async function formAgenda(d, a) {
  a = a || {};
  const jenis = Object.keys(d.jenis).filter(k => d.bolehSemua || k !== 'tka');
  const form = h('form', { novalidate: true },
    UI.medan({ nama: 'judul', label: 'Judul agenda', nilai: a.judul }),
    h('div.baris-form', UI.medan({ nama: 'jenis', label: 'Jenis', tipe: 'select', nilai: a.jenis || (d.bolehSemua ? 'sekolah' : 'kelas'), pilihan: jenis.map(k => [k, d.jenis[k]]) }),
      UI.medan({ nama: 'mulai', label: 'Tanggal mulai', tipe: 'date', nilai: String(a.mulai || '').slice(0, 10) }), UI.medan({ nama: 'selesai', label: 'Tanggal selesai', tipe: 'date', nilai: String(a.selesai || '').slice(0, 10), bantu: 'Kosongkan bila satu hari.' })),
    h('div.medan', { 'data-medan': 'kelas' }, h('span.label', 'Untuk kelas'), h('div.pilihan-chip', (d.bolehSemua ? ['SEMUA'] : []).concat(d.kelas).map(k => h('label.chip', h('input', { type: 'checkbox', name: 'kelas', value: k, checked: String(a.kelas || (d.bolehSemua ? 'SEMUA' : '')).split(',').indexOf(k) >= 0 }), k === 'SEMUA' ? 'Semua kelas' : k)))),
    UI.medan({ nama: 'keterangan', label: 'Keterangan (opsional)', tipe: 'textarea', baris: 2, nilai: a.keterangan }));
  await UI.modal(a.id ? 'Ubah agenda' : 'Tambah agenda', form, [{ teks: 'Batal', kelas: 'hantu' }, { teks: 'Simpan', ikon: 'check', aksi: async () => {
    const f = UI.dataForm(form);
    f.kelas = [].concat(f.kelas || []);
    if (f.kelas.indexOf('SEMUA') >= 0) f.kelas = ['SEMUA'];
    const r = await UI.jalankan(null, () => Api.tulis('simpanAgenda', Object.assign({ id: a.id }, f), [['kalender', {}]]), form);
    if (!r.ok) return false;
    Router.segarkan();
  } }]);
}
