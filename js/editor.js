/* editor.js: halaman Edit Materi (guru, admin). Isi materi disusun sebagai blok; pratinjaunya memakai tampilan yang sama dengan siswa. */
'use strict';

const BLOK_BARU = {
  judul: () => ({ t: 'judul', teks: '' }), teks: () => ({ t: 'teks', teks: '' }), daftar: () => ({ t: 'daftar', urut: false, butir: [''] }), rumus: () => ({ t: 'rumus', baris: [''] }),
  hitung: () => ({ t: 'hitung', baris: [''] }), contoh: () => ({ t: 'contoh', soal: '', langkah: [''], jawab: '' }), tips: () => ({ t: 'tips', teks: '' }), gambar: () => ({ t: 'gambar', id: '', ket: '', lebar: 'sedang', posisi: 'tengah' }),
  alat: () => ({ t: 'alat', nama: 'garis-bilangan', atur: '' }), video: () => ({ t: 'video', url: '', judul: '' }), cek: () => ({ t: 'cek', soal: '', opsi: ['', '', '', ''], kunci: 'A', jelas: '' })
};
const IKON_BLOK = { judul: 'flag', teks: 'file', daftar: 'list', rumus: 'sigma', hitung: 'bar', contoh: 'edit', tips: 'star', gambar: 'image', alat: 'target', video: 'video', cek: 'check' };
/** Tombol sisip: [label, nama, sebelum, sesudah]; teks terpilih dibungkus. */
const SISIP = [['B', 'Tebal', '**', '**'], ['a/b', 'Pecahan bersusun', '{', '/}'], ['x²', 'Pangkat', '^{', '}'], ['xₙ', 'Indeks bawah', '_{', '}'], ['√', 'Akar', '√(', ')'], ['×', 'Kali', ' × ', ''], ['−', 'Minus', '−', ''], ['=', 'Sama dengan di baris baru', '\n= ', ''], ['π', 'Pi', 'π', ''], ['°', 'Derajat', '°', ''], ['≤', 'Kurang dari sama dengan', ' ≤ ', ''], ['≥', 'Lebih dari sama dengan', ' ≥ ', '']];
/** Pecahan menyamping (3/4, a/b) di luar { } dan bukan satuan m/s atau alamat web → {3/4}. */
function susunPecahan(s) {
  return s.split(/(\{[^{}]*\}|https?:\/\/\S+)/).map((x, i) => i % 2 ? x : x.replace(/(^|[^\w{}\/,.])(\d+|[a-z])\/(\d+|[a-z])(?![\w\/}])/g, (t, d, p, q) => p + '/' + q === 'm/s' ? t : d + '{' + p + '/' + q + '}')).join('');
}

/** Pemeriksaan sebelum terbit. Hasil: [{i, teks, tingkat, perbaiki?}] */
function periksaBlok(blok) {
  const out = [], kata = b => [b.teks, b.soal, b.jawab, b.jelas].concat(b.butir || [], b.baris || [], b.langkah || [], b.opsi || []).filter(Boolean);
  const petaTeks = (b, fn) => { ['teks', 'soal', 'jawab', 'jelas'].forEach(k => { if (b[k]) b[k] = fn(b[k]); }); ['butir', 'baris', 'langkah', 'opsi'].forEach(k => { if (b[k]) b[k] = b[k].map(fn); }); };
  blok.forEach((b, i) => {
    const s = kata(b), nama = JENIS_BLOK[b.t];
    if (s.some(x => susunPecahan(x) !== x)) out.push({ i, tingkat: 'saran', teks: nama + ': ada pecahan yang masih ditulis menyamping.', perbaiki: ['Jadikan bersusun', () => petaTeks(b, susunPecahan)] });
    s.forEach(x => { if ((x.match(/\{/g) || []).length !== (x.match(/\}/g) || []).length) out.push({ i, tingkat: 'salah', teks: nama + ': tanda kurung kurawal { } tidak berpasangan.' }); });
    if (b.t === 'gambar') { if (!b.id) out.push({ i, tingkat: 'salah', teks: 'Gambar belum dipilih.' }); else if (!b.ket.trim()) out.push({ i, tingkat: 'saran', teks: 'Gambar belum punya keterangan. Keterangan membantu siswa yang memakai pembaca layar.' }); }
    if (b.t === 'video' && !idYoutube(b.url)) out.push({ i, tingkat: 'salah', teks: 'Tautan video bukan alamat YouTube yang dikenali.' });
    if (b.t === 'alat' && !ALAT[b.nama]) out.push({ i, tingkat: 'salah', teks: 'Alat peraga "' + b.nama + '" tidak dikenal.' });
    if (b.t === 'cek') { const n = b.opsi.filter(x => x.trim()).length; if (n < 2) out.push({ i, tingkat: 'salah', teks: 'Cek pemahaman perlu paling sedikit dua pilihan.' }); else if (!b.kunci || !(b.opsi[b.kunci.charCodeAt(0) - 65] || '').trim()) out.push({ i, tingkat: 'salah', teks: 'Cek pemahaman belum punya kunci jawaban.' }); }
    if (b.t === 'contoh' && !b.langkah.some(x => x.trim())) out.push({ i, tingkat: 'saran', teks: 'Contoh soal belum punya langkah penyelesaian.' });
  });
  return out;
}

