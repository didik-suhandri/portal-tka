/* admin.js: beranda admin, persetujuan akun, kelola akun (tambah, massal, reset, nonaktif, cetak kartu), pengaturan. */
'use strict';

function berandaAdminRender(el, d) {
  const totalAktif = Object.keys(d.aktif).reduce((a, k) => a + d.aktif[k], 0);
  el.appendChild(h('div.kisi.kisi-4', { style: { marginBottom: '20px' } },
    h('a.kartu.bisa', { href: '#/persetujuan', style: { textDecoration: 'none', color: 'inherit' } }, statistik('user-check', 'Pendaftar menunggu', d.menunggu, d.menunggu ? 'perlu diperiksa' : 'semua sudah diproses')),
    h('div.kartu', statistik('users', 'Akun aktif', totalAktif, ['siswa', 'ortu', 'guru', 'wali', 'admin'].map(p => PERAN[p].split(' ')[0] + ' ' + d.aktif[p]).join(' · '))),
    h('div.kartu', statistik('grad', 'Siswa tanpa akun', d.tanpaAkun, 'dari ' + d.totalSiswa + ' siswa')),
    h('div.kartu', statistik('chart', 'Siswa mengakses', d.aksesMingguIni, 'minggu ini'))));
  if (d.antrean) el.appendChild(h('div', { style: { marginBottom: '16px' } }, UI.pesan('info', d.antrean + ' kiriman jawaban sedang dicatat. Ini normal saat banyak siswa mengirim bersamaan.')));
  const kiri = h('div.tumpuk'), kanan = h('div.tumpuk');
  const peranGaris = [['siswa', 'var(--ungu)'], ['ortu', 'var(--hijau)'], ['guru', 'var(--primer)'], ['wali', 'var(--oranye)']];
  const maks = Math.max(5, ...d.aksesHarian.map(a => Math.max(...peranGaris.map(p => a[p[0]] || 0))));
  const g = h('div');
  peranGaris.forEach((p, i) => { if (i === 0) g.appendChild(Grafik.garis(d.aksesHarian.map(a => ({ label: fmtTgl(a.t, { pendek: true, tahun: false, jam: false }), n: a[p[0]] })), { max: maks, langkah: Math.ceil(maks / 5), label: false, warna: p[1], judul: 'Akses harian siswa' })); });
  kiri.appendChild(h('div.kartu', h('h2', { style: { marginBottom: '2px' } }, 'Akses harian siswa'), h('p.redup.kecil-t', { style: { marginBottom: '8px' } }, '14 hari terakhir'), g,
    h('div.tabel-wadah', { style: { marginTop: '12px' } }, h('table.tabel', h('thead', h('tr', h('th', 'Peran'), d.aksesHarian.slice(-7).map(a => h('th.kanan', fmtTgl(a.t, { pendek: true, tahun: false, jam: false }))))),
      h('tbody', peranGaris.map(p => h('tr', h('td', PERAN[p[0]]), d.aksesHarian.slice(-7).map(a => h('td.kanan', a[p[0]] || 0)))))))));
  kiri.appendChild(h('div.kartu', h('h2', 'Rata-rata nilai per kelas'), Grafik.batang(d.perKelas.map(k => ({ label: 'Kelas ' + k.k + ' (' + k.siswa + ')', n: k.n })))));
  kanan.appendChild(hitungTka(d.tka_mulai, (Sesi.pengaturan || {}).tka_selesai));
  kanan.appendChild(h('div.kartu', h('div.kepala', h('h2', 'Pendaftar terbaru'), h('a.kecil-t.tebal', { href: '#/persetujuan' }, 'Periksa semua')),
    d.pendaftarBaru.length ? h('div', d.pendaftarBaru.map(u => h('div.agenda-item', h('span.pita', { style: { background: 'var(--kuning)' } }), h('div', h('b', u.nama), h('small', u.peranLabel + (u.kelas ? ' · ' + u.kelas : '') + ' · ' + fmtTgl(u.waktu, { pendek: true })))))) : h('p.redup.kecil-t', 'Tidak ada pendaftar yang menunggu.')));
  kanan.appendChild(h('div.kartu', h('h2', 'Formulir Daftar Akun'), h('p', { style: { marginBottom: '10px' } }, d.daftarDibuka ? 'Sedang dibuka. Siswa, orang tua, dan guru dapat mendaftar sendiri.' : 'Sedang ditutup.'), h('a.btn.hantu.kecil', { href: '#/pengaturan' }, ikon('settings', 'kecil'), 'Ubah di Pengaturan')));
  kanan.appendChild(h('div.kartu', h('h2', 'Agenda terdekat'), daftarAgenda(d.agenda)));
  kanan.appendChild(h('p.redup.kecil-t', 'Versi portal ' + d.versi));
  el.appendChild(h('div.kisi.kisi-utama', kiri, kanan));
}

