/* video.js: Materi Khusus. Video YouTube pembahasan soal cerita (kontekstual) TKA dari guru, per elemen. */
'use strict';

HALAMAN['materi-khusus'] = {
  judul: 'Materi Khusus', peran: ['siswa', 'ortu', 'guru', 'admin'],
  muat: (p, me) => [['daftarMateriKhusus', dataAnak(p, me, {})]],
  kerangka: [110, 260, 260],
  render(el, [d], p) {
    const peran = Sesi.me.peran, staf = peran === 'guru' || peran === 'admin', siswa = peran === 'siswa';
    const f = { el: d.elemen[p.el] ? p.el : '', cari: '', status: '' };
    if (peran === 'ortu') el.appendChild(pilihAnak(d.anak, d.siswa.nis, 'materi-khusus'));
    el.appendChild(h('div.kartu.materi-kepala', h('div.baris.antara',
      h('div', { style: { flex: 1, minWidth: '220px' } }, h('h2', { style: { margin: '0 0 4px' } }, 'Video pembahasan soal cerita TKA'),
        h('p.redup.kecil-t', staf ? 'Tempel tautan YouTube pembahasan soal cerita, pilih elemennya, lalu terbitkan untuk siswa.' : 'Gurumu membahas soal cerita TKA langkah demi langkah. Pilih elemen, lalu putar videonya.')),
      staf ? h('button.btn', { type: 'button', onclick: () => editorVideo(d, null) }, ikon('plus'), 'Tambah video') : null)));
    const chip = h('div.pilihan-chip'), daftar = h('div'), jumlah = {};
    d.video.forEach(v => { if (v.status !== 'Arsip') jumlah[v.elemen] = (jumlah[v.elemen] || 0) + 1; });
    const kode = Object.keys(d.elemen).filter(k => k !== 'U' || jumlah.U || staf);
    const gambarChip = () => { kosongkan(chip).append(...[['', 'Semua']].concat(kode.map(k => [k, d.elemen[k] + (jumlah[k] ? ' (' + jumlah[k] + ')' : '')])).map(([k, t]) => h('button.chip' + (f.el === k ? '.aktif' : ''), { type: 'button', 'aria-pressed': f.el === k ? 'true' : 'false', onclick: () => { f.el = k; gambarChip(); gambar(); } }, t))); };
    const kartu = (v, i, sama) => {
      const tonton = h('button.btn.kecil', { type: 'button' });
      const atur = (ya) => { kosongkan(tonton).append(ikon('check', 'kecil'), ya ? 'Sudah ditonton' : 'Tandai sudah ditonton'); tonton.disabled = ya; tonton.classList.toggle('garis', ya); };
      atur(!!v.sudah);
      tonton.onclick = async () => { const r = await UI.jalankan(tonton, () => Api.tulis('tandaiDitonton', { id: v.id })); if (r.ok) { v.sudah = true; atur(true); } };
      return h('article.kartu.v-kartu', { 'data-video': v.id },
        pemutarVideo(v.youtube_id, v.judul),
        h('div.baris', { style: { gap: '6px' } }, UI.lencana(d.elemen[v.elemen], 'info'), staf ? UI.lencana(v.status, v.status) : null, staf && v.kelas !== 'SEMUA' ? UI.lencana('Kelas ' + v.kelas) : null, staf && v.laporan ? UI.lencana(v.laporan + ' siswa melaporkan rusak', 'Ditolak') : null),
        v.penjelasan ? h('p.kecil-t', { style: { whiteSpace: 'pre-line' } }, teksTebal(v.penjelasan)) : null,
        h('p.redup.kecil-t', [v.guru, staf ? 'ditonton ' + v.ditonton + ' siswa' : ''].filter(Boolean).join(' · ')),
        h('div.baris', { style: { gap: '6px' } }, siswa ? tonton : null,
          v.id_materi && v.materi ? h('a.btn.hantu.kecil', { href: '#/materi-baca?id=' + v.id_materi + tautanAnak(p) }, ikon('book', 'kecil'), 'Buka materinya') : null,
          siswa ? h('button.btn.hantu.kecil', { type: 'button', onclick: async (e) => { const t = e.currentTarget; if (!(await UI.konfirmasi('Laporkan video rusak?', 'Gunakan bila video tidak bisa diputar. Guru akan memeriksanya.', 'Laporkan'))) return; const r = await UI.jalankan(t, () => Api.tulis('laporkanVideo', { id: v.id })); if (r.ok) t.disabled = true; } }, ikon('flag', 'kecil'), 'Video rusak') : null),
        staf && v.bolehUbah ? h('div.baris.ppt-atur', { style: { gap: '4px' } },
          f.el && !f.cari && !f.status ? [h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Naikkan ' + v.judul, disabled: !i, onclick: () => geserVideo(sama, i, -1) }, ikon('chev-l', 'kecil putar-90')), h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Turunkan ' + v.judul, disabled: i === sama.length - 1, onclick: () => geserVideo(sama, i, 1) }, ikon('chev-r', 'kecil putar-90'))] : null,
          h('button.btn.hantu.kecil', { type: 'button', onclick: () => editorVideo(d, v) }, ikon('edit', 'kecil'), 'Ubah'),
          v.status !== 'Terbit' ? h('button.btn.kecil', { type: 'button', onclick: () => statusVideo(v, 'Terbit') }, ikon('send', 'kecil'), 'Terbitkan') : h('button.btn.hantu.kecil', { type: 'button', onclick: () => statusVideo(v, 'Draf') }, 'Tarik'),
          v.status !== 'Arsip' ? h('button.btn.ikon-saja.kecil', { type: 'button', title: 'Arsipkan', 'aria-label': 'Arsipkan ' + v.judul, onclick: () => statusVideo(v, 'Arsip') }, ikon('archive', 'kecil')) : null) : null);
    };
    const gambar = () => {
      const q = f.cari.toLowerCase();
      const sesuai = d.video.filter(v => (!f.el || v.elemen === f.el) && (f.status ? v.status === f.status : v.status !== 'Arsip') && (!q || (v.judul + ' ' + v.penjelasan + ' ' + v.materi).toLowerCase().indexOf(q) >= 0));
      kosongkan(daftar).appendChild(sesuai.length ? h('div.kisi.kisi-2', sesuai.map((v, i) => kartu(v, i, sesuai)))
        : h('div.kartu', UI.kosong(d.video.length ? 'Tidak ada video yang cocok' : 'Belum ada video', staf ? 'Tekan Tambah video, lalu tempel tautan YouTube.' : 'Video dari guru akan muncul di sini.')));
    };
    let jeda;
    el.appendChild(h('div', { style: { margin: '16px 0 12px' } }, chip));
    if (d.video.length) el.appendChild(h('div.alat', h('input.input', { type: 'search', placeholder: 'Cari judul video', 'aria-label': 'Cari video', oninput: (e) => { clearTimeout(jeda); const v = e.target.value.trim(); jeda = setTimeout(() => { f.cari = v; gambar(); }, 200); } }),
      staf ? h('select.input', { 'aria-label': 'Status', onchange: (e) => { f.status = e.target.value; gambar(); } }, [['', 'Draf dan terbit'], ['Terbit', 'Terbit'], ['Draf', 'Draf'], ['Arsip', 'Arsip']].map(o => h('option', { value: o[0] }, o[1]))) : null));
    el.appendChild(daftar);
    gambarChip(); gambar();
  }
};
async function geserVideo(sama, i, arah) {
  const ids = sama.map(v => v.id); ids.splice(i + arah, 0, ids.splice(i, 1)[0]);
  const r = await UI.jalankan(null, () => Api.tulis('urutkanMateriKhusus', { ids }));
  if (r.ok) Router.segarkan();
}
async function statusVideo(v, status) {
  const t = { Terbit: ['Terbitkan video?', '"' + v.judul + '" akan tampil di menu Materi Khusus siswa.', 'Terbitkan', false], Draf: ['Tarik video?', 'Video tidak tampil untuk siswa sampai diterbitkan lagi.', 'Tarik', true], Arsip: ['Arsipkan video?', 'Video disembunyikan dari siswa dan dari daftar.', 'Arsipkan', true] }[status];
  if (!(await UI.konfirmasi(t[0], t[1], t[2], t[3]))) return;
  const r = await UI.jalankan(null, () => Api.tulis('ubahStatusMateriKhusus', { id: v.id, status }));
  if (r.ok) Router.segarkan();
}
/** Chip pilihan kelas; dipakai juga oleh Edit Materi. */
function medanKelas(kelas, lama) {
  const wadah = h('div.pilihan-chip'), l = String(lama || 'SEMUA').split(',');
  [['SEMUA', 'Semua kelas']].concat(kelas.map(k => [k, k])).forEach(([k, t]) => wadah.appendChild(h('label.chip', h('input', { type: 'checkbox', name: 'kelas', value: k, checked: l.indexOf(k) >= 0, onchange: (e) => {
    // "Semua kelas" dan pilihan kelas tertentu saling meniadakan
    $$('input', wadah).forEach(x => { if (e.target.checked && x !== e.target && (k === 'SEMUA' || x.value === 'SEMUA')) x.checked = false; });
  } }), t)));
  return h('div.medan', { 'data-medan': 'kelas' }, h('span.label', 'Untuk kelas'), wadah);
}
const kelasTerpilih = el => { const k = $$('input[name=kelas]:checked', el).map(x => x.value); return !k.length || k.indexOf('SEMUA') >= 0 ? ['SEMUA'] : k; };
async function editorVideo(d, v) {
  v = v || {};
  const form = h('form', { novalidate: true, 'data-sunting': '1' }), lihat = h('div.m-video');
  const url = UI.medan({ nama: 'url', label: 'Tautan YouTube', tipe: 'url', nilai: v.youtube_id ? 'https://youtu.be/' + v.youtube_id : '', placeholder: 'https://youtu.be/... atau https://www.youtube.com/watch?v=...', bantu: 'Video boleh berstatus Publik atau Tidak Publik (unlisted). Video Pribadi tidak bisa diputar siswa.' });
  let lalu = null;
  const cek = () => { const id = idYoutube(url.querySelector('input').value); if (id === lalu) return; lalu = id; kosongkan(lihat); if (id) lihat.append(...pemutarVideo(id, '')); };
  url.querySelector('input').addEventListener('input', cek); cek();
  const materi = h('select.input', { name: 'id_materi', id: 'f-id_materi' });
  const el = UI.medan({ nama: 'elemen', label: 'Elemen', tipe: 'select', nilai: v.elemen || 'B', pilihan: ['B', 'A', 'G', 'D', 'U'].map(k => [k, d.elemen[k]]) });
  const isiMateri = () => { const k = el.querySelector('select').value; kosongkan(materi).append(h('option', { value: '' }, 'Tidak dikaitkan'), ...d.materi.filter(m => m.elemen === k).map(m => h('option', { value: m.id, selected: m.id === v.id_materi }, m.judul))); };
  el.querySelector('select').addEventListener('change', isiMateri); isiMateri();
  form.append(url, lihat, UI.medan({ nama: 'judul', label: 'Judul video', nilai: v.judul, placeholder: 'mis. Soal cerita perbandingan: resep kue' }),
    h('div.baris-form', el, h('div.medan', h('label', { for: 'f-id_materi' }, 'Materi terkait (opsional)'), materi)),
    UI.medan({ nama: 'penjelasan', label: 'Penjelasan singkat (opsional)', tipe: 'textarea', baris: 3, nilai: v.penjelasan, placeholder: 'Soal apa yang dibahas dan apa yang perlu diperhatikan siswa.' }),
    medanKelas(d.kelas, v.kelas),
    UI.medan({ nama: 'status', label: 'Status', tipe: 'select', nilai: v.status || 'Terbit', pilihan: [['Terbit', 'Terbit untuk siswa'], ['Draf', 'Draf (belum tampil)'], ['Arsip', 'Arsip']] }));
  await UI.modal(v.id ? 'Ubah video' : 'Tambah video', form, [{ teks: 'Batal', kelas: 'hantu' }, { teks: 'Simpan video', ikon: 'check', aksi: async () => {
    const x = UI.dataForm(form);
    if (!idYoutube(x.url)) { UI.galatForm(form, { url: 'Tautan harus dari YouTube, misalnya https://youtu.be/...' }); return false; }
    const r = await UI.jalankan(null, () => Api.tulis('simpanMateriKhusus', { id: v.id || '', judul: x.judul, elemen: x.elemen, id_materi: x.id_materi, kelas: kelasTerpilih(form), url: x.url, penjelasan: x.penjelasan, status: x.status }), form);
    if (!r.ok) return false;
    setTimeout(() => Router.segarkan(), 0);
  } }]);
}