HALAMAN['edit-materi'] = {
  judul: 'Edit Materi', peran: ['guru', 'admin'],
  muat: () => [['kelolaMateri', {}]],
  kerangka: [80, 520],
  render(el, [d], p) {
    const m = p.id ? d.materi.find(x => x.id === p.id) : { id: '', judul: '', elemen: ELEMEN[p.el] && p.el !== 'X' ? p.el : 'B', kelas: 'SEMUA', status: 'Draf', isi: '', versi: 0, lampiran: [] };
    if (!m) { el.appendChild(h('div.kartu', UI.kosong('Materi tidak ditemukan', 'Mungkin sudah dihapus.', h('a.btn', { href: '#/kelola-materi' }, 'Kembali ke daftar')))); return; }
    App.judul(m.id ? 'Edit Materi' : 'Tambah Materi');
    const kunciDraf = 'tka_draf_materi_' + Sesi.me.id + '_' + (m.id || 'baru');
    let blok = uraiBlok(m.isi), versi = m.versi, penanda = false, medanAktif = null, jeda, buka = -1;
    if (!m.id && !blok.length) blok = [BLOK_BARU.judul(), BLOK_BARU.teks()];
    const akar = h('div.ed', { 'data-tab': 'edit' });

    /* ---------- kepala: judul, elemen, kelas */
    const kepala = h('form.kartu.ed-meta', { novalidate: true, onsubmit: e => e.preventDefault(), oninput: () => ubah(), onchange: () => ubah() },
      UI.medan({ nama: 'judul', label: 'Judul subbab', nilai: m.judul, placeholder: 'mis. Perbandingan Senilai', atribut: { maxlength: 120 } }),
      h('div.baris-form', UI.medan({ nama: 'elemen', label: 'Elemen', tipe: 'select', nilai: m.elemen, pilihan: ['U', 'B', 'A', 'G', 'D'].map(k => [k, ELEMEN[k]]) }), medanKelas(Sesi.me.peran === 'admin' ? d.semuaKelas : d.kelas, m.kelas)));
    const nilaiMeta = () => ({ judul: kepala.querySelector('[name=judul]').value.trim(), elemen: kepala.querySelector('[name=elemen]').value, kelas: kelasTerpilih(kepala) });

    /* ---------- daftar blok */
    const wadah = h('div.ed-blok'), alatTulis = h('div.ed-alat', { role: 'toolbar', 'aria-label': 'Sisipkan ke teks' }), hasilCek = h('div'), pratinjau = h('div.ed-pratinjau'), spanduk = h('div');
    const ta = h('textarea.input.mono', { name: 'penanda', rows: 24, spellcheck: 'false', 'aria-label': 'Isi materi dalam penanda' });
    ta.addEventListener('focus', () => { medanAktif = ta; });
    ta.addEventListener('input', () => { blok = uraiBlok(ta.value); ubah(); });
    const isiKini = () => penanda ? ta.value.trim() : tulisBlok(blok);
    const teksPratinjau = () => {
      const t = isiKini(), x = nilaiMeta();
      kosongkan(pratinjau).append(h('h2.materi-jdl', x.judul || 'Judul subbab'), t ? isiMateriEl(t) : h('p.redup', 'Pratinjau tampil di sini saat Anda menulis.'));
      const c = periksaBlok(uraiBlok(t));
      kosongkan(hasilCek);
      if (c.length) hasilCek.appendChild(h('div.ed-cek', h('b', c.length + ' hal perlu dilihat'), h('ul', c.map(k => h('li.' + k.tingkat, h('span', k.teks), penanda ? null : [
        h('button.btn.hantu.kecil', { type: 'button', onclick: () => { buka = k.i; gambarBlok(); const e = wadah.children[k.i]; if (e) e.scrollIntoView({ block: 'center' }); } }, 'Tunjukkan'),
        k.perbaiki ? h('button.btn.kecil', { type: 'button', onclick: () => { blok = uraiBlok(tulisBlok(blok)); const u = periksaBlok(blok).find(y => y.i === k.i && y.perbaiki); if (u) u.perbaiki[1](); gambarBlok(); ubah(); } }, k.perbaiki[0]) : null])))));
    };
    /** Dipanggil setiap ada perubahan: draf lokal + pratinjau. */
    const ubah = () => {
      akar.dataset.sunting = '1';
      clearTimeout(jeda);
      jeda = setTimeout(() => { Simpan.set(kunciDraf, Object.assign(nilaiMeta(), { isi: isiKini(), versi, t: Date.now() })); infoDraf.textContent = 'Tersimpan di perangkat ini. Belum dikirim ke portal.'; teksPratinjau(); }, 350);
    };
    const tumbuh = t => { t.style.height = 'auto'; t.style.height = Math.max(44, t.scrollHeight + 2) + 'px'; };
    const area = (nilai, label, simpan, o) => {
      const t = h('textarea.input', Object.assign({ rows: 1, 'aria-label': label, placeholder: label }, o || {})); t.value = nilai || '';
      t.addEventListener('focus', () => { medanAktif = t; }); t.addEventListener('input', () => { simpan(t.value); tumbuh(t); ubah(); });
      requestAnimationFrame(() => tumbuh(t));
      return t;
    };
    const baris = (label, node, bantu) => h('div.ed-medan', h('span.label', label), node, bantu ? h('span.bantu', bantu) : null);
    const ISI = {
      judul: b => area(b.teks, 'Judul bagian', v => { b.teks = v; }),
      teks: b => area(b.teks, 'Tulis penjelasan', v => { b.teks = v; }),
      tips: b => area(b.teks, 'Tulis tips singkat', v => { b.teks = v; }),
      daftar: b => [area(b.butir.join('\n'), 'Satu butir per baris', v => { b.butir = v.split('\n'); }), h('label.ed-centang', h('input', { type: 'checkbox', checked: b.urut, onchange: e => { b.urut = e.target.checked; ubah(); } }), 'Bernomor')],
      rumus: b => baris('Satu rumus per baris', area(b.baris.join('\n'), 'L = p × l', v => { b.baris = v.split('\n'); })),
      hitung: b => baris('Satu "=" per baris', area(b.baris.join('\n'), '{3/4}\n= 0,75\n= 75%', v => { b.baris = v.split('\n'); }, { rows: 3 }), 'Tambahkan alasan di ujung baris dengan // alasan'),
      contoh: b => {
        const kotak = h('div.tumpuk', { style: { gap: '8px' } });
        const isi = () => kosongkan(kotak).append(...b.langkah.map((x, i) => h('div.ed-langkah', h('b', String(i + 1)), area(x, 'Langkah ' + (i + 1), v => { b.langkah[i] = v; }), h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Hapus langkah ' + (i + 1), onclick: () => { b.langkah.splice(i, 1); isi(); ubah(); } }, ikon('x', 'kecil')))),
          h('button.btn.hantu.kecil', { type: 'button', onclick: () => { b.langkah.push(''); isi(); const t = $$('textarea', kotak).pop(); t.focus(); } }, ikon('plus', 'kecil'), 'Tambah langkah'));
        isi();
        return [baris('Soal', area(b.soal, 'Tulis soal contoh', v => { b.soal = v; })), baris('Langkah penyelesaian', kotak, 'Tulis "=" berikutnya di baris baru.'), baris('Jawaban', area(b.jawab, 'Jawaban akhir', v => { b.jawab = v; }))];
      },
      gambar: b => {
        const lihat = h('div.ed-gambar'), isi = () => kosongkan(lihat).appendChild(b.id ? Gambar.el(b.id, b.ket) : h('p.redup', 'Belum ada gambar.'));
        isi();
        const berkas = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
          const f0 = berkas.files[0]; berkas.value = ''; if (!f0) return;
          const data = await Gambar.perkecil(f0).catch(() => null);
          if (!data) { UI.toast('Berkas gambar tidak bisa dibaca.', 'galat'); return; }
          const r = await UI.jalankan(tombol, () => Api.panggil('unggahGambar', { data }));
          if (r.ok) { Gambar.mem[r.data.id] = data; b.id = r.data.id; isi(); ubah(); }
        } });
        const tombol = h('button.btn.garis.kecil', { type: 'button', onclick: () => berkas.click() }, ikon('upload', 'kecil'), b.id ? 'Ganti gambar' : 'Pilih gambar');
        const pilih = (k, label, o) => h('label.ed-medan', h('span.label', label), h('select.input', { onchange: e => { b[k] = e.target.value; ubah(); } }, o.map(x => h('option', { value: x, selected: b[k] === x }, x[0].toUpperCase() + x.slice(1)))));
        return [lihat, tombol, berkas, baris('Keterangan gambar', area(b.ket, 'mis. Segitiga siku-siku ABC', v => { b.ket = v; })), h('div.baris-form', pilih('lebar', 'Lebar', ['kecil', 'sedang', 'penuh']), pilih('posisi', 'Posisi', ['kiri', 'tengah', 'kanan']))];
      },
      alat: b => {
        const lihat = h('div'), isi = () => kosongkan(lihat).appendChild(alatEl(b.nama, b.atur, { saatUbah: s => { b.atur = tulisAtur(b.nama, s); ubah(); } }));
        isi();
        return [h('label.ed-medan', h('span.label', 'Alat peraga'), h('select.input', { onchange: e => { b.nama = e.target.value; b.atur = ''; isi(); ubah(); } }, ALAT_DAFTAR.map(x => h('option', { value: x[0], selected: x[0] === b.nama }, x[1])))), h('p.redup.kecil-t', 'Gerakkan alat di bawah untuk menentukan tampilan awal yang dilihat siswa.'), lihat];
      },
      video: b => {
        const lihat = h('div.m-video'); let lalu = '';
        const isi = () => { const id = idYoutube(b.url); if (id === lalu) return; lalu = id; kosongkan(lihat); if (id) lihat.append(...pemutarVideo(id, '')); };
        isi();
        return [baris('Tautan YouTube', area(b.url, 'https://youtu.be/...', v => { b.url = v.trim(); isi(); })), lihat, baris('Judul video', area(b.judul, 'Judul video', v => { b.judul = v; }))];
      },
      cek: b => {
        while (b.opsi.length < 4) b.opsi.push('');
        const nama = 'k' + Math.random().toString(36).slice(2);
        return [baris('Pertanyaan', area(b.soal, 'Tulis pertanyaan', v => { b.soal = v; })), baris('Pilihan (tandai yang benar)', h('div.tumpuk', { style: { gap: '6px' } }, b.opsi.map((x, i) => { const k = String.fromCharCode(65 + i); return h('div.ed-langkah', h('input', { type: 'radio', name: nama, checked: b.kunci === k, 'aria-label': 'Pilihan ' + k + ' benar', onchange: () => { b.kunci = k; ubah(); } }), area(x, 'Pilihan ' + k, v => { b.opsi[i] = v; })); }))), baris('Penjelasan', area(b.jelas, 'Muncul setelah siswa menjawab benar', v => { b.jelas = v; }))];
      }
    };
    const ringkas = b => (b.teks || b.soal || (b.butir || b.baris || []).join(' · ') || b.ket || b.judul || (b.t === 'alat' && ALAT[b.nama] ? ALAT[b.nama].judul : '') || '(kosong)').replace(/\*\*/g, '').replace(/\n/g, ' ').slice(0, 160);
    const pindah = (i, j) => { if (j < 0 || j >= blok.length || i === j) return; blok.splice(j, 0, blok.splice(i, 1)[0]); if (buka === i) buka = j; else buka = -1; gambarBlok(); ubah(); };
    let seret = -1;
    const gambarBlok = () => {
      kosongkan(wadah).append(...blok.map((b, i) => {
        const terbuka = buka === i, nama = JENIS_BLOK[b.t] + ' ke-' + (i + 1);
        const k = h('section.ed-kartu' + (terbuka ? '.buka' : ''), { 'data-t': b.t, ondragover: e => { if (seret >= 0) { e.preventDefault(); k.classList.add('tuju'); } }, ondragleave: () => k.classList.remove('tuju'), ondrop: e => { e.preventDefault(); const a = seret; seret = -1; pindah(a, i); } },
          h('div.ed-kepala', h('span.ed-pegang', { draggable: 'true', title: 'Tarik untuk memindahkan', 'aria-hidden': 'true', ondragstart: e => { seret = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); }, ondragend: () => { seret = -1; } }, '⠿'),
            h('button.ed-nama', { type: 'button', 'aria-expanded': terbuka ? 'true' : 'false', onclick: () => { buka = terbuka ? -1 : i; gambarBlok(); } }, ikon(IKON_BLOK[b.t], 'kecil'), h('b', JENIS_BLOK[b.t]), terbuka ? null : h('span.redup', teksTebal(ringkas(b)))),
            h('div.ed-tombol', h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Naikkan ' + nama, disabled: !i, onclick: () => pindah(i, i - 1) }, ikon('chev-l', 'kecil putar-90')), h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Turunkan ' + nama, disabled: i === blok.length - 1, onclick: () => pindah(i, i + 1) }, ikon('chev-r', 'kecil putar-90')),
              h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Hapus ' + nama, onclick: () => { const [x] = blok.splice(i, 1); buka = -1; gambarBlok(); ubah(); urung(x, i); } }, ikon('trash', 'kecil')))),
          terbuka ? h('div.ed-isi', ISI[b.t](b), h('div.ed-sisip', h('button.btn.hantu.kecil', { type: 'button', onclick: () => pilihBlok(i + 1) }, ikon('plus', 'kecil'), 'Tambah blok di bawah ini'))) : null);
        return k;
      }), h('button.btn.garis.ed-tambah', { type: 'button', onclick: () => pilihBlok(blok.length) }, ikon('plus'), 'Tambah blok'));
    };
    const urung = (x, i) => { const t = h('div.toast', ikon('trash'), h('div', JENIS_BLOK[x.t] + ' dihapus. '), h('button.btn.kecil', { type: 'button', onclick: () => { t.remove(); blok.splice(i, 0, x); gambarBlok(); ubah(); } }, 'Urungkan')); $('#toast').appendChild(t); setTimeout(() => t.remove(), 7000); };
    const pilihBlok = (posisi) => {
      const isi = h('div.ed-jenis', Object.keys(JENIS_BLOK).map(t => h('button', { type: 'button', 'data-jenis': t, onclick: () => { blok.splice(posisi, 0, BLOK_BARU[t]()); buka = posisi; isi.closest('.modal-latar').remove(); gambarBlok(); ubah(); const e = wadah.children[posisi]; e.scrollIntoView({ block: 'center' }); const a = e.querySelector('.ed-isi textarea, .ed-isi select, .ed-isi input'); if (a) a.focus(); } }, ikon(IKON_BLOK[t]), h('span', JENIS_BLOK[t]))));
      UI.modal('Tambah blok', isi, null, { tanpaFokus: true });
    };
    SISIP.forEach(([l, nama, a, z]) => alatTulis.appendChild(h('button.btn.hantu.kecil', { type: 'button', title: nama, 'aria-label': nama, onmousedown: e => e.preventDefault(), onclick: () => {
      const t = medanAktif && document.contains(medanAktif) ? medanAktif : null;
      if (!t) { UI.toast('Buka salah satu blok dan klik kotak teksnya dulu.', 'peringatan'); return; }
      const i = t.selectionStart, j = t.selectionEnd, v = t.value, isi = v.slice(i, j);
      t.value = v.slice(0, i) + a + isi + z + v.slice(j);
      // kursor: pecahan kosong → di pembilang; pecahan dari teks terpilih → di penyebut
      const pos = i + a.length + isi.length + (z === '/}' && isi ? 1 : z && isi ? z.length : 0);
      t.focus(); t.setSelectionRange(pos, pos); t.dispatchEvent(new Event('input', { bubbles: true }));
    } }, l)));

    /* ---------- simpan */
    const infoDraf = h('span.redup.kecil-t', { 'aria-live': 'polite' });
    const simpan = async (tombol, status, paksa) => {
      const x = nilaiMeta(), isi = isiKini();
      if (status === 'Terbit' && !paksa) {
        const salah = periksaBlok(uraiBlok(isi)).filter(k => k.tingkat === 'salah');
        if (salah.length && !(await UI.konfirmasi('Masih ada yang perlu diperbaiki', salah.map(k => k.teks).join(' '), 'Tetap simpan'))) return;
      }
      clearTimeout(jeda);
      tombol.disabled = true; tombol.setAttribute('aria-busy', 'true');
      const r = await Api.tulis('simpanMateri', { id: m.id, judul: x.judul, elemen: x.elemen, kelas: x.kelas, status, isi, versi, paksa: !!paksa }, [['kelolaMateri', {}]]);
      tombol.disabled = false; tombol.removeAttribute('aria-busy');
      if (r.ok) {
        Simpan.hapus(kunciDraf); delete akar.dataset.sunting;
        UI.toast(status === 'Terbit' ? 'Materi tersimpan dan tampil untuk siswa.' : 'Draf tersimpan di portal.', 'sukses');
        versi = r.data.versi; m.status = status;
        if (!m.id) Router.ke('edit-materi', { id: r.data.id }); else { infoDraf.textContent = 'Tersimpan di portal (versi ' + versi + ').'; aturTombol(); }
        return;
      }
      if (r.rinci && r.rinci.bentrok) {
        const v = await UI.modal('Materi ini sudah diubah orang lain', h('div.tumpuk', { style: { gap: '8px' } }, h('p', r.pesan), h('p.redup', 'Tulisan Anda masih ada di layar dan tersimpan di perangkat ini. Bila Anda menyimpannya, versi orang lain tetap ada di Riwayat.')),
          [{ teks: 'Kembali mengedit', kelas: 'hantu', nilai: null }, { teks: 'Buka versi terbaru', kelas: 'garis', nilai: 'muat' }, { teks: 'Simpan tulisan saya', nilai: 'paksa' }], { tanpaFokus: true });
        if (v === 'paksa') return simpan(tombol, status, true);
        if (v === 'muat') { delete akar.dataset.sunting; await Data.ambil('kelolaMateri', {}); Router.tampil(); }
        return;
      }
      if (r.rinci && r.rinci.kolom) { UI.galatForm(kepala, r.rinci.kolom); if (r.rinci.kolom.isi) { UI.toast(r.rinci.kolom.isi, 'galat'); return; } }
      UI.toast(r.pesan || 'Gagal menyimpan.', 'galat');
    };
    const kaki = h('div.ed-kaki');
    const aturTombol = () => {
      const terbit = m.status === 'Terbit';
      const tbl = (teks, status, kelas, ik) => { const t = h('button.btn' + (kelas || ''), { type: 'button', onclick: () => simpan(t, status) }, ikon(ik), teks); return t; };
      kosongkan(kaki).append(infoDraf, h('div.baris', { style: { gap: '8px', marginLeft: 'auto' } }, terbit ? [tbl('Simpan perubahan', 'Terbit', '', 'check')] : [tbl('Simpan draf', 'Draf', '.garis', 'file'), tbl('Terbitkan', 'Terbit', '', 'send')]));
    };
    aturTombol();

    /* ---------- draf lokal yang belum terkirim */
    const draf = Simpan.get(kunciDraf, null);
    if (draf && (draf.isi !== tulisBlok(uraiBlok(m.isi)) || draf.judul !== m.judul)) {
      spanduk.appendChild(h('div.pesan-kotak.peringatan.ed-draf', ikon('clock'), h('div', { style: { flex: 1 } }, 'Ada tulisan Anda dari ' + new Date(draf.t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) + ' yang belum dikirim ke portal.'),
        h('div.baris', { style: { gap: '6px' } }, h('button.btn.kecil', { type: 'button', onclick: () => { kosongkan(spanduk); kepala.querySelector('[name=judul]').value = draf.judul; kepala.querySelector('[name=elemen]').value = draf.elemen; $$('input[name=kelas]', kepala).forEach(x => { x.checked = draf.kelas.indexOf(x.value) >= 0; }); versi = draf.versi; blok = uraiBlok(draf.isi); ta.value = draf.isi; gambarBlok(); ubah(); } }, 'Pulihkan'),
          h('button.btn.hantu.kecil', { type: 'button', onclick: () => { Simpan.hapus(kunciDraf); kosongkan(spanduk); } }, 'Buang'))));
    }

    /* ---------- susunan halaman */
    const tMode = h('button.btn.hantu.kecil', { type: 'button', onclick: () => {
      if (penanda) blok = uraiBlok(ta.value); else ta.value = tulisBlok(blok);
      penanda = !penanda; medanAktif = null; buka = -1; aturMode();
    } });
    const aturMode = () => { kosongkan(tMode).append(ikon(penanda ? 'layers' : 'file', 'kecil'), penanda ? 'Mode kartu' : 'Mode penanda'); wadah.hidden = penanda; ta.hidden = bantuPenanda.hidden = !penanda; if (!penanda) gambarBlok(); };
    const bantuPenanda = h('p.bantu', 'Satu baris satu blok. **tebal**, pecahan {3/4}, pangkat x^{2}, akar √(16). Tanda: ## judul, - butir, [rumus], [hitung], [contoh] [langkah] [jawab], [tips], [gambar:ID | keterangan], [alat:nama], [video:tautan | judul], [cek] pertanyaan | A;B;C;D | kunci | penjelasan.');
    const lebar = h('div.segmen.ed-lebar', [['hp', 'HP'], ['laptop', 'Laptop']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': k === 'laptop' ? 'true' : 'false', onclick: e => { pratinjau.dataset.lebar = k; $$('button', lebar).forEach(x => x.setAttribute('aria-pressed', x === e.currentTarget ? 'true' : 'false')); } }, t)));
    pratinjau.dataset.lebar = 'laptop';
    const tab = h('div.segmen.ed-tab', [['edit', 'Edit'], ['lihat', 'Pratinjau']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': k === 'edit' ? 'true' : 'false', onclick: e => { akar.dataset.tab = k; if (k === 'lihat') teksPratinjau(); $$('button', tab).forEach(x => x.setAttribute('aria-pressed', x === e.currentTarget ? 'true' : 'false')); window.scrollTo(0, 0); } }, t)));
    akar.append(
      h('div.baris.antara.ed-atas', h('a.btn.hantu.kecil', { href: '#/kelola-materi' }, ikon('chev-l', 'kecil'), 'Daftar materi'), h('div.baris', { style: { gap: '6px' } }, m.id ? UI.lencana(m.status, m.status) : null,
        m.id ? h('button.btn.hantu.kecil', { type: 'button', onclick: () => modalPpt(d, m) }, ikon('file', 'kecil'), 'PPT' + (m.lampiran.length ? ' (' + m.lampiran.length + ')' : '')) : null,
        m.id && Sesi.me.peran === 'admin' ? h('button.btn.hantu.kecil', { type: 'button', onclick: () => modalRiwayat(m) }, ikon('clock', 'kecil'), 'Riwayat') : null, tMode)),
      spanduk, tab,
      h('div.ed-kisi', h('div.ed-kiri', kepala, m.id ? null : h('p.redup.kecil-t', 'PPT bisa ditambahkan setelah materi disimpan pertama kali.'), h('div.ed-tulis', alatTulis, wadah, ta, bantuPenanda)),
        h('aside.ed-kanan', h('div.baris.antara', h('b', 'Pratinjau siswa'), lebar), hasilCek, h('div.ed-layar', pratinjau))),
      kaki);
    el.appendChild(akar);
    aturMode(); teksPratinjau();
  }
};