/* ---------------------------------------------------------------- persetujuan akun */
HALAMAN.persetujuan = {
  judul: 'Persetujuan Akun', peran: ['admin'],
  muat: () => [['daftarPendaftar', {}]],
  render(el, [d]) {
    const menunggu = d.daftar.filter(x => x.status === 'Menunggu'), ditolak = d.daftar.filter(x => x.status === 'Ditolak');
    const pilih = new Set();
    const aksiMassal = h('div.baris', { style: { gap: '6px' } });
    const perbaruiMassal = () => { kosongkan(aksiMassal); if (!pilih.size) return; aksiMassal.appendChild(h('span.kecil-t.tebal', pilih.size + ' dipilih')); aksiMassal.appendChild(h('button.btn.kecil', { type: 'button', onclick: () => proses([...pilih], 'setujui') }, ikon('check', 'kecil'), 'Setujui')); aksiMassal.appendChild(h('button.btn.bahaya.kecil', { type: 'button', onclick: () => proses([...pilih], 'tolak') }, ikon('x', 'kecil'), 'Tolak')); };
    const proses = async (ids, keputusan) => {
      let alasan = '';
      if (keputusan === 'tolak') {
        const f = h('form', UI.medan({ nama: 'alasan', label: 'Alasan penolakan', tipe: 'textarea', baris: 3, placeholder: 'mis. NIS tidak cocok dengan data sekolah', bantu: 'Alasan ditampilkan kepada pendaftar saat mencoba masuk.' }));
        const ok = await UI.modal('Tolak ' + ids.length + ' pendaftar?', f, [{ teks: 'Batal', kelas: 'hantu', nilai: false }, { teks: 'Tolak', kelas: 'bahaya', aksi: () => { alasan = f.querySelector('textarea').value.trim(); if (!alasan) { UI.galatForm(f, { alasan: 'Alasan wajib diisi.' }); return false; } return true; } }]);
        if (!ok) return;
      } else if (!(await UI.konfirmasi('Setujui ' + ids.length + ' pendaftar?', 'Akun langsung aktif dan terhubung ke data siswa, kelas, atau anak sesuai pendaftarannya.', 'Setujui'))) return;
      const r = await UI.jalankan(null, () => Api.tulis('prosesPendaftar', { ids, keputusan, alasan }, [['daftarPendaftar', {}], ['cekSesi', {}]]));
      if (r.ok) {
        if (r.data.gagal.length) UI.modal('Sebagian gagal', h('ul', r.data.gagal.map(g => h('li', (g.nama || g.id) + ': ' + g.pesan))));
        const s = (r.sesudah || [])[1]; if (s && s.ok) App.terapkanSesi(s.data);
        Router.segarkan();
      }
    };
    const tabel = (rows, bisaPilih) => h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', bisaPilih ? h('th', h('input', { type: 'checkbox', 'aria-label': 'Pilih semua', onchange: (e) => { $$('input[data-id]', el).forEach(c => { c.checked = e.target.checked; c.checked ? pilih.add(c.dataset.id) : pilih.delete(c.dataset.id); }); perbaruiMassal(); } })) : null,
      h('th', 'Pendaftar'), h('th', 'Peran'), h('th', 'NIS / Kelas'), h('th', 'Nomor HP'), h('th', 'Cek data'), h('th', 'Waktu'), h('th', ''))),
      h('tbody', rows.map(u => h('tr', bisaPilih ? h('td', h('input', { type: 'checkbox', 'data-id': u.id, 'aria-label': 'Pilih ' + u.nama, onchange: (e) => { e.target.checked ? pilih.add(u.id) : pilih.delete(u.id); perbaruiMassal(); } })) : null,
        h('td', h('b', u.nama), h('div.redup.kecil-t', u.username)), h('td', u.peranLabel), h('td', [u.nis, u.kelas].filter(Boolean).join(' · ') || '–'), h('td', u.no_hp || '–'),
        h('td', u.status === 'Ditolak' ? h('span.kecil-t', 'Alasan: ' + (u.alasan || '-')) : h('span.kecil-t', { style: { color: u.cocok ? '#166534' : '#854D0E', fontWeight: 600 } }, u.cocok ? ikon('check', 'kecil') : ikon('alert', 'kecil'), ' ', u.catatan)),
        h('td.kecil-t', fmtTgl(u.waktu, { pendek: true })),
        h('td.kanan', u.status === 'Menunggu' ? h('div.baris', { style: { gap: '4px', flexWrap: 'nowrap' } }, h('button.btn.kecil', { type: 'button', onclick: () => proses([u.id], 'setujui') }, 'Setujui'), h('button.btn.hantu.kecil', { type: 'button', onclick: () => proses([u.id], 'tolak') }, 'Tolak')) : UI.lencana('Ditolak', 'Ditolak')))))));
    el.appendChild(h('div.kartu', { style: { marginBottom: '20px' } }, h('div.kepala', h('h2', 'Menunggu persetujuan (' + menunggu.length + ')'), aksiMassal),
      menunggu.length ? tabel(menunggu, true) : UI.kosong('Tidak ada pendaftar menunggu', 'Pendaftar baru dari formulir Daftar Akun akan muncul di sini.')));
    if (ditolak.length) el.appendChild(h('div.kartu', h('h2', 'Ditolak (' + ditolak.length + ')'), h('p.redup.kecil-t', { style: { marginBottom: '10px' } }, 'Pendaftar dapat memperbaiki data lalu mengirim ulang dari halaman masuk.'), tabel(ditolak, false)));
  }
};

