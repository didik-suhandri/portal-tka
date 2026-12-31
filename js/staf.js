/* staf.js: beranda guru & wali kelas, bank soal, paket latihan/simulasi, nilai kelas, siswa kelas. */
'use strict';

/* ---------------------------------------------------------------- beranda guru & wali */
function grafikAkses(st) {
  return Grafik.garis(st.akses.map(a => ({ label: fmtTgl(a.t, { pendek: true, tahun: false, jam: false }), n: a.n, judul: fmtTgl(a.t, { hari: true }) })), { max: Math.max(5, st.totalSiswa), langkah: Math.max(1, Math.ceil(Math.max(5, st.totalSiswa) / 5)), label: false, judul: 'Siswa mengakses per hari' });
}
function berandaStafRender(el, d, wali) {
  const st = d.stat;
  if (!st.kelas.length) {
    el.appendChild(h('div.kartu', UI.kosong(wali ? 'Belum ada kelas yang diwalikan' : 'Belum ada kelas ajar', 'Minta admin menghubungkan akun Anda ke kelas di menu Pengaturan.')));
    return;
  }
  el.appendChild(h('div.kisi.kisi-4', { style: { marginBottom: '20px' } },
    h('div.kartu', statistik('users', 'Mengakses minggu ini', st.aksesMingguIni + ' / ' + st.totalSiswa, 'siswa kelas ' + st.kelas.join(', '))),
    h('div.kartu', statistik('alert', 'Belum mengakses', st.jumlahBelum, 'minggu ini')),
    wali ? h('div.kartu', statistik('chart', 'Rata-rata kelas', fmtAngka((st.perKelas[0] || {}).n), 'nilai terbaik tiap paket')) : h('div.kartu', statistik('book', 'Soal aktif', d.jumlahSoal, 'di bank soal')),
    wali ? h('div.kartu', statistik('clipboard', 'Perlu dicek', d.perluDicek.length, 'paket bertenggat dekat')) : h('div.kartu', statistik('layers', 'Paket saya', d.paketTerbit + ' / ' + d.jumlahPaket, 'sudah terbit'))));
  const kiri = h('div.tumpuk'), kanan = h('div.tumpuk');
  kiri.appendChild(h('div.kisi.kisi-2',
    h('div.kartu', h('h2', { style: { marginBottom: '2px' } }, 'Siswa mengakses portal'), h('p.redup.kecil-t', { style: { marginBottom: '8px' } }, '14 hari terakhir, dari ' + st.totalSiswa + ' siswa'), grafikAkses(st)),
    h('div.kartu', h('h2', { style: { marginBottom: '2px' } }, 'Rata-rata nilai mingguan'), h('p.redup.kecil-t', { style: { marginBottom: '8px' } }, '8 minggu terakhir'), Grafik.garis(st.nilaiMingguan.map(w => ({ label: fmtTgl(w.t, { pendek: true, tahun: false, jam: false }), n: w.n })), { judul: 'Rata-rata nilai per minggu' }))));
  kiri.appendChild(h('div.kisi.kisi-2',
    h('div.kartu', h('h2', wali ? 'Nilai per materi' : 'Perbandingan kelas'), wali ? Grafik.batang(st.perElemen.map(e => ({ label: e.nama, n: e.n, warna: WARNA_EL[e.k] }))) : Grafik.batang(st.perKelas.map(k => ({ label: 'Kelas ' + k.k, n: k.n })))),
    h('div.kartu', h('h2', wali ? 'Perlu dicek' : 'Materi terlemah'), wali ? perluDicekEl(d.perluDicek) : Grafik.batang(st.perElemen.slice().sort((a, b) => (a.n === null ? 999 : a.n) - (b.n === null ? 999 : b.n)).map(e => ({ label: e.nama, n: e.n, warna: WARNA_EL[e.k] }))))));
  if (!wali) kiri.appendChild(h('div.kartu', h('h2', 'Perlu dicek'), perluDicekEl(d.perluDicek)));
  if (wali && st.perSiswa) kiri.appendChild(h('div.kartu', h('div.kepala', h('h2', 'Nilai per siswa'), h('a.kecil-t.tebal', { href: '#/siswa' }, 'Lihat siswa kelas')), h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', 'Nama'), h('th.kanan', 'Rata-rata'), h('th', 'Level'), h('th', 'Terakhir akses'))),
    h('tbody', st.perSiswa.map(s => h('tr', h('td', h('a', { href: '#/nilai-siswa?nis=' + s.nis }, s.nama)), h('td.kanan.nilai-sel' + (s.rata !== null && s.rata < 60 ? '.rendah' : ''), fmtAngka(s.rata)), h('td', 'Lv ' + s.level + ' · ' + s.rank), h('td', s.terakhir ? fmtTgl(s.terakhir, { pendek: true }) : h('span.redup', 'Belum')))))))));
  kiri.appendChild(h('div.kartu', h('div.kepala', h('h2', 'Belum mengakses minggu ini'), UI.lencana(st.jumlahBelum + ' siswa', st.jumlahBelum ? 'Menunggu' : 'Selesai')),
    st.belumAkses.length ? h('div.tabel-wadah', { style: { maxHeight: '360px' } }, h('table.tabel', h('thead', h('tr', h('th', 'Nama'), h('th', 'Kelas'), h('th', 'Terakhir masuk'), h('th', 'Akun'))),
      h('tbody', st.belumAkses.map(s => h('tr', h('td', s.nama), h('td', s.kelas), h('td', s.terakhir ? fmtTgl(s.terakhir, { pendek: true }) : h('span.redup', 'Belum pernah')), h('td', s.punyaAkun ? UI.lencana('Ada', 'Aktif') : UI.lencana('Belum ada', 'Draf'))))))) : h('p.redup', 'Semua siswa sudah mengakses minggu ini.')));
  kanan.appendChild(hitungTka(d.tka_mulai, (Sesi.pengaturan || {}).tka_selesai));
  if (!wali) kanan.appendChild(h('div.kartu', h('h2', 'Pintasan'), h('div.tumpuk', { style: { gap: '10px' } }, h('a.btn.lebar', { href: '#/soal' }, ikon('plus'), 'Tambah soal'), h('a.btn.garis.lebar', { href: '#/paket' }, ikon('layers'), 'Susun paket latihan'), h('a.btn.hantu.lebar', { href: '#/nilai-kelas' }, ikon('bar'), 'Lihat nilai kelas'))));
  kanan.appendChild(h('div.kartu', kalenderBulan(d.agenda, {})));
  kanan.appendChild(h('div.kartu', h('h2', 'Agenda terdekat'), daftarAgenda(d.agenda)));
  el.appendChild(h('div.kisi.kisi-utama', kiri, kanan));
}
function perluDicekEl(list) {
  if (!list.length) return h('p.redup.kecil-t', 'Tidak ada paket bertenggat dekat yang belum dikerjakan.');
  return h('div', list.map(p => h('div.agenda-item', h('span.pita.j-tenggat'), h('div', { style: { flex: 1 } }, h('b', p.judul), h('small', 'Kelas ' + p.kelas + ' · tenggat ' + fmtTgl(p.tenggat, { hari: true, tahun: false }) + ' · ' + p.belum + ' dari ' + p.total + ' belum mengerjakan')),
    h('a.btn.hantu.kecil', { href: '#/nilai-kelas?kelas=' + p.kelas }, 'Nilai'))));
}
function berandaGuruRender(el, d) { berandaStafRender(el, d, false); }
function berandaWaliRender(el, d) { berandaStafRender(el, d, true); }

/* ---------------------------------------------------------------- bank soal */
const ATURAN_RUMUS = 'Rumus: pecahan {1/2}, pangkat x^{2}, indeks U_{n}, akar √(16).';
HALAMAN.soal = {
  judul: 'Bank Soal', peran: ['guru', 'admin'],
  muat: () => [['daftarSoal', {}]],
  render(el, [d], p) {
    const f = { cari: p.cari || '', elemen: p.elemen || '', bentuk: '', status: p.status || 'Aktif' };
    let batas = 40;
    const daftar = h('div.tumpuk', { style: { gap: '10px' } });
    const ringkas = h('span.redup.kecil-t');
    const gambar = () => {
      kosongkan(daftar);
      const q = f.cari.toLowerCase();
      const sesuai = d.soal.filter(s => (!f.elemen || s.elemen === f.elemen) && (!f.bentuk || s.bentuk === f.bentuk) && (f.status === 'semua' || s.status === f.status) && (!q || (s.pertanyaan + ' ' + s.submateri + ' ' + s.id).toLowerCase().indexOf(q) >= 0));
      ringkas.textContent = sesuai.length + ' soal';
      if (!sesuai.length) { daftar.appendChild(h('div.kartu', UI.kosong(d.soal.length ? 'Tidak ada soal yang cocok' : 'Bank soal masih kosong', d.soal.length ? 'Ubah kata kunci atau filter.' : 'Tambahkan soal satu per satu atau impor dari spreadsheet.', h('button.btn', { type: 'button', onclick: () => editorSoal(d, null) }, ikon('plus'), 'Tambah soal')))); return; }
      sesuai.slice(0, batas).forEach(s => daftar.appendChild(kartuSoal(d, s)));
      if (sesuai.length > batas) daftar.appendChild(h('button.btn.hantu', { type: 'button', onclick: () => { batas += 40; gambar(); } }, 'Tampilkan ' + Math.min(40, sesuai.length - batas) + ' soal lagi'));
    };
    const cari = h('input.input', { type: 'search', placeholder: 'Cari pertanyaan atau submateri', value: f.cari, oninput: (e) => { f.cari = e.target.value; batas = 40; gambar(); } });
    const pilih = (nama, opsi) => h('select.input', { style: { maxWidth: '200px' }, onchange: (e) => { f[nama] = e.target.value; batas = 40; gambar(); } }, opsi.map(o => h('option', { value: o[0], selected: f[nama] === o[0] }, o[1])));
    el.appendChild(h('div.alat', cari,
      pilih('elemen', [['', 'Semua elemen']].concat(Object.keys(d.elemen).map(k => [k, d.elemen[k]]))),
      pilih('bentuk', [['', 'Semua bentuk']].concat(Object.keys(d.bentuk).map(k => [k, d.bentuk[k]]))),
      pilih('status', [['Aktif', 'Aktif'], ['Arsip', 'Arsip'], ['semua', 'Semua status']]), ringkas,
      h('div.kanan', h('button.btn.hantu', { type: 'button', onclick: () => imporSoal(d) }, ikon('upload'), 'Impor'), h('button.btn', { type: 'button', onclick: () => editorSoal(d, null) }, ikon('plus'), 'Tambah soal'))));
    el.appendChild(daftar);
    gambar();
  }
};
const LABEL_BENTUK = { pg: 'PG', pgk: 'PG kompleks', kat: 'Kategori' };
function kartuSoal(d, s) {
  return h('div.kartu.rapat', h('div.baris.antara', { style: { alignItems: 'flex-start' } },
    h('div', { style: { flex: 1, minWidth: '240px' } },
      h('div.baris', { style: { gap: '6px', marginBottom: '6px' } }, h('span.kecil-t.tebal.redup', s.id), UI.lencana(ELEMEN[s.elemen]), UI.lencana(LABEL_BENTUK[s.bentuk], 'info'), UI.lencana(s.tingkat), s.status === 'Arsip' ? UI.lencana('Arsip', 'Arsip') : null, s.dipakai ? UI.lencana('Sudah dikerjakan', 'Menunggu') : null, s.id_stimulus ? UI.lencana('Stimulus', 'ungu') : null, s.gambar_id ? UI.lencana('Gambar', 'ungu') : null),
      h('div', { style: { whiteSpace: 'pre-wrap' } }, rumus(String(s.pertanyaan).length > 220 ? String(s.pertanyaan).slice(0, 220) + '...' : s.pertanyaan)),
      h('div.redup.kecil-t', { style: { marginTop: '6px' } }, (s.submateri || 'Tanpa submateri') + ' · kunci ' + s.kunci + ' · ' + s.nPaket + ' paket · ' + (s.pembuat || ''))),
    h('div.baris', { style: { gap: '6px' } },
      h('button.btn.hantu.kecil', { type: 'button', onclick: () => pratinjauSoal(s, d) }, ikon('eye', 'kecil'), 'Lihat'),
      h('button.btn.hantu.kecil', { type: 'button', onclick: () => editorSoal(d, s) }, ikon('edit', 'kecil'), 'Ubah'),
      h('button.btn.hantu.kecil', { type: 'button', 'aria-label': 'Salin soal', title: 'Salin', onclick: () => editorSoal(d, Object.assign({}, s, { id: '', dipakai: false })) }, ikon('copy', 'kecil')),
      h('button.btn.hantu.kecil', { type: 'button', 'aria-label': s.status === 'Arsip' ? 'Pulihkan' : 'Arsipkan', title: s.status === 'Arsip' ? 'Pulihkan' : 'Arsipkan', onclick: async () => {
        const arsip = s.status !== 'Arsip';
        if (arsip && !(await UI.konfirmasi('Arsipkan soal?', 'Soal ' + s.id + ' tidak akan muncul saat menyusun paket baru. Nilai lama tetap aman.', 'Arsipkan', true))) return;
        const r = await UI.jalankan(null, () => Api.tulis('arsipkanSoal', { ids: [s.id], pulihkan: !arsip }, [['daftarSoal', {}]]));
        if (r.ok) Router.segarkan();
      } }, ikon(s.status === 'Arsip' ? 'refresh' : 'archive', 'kecil')))));
}
function pratinjauSoal(s, d) {
  const stim = s.id_stimulus ? d.stimulus.find(x => x.id === s.id_stimulus) : null;
  const soal = { no: 1, id: s.id, elemen: s.elemen, bentuk: s.bentuk, pertanyaan: s.pertanyaan, gambar_id: s.gambar_id, opsi: s.opsi, stimulus: stim, kunci: s.kunci, jawaban: s.kunci, benar: true, pembahasan: s.pembahasan };
  UI.modal('Pratinjau soal ' + s.id, daftarPembahasan([soal]), null, { lebar: true });
}
async function editorSoal(d, s) {
  s = s || {};
  const opsiAwal = s.bentuk === 'kat' ? { pernyataan: ['', ''], kategori: ['Benar', 'Salah'] } : ['', '', '', ''];
  const st = { bentuk: s.bentuk || 'pg', opsi: s.opsi ? JSON.parse(JSON.stringify(s.opsi)) : opsiAwal, kunci: String(s.kunci || '').split(',').filter(Boolean), gambar_id: s.gambar_id || '' };
  if (st.bentuk === 'kat' && Array.isArray(st.opsi)) st.opsi = { pernyataan: ['', ''], kategori: ['Benar', 'Salah'] };
  if (st.bentuk !== 'kat' && !Array.isArray(st.opsi)) st.opsi = ['', '', '', ''];
  const form = h('form', { novalidate: true, 'data-sunting': '1' });
  if (s.dipakai) form.appendChild(h('div', { style: { marginBottom: '12px' } }, UI.pesan('peringatan', 'Soal ini sudah dikerjakan siswa. Isi, pilihan, dan kunci tidak bisa diubah. Pembahasan, submateri, dan tingkat tetap bisa diubah. Gunakan Salin untuk membuat versi baru.')));
  form.appendChild(h('div.baris-form',
    UI.medan({ nama: 'elemen', label: 'Elemen', tipe: 'select', nilai: s.elemen || '', pilihan: [['', 'Pilih elemen']].concat(Object.keys(d.elemen).map(k => [k, d.elemen[k]])) }),
    UI.medan({ nama: 'submateri', label: 'Submateri', nilai: s.submateri, placeholder: 'mis. Persamaan linear' }),
    UI.medan({ nama: 'tingkat', label: 'Tingkat', tipe: 'select', nilai: s.tingkat || 'sedang', pilihan: [['mudah', 'Mudah'], ['sedang', 'Sedang'], ['sulit', 'Sulit']] })));
  const segBentuk = h('div.segmen', { style: { marginBottom: '14px' } });
  form.appendChild(h('div.medan', { 'data-medan': 'bentuk' }, h('span.label', 'Bentuk soal'), segBentuk));
  const stimPilih = UI.medan({ nama: 'id_stimulus', label: 'Stimulus bersama (opsional)', tipe: 'select', nilai: s.id_stimulus || '', pilihan: [['', 'Tanpa stimulus'], ['baru', '+ Stimulus baru']].concat(d.stimulus.map(x => [x.id, x.id + ': ' + String(x.teks).slice(0, 60)])), bantu: 'Teks bacaan atau tabel yang dipakai beberapa soal.' });
  const stimTeks = UI.medan({ nama: 'stimulus', label: 'Teks stimulus', tipe: 'textarea', baris: 3, nilai: s.id_stimulus ? (d.stimulus.find(x => x.id === s.id_stimulus) || {}).teks : '' });
  const aturStim = () => { const v = stimPilih.querySelector('select').value; stimTeks.hidden = !v; if (v && v !== 'baru') stimTeks.querySelector('textarea').value = (d.stimulus.find(x => x.id === v) || {}).teks || ''; if (v === 'baru') stimTeks.querySelector('textarea').value = ''; };
  stimPilih.querySelector('select').onchange = aturStim;
  form.appendChild(stimPilih); form.appendChild(stimTeks);
  const pratinjau = h('div.stimulus', { style: { borderLeftColor: 'var(--aksen)' } });
  const tanya = UI.medan({ nama: 'pertanyaan', label: 'Pertanyaan', tipe: 'textarea', baris: 4, nilai: s.pertanyaan, bantu: ATURAN_RUMUS });
  tanya.querySelector('textarea').addEventListener('input', (e) => { kosongkan(pratinjau).appendChild(rumus(e.target.value || 'Pratinjau pertanyaan')); });
  form.appendChild(tanya);
  form.appendChild(h('div.medan', h('span.label', 'Pratinjau'), pratinjau));
  kosongkan(pratinjau).appendChild(rumus(s.pertanyaan || 'Pratinjau pertanyaan'));
  const gbr = h('div.medan', h('span.label', 'Gambar (opsional)'));
  const aturGambar = () => {
    while (gbr.children.length > 1) gbr.removeChild(gbr.lastChild);
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async (e) => {
      const f0 = e.target.files[0]; if (!f0) return;
      const data = await Gambar.perkecil(f0).catch(() => null);
      if (!data) { UI.toast('Berkas gambar tidak bisa dibaca.', 'galat'); return; }
      const r = await UI.jalankan(tombol, () => Api.panggil('unggahGambar', { data }));
      if (r.ok) { st.gambar_id = r.data.id; Gambar.mem[r.data.id] = data; aturGambar(); }
    } });
    const tombol = h('button.btn.hantu.kecil', { type: 'button', onclick: () => file.click() }, ikon('image', 'kecil'), st.gambar_id ? 'Ganti gambar' : 'Unggah gambar');
    gbr.appendChild(h('div.baris', tombol, st.gambar_id ? h('button.btn.hantu.kecil', { type: 'button', onclick: () => { st.gambar_id = ''; aturGambar(); } }, ikon('trash', 'kecil'), 'Hapus gambar') : null, file));
    if (st.gambar_id) gbr.appendChild(Gambar.el(st.gambar_id));
  };
  aturGambar();
  form.appendChild(gbr);
  const wadahOpsi = h('div.medan', { 'data-medan': 'opsi' });
  const wadahKunci = h('div', { 'data-medan': 'kunci', class: 'medan' });
  form.appendChild(wadahOpsi); form.appendChild(wadahKunci);
  form.appendChild(UI.medan({ nama: 'pembahasan', label: 'Pembahasan', tipe: 'textarea', baris: 3, nilai: s.pembahasan, bantu: 'Ditampilkan ke siswa setelah jawaban dikirim.' }));
  const gambarOpsi = () => {
    kosongkan(wadahOpsi); kosongkan(wadahKunci);
    if (st.bentuk === 'kat') {
      wadahOpsi.appendChild(h('span.label', 'Pernyataan dan kunci kategori'));
      wadahOpsi.appendChild(h('div.baris', { style: { marginBottom: '8px' } }, h('span.kecil-t.redup', 'Kategori:'), st.opsi.kategori.map((k, i) => h('input.input', { value: k, style: { maxWidth: '140px' }, 'aria-label': 'Kategori ' + (i + 1), oninput: (e) => { st.opsi.kategori[i] = e.target.value; } })),
        st.opsi.kategori.length < 4 ? h('button.btn.hantu.kecil', { type: 'button', onclick: () => { st.opsi.kategori.push('Kategori ' + (st.opsi.kategori.length + 1)); gambarOpsi(); } }, ikon('plus', 'kecil')) : null));
      st.opsi.pernyataan.forEach((p, i) => wadahOpsi.appendChild(h('div.baris', { style: { marginBottom: '8px', flexWrap: 'nowrap' } }, h('b', (i + 1) + '.'),
        h('input.input', { value: p, placeholder: 'Pernyataan ' + (i + 1), oninput: (e) => { st.opsi.pernyataan[i] = e.target.value; } }),
        h('select.input', { style: { maxWidth: '150px' }, 'aria-label': 'Kunci pernyataan ' + (i + 1), onchange: (e) => { st.kunci[i] = e.target.value; } }, [h('option', { value: '' }, 'Kunci')].concat(st.opsi.kategori.map((k, j) => h('option', { value: String(j + 1), selected: st.kunci[i] === String(j + 1) }, k)))),
        st.opsi.pernyataan.length > 2 ? h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Hapus pernyataan', onclick: () => { st.opsi.pernyataan.splice(i, 1); st.kunci.splice(i, 1); gambarOpsi(); } }, ikon('x', 'kecil')) : null)));
      if (st.opsi.pernyataan.length < 8) wadahOpsi.appendChild(h('button.btn.hantu.kecil', { type: 'button', onclick: () => { st.opsi.pernyataan.push(''); gambarOpsi(); } }, ikon('plus', 'kecil'), 'Tambah pernyataan'));
    } else {
      wadahOpsi.appendChild(h('span.label', st.bentuk === 'pg' ? 'Pilihan jawaban (tandai satu kunci)' : 'Pilihan jawaban (tandai semua yang benar)'));
      st.opsi.forEach((o, i) => {
        const hrf = 'ABCDE'[i];
        wadahOpsi.appendChild(h('div.baris', { style: { marginBottom: '8px', flexWrap: 'nowrap' } },
          h('label.cek', { title: 'Kunci' }, h('input', { type: st.bentuk === 'pg' ? 'radio' : 'checkbox', name: 'kunci-opsi', checked: st.kunci.indexOf(hrf) >= 0, onchange: (e) => { if (st.bentuk === 'pg') st.kunci = [hrf]; else st.kunci = e.target.checked ? st.kunci.concat(hrf) : st.kunci.filter(x => x !== hrf); } }), h('b', hrf)),
          h('input.input', { value: o, placeholder: 'Pilihan ' + hrf, oninput: (e) => { st.opsi[i] = e.target.value; } }),
          st.opsi.length > 2 ? h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Hapus pilihan ' + hrf, onclick: () => { st.opsi.splice(i, 1); st.kunci = []; gambarOpsi(); } }, ikon('x', 'kecil')) : null));
      });
      if (st.opsi.length < 5) wadahOpsi.appendChild(h('button.btn.hantu.kecil', { type: 'button', onclick: () => { st.opsi.push(''); gambarOpsi(); } }, ikon('plus', 'kecil'), 'Tambah pilihan'));
    }
  };
  const gambarSeg = () => {
    kosongkan(segBentuk);
    Object.keys(d.bentuk).forEach(b => segBentuk.appendChild(h('button' + (st.bentuk === b ? '.aktif' : ''), { type: 'button', disabled: !!s.dipakai, onclick: () => {
      if (st.bentuk === b) return;
      const dariKat = st.bentuk === 'kat', keKat = b === 'kat';
      st.bentuk = b; st.kunci = [];
      if (keKat && !dariKat) st.opsi = { pernyataan: ['', ''], kategori: ['Benar', 'Salah'] };
      if (!keKat && dariKat) st.opsi = ['', '', '', ''];
      gambarSeg(); gambarOpsi();
    } }, d.bentuk[b])));
  };
  gambarSeg(); gambarOpsi(); aturStim();
  await UI.modal(s.id ? 'Ubah soal ' + s.id : 'Tambah soal', form, [{ teks: 'Batal', kelas: 'hantu' }, { teks: 'Simpan soal', ikon: 'check', aksi: async () => {
    const f = UI.dataForm(form);
    const data = { id: s.id || '', elemen: f.elemen, submateri: f.submateri, tingkat: f.tingkat, bentuk: st.bentuk, pertanyaan: f.pertanyaan, pembahasan: f.pembahasan, gambar_id: st.gambar_id };
    if (f.id_stimulus && f.id_stimulus !== 'baru') { data.id_stimulus = f.id_stimulus; data.stimulus = f.stimulus; } else if (f.id_stimulus === 'baru') data.stimulus = f.stimulus;
    if (st.bentuk === 'kat') { data.pernyataan = st.opsi.pernyataan; data.kategori = st.opsi.kategori; data.kunci = st.opsi.pernyataan.map((x, i) => st.kunci[i] || '').join(','); }
    else { data.opsi = st.opsi; data.kunci = st.kunci.slice().sort(); }
    const r = await UI.jalankan(null, () => Api.tulis('simpanSoal', data, [['daftarSoal', {}]]), form);
    if (!r.ok) return false;
    Router.segarkan();
  } }], { lebar: true, wajib: true });
}
/** Impor soal dari tempelan sheet: baris pertama = judul kolom. */
const KOLOM_IMPOR_SOAL = ['elemen', 'submateri', 'tingkat', 'bentuk', 'stimulus', 'pertanyaan', 'opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'opsi_e', 'pernyataan', 'kategori', 'kunci', 'pembahasan'];
function barisSoalDariTempel(rows) {
  const head = rows[0].map(x => String(x).toLowerCase().trim().replace(/\s+/g, '_'));
  const el = (v) => { v = String(v || '').trim(); const k = v.toUpperCase(); if (ELEMEN[k] && k !== 'X') return k; const m = { b: 'B', a: 'A', g: 'G', d: 'D' }[v.toLowerCase()[0]]; return m || v; };
  const bentuk = (v) => { v = String(v || 'pg').toLowerCase(); return /kat|benar/.test(v) ? 'kat' : /komp|pgk/.test(v) ? 'pgk' : 'pg'; };
  return rows.slice(1).map(r => {
    const o = {}; head.forEach((k, i) => { o[k] = r[i] === undefined ? '' : r[i]; });
    const b = bentuk(o.bentuk), x = { elemen: el(o.elemen), submateri: o.submateri, tingkat: String(o.tingkat || 'sedang').toLowerCase(), bentuk: b, stimulus: o.stimulus, pertanyaan: o.pertanyaan, pembahasan: o.pembahasan };
    if (b === 'kat') { x.pernyataan = String(o.pernyataan || '').split('|').map(s => s.trim()).filter(Boolean); x.kategori = String(o.kategori || 'Benar|Salah').split('|').map(s => s.trim()).filter(Boolean); x.kunci = String(o.kunci || '').replace(/[|;\s]+/g, ','); }
    else { x.opsi = ['opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'opsi_e'].map(k => o[k]).filter(v => v !== undefined && String(v).trim() !== ''); x.kunci = String(o.kunci || '').toUpperCase().replace(/[^A-E]/g, '').split('').join(','); }
    return x;
  });
}
async function imporSoal(d) {
  const area = h('textarea.input', { rows: 8, placeholder: 'Tempel dari Google Sheets atau Excel, termasuk baris judul kolom.' });
  const hasil = h('div');
  let siap = null;
  const isi = h('div', h('p.kecil-t', { style: { marginBottom: '8px' } }, 'Kolom: ' + KOLOM_IMPOR_SOAL.join(', ') + '. Untuk soal kategori, pisahkan pernyataan dengan | dan isi kunci seperti 1|2|1. Elemen boleh B, A, G, D atau namanya.'),
    h('button.btn.hantu.kecil', { type: 'button', style: { marginBottom: '10px' }, onclick: () => UI.unduhCSV('templat-impor-soal', [KOLOM_IMPOR_SOAL, ['B', 'Operasi bilangan', 'mudah', 'pg', '', 'Hasil dari 2 + 3 × 4 adalah ...', '20', '14', '24', '9', '', '', '', 'B', 'Kalikan dulu: 3 × 4 = 12, lalu 2 + 12 = 14.'], ['D', 'Ukuran data', 'sedang', 'kat', '', 'Data: 2, 4, 4, 6. Tentukan benar atau salah.', '', '', '', '', '', 'Rata-ratanya 4|Modusnya 6', 'Benar|Salah', '1|2', 'Rata-rata = 16 : 4 = 4. Modus = 4.']]) }, ikon('download', 'kecil'), 'Unduh templat'),
    area, h('div', { style: { height: '10px' } }), hasil);
  await UI.modal('Impor soal', isi, [{ teks: 'Tutup', kelas: 'hantu' }, { teks: 'Periksa', kelas: 'garis', aksi: async () => {
    const rows = UI.bacaTempel(area.value);
    kosongkan(hasil);
    if (rows.length < 2) { hasil.appendChild(UI.pesan('galat', 'Tempel minimal 2 baris: judul kolom dan satu soal.')); return false; }
    siap = barisSoalDariTempel(rows);
    const r = await Api.panggil('imporSoal', { periksa: true, baris: siap });
    if (!r.ok) { hasil.appendChild(UI.pesan('galat', r.pesan)); return false; }
    hasil.appendChild(r.data.salah.length ? h('div', UI.pesan('galat', r.data.salah.length + ' baris perlu diperbaiki. Baris yang benar: ' + r.data.siap + '.'), h('ul.kecil-t', r.data.salah.slice(0, 30).map(x => h('li', 'Baris ' + (x.baris + 1) + ': ' + x.pesan)))) : UI.pesan('sukses', r.data.siap + ' soal siap diimpor. Tekan Impor.'));
    if (r.data.salah.length) siap = null;
    return false;
  } }, { teks: 'Impor', ikon: 'upload', aksi: async () => {
    if (!siap) { UI.toast('Tekan Periksa dulu dan perbaiki semua baris.', 'peringatan'); return false; }
    const r = await UI.jalankan(null, () => Api.tulis('imporSoal', { baris: siap }, [['daftarSoal', {}]]));
    if (!r.ok) return false;
    Router.segarkan();
  } }], { lebar: true });
}

/* ---------------------------------------------------------------- paket latihan & simulasi */
HALAMAN.paket = {
  judul: 'Paket Latihan', peran: ['guru', 'admin'],
  muat: () => [['daftarPaket', {}], ['daftarSoal', {}]],
  render(el, [d, bank]) {
    const f = { jenis: '', status: '' };
    const daftar = h('div.tumpuk', { style: { gap: '12px' } });
    const gambar = () => {
      kosongkan(daftar);
      const sesuai = d.paket.filter(p => (!f.jenis || p.jenis === f.jenis) && (!f.status || p.status === f.status));
      if (!sesuai.length) { daftar.appendChild(h('div.kartu', UI.kosong('Belum ada paket', 'Susun latihan atau simulasi dari bank soal, lalu terbitkan ke kelas.', h('button.btn', { type: 'button', onclick: () => editorPaket(d, bank, null) }, ikon('plus'), 'Buat paket')))); return; }
      sesuai.forEach(p => daftar.appendChild(h('div.kartu.rapat', h('div.baris.antara', { style: { alignItems: 'flex-start' } },
        h('div', { style: { flex: 1, minWidth: '240px' } }, h('div.baris', { style: { gap: '6px', marginBottom: '6px' } }, UI.lencana(p.status, p.status), UI.lencana(p.jenis === 'simulasi' ? 'Simulasi' : 'Latihan', p.jenis === 'simulasi' ? 'ungu' : 'info'), p.elemen ? UI.lencana(ELEMEN[p.elemen]) : null, p.terkunci ? UI.lencana(p.nHasil + ' kiriman', 'Menunggu') : null),
          h('h3', { style: { margin: '0 0 4px' } }, p.judul),
          h('p.redup.kecil-t', 'Kelas ' + String(p.kelas).replace('SEMUA', 'semua') + ' · ' + p.nSoal + ' soal' + (p.durasi_menit ? ' · ' + p.durasi_menit + ' menit' : '') + (p.buka ? ' · buka ' + fmtTgl(p.buka, { tahun: false }) : '') + (p.tenggat ? ' · tenggat ' + fmtTgl(p.tenggat, { tahun: false }) : '') + (p.pembuat ? ' · ' + p.pembuat : ''))),
        h('div.baris', { style: { gap: '6px' } },
          p.status !== 'Terbit' ? h('button.btn.kecil', { type: 'button', onclick: () => ubahStatusPaket(p, 'Terbit') }, ikon('send', 'kecil'), 'Terbitkan') : h('a.btn.hantu.kecil', { href: '#/nilai-kelas?analisis=' + p.id }, ikon('bar', 'kecil'), 'Nilai'),
          h('button.btn.hantu.kecil', { type: 'button', onclick: () => editorPaket(d, bank, p) }, ikon('edit', 'kecil'), 'Ubah'),
          h('button.btn.hantu.kecil', { type: 'button', title: 'Salin', 'aria-label': 'Salin paket', onclick: async () => { const r = await UI.jalankan(null, () => Api.tulis('salinPaket', { id: p.id }, [['daftarPaket', {}]])); if (r.ok) Router.segarkan(); } }, ikon('copy', 'kecil')),
          p.status === 'Terbit' ? h('button.btn.hantu.kecil', { type: 'button', title: 'Tarik', onclick: () => ubahStatusPaket(p, p.terkunci ? 'Arsip' : 'Draf') }, ikon(p.terkunci ? 'archive' : 'x', 'kecil'), p.terkunci ? 'Arsipkan' : 'Tarik') : (p.status === 'Draf' && !p.terkunci ? null : h('button.btn.hantu.kecil', { type: 'button', onclick: () => ubahStatusPaket(p, p.status === 'Arsip' ? 'Terbit' : 'Arsip') }, ikon('archive', 'kecil'), p.status === 'Arsip' ? 'Terbitkan lagi' : 'Arsipkan')))))));
    };
    const pilih = (nama, opsi) => h('select.input', { style: { maxWidth: '200px' }, onchange: (e) => { f[nama] = e.target.value; gambar(); } }, opsi.map(o => h('option', { value: o[0] }, o[1])));
    el.appendChild(h('div.alat', pilih('jenis', [['', 'Semua jenis'], ['latihan', 'Latihan'], ['simulasi', 'Simulasi']]), pilih('status', [['', 'Semua status'], ['Draf', 'Draf'], ['Terbit', 'Terbit'], ['Arsip', 'Arsip']]),
      h('div.kanan', h('button.btn', { type: 'button', onclick: () => editorPaket(d, bank, null) }, ikon('plus'), 'Buat paket'))));
    el.appendChild(daftar);
    gambar();
  }
};
async function ubahStatusPaket(p, status) {
  const teks = { Terbit: ['Terbitkan paket?', 'Paket "' + p.judul + '" akan tampil untuk siswa kelas ' + p.kelas + '.', 'Terbitkan', false], Draf: ['Tarik paket?', 'Paket kembali menjadi draf dan tidak tampil untuk siswa.', 'Tarik', true], Arsip: ['Arsipkan paket?', 'Paket tidak tampil untuk siswa. Nilai yang sudah ada tetap tersimpan.', 'Arsipkan', true] }[status];
  if (!(await UI.konfirmasi(teks[0], teks[1], teks[2], teks[3]))) return;
  const r = await UI.jalankan(null, () => Api.tulis('terbitkanPaket', { id: p.id, status }, [['daftarPaket', {}]]));
  if (r.ok) Router.segarkan();
}
function keInputWaktu(s) { return s ? String(s).replace(' ', 'T').slice(0, 16) : ''; }
async function editorPaket(d, bank, p) {
  p = p || {};
  const terkunci = !!p.terkunci;
  const st = { jenis: p.jenis || 'latihan', soal: (p.soal || []).slice(), cari: '', elemen: '' };
  const peta = {}; bank.soal.forEach(s => { peta[s.id] = s; });
  const form = h('form', { novalidate: true, 'data-sunting': '1' });
  if (terkunci) form.appendChild(h('div', { style: { marginBottom: '12px' } }, UI.pesan('peringatan', 'Paket ini sudah dikerjakan ' + p.nHasil + ' kali. Soal, jenis, dan durasi terkunci. Judul, kelas, dan jadwal tetap bisa diubah. Salin paket untuk membuat versi baru.')));
  form.appendChild(UI.medan({ nama: 'judul', label: 'Judul paket', nilai: p.judul, placeholder: 'mis. Latihan Aljabar 2' }));
  const seg = h('div.segmen', { style: { marginBottom: '14px' } });
  const gambarSeg = () => { kosongkan(seg); [['latihan', 'Latihan (bisa diulang)'], ['simulasi', 'Simulasi TKA (sekali)']].forEach(j => seg.appendChild(h('button' + (st.jenis === j[0] ? '.aktif' : ''), { type: 'button', disabled: terkunci, onclick: () => { st.jenis = j[0]; const dur = form.querySelector('[name=durasi_menit]'); if (j[0] === 'simulasi' && !Number(dur.value)) dur.value = 75; gambarSeg(); } }, j[1]))); };
  gambarSeg();
  form.appendChild(h('div.medan', h('span.label', 'Jenis'), seg));
  form.appendChild(h('div.baris-form',
    UI.medan({ nama: 'elemen', label: 'Elemen (opsional)', tipe: 'select', nilai: p.elemen || '', pilihan: [['', 'Campuran / otomatis']].concat(Object.keys(d.elemen).map(k => [k, d.elemen[k]])) }),
    UI.medan({ nama: 'durasi_menit', label: 'Durasi (menit)', tipe: 'number', nilai: p.durasi_menit === undefined ? '' : p.durasi_menit, bantu: '0 atau kosong = tanpa batas waktu (latihan).', atribut: { min: 0, max: 300, disabled: terkunci } })));
  form.appendChild(h('div.baris-form',
    UI.medan({ nama: 'buka', label: 'Dibuka mulai', tipe: 'datetime-local', nilai: keInputWaktu(p.buka), bantu: 'Kosongkan agar langsung dibuka.' }),
    UI.medan({ nama: 'tenggat', label: 'Tenggat', tipe: 'datetime-local', nilai: keInputWaktu(p.tenggat), bantu: 'Tenggat masuk ke kalender siswa.' })));
  const kelasBoleh = d.kelas.length ? d.kelas : [];
  const kelasLama = String(p.kelas || '').split(',');
  form.appendChild(h('div.medan', { 'data-medan': 'kelas' }, h('span.label', 'Untuk kelas'), kelasBoleh.length ? h('div.pilihan-chip', kelasBoleh.map(k => h('label.chip', h('input', { type: 'checkbox', name: 'kelas', value: k, checked: kelasLama.indexOf(k) >= 0 || kelasLama.indexOf('SEMUA') >= 0 }), k))) : UI.pesan('peringatan', 'Akun Anda belum dihubungkan ke kelas ajar. Minta admin mengaturnya di Pengaturan.')));
  form.appendChild(h('label.cek', { style: { marginBottom: '14px' } }, h('input', { type: 'checkbox', name: 'acak_soal', value: '1', checked: p.acak_soal || (!p.id && false), disabled: terkunci }), 'Acak urutan soal untuk tiap siswa'));
  const dipilihEl = h('div'), bankEl = h('div', { style: { maxHeight: '320px', overflowY: 'auto', border: '1px solid var(--garis)', borderRadius: '10px' } }), info = h('span.kecil-t.tebal');
  const gambarSoal = () => { gambarDipilih(); gambarBank(); };
  const gambarDipilih = () => {
    kosongkan(dipilihEl);
    const perEl = {}; st.soal.forEach(id => { const e = (peta[id] || {}).elemen || '?'; perEl[e] = (perEl[e] || 0) + 1; });
    info.textContent = st.soal.length + ' soal dipilih' + (Object.keys(perEl).length ? ' (' + Object.keys(perEl).map(k => (ELEMEN[k] || k).split(' ')[0] + ' ' + perEl[k]).join(', ') + ')' : '') + (st.jenis === 'simulasi' && st.soal.length !== 30 ? ' · simulasi TKA biasanya 30 soal' : '');
    dipilihEl.appendChild(st.soal.length ? h('ol', { style: { margin: '0 0 10px', paddingLeft: '22px' } }, st.soal.map((id, i) => h('li', { style: { marginBottom: '6px' } }, h('div.baris', { style: { flexWrap: 'nowrap' } },
      h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, h('b', id + ' '), peta[id] ? String(peta[id].pertanyaan).slice(0, 90) : '(soal tidak ditemukan)'),
      terkunci ? null : [h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Naikkan', disabled: i === 0, onclick: () => { st.soal.splice(i - 1, 0, st.soal.splice(i, 1)[0]); gambarSoal(); } }, ikon('chev-l', 'kecil')),
        h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Hapus dari paket', onclick: () => { st.soal.splice(i, 1); gambarSoal(); } }, ikon('x', 'kecil'))])))) : h('p.redup.kecil-t', { style: { marginBottom: '10px' } }, 'Belum ada soal. Centang soal dari bank di bawah.'));
  };
  const gambarBank = () => {
    kosongkan(bankEl);
    if (terkunci) return;
    const q = st.cari.toLowerCase();
    const cocok = bank.soal.filter(s => s.status === 'Aktif' && (!st.elemen || s.elemen === st.elemen) && (!q || (s.id + ' ' + s.pertanyaan + ' ' + s.submateri).toLowerCase().indexOf(q) >= 0)).slice(0, 200);
    if (!cocok.length) bankEl.appendChild(h('p.redup.kecil-t', { style: { padding: '12px' } }, 'Tidak ada soal aktif yang cocok.'));
    cocok.forEach(s => bankEl.appendChild(h('label.cek', { style: { padding: '8px 12px', borderBottom: '1px solid var(--garis)', alignItems: 'flex-start' } }, h('input', { type: 'checkbox', checked: st.soal.indexOf(s.id) >= 0, onchange: (e) => { if (e.target.checked) st.soal.push(s.id); else st.soal = st.soal.filter(x => x !== s.id); gambarDipilih(); } }),
      h('span', h('b', s.id + ' '), UI.lencana(ELEMEN[s.elemen].split(' ')[0]), ' ', String(s.pertanyaan).slice(0, 120)))));
  };
  const acak = () => {
    const pilih = { B: 8, A: 8, G: 7, D: 7 };
    st.soal = [];
    Object.keys(pilih).forEach(e => { const kol = bank.soal.filter(s => s.status === 'Aktif' && s.elemen === e).map(s => s.id).sort(() => Math.random() - .5); st.soal = st.soal.concat(kol.slice(0, pilih[e])); });
    gambarSoal();
    if (st.soal.length < 30) UI.toast('Bank soal baru berisi ' + st.soal.length + ' soal aktif yang cocok. Tambah soal agar genap 30.', 'peringatan');
  };
  form.appendChild(h('div.medan', { 'data-medan': 'soal' }, h('div.baris.antara', h('span.label', 'Soal dalam paket'), info), dipilihEl,
    terkunci ? null : h('div.alat', { style: { margin: '6px 0 8px' } }, h('input.input', { type: 'search', placeholder: 'Cari soal di bank', oninput: (e) => { st.cari = e.target.value; gambarSoal(); } }),
      h('select.input', { style: { maxWidth: '200px' }, onchange: (e) => { st.elemen = e.target.value; gambarSoal(); } }, [h('option', { value: '' }, 'Semua elemen')].concat(Object.keys(d.elemen).map(k => h('option', { value: k }, d.elemen[k])))),
      h('button.btn.hantu.kecil', { type: 'button', onclick: acak }, ikon('refresh', 'kecil'), 'Pilih acak 30 soal TKA')),
    terkunci ? null : bankEl));
  gambarSoal();
  await UI.modal(p.id ? 'Ubah paket' : 'Buat paket', form, [{ teks: 'Batal', kelas: 'hantu' }, { teks: 'Simpan paket', ikon: 'check', aksi: async () => {
    const f = UI.dataForm(form);
    const data = { id: p.id || '', judul: f.judul, jenis: st.jenis, elemen: f.elemen, kelas: [].concat(f.kelas || []), durasi_menit: terkunci ? p.durasi_menit : Number(f.durasi_menit || 0), buka: f.buka, tenggat: f.tenggat, acak_soal: terkunci ? p.acak_soal : !!f.acak_soal, soal: st.soal };
    const r = await UI.jalankan(null, () => Api.tulis('simpanPaket', data, [['daftarPaket', {}]]), form);
    if (!r.ok) return false;
    Router.segarkan();
  } }], { lebar: true, wajib: true });
}

/* ---------------------------------------------------------------- nilai kelas */
HALAMAN['nilai-kelas'] = {
  judul: 'Nilai', peran: ['guru', 'wali', 'admin'],
  muat: (p) => { const d = {}; if (p.kelas) d.kelas = p.kelas; if (p.analisis) d.analisis = p.analisis; return [['nilaiKelas', d]]; },
  render(el, [d], p) {
    if (!d.kelas.length) { el.appendChild(h('div.kartu', UI.kosong('Belum ada kelas', 'Minta admin menghubungkan akun Anda ke kelas.'))); return; }
    el.appendChild(h('div.pilihan-chip', { style: { marginBottom: '16px' } }, d.kelas.map(k => h('a.chip' + (k === d.dipilih ? '.aktif' : ''), { href: '#/nilai-kelas?kelas=' + k + (p.analisis ? '&analisis=' + p.analisis : '') }, 'Kelas ' + k))));
    const paket = d.paket.filter(x => x.dikerjakan || x.jenis === 'simulasi' || true);
    el.appendChild(h('div.kartu', { style: { marginBottom: '20px' } }, h('div.kepala', h('h2', 'Paket untuk kelas ' + d.dipilih), UI.lencana(d.siswa.length + ' siswa')),
      paket.length ? h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', 'Paket'), h('th', 'Jenis'), h('th', 'Tenggat'), h('th.kanan', 'Dikerjakan'), h('th.kanan', 'Rata-rata'), h('th', ''))),
        h('tbody', paket.map(x => h('tr', h('td', x.judul), h('td', UI.lencana(x.jenis === 'simulasi' ? 'Simulasi' : x.jenis === 'tautan' ? 'Tautan' : 'Latihan', x.jenis === 'simulasi' ? 'ungu' : x.jenis === 'tautan' ? 'Menunggu' : 'info')), h('td', x.tenggat ? fmtTgl(x.tenggat, { pendek: true }) : '–'),
          h('td.kanan', x.dikerjakan + ' / ' + d.siswa.length), h('td.kanan.nilai-sel', fmtAngka(x.rata)),
          h('td.kanan', x.jenis === 'tautan' ? h('a.btn.hantu.kecil', { href: '#/tautan-nilai?id=' + x.id + '&kelas=' + d.dipilih }, 'Lihat nilai') : h('a.btn.hantu.kecil', { href: '#/nilai-kelas?kelas=' + d.dipilih + '&analisis=' + x.id }, 'Analisis soal')))))))
        : UI.kosong('Belum ada paket terbit', 'Paket yang diterbitkan untuk kelas ini akan muncul di sini.')));
    if (d.analisis) {
      const pk = d.paket.find(x => x.id === p.analisis) || {};
      el.appendChild(h('div.kartu', { style: { marginBottom: '20px' }, id: 'analisis' }, h('div.kepala', h('h2', 'Analisis soal: ' + (pk.judul || p.analisis)), h('a.btn.hantu.kecil', { href: '#/nilai-kelas?kelas=' + d.dipilih }, ikon('x', 'kecil'), 'Tutup')),
        d.analisis.length ? h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', 'No'), h('th', 'Soal'), h('th', 'Elemen'), h('th', 'Kunci'), h('th', 'Benar'), h('th', 'Jawaban siswa'))),
          h('tbody', d.analisis.map(a => h('tr', h('td', a.no), h('td', { style: { maxWidth: '380px' } }, rumus(a.pertanyaan)), h('td', UI.lencana(ELEMEN[a.elemen].split(' ')[0])), h('td.tebal', a.kunci),
            h('td', { style: { minWidth: '140px' } }, a.persen === null ? h('span.redup', 'Belum ada') : h('div', h('b', { style: { color: a.persen < 50 ? 'var(--bahaya)' : 'inherit' } }, a.persen + '%'), h('span.redup.kecil-t', ' (' + a.benar + '/' + a.jumlah + ')'), UI.progres(a.persen))),
            h('td.kecil-t', Object.keys(a.pilihan).sort().map(k => (k === '-' ? 'kosong' : k) + ': ' + a.pilihan[k]).join(' · ')))))))
          : h('p.redup', 'Belum ada kiriman untuk paket ini di kelas ' + d.dipilih + '.')));
      setTimeout(() => { const t = document.getElementById('analisis'); if (t) t.scrollIntoView({ behavior: 'smooth' }); }, 50);
    }
    const dikerjakan = d.paket.filter(x => x.dikerjakan);
    const cari = h('input.input', { type: 'search', placeholder: 'Cari nama siswa', oninput: () => isiTabel() });
    const badan = h('tbody');
    const isiTabel = () => {
      kosongkan(badan);
      const q = cari.value.toLowerCase();
      d.siswa.filter(s => !q || String(s.nama).toLowerCase().indexOf(q) >= 0).forEach(s => badan.appendChild(h('tr', h('td', h('a', { href: '#/nilai-siswa?nis=' + s.nis }, s.nama), h('div.redup.kecil-t', s.nis)), h('td.kanan.nilai-sel' + (s.rata !== null && s.rata < 60 ? '.rendah' : ''), fmtAngka(s.rata)),
        dikerjakan.map(x => { const n = s.nilai[x.id]; return h('td.kanan', n ? h('span', n.id ? h('a.nilai-sel' + (n.n < 60 ? '.rendah' : ''), { href: '#/pembahasan?id=' + n.id, title: 'Lihat jawaban' }, fmtAngka(n.n)) : h('span.nilai-sel' + (n.n < 60 ? '.rendah' : ''), { title: 'Dinilai guru (latihan tautan)' }, fmtAngka(n.n)), x.jenis === 'simulasi' && d.bolehBukaUlang ? h('button.btn.ikon-saja.kecil', { type: 'button', title: 'Buka ulang simulasi', 'aria-label': 'Buka ulang simulasi untuk ' + s.nama, style: { marginLeft: '4px', width: '30px', minHeight: '30px' }, onclick: () => bukaUlang(s, x, d) }, ikon('refresh', 'kecil')) : null) : h('span.redup', '–')); }),
        h('td', 'Lv ' + s.level), h('td.kecil-t', s.terakhirAkses ? fmtTgl(s.terakhirAkses, { pendek: true }) : h('span.redup', 'Belum')))));
    };
    isiTabel();
    el.appendChild(h('div.kartu', h('div.kepala', h('h2', 'Nilai siswa'), h('div.baris', { style: { gap: '6px' } },
      h('button.btn.hantu.kecil', { type: 'button', onclick: () => UI.unduhCSV('nilai-kelas-' + d.dipilih, [['NIS', 'Nama', 'Rata-rata'].concat(dikerjakan.map(x => x.judul)).concat(['EXP', 'Level', 'Rank'])].concat(d.siswa.map(s => [s.nis, s.nama, s.rata].concat(dikerjakan.map(x => s.nilai[x.id] ? s.nilai[x.id].n : '')).concat([s.exp, s.level, s.rank])))) }, ikon('download', 'kecil'), 'Unduh Excel'),
      h('button.btn.hantu.kecil', { type: 'button', onclick: () => window.print() }, ikon('printer', 'kecil'), 'Cetak PDF'))),
      h('div.alat', cari),
      d.siswa.length ? h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', 'Siswa'), h('th.kanan', 'Rata-rata'), dikerjakan.map(x => h('th.kanan', { title: x.judul }, x.judul.length > 18 ? x.judul.slice(0, 18) + '…' : x.judul)), h('th', 'Level'), h('th', 'Akses'))), badan))
        : UI.kosong('Belum ada siswa', 'Admin perlu mengisi data siswa kelas ini.')));
  }
};
async function bukaUlang(s, x, d) {
  if (!(await UI.konfirmasi('Buka ulang simulasi?', s.nama + ' dapat mengerjakan "' + x.judul + '" sekali lagi. Nilai lama tetap tercatat di riwayat.', 'Buka ulang'))) return;
  const r = await UI.jalankan(null, () => Api.tulis('bukaUlangSimulasi', { nis: s.nis, id_paket: x.id }, [['nilaiKelas', { kelas: d.dipilih }]]));
  if (r.ok) Router.segarkan();
}
HALAMAN['nilai-siswa'] = {
  judul: 'Nilai siswa', peran: ['guru', 'wali', 'admin'],
  muat: (p) => [['nilaiSiswa', { nis: p.nis }]],
  render(el, [d], p) {
    el.appendChild(h('div.baris', { style: { marginBottom: '14px' } }, h('button.btn.hantu.kecil', { type: 'button', onclick: () => history.back() }, ikon('chev-l', 'kecil'), 'Kembali'), h('h2', { style: { margin: 0 } }, d.siswa.nama + ' · ' + d.siswa.kelas)));
    HALAMAN.nilai.render(el, [d], p);
  }
};

/* ---------------------------------------------------------------- siswa kelas (wali, admin) */
HALAMAN.siswa = {
  judul: (me) => me.peran === 'admin' ? 'Data Siswa' : 'Siswa Kelas', peran: ['wali', 'admin', 'guru'],
  muat: (p, me) => [['daftarSiswa', p.kelas ? { kelas: p.kelas } : (me.peran === 'admin' ? { kelas: 'SEMUA' } : {})]],
  render(el, [d]) {
    const admin = Sesi.me.peran === 'admin';
    const pilihan = (admin ? ['SEMUA'] : []).concat(d.kelas);
    const cari = h('input.input', { type: 'search', placeholder: 'Cari nama atau NIS', oninput: () => isi() });
    const badan = h('tbody');
    const isi = () => {
      kosongkan(badan);
      const q = cari.value.toLowerCase();
      d.siswa.filter(s => !q || (s.nama + ' ' + s.nis).toLowerCase().indexOf(q) >= 0).forEach(s => badan.appendChild(h('tr', h('td', s.nis), h('td', h('a', { href: '#/nilai-siswa?nis=' + s.nis }, s.nama)), h('td', s.kelas),
        h('td', UI.lencana(s.akun, s.akun === 'Belum ada' ? 'Draf' : s.akun)), h('td.kecil-t', s.ortu.length ? s.ortu.join(', ') : h('span.redup', '–')),
        h('td.kanan.nilai-sel' + (s.rata !== null && s.rata < 60 ? '.rendah' : ''), fmtAngka(s.rata)), h('td', 'Lv ' + s.level + ' · ' + s.rank), h('td', bintangEl(Math.min(3, Math.round(s.bintang / Math.max(1, s.bintang) * 3)), 3), ' ', s.bintang), h('td.kecil-t', s.terakhirAkses ? fmtTgl(s.terakhirAkses, { pendek: true }) : h('span.redup', 'Belum')))));
    };
    isi();
    el.appendChild(h('div.pilihan-chip', { style: { marginBottom: '14px' } }, pilihan.map(k => h('a.chip' + (k === d.dipilih ? '.aktif' : ''), { href: '#/siswa?kelas=' + k }, k === 'SEMUA' ? 'Semua kelas' : 'Kelas ' + k))));
    el.appendChild(h('div.kartu', h('div.kepala', h('h2', (d.dipilih === 'SEMUA' ? 'Semua siswa' : 'Kelas ' + d.dipilih) + ' (' + d.siswa.length + ')'), h('div.baris', { style: { gap: '6px' } },
      admin ? h('button.btn.kecil', { type: 'button', onclick: () => imporSiswa() }, ikon('upload', 'kecil'), 'Impor data siswa') : null,
      h('button.btn.hantu.kecil', { type: 'button', onclick: () => UI.unduhCSV('siswa-' + d.dipilih, [['NIS', 'Nama', 'Kelas', 'Akun', 'Orang tua', 'Rata-rata', 'EXP', 'Level', 'Rank', 'Terakhir akses']].concat(d.siswa.map(s => [s.nis, s.nama, s.kelas, s.akun, s.ortu.join(', '), s.rata, s.exp, s.level, s.rank, s.terakhirAkses]))) }, ikon('download', 'kecil'), 'Unduh'))),
      h('div.alat', cari),
      d.siswa.length ? h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', 'NIS'), h('th', 'Nama'), h('th', 'Kelas'), h('th', 'Akun'), h('th', 'Orang tua'), h('th.kanan', 'Rata-rata'), h('th', 'Level'), h('th', 'Bintang'), h('th', 'Akses'))), badan))
        : UI.kosong('Belum ada data siswa', admin ? 'Impor NIS, nama, dan kelas dari spreadsheet sekolah.' : 'Admin belum mengisi data siswa kelas ini.', admin ? h('button.btn', { type: 'button', onclick: () => imporSiswa() }, ikon('upload'), 'Impor data siswa') : null)));
  }
};
async function imporSiswa() {
  const area = h('textarea.input', { rows: 8, placeholder: 'NIS\tNama\tKelas\n00101\tAndi Saputra\t9A' });
  const hasil = h('div');
  let siap = null;
  const urai = () => {
    const rows = UI.bacaTempel(area.value);
    if (rows.length && /nis/i.test(rows[0][0] || '')) rows.shift();
    return rows.map(r => ({ nis: r[0], nama: r[1], kelas: r[2] }));
  };
  await UI.modal('Impor data siswa', h('div', h('p.kecil-t', { style: { marginBottom: '8px' } }, 'Tempel tiga kolom dari spreadsheet: NIS, Nama, Kelas. NIS yang sudah ada akan diperbarui, bukan digandakan. Impor ini tidak membuat akun; buat akun lewat menu Akun.'), area, h('div', { style: { height: '10px' } }), hasil),
    [{ teks: 'Tutup', kelas: 'hantu' }, { teks: 'Periksa', kelas: 'garis', aksi: async () => {
      kosongkan(hasil); siap = urai();
      if (!siap.length) { hasil.appendChild(UI.pesan('galat', 'Belum ada baris yang ditempel.')); return false; }
      const r = await Api.panggil('imporSiswa', { periksa: true, baris: siap });
      if (!r.ok) { hasil.appendChild(UI.pesan('galat', r.pesan)); return false; }
      hasil.appendChild(r.data.salah.length ? h('div', UI.pesan('galat', r.data.salah.length + ' baris perlu diperbaiki.'), h('ul.kecil-t', r.data.salah.slice(0, 30).map(x => h('li', 'Baris ' + x.baris + ': ' + x.pesan)))) : UI.pesan('sukses', r.data.baru + ' siswa baru dan ' + r.data.ubah + ' diperbarui. Tekan Simpan.'));
      if (r.data.salah.length) siap = null;
      return false;
    } }, { teks: 'Simpan', ikon: 'check', aksi: async () => {
      if (!siap) { UI.toast('Tekan Periksa dulu dan perbaiki semua baris.', 'peringatan'); return false; }
      const r = await UI.jalankan(null, () => Api.tulis('imporSiswa', { baris: siap }, [['daftarSiswa', { kelas: 'SEMUA' }]]));
      if (!r.ok) return false;
      Router.segarkan();
    } }], { lebar: true });
}