/* ---------------------------------------------------------------- akun */
HALAMAN.akun = {
  judul: 'Akun', peran: ['admin'],
  muat: () => [['daftarAkun', {}]],
  render(el, [d]) {
    const f = { cari: '', peran: '', status: '' };
    const pilih = new Set();
    const badan = h('tbody'), info = h('span.redup.kecil-t');
    const tampak = () => { const q = f.cari.toLowerCase(); return d.daftar.filter(a => (!f.peran || a.peran === f.peran) && (!f.status || a.status === f.status) && (!q || (a.nama + ' ' + a.username + ' ' + a.nis + ' ' + a.kelas).toLowerCase().indexOf(q) >= 0)); };
    const isi = () => {
      kosongkan(badan);
      const rows = tampak();
      info.textContent = rows.length + ' akun';
      rows.slice(0, 400).forEach(a => {
        const sandi = h('code', a.sandi_awal ? '••••••••' : '');
        badan.appendChild(h('tr', h('td', h('input', { type: 'checkbox', 'aria-label': 'Pilih ' + a.nama, checked: pilih.has(a.id), onchange: (e) => { e.target.checked ? pilih.add(a.id) : pilih.delete(a.id); } })),
          h('td', h('b', a.nama), a.no_hp ? h('div.redup.kecil-t', a.no_hp) : null), h('td', a.peranLabel), h('td', [a.kelas, a.nis].filter(Boolean).join(' · ') || '–'), h('td', h('code', a.username)),
          h('td', a.sandi_awal ? h('span.baris', { style: { gap: '4px', flexWrap: 'nowrap' } }, sandi, h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Lihat sandi awal', style: { width: '30px', minHeight: '30px' }, onclick: () => { sandi.textContent = sandi.textContent === a.sandi_awal ? '••••••••' : a.sandi_awal; } }, ikon('eye', 'kecil'))) : h('span.redup.kecil-t', a.status_sandi || '–')),
          h('td', UI.lencana(a.status, a.status)), h('td.kecil-t', a.terakhir_masuk ? fmtTgl(a.terakhir_masuk, { pendek: true }) : h('span.redup', 'Belum')),
          h('td.kanan', a.id ? h('div.baris', { style: { gap: '4px', flexWrap: 'nowrap', justifyContent: 'flex-end' } },
            h('button.btn.ikon-saja.kecil', { type: 'button', title: 'Ubah', 'aria-label': 'Ubah ' + a.nama, onclick: () => formAkun(d, a) }, ikon('edit', 'kecil')),
            h('button.btn.ikon-saja.kecil', { type: 'button', title: 'Reset sandi', 'aria-label': 'Reset sandi ' + a.nama, onclick: () => resetSandi(a) }, ikon('key', 'kecil')),
            a.status === 'Aktif' || a.status === 'Nonaktif' ? h('button.btn.ikon-saja.kecil', { type: 'button', title: a.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan', 'aria-label': (a.status === 'Aktif' ? 'Nonaktifkan ' : 'Aktifkan ') + a.nama, onclick: () => ubahStatus(a) }, ikon(a.status === 'Aktif' ? 'lock' : 'check', 'kecil')) : null) : UI.lencana('Belum diproses', 'Draf'))));
      });
    };
    const pilihSel = (nama, opsi) => h('select.input', { style: { maxWidth: '180px' }, onchange: (e) => { f[nama] = e.target.value; isi(); } }, opsi.map(o => h('option', { value: o[0] }, o[1])));
    el.appendChild(h('div.alat', h('input.input', { type: 'search', placeholder: 'Cari nama, username, NIS', oninput: (e) => { f.cari = e.target.value; isi(); } }),
      pilihSel('peran', [['', 'Semua peran']].concat(Object.keys(PERAN).map(k => [k, PERAN[k]]))), pilihSel('status', [['', 'Semua status'], ['Aktif', 'Aktif'], ['Menunggu', 'Menunggu'], ['Ditolak', 'Ditolak'], ['Nonaktif', 'Nonaktif']]), info,
      h('div.kanan', h('button.btn.hantu', { type: 'button', onclick: () => cetakKartu(d.daftar.filter(a => pilih.size ? pilih.has(a.id) : tampak().indexOf(a) >= 0)) }, ikon('printer'), 'Cetak kartu'),
        h('button.btn.hantu', { type: 'button', onclick: () => akunMassal() }, ikon('upload'), 'Buat akun massal'), h('button.btn', { type: 'button', onclick: () => formAkun(d, null) }, ikon('user-plus'), 'Tambah akun'))));
    el.appendChild(h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', ''), h('th', 'Nama'), h('th', 'Peran'), h('th', 'Kelas / NIS'), h('th', 'Username'), h('th', 'Sandi awal'), h('th', 'Status'), h('th', 'Terakhir masuk'), h('th', ''))), badan)));
    el.appendChild(h('p.redup.kecil-t', { style: { marginTop: '10px' } }, 'Sandi awal hanya tersimpan sampai pengguna menggantinya. Cetak kartu akun lalu bagikan secara langsung.'));
    isi();
  }
};
function medanPeran(form, d, a) {
  const wadah = h('div');
  const gambar = () => {
    const peran = a.peran || form.querySelector('[name=peran]').value;
    kosongkan(wadah);
    if (peran === 'siswa' || peran === 'wali') wadah.appendChild(UI.medan({ nama: 'kelas', label: peran === 'wali' ? 'Kelas yang diwalikan' : 'Kelas', tipe: 'select', nilai: a.kelas, pilihan: [['', 'Pilih kelas']].concat(d.kelas.map(k => [k, k])) }));
    if (peran === 'guru') { const lama = String(a.kelas || '').split(','); wadah.appendChild(h('div.medan', { 'data-medan': 'kelas' }, h('span.label', 'Kelas yang diajar'), h('div.pilihan-chip', d.kelas.map(k => h('label.chip', h('input', { type: 'checkbox', name: 'kelas', value: k, checked: lama.indexOf(k) >= 0 }), k))))); }
    if (peran === 'siswa' && !a.id) wadah.appendChild(UI.medan({ nama: 'nis_terkait', label: 'NIS', nilai: a.nis, atribut: { inputmode: 'numeric' } }));
    if (peran === 'ortu') wadah.appendChild(UI.medan({ nama: 'nis_terkait', label: 'NIS anak', nilai: a.nis, bantu: 'Lebih dari satu anak: pisahkan dengan koma.' }));
    if (peran !== 'siswa') wadah.appendChild(UI.medan({ nama: 'no_hp', label: 'Nomor HP', nilai: a.no_hp }));
  };
  return { wadah, gambar };
}
async function formAkun(d, a) {
  a = a || {};
  const form = h('form', { novalidate: true });
  if (!a.id) form.appendChild(UI.medan({ nama: 'peran', label: 'Peran', tipe: 'select', nilai: 'siswa', pilihan: Object.keys(PERAN).map(k => [k, PERAN[k]]) }));
  form.appendChild(UI.medan({ nama: 'nama', label: 'Nama lengkap', nilai: a.nama }));
  const m = medanPeran(form, d, a);
  form.appendChild(m.wadah);
  if (!a.id) form.appendChild(UI.medan({ nama: 'username', label: 'Username (opsional)', bantu: 'Kosongkan agar dibuat otomatis dari nama.', atribut: { autocapitalize: 'none' } }));
  m.gambar();
  if (!a.id) form.querySelector('[name=peran]').onchange = m.gambar;
  await UI.modal(a.id ? 'Ubah akun ' + a.username : 'Tambah akun', form, [{ teks: 'Batal', kelas: 'hantu' }, { teks: 'Simpan', ikon: 'check', aksi: async () => {
    const f = UI.dataForm(form);
    const data = Object.assign({ id: a.id || '' }, f, { kelas: [].concat(f.kelas || []).join(',') });
    const r = await UI.jalankan(null, () => Api.tulis('simpanAkun', data, [['daftarAkun', {}]]), form);
    if (!r.ok) return false;
    Router.segarkan();
    if (!a.id && r.data.sandi_awal) tampilKartuBaru([{ nama: f.nama, peranLabel: PERAN[f.peran], username: r.data.username, sandi_awal: r.data.sandi_awal, kelas: data.kelas, nis: f.nis_terkait }]);
  } }]);
}
function kartuAkunEl(a) {
  return h('div.kartu-akun', h('div.baris', { style: { gap: '8px', marginBottom: '6px' } }, h('img', { src: 'img/logo.png', alt: '', style: { width: '28px' } }), h('b', 'Portal Belajar TKA · SMPN 1 Purworejo')),
    h('div', h('b', a.nama), ' · ' + (a.peranLabel || PERAN[a.peran] || '') + (a.kelas ? ' · ' + a.kelas : '')),
    h('div', 'Username: ', h('code', a.username)), h('div', 'Sandi awal: ', h('code', a.sandi_awal || '(sudah diganti)')),
    h('div.redup', { style: { fontSize: '11px', marginTop: '4px' } }, 'Alamat: ' + location.origin + location.pathname + ' · Ganti sandi saat pertama masuk.'));
}
function tampilKartuBaru(list) {
  UI.modal('Akun dibuat', h('div', UI.pesan('sukses', 'Catat atau cetak kartu ini. Sandi awal wajib diganti saat pertama masuk.'), h('div.kartu-akun-kisi', { style: { marginTop: '12px' } }, list.map(kartuAkunEl))), [{ teks: 'Cetak', ikon: 'printer', kelas: 'hantu', aksi: () => { window.print(); return false; } }, { teks: 'Selesai' }], { lebar: true });
}
function cetakKartu(list) {
  const ada = list.filter(a => a.sandi_awal);
  if (!ada.length) { UI.toast('Tidak ada akun dengan sandi awal pada pilihan ini. Reset sandi bila kartu perlu dicetak ulang.', 'peringatan', 6000); return; }
  UI.modal('Cetak kartu akun (' + ada.length + ')', h('div.kartu-akun-kisi', ada.map(kartuAkunEl)), [{ teks: 'Tutup', kelas: 'hantu' }, { teks: 'Cetak', ikon: 'printer', aksi: () => { window.print(); return false; } }], { lebar: true });
}
async function resetSandi(a) {
  if (!(await UI.konfirmasi('Reset sandi ' + a.nama + '?', 'Sandi lama tidak berlaku lagi dan semua sesi pengguna ini berakhir. Sandi awal baru akan ditampilkan.', 'Reset sandi', true))) return;
  const r = await UI.jalankan(null, () => Api.tulis('resetSandi', { id: a.id }, [['daftarAkun', {}]]));
  if (r.ok) { Router.segarkan(); tampilKartuBaru([Object.assign({}, a, { username: r.data.username, sandi_awal: r.data.sandi_awal })]); }
}
async function ubahStatus(a) {
  const nonaktif = a.status === 'Aktif';
  if (!(await UI.konfirmasi(nonaktif ? 'Nonaktifkan ' + a.nama + '?' : 'Aktifkan lagi ' + a.nama + '?', nonaktif ? 'Pengguna tidak bisa masuk dan sesinya langsung berakhir. Data dan nilainya tetap tersimpan.' : 'Pengguna dapat masuk lagi dengan sandinya.', nonaktif ? 'Nonaktifkan' : 'Aktifkan', nonaktif))) return;
  const r = await UI.jalankan(null, () => Api.tulis('ubahStatusAkun', { id: a.id, status: nonaktif ? 'Nonaktif' : 'Aktif' }, [['daftarAkun', {}]]));
  if (r.ok) Router.segarkan();
}
async function akunMassal() {
  const area = h('textarea.input', { rows: 8, placeholder: 'Nama\tPeran\tKelas\tNIS\tUsername (opsional)\nAndi Saputra\tsiswa\t9A\t00101\nIbu Andi\torang tua\t\t00101' });
  const hasil = h('div');
  await UI.modal('Buat akun massal', h('div', h('p.kecil-t', { style: { marginBottom: '8px' } }, 'Tempel kolom Nama, Peran (siswa, orang tua, guru, wali kelas, admin), Kelas, NIS, Username. Baris yang diketik langsung di sheet DaftarAkun tanpa id_pengguna juga ikut diproses. Kosongkan tempelan untuk hanya memproses sheet.'), area, h('div', { style: { height: '10px' } }), hasil),
    [{ teks: 'Tutup', kelas: 'hantu' }, { teks: 'Proses akun', ikon: 'check', aksi: async () => {
      const rows = UI.bacaTempel(area.value);
      if (rows.length && /nama/i.test(rows[0][0] || '')) rows.shift();
      const baris = rows.map(r => ({ nama: r[0], peran: r[1], kelas: r[2], nis_terkait: r[3], username: r[4] || '' }));
      const r = await UI.jalankan(null, () => Api.tulis('prosesAkunMassal', { baris }, [['daftarAkun', {}]]));
      kosongkan(hasil);
      if (!r.ok) return false;
      area.value = '';
      hasil.appendChild(r.data.gagal.length ? h('div', UI.pesan('peringatan', r.data.dibuat + ' akun dibuat. ' + r.data.gagal.length + ' baris perlu diperbaiki di sheet DaftarAkun:'), h('ul.kecil-t', r.data.gagal.slice(0, 40).map(g => h('li', 'Baris ' + g.baris + ' (' + (g.nama || '-') + '): ' + g.pesan)))) : UI.pesan('sukses', r.data.dibuat + ' akun dibuat. Gunakan Cetak kartu untuk membagikan username dan sandi awal.'));
      Router.segarkan();
      return false;
    } }], { lebar: true });
}

/* ---------------------------------------------------------------- pengaturan */
HALAMAN.pengaturan = {
  judul: 'Pengaturan', peran: ['admin'],
  muat: () => [['bacaPengaturan', {}]],
  render(el, [d]) {
    const nilai = {}; d.setting.forEach(s => { nilai[s.kunci] = s; });
    const simpan = async (tombol, data, form) => {
      const r = await UI.jalankan(tombol, () => Api.tulis('simpanPengaturan', data, [['bacaPengaturan', {}], ['cekSesi', {}]]), form);
      if (r && r.ok) { const s = (r.sesudah || [])[1]; if (s && s.ok) App.terapkanSesi(s.data); Router.segarkan(); }
    };
    const medanSet = (k, tipe) => UI.medan({ nama: k, label: nilai[k].keterangan, tipe: tipe || 'text', nilai: nilai[k].nilai });
    const umum = h('form', { novalidate: true, 'data-sunting': '1' }, h('div.baris-form', medanSet('nama_sekolah'), medanSet('tahun_ajaran')), h('div.baris-form', medanSet('tka_mulai', 'date'), medanSet('tka_selesai', 'date')),
      h('label.cek', { style: { marginBottom: '14px' } }, h('input', { type: 'checkbox', name: 'daftar_dibuka', checked: nilai.daftar_dibuka.nilai === 'ya' }), 'Buka formulir Daftar Akun di halaman masuk'),
      h('button.btn', { type: 'submit' }, ikon('check'), 'Simpan'));
    umum.onsubmit = (e) => { e.preventDefault(); const f = UI.dataForm(umum); simpan(umum.querySelector('button'), { setting: { nama_sekolah: f.nama_sekolah, tahun_ajaran: f.tahun_ajaran, tka_mulai: f.tka_mulai, tka_selesai: f.tka_selesai, daftar_dibuka: f.daftar_dibuka ? 'ya' : 'tidak' } }, umum); };
    const kunciExp = ['exp_materi', 'exp_latihan', 'exp_simulasi', 'exp_bonus_maks', 'exp_per_level', 'bintang_1', 'bintang_2', 'bintang_3', 'target_kelas_mingguan'];
    const exp = h('form', { novalidate: true, 'data-sunting': '1' }, h('div.baris-form', kunciExp.map(k => medanSet(k, 'number'))), UI.medan({ nama: 'rank', label: nilai.rank.keterangan, nilai: nilai.rank.nilai, bantu: 'Format Nama:EXP dipisah koma, mis. Perunggu:0,Perak:500' }), h('button.btn', { type: 'submit' }, ikon('check'), 'Simpan'));
    exp.onsubmit = (e) => { e.preventDefault(); const f = UI.dataForm(exp), s = {}; kunciExp.concat(['rank']).forEach(k => { s[k] = f[k]; }); simpan(exp.querySelector('button'), { setting: s }, exp); };
    const barisKelas = d.kelas.map(k => ({ kelas: k.kelas, id_wali_kelas: k.id_wali_kelas, target_exp_mingguan: k.target_exp_mingguan, siswa: k.siswa }));
    const badanKelas = h('tbody');
    const isiKelas = () => { kosongkan(badanKelas); barisKelas.forEach(k => badanKelas.appendChild(h('tr', h('td.tebal', k.kelas), h('td', k.siswa === undefined ? 'baru' : k.siswa + ' siswa'),
      h('td', h('select.input', { 'aria-label': 'Wali kelas ' + k.kelas, onchange: (e) => { k.id_wali_kelas = e.target.value; } }, [h('option', { value: '' }, 'Belum ada')].concat(d.wali.map(w => h('option', { value: w.id, selected: w.id === k.id_wali_kelas }, w.nama))))),
      h('td', h('input.input', { type: 'number', min: 0, value: k.target_exp_mingguan, placeholder: 'bawaan', 'aria-label': 'Target EXP ' + k.kelas, oninput: (e) => { k.target_exp_mingguan = e.target.value; } }))))); };
    isiKelas();
    const kelasBaru = h('input.input', { placeholder: 'mis. 9G', style: { maxWidth: '140px' } });
    const kelasKartu = h('div', { 'data-sunting': '1' }, h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', 'Kelas'), h('th', 'Siswa'), h('th', 'Wali kelas'), h('th', 'Target EXP mingguan'))), badanKelas)),
      h('div.alat', { style: { marginTop: '12px' } }, kelasBaru, h('button.btn.hantu.kecil', { type: 'button', onclick: () => { const v = kelasBaru.value.trim().toUpperCase(); if (!/^[0-9]{1,2}[A-Z]{1,2}$/.test(v) || barisKelas.some(k => k.kelas === v)) { UI.toast('Nama kelas tidak valid atau sudah ada.', 'peringatan'); return; } barisKelas.push({ kelas: v, id_wali_kelas: '', target_exp_mingguan: '' }); kelasBaru.value = ''; isiKelas(); } }, ikon('plus', 'kecil'), 'Tambah kelas'),
        h('div.kanan', h('button.btn', { type: 'button', onclick: (e) => simpan(e.currentTarget, { kelas: barisKelas.map(k => ({ kelas: k.kelas, id_wali_kelas: k.id_wali_kelas, target_exp_mingguan: k.target_exp_mingguan })) }) }, ikon('check'), 'Simpan kelas'))));
    const pengampu = {};
    d.guru.forEach(g => { pengampu[g.id] = g.kelas.slice(); });
    const guruKartu = h('div', { 'data-sunting': '1' }, d.guru.length ? h('div.tumpuk', { style: { gap: '12px' } }, d.guru.map(g => h('div', h('b', g.nama), h('div.pilihan-chip', { style: { marginTop: '6px' } }, barisKelas.map(k => h('label.chip', h('input', { type: 'checkbox', checked: pengampu[g.id].indexOf(k.kelas) >= 0, onchange: (e) => { pengampu[g.id] = e.target.checked ? pengampu[g.id].concat(k.kelas) : pengampu[g.id].filter(x => x !== k.kelas); } }), k.kelas)))))) : h('p.redup', 'Belum ada akun guru aktif.'),
      d.guru.length ? h('button.btn', { type: 'button', style: { marginTop: '14px' }, onclick: (e) => simpan(e.currentTarget, { pengampu }) }, ikon('check'), 'Simpan pengampu') : null);
    el.appendChild(h('div.kisi.kisi-2', { style: { alignItems: 'start' } },
      h('div.tumpuk', h('div.kartu', h('h2', 'Umum dan jadwal TKA'), umum), h('div.kartu', h('h2', 'Kelas dan wali kelas'), kelasKartu), h('div.kartu', h('h2', 'Guru pengampu'), h('p.redup.kecil-t', { style: { marginBottom: '10px' } }, 'Guru hanya dapat memberi paket dan melihat nilai kelas yang diajarnya.'), guruKartu)),
      h('div.tumpuk', h('div.kartu', h('h2', 'EXP, bintang, dan rank'), exp),
        h('div.kartu', h('h2', 'Perawatan'), h('p', { style: { marginBottom: '12px' } }, 'Setelah mengubah isi spreadsheet secara langsung, tekan tombol ini agar portal membaca data terbaru.'),
          h('button.btn.hantu', { type: 'button', onclick: async (e) => { const r = await UI.jalankan(e.currentTarget, () => Api.panggil('segarkanData', {})); if (r.ok) { Data.basi(); Router.segarkan(); } } }, ikon('refresh'), 'Baca ulang data dari spreadsheet'),
          h('p.redup.kecil-t', { style: { marginTop: '12px' } }, 'Versi portal ' + d.versi + '.')))));
  }
};
