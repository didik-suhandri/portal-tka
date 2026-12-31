/* materi.js: Pelajari Materi, Tugas tautan, Kelola Materi (+ PPT dan riwayat), Latihan Tautan. Editor isi ada di editor.js, video di video.js. */
'use strict';

/* ================================================================ penanda isi materi ⇄ blok ⇄ tampilan
   Dipakai bersama oleh halaman baca (blokEl) dan halaman Edit Materi (uraiBlok, tulisBlok). */
const JENIS_BLOK = { judul: 'Judul bagian', teks: 'Paragraf', daftar: 'Daftar butir', rumus: 'Rumus', hitung: 'Hitungan bertahap', contoh: 'Contoh soal', tips: 'Tips', gambar: 'Gambar', alat: 'Alat peraga', video: 'Video YouTube', cek: 'Cek pemahaman' };
function idYoutube(url) {
  const m = String(url || '').trim().match(/^(?:https?:\/\/)?(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i);
  return m ? m[1] : '';
}
/** Teks penanda → daftar blok. */
function uraiBlok(isi) {
  const out = []; let kini = null, contoh = null, putus = true;
  const baru = b => { out.push(b); kini = b; putus = false; return b; };
  String(isi || '').replace(/\r/g, '').split('\n').forEach(raw => {
    const s = raw.trim(); let m;
    if (!s) { putus = true; if (kini && kini.t === 'hitung') kini = null; return; }
    const tanda = /^(##|\[[a-z]+(:[^\]]*)?\])/i.test(s);
    if (kini && kini.t === 'hitung' && !tanda) { kini.baris.push(s); return; }
    if ((m = s.match(/^\[(langkah|jawab)\]\s*(.*)$/i)) && contoh) { if (m[1].toLowerCase() === 'langkah') contoh.langkah.push(m[2]); else contoh.jawab = m[2]; contoh.akhir = m[1].toLowerCase(); kini = contoh; return; }
    // baris yang diawali "=" melanjutkan baris di atasnya
    if (RE_SAMA.test(s) && kini) {
      if (kini.t === 'contoh') { if (kini.akhir === 'langkah') kini.langkah[kini.langkah.length - 1] += '\n' + s; else kini[kini.akhir || 'soal'] += '\n' + s; return; }
      if (kini.t === 'teks' || kini.t === 'tips') { kini.teks += '\n' + s; return; }
      if (kini.t === 'rumus') { kini.baris.push(s); return; }
      if (kini.t === 'daftar') { kini.butir[kini.butir.length - 1] += '\n' + s; return; }
    }
    contoh = null;
    if ((m = s.match(/^(-|\d+\.)\s+(.*)$/))) {
      const urut = m[1] !== '-';
      if (!kini || kini.t !== 'daftar' || putus || kini.urut !== urut) baru({ t: 'daftar', urut, butir: [] });
      kini.butir.push(m[2]); return;
    }
    if ((m = s.match(/^##\s*(.*)$/))) baru({ t: 'judul', teks: m[1] });
    else if ((m = s.match(/^\[rumus\]\s*(.*)$/i))) { if (!kini || kini.t !== 'rumus' || putus) baru({ t: 'rumus', baris: [] }); kini.baris.push(m[1]); }
    else if ((m = s.match(/^\[hitung\]\s*(.*)$/i))) baru({ t: 'hitung', baris: m[1] ? [m[1]] : [] });
    else if ((m = s.match(/^\[tips\]\s*(.*)$/i))) baru({ t: 'tips', teks: m[1] });
    else if ((m = s.match(/^\[contoh\]\s*(.*)$/i))) contoh = baru({ t: 'contoh', soal: m[1], langkah: [], jawab: '', akhir: '' });
    else if ((m = s.match(/^\[gambar:\s*([\w-]+)\s*((?:\|[^\]]*)?)\]$/i))) {
      const b = m[2].split('|').map(x => x.trim()), at = {};
      (b[2] || '').split(';').forEach(x => { const k = x.split('='); if (k[1]) at[k[0].trim()] = k[1].trim(); });
      baru({ t: 'gambar', id: m[1], ket: b[1] || '', lebar: at.lebar || 'sedang', posisi: at.posisi || 'tengah' });
    }
    else if ((m = s.match(/^\[alat:\s*([\w-]+)\s*(?:\|([^\]]*))?\]$/i))) baru({ t: 'alat', nama: m[1].toLowerCase(), atur: (m[2] || '').trim() });
    else if ((m = s.match(/^\[video:\s*([^\]|\s]+)\s*(?:\|([^\]]*))?\]$/i))) baru({ t: 'video', url: m[1], judul: (m[2] || '').trim() });
    else if ((m = s.match(/^\[cek\]\s*(.*)$/i))) { const b = m[1].split('|').map(x => x.trim()); baru({ t: 'cek', soal: b[0] || '', opsi: (b[1] || '').split(';').map(x => x.trim()).filter(Boolean), kunci: String(b[2] || '').toUpperCase().slice(0, 1), jelas: b[3] || '' }); }
    else if (kini && kini.t === 'teks' && !putus) kini.teks += '\n' + s;
    else baru({ t: 'teks', teks: s });
  });
  out.forEach(b => delete b.akhir);
  return out;
}
/** Daftar blok → teks penanda. */
function tulisBlok(blok) {
  const satu = s => String(s || '').replace(/\s*\n\s*/g, ' ').trim(), baris = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
  // baris kedua dst. hanya boleh diawali "=", selain itu disambung dengan spasi
  const lanjut = s => baris(s).reduce((a, x) => { if (!a.length || RE_SAMA.test(x)) a.push(x); else a[a.length - 1] += ' ' + x; return a; }, []).join('\n');
  const kurung = s => satu(s).replace(/[\]|]/g, ' ').trim(), sel = s => satu(s).replace(/\|/g, ' ').trim();
  const T = {
    judul: b => satu(b.teks) ? '## ' + satu(b.teks) : '', teks: b => baris(b.teks).join('\n'),
    daftar: b => { let n = 0; return b.butir.map(lanjut).filter(Boolean).map(x => (b.urut ? (++n) + '. ' : '- ') + x).join('\n'); },
    rumus: b => b.baris.filter(x => x.trim()).map((x, i) => i && RE_SAMA.test(x.trim()) ? x.trim() : '[rumus] ' + x.trim()).join('\n'),
    hitung: b => b.baris.some(x => x.trim()) ? '[hitung]\n' + b.baris.map(x => x.trim()).filter(Boolean).join('\n') : '',
    contoh: b => lanjut(b.soal) || b.langkah.some(x => x.trim()) ? ['[contoh] ' + lanjut(b.soal)].concat(b.langkah.map(lanjut).filter(Boolean).map(x => '[langkah] ' + x), lanjut(b.jawab) ? ['[jawab] ' + lanjut(b.jawab)] : []).join('\n') : '',
    tips: b => lanjut(b.teks) ? '[tips] ' + lanjut(b.teks) : '',
    gambar: b => { if (!b.id) return ''; const at = [b.lebar && b.lebar !== 'sedang' ? 'lebar=' + b.lebar : '', b.posisi && b.posisi !== 'tengah' ? 'posisi=' + b.posisi : ''].filter(Boolean).join('; '); return '[gambar:' + b.id + (kurung(b.ket) || at ? ' | ' + kurung(b.ket) : '') + (at ? ' | ' + at : '') + ']'; },
    alat: b => b.nama ? '[alat:' + b.nama + (b.atur ? ' | ' + b.atur : '') + ']' : '',
    video: b => satu(b.url) ? '[video:' + satu(b.url).replace(/[\]|\s]/g, '') + (kurung(b.judul) ? ' | ' + kurung(b.judul) : '') + ']' : '',
    cek: b => sel(b.soal) ? '[cek] ' + [sel(b.soal), b.opsi.map(x => sel(x).replace(/;/g, ',')).filter(Boolean).join(';'), b.kunci || '', sel(b.jelas)].join(' | ') : ''
  };
  let hasil = '', lalu = '';
  blok.forEach(b => {
    const t = T[b.t](b); if (!t) return;
    const pisah = lalu === 'hitung' || lalu === b.t && ['teks', 'daftar', 'rumus'].indexOf(b.t) >= 0;
    hasil += (hasil ? (pisah ? '\n\n' : '\n') : '') + t; lalu = b.t;
  });
  return hasil;
}

const BLOK_EL = {
  judul: b => h('h3.m-judul', teksTebal(b.teks)),
  teks: b => { const p = []; b.teks.split('\n').forEach(x => { if (p.length && RE_SAMA.test(x)) p[p.length - 1] += '\n' + x; else p.push(x); }); return p.map(x => paragraf(x)); },
  daftar: b => h((b.urut ? 'ol' : 'ul') + '.m-daftar', b.butir.map(x => h('li', uraian(x)))),
  rumus: b => { const p = []; b.baris.forEach(x => x.split(' · ').forEach(y => { if (p.length && RE_SAMA.test(y)) p[p.length - 1] += '\n' + y; else p.push(y); })); return h('div.m-rumus', h('span.m-label', ikon('sigma', 'kecil'), 'Rumus'), p.map(x => h('div', uraian(x)))); },
  hitung: b => {
    const baris = [];
    b.baris.forEach(x => {
      const p = x.split(/\s+\/\/\s+/), t = p[0].trim(), r = hitungSama(t) ? barisDeret(t) : [{ kiri: t, op: '', kanan: '' }];
      r[r.length - 1].alasan = (p[1] || '').trim();
      // baris pertama tanpa "=" menjadi ruas kiri dari baris berikutnya
      const a = baris[baris.length - 1];
      if (a && !a.op && !a.alasan && r[0].op && !r[0].kiri) { r[0].kiri = a.kiri; baris.pop(); }
      r.forEach(y => baris.push(y));
    });
    if (!baris.length) return null;
    const kelompok = []; baris.forEach(y => { if (!kelompok.length || y.kiri) kelompok.push([]); kelompok[kelompok.length - 1].push(y); });
    return h('div.m-hitung', kelompok.map(k => deretEl(k)));
  },
  tips: b => h('div.m-tips', ikon('star', 'kecil'), h('div', h('b', 'Tips: '), uraian(b.teks))),
  contoh: b => {
    const li = b.langkah.map(x => h('li', uraian(x))), jawab = b.jawab ? h('div.m-jawab', h('b', 'Jawaban: '), uraian(b.jawab)) : null;
    let tampil = 0;
    const tombol = h('button.btn.kecil', { type: 'button' }), semua = h('button.btn.hantu.kecil', { type: 'button' }, 'Tampilkan semua');
    const segarkan = () => {
      li.forEach((x, i) => { x.hidden = i >= tampil; });
      const habis = tampil >= li.length;
      if (jawab) jawab.hidden = !habis;
      tombol.hidden = semua.hidden = habis;
      kosongkan(tombol).append(ikon('play', 'kecil'), tampil ? 'Langkah berikutnya' : 'Lihat langkah penyelesaian');
    };
    tombol.onclick = () => { tampil++; segarkan(); };
    semua.onclick = () => { tampil = li.length; segarkan(); };
    segarkan();
    return h('div.m-contoh', h('div.m-label', ikon('edit', 'kecil'), 'Contoh soal'), paragraf(b.soal, 'm-soal'), h('ol.m-langkah', li), jawab, h('div.baris', { style: { gap: '6px' } }, tombol, semua));
  },
  cek: b => {
    const umpan = h('div.m-umpan', { hidden: true }), pil = h('div.m-pilihan');
    b.opsi.forEach((o, i) => {
      const huruf = String.fromCharCode(65 + i);
      pil.appendChild(h('button', { type: 'button', 'data-h': huruf, onclick: (e) => {
        $$('button', pil).forEach(x => { x.classList.remove('benar', 'salah'); x.disabled = false; });
        const benar = huruf === b.kunci;
        e.currentTarget.classList.add(benar ? 'benar' : 'salah');
        if (benar) $$('button', pil).forEach(x => { x.disabled = true; });
        kosongkan(umpan).append(ikon(benar ? 'check' : 'x', 'kecil'), h('div', h('b', benar ? 'Tepat! ' : 'Belum tepat. Coba lagi. '), benar ? uraian(b.jelas) : ''));
        umpan.className = 'm-umpan ' + (benar ? 'benar' : 'salah'); umpan.hidden = false;
      } }, h('span.huruf', huruf), h('span', teksTebal(o))));
    });
    return h('div.m-cek', h('div.m-label', ikon('target', 'kecil'), 'Cek pemahaman'), paragraf(b.soal, 'm-soal'), pil, umpan);
  },
  gambar: b => h('figure.m-gambar.l-' + (/^(kecil|sedang|penuh)$/.test(b.lebar) ? b.lebar : 'sedang') + '.p-' + (/^(kiri|kanan|tengah)$/.test(b.posisi) ? b.posisi : 'tengah'),
    h('button.m-perbesar', { type: 'button', 'aria-label': 'Perbesar gambar' + (b.ket ? ': ' + b.ket : ''), onclick: () => UI.modal(b.ket || 'Gambar', Gambar.el(b.id, b.ket || 'Gambar materi'), null, { lebar: true }) }, Gambar.el(b.id, b.ket || 'Gambar materi')), b.ket ? h('figcaption', teksTebal(b.ket)) : null),
  alat: b => alatEl(b.nama, b.atur),
  video: b => { const id = idYoutube(b.url); return id ? h('div.m-video', pemutarVideo(id, b.judul)) : h('p.redup', 'Tautan video tidak dikenali.'); }
};
function blokEl(b) {
  try { return BLOK_EL[b.t](b); }
  catch (e) { console.warn(e); return h('p.redup', 'Bagian ' + (JENIS_BLOK[b.t] || '') + ' tidak dapat ditampilkan di perangkat ini.'); }
}
function isiMateriEl(isi) { return h('div.materi-isi', uraiBlok(isi).map(blokEl)); }

/** Gambar mini dulu; pemutar YouTube baru dimuat saat ditekan supaya halaman tetap ringan. */
function pemutarVideo(id, judul) {
  const bingkai = h('div.v-bingkai'), alamat = 'https://www.youtube.com/watch?v=' + id;
  const mini = h('img', { src: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', alt: '', loading: 'lazy' });
  mini.addEventListener('error', () => mini.remove());
  bingkai.appendChild(h('button.v-mulai', { type: 'button', 'aria-label': 'Putar video' + (judul ? ': ' + judul : ''), onclick: () => {
    kosongkan(bingkai).appendChild(h('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0', title: judul || 'Video YouTube', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: 'true', referrerpolicy: 'strict-origin-when-cross-origin' }));
  } }, mini, h('span.v-ikon', ikon('play', 'besar'))));
  return [bingkai, h('div.v-bawah', judul ? h('b', judul) : null, h('a.kecil-t', { href: alamat, target: '_blank', rel: 'noopener' }, 'Buka di YouTube'))];
}

/* ================================================================ siswa: daftar materi */
HALAMAN.materi = {
  judul: (me) => me.peran === 'ortu' ? 'Materi Anak' : 'Pelajari Materi', peran: ['siswa', 'ortu', 'guru', 'admin'],
  muat: (p, me) => [['daftarMateri', dataAnak(p, me, {})]],
  kerangka: [110, 220, 220],
  render(el, [d], p) {
    const semua = d.elemen.reduce((a, e) => a + e.materi.length, 0), selesai = d.elemen.reduce((a, e) => a + e.selesai, 0);
    const peran = Sesi.me.peran, ortu = peran === 'ortu', siswa = peran === 'siswa' || ortu; // orang tua melihat progres anaknya
    if (ortu) el.appendChild(pilihAnak(d.anak, d.siswa.nis, 'materi'));
    el.appendChild(h('div.kartu.materi-kepala', h('div.baris.antara',
      h('div', { style: { flex: 1, minWidth: '220px' } }, h('h2', { style: { margin: '0 0 4px' } }, 'Belajar per elemen, sedikit demi sedikit'),
        h('p.redup.kecil-t', 'Baca penjelasan, ikuti contoh langkah demi langkah, lalu jawab cek pemahaman.' + (peran === 'siswa' ? ' Setiap subbab selesai memberi +' + d.expMateri + ' EXP.' : ''))),
      siswa ? h('div', { style: { minWidth: '200px' } }, h('div.baris.antara.kecil-t', h('b', selesai + ' dari ' + semua + ' subbab'), h('span.redup', semua ? Math.round(selesai / semua * 100) + '%' : '')), h('div', { style: { marginTop: '6px' } }, UI.progres(semua ? selesai / semua * 100 : 0))) : null)));
    if (!semua) { el.appendChild(h('div.kartu', UI.kosong('Belum ada materi', siswa ? 'Guru belum menerbitkan materi untuk kelas ini.' : 'Tambahkan materi dari menu Kelola Materi.', siswa ? null : h('a.btn', { href: '#/kelola-materi' }, ikon('plus'), 'Kelola Materi')))); return; }
    const pilih = p.el && d.elemen.some(e => e.kode === p.el) ? p.el : '';
    el.appendChild(h('div.pilihan-chip', { style: { margin: '16px 0' } }, [h('a.chip' + (!pilih ? '.aktif' : ''), { href: '#/materi' + tautanAnak(p).replace('&', '?') }, 'Semua elemen')].concat(d.elemen.map(e => h('a.chip' + (pilih === e.kode ? '.aktif' : ''), { href: '#/materi?el=' + e.kode + tautanAnak(p) }, e.nama)))));
    el.appendChild(h('div.kisi.kisi-2', d.elemen.filter(e => !pilih || e.kode === pilih).map(e => h('section.kartu.materi-elemen',
      h('div.baris', { style: { gap: '12px', marginBottom: '12px', flexWrap: 'nowrap' } }, h('div.ikon-bulat.el-' + e.kode, ikon(IKON_ELEMEN[e.kode] || 'book')),
        h('div', { style: { flex: 1, minWidth: 0 } }, h('h2', { style: { margin: 0 } }, e.nama), h('small.redup', e.materi.length + ' subbab' + (siswa ? ' · ' + e.selesai + ' selesai' : '')))),
      siswa ? h('div', { style: { marginBottom: '12px' } }, UI.progres(e.materi.length ? e.selesai / e.materi.length * 100 : 0)) : null,
      e.materi.length ? h('ol.materi-daftar', e.materi.map((m, i) => h('li', h('a' + (m.selesai ? '.selesai' : ''), { href: '#/materi-baca?id=' + m.id + tautanAnak(p), onpointerenter: () => Data.siapkan([['bacaMateri', dataAnak(p, Sesi.me, { id: m.id })]]) },
        h('span.no', m.selesai ? ikon('check', 'kecil') : String(i + 1)), h('span.jdl', m.judul, m.adaAlat || m.ppt ? h('small.redup', [m.adaAlat ? 'alat peraga' : '', m.ppt ? m.ppt + ' PPT' : ''].filter(Boolean).join(' · ')) : null), h('span.redup.kecil-t', m.menit + ' mnt'), ikon('chev-r', 'kecil')))))
        : h('p.redup.kecil-t', 'Belum ada subbab untuk elemen ini.')))));
  }
};

/* ================================================================ baca satu subbab */
const LABEL_LAMPIRAN = { ppt: 'PowerPoint', slides: 'Google Slides', drive: 'File Drive', tautan: 'Tautan' };
const fmtUkuran = kb => kb >= 1024 ? (kb / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' MB' : fmtAngka(kb) + ' KB';
/** Satu PPT atau tautan: Lihat (pratinjau di halaman), Layar penuh, Unduh. */
function lampiranEl(l) {
  const id = encodeURIComponent(l.file_id || ''), slides = l.jenis === 'slides', sematan = l.jenis !== 'tautan' && id;
  const lihat = slides ? 'https://docs.google.com/presentation/d/' + id + '/preview' : 'https://drive.google.com/file/d/' + id + '/preview';
  const unduh = slides ? 'https://docs.google.com/presentation/d/' + id + '/export/pptx' : 'https://drive.google.com/uc?export=download&id=' + id;
  const wadah = h('div.ppt-tampil', { hidden: true });
  const tLihat = h('button.btn.kecil', { type: 'button', 'aria-expanded': 'false', onclick: () => {
    const buka = wadah.hidden;
    wadah.hidden = !buka; tLihat.setAttribute('aria-expanded', buka ? 'true' : 'false');
    kosongkan(tLihat).append(ikon(buka ? 'x' : 'eye', 'kecil'), buka ? 'Tutup' : 'Lihat');
    if (buka && !wadah.firstChild) wadah.append(h('iframe', { src: lihat, title: l.judul, allow: 'fullscreen', allowfullscreen: 'true', loading: 'lazy' }), h('p.redup.kecil-t', 'Belum muncul? Tekan Layar penuh untuk membukanya di tab baru.'));
  } }, ikon('eye', 'kecil'), 'Lihat');
  return h('div.ppt', h('div.ppt-baris', h('div.ppt-ikon', ikon(l.jenis === 'tautan' ? 'send' : 'file')), h('div.ppt-info', h('b', l.judul), h('small.redup', [LABEL_LAMPIRAN[l.jenis], l.ukuran_kb ? fmtUkuran(l.ukuran_kb) : '', l.guru].filter(Boolean).join(' · '))),
    h('div.baris', { style: { gap: '6px' } }, sematan ? [tLihat, h('a.btn.hantu.kecil', { href: lihat, target: '_blank', rel: 'noopener' }, 'Layar penuh'), h('a.btn.hantu.kecil', { href: unduh, target: '_blank', rel: 'noopener' }, ikon('download', 'kecil'), 'Unduh')] : urlAman(l.url) ? h('a.btn.kecil', { href: l.url, target: '_blank', rel: 'noopener noreferrer' }, 'Buka') : null)), sematan ? wadah : null);
}
HALAMAN['materi-baca'] = {
  judul: 'Pelajari Materi', peran: ['siswa', 'ortu', 'guru', 'admin'],
  muat: (p, me) => [['bacaMateri', dataAnak(p, me, { id: p.id || '' })]],
  kerangka: [90, 420],
  render(el, [d], p) {
    const m = d.materi, peran = Sesi.me.peran, siswa = peran === 'siswa', staf = peran === 'guru' || peran === 'admin';
    const ke = id => '#/materi-baca?id=' + id + tautanAnak(p);
    App.judul(m.judul);
    const kiri = h('div.tumpuk'), kanan = h('div.tumpuk');
    const tombolSelesai = h('button.btn', { type: 'button' });
    const aturSelesai = (sudah) => {
      kosongkan(tombolSelesai).append(ikon(sudah ? 'check' : 'award'), sudah ? 'Sudah selesai' : 'Tandai selesai (+' + d.expMateri + ' EXP)');
      tombolSelesai.disabled = sudah; tombolSelesai.classList.toggle('garis', sudah);
    };
    aturSelesai(m.selesai);
    tombolSelesai.onclick = async () => {
      const r = await UI.jalankan(tombolSelesai, () => Api.tulis('selesaiMateri', { id: m.id }, [['daftarMateri', {}], ['bacaMateri', { id: m.id }]]));
      if (r.ok) aturSelesai(true);
    };
    kiri.appendChild(h('article.kartu.materi-baca',
      h('div.baris', { style: { gap: '6px', marginBottom: '8px' } }, h('a.btn.hantu.kecil', { href: '#/materi?el=' + m.elemen + tautanAnak(p) }, ikon('chev-l', 'kecil'), 'Daftar materi'), UI.lencana(ELEMEN[m.elemen] || m.elemen, 'info'), UI.lencana(m.menit + ' menit baca'), staf && m.status !== 'Terbit' ? UI.lencana(m.status, m.status) : null,
        staf ? h('a.btn.hantu.kecil', { href: '#/edit-materi?id=' + m.id, style: { marginLeft: 'auto' } }, ikon('edit', 'kecil'), 'Edit') : null),
      h('h2.materi-jdl', m.judul),
      d.lampiran.length ? h('section.ppt-kotak', { 'aria-label': 'PPT dari guru' }, h('div.m-label', ikon('file', 'kecil'), 'PPT dari guru'), d.lampiran.map(lampiranEl)) : null,
      isiMateriEl(m.isi),
      d.video.length ? h('section.materi-video', h('h3', 'Video pembahasan soal cerita'), h('div.kisi.kisi-2', d.video.map(v => h('div.m-video', pemutarVideo(v.youtube_id, v.judul))))) : null,
      h('div.materi-kaki',
        siswa ? tombolSelesai : h('span'),
        h('div.baris', { style: { gap: '6px' } },
          d.sebelum ? h('a.btn.hantu', { href: ke(d.sebelum.id) }, ikon('chev-l'), 'Sebelumnya') : null,
          d.sesudah ? h('a.btn.hantu', { href: ke(d.sesudah.id), onpointerenter: () => Data.siapkan([['bacaMateri', dataAnak(p, Sesi.me, { id: d.sesudah.id })]]) }, 'Selanjutnya', ikon('chev-r')) : null))));
    if (siswa) kanan.appendChild(h('div.kartu', h('h2', m.elemen === 'U' ? 'Coba simulasi' : 'Coba latihan'), d.latihan.length
      ? h('div.tumpuk', { style: { gap: '8px' } }, h('p.redup.kecil-t', 'Uji pemahamanmu dengan latihan ' + (ELEMEN[m.elemen] || '') + '.'), d.latihan.map(l => h('a.btn.garis', { href: '#/kerjakan?id=' + l.id }, ikon('play', 'kecil'), l.judul)))
      : m.elemen === 'U' ? h('div.tumpuk', { style: { gap: '8px' } }, h('p.redup.kecil-t', 'Sudah paham bentuk tesnya? Rasakan suasana TKA sungguhan: 30 soal dalam 75 menit.'), h('a.btn.garis', { href: '#/simulasi' }, ikon('timer', 'kecil'), 'Ikuti Simulasi TKA'))
      : h('div', h('p.redup.kecil-t', 'Belum ada latihan untuk elemen ini.'), h('a.btn.hantu.kecil', { href: '#/peta' }, ikon('map', 'kecil'), 'Buka Peta Petualangan'))));
    kanan.appendChild(h('div.kartu', h('h2', 'Subbab ' + (ELEMEN[m.elemen] || '')), h('ol.materi-daftar', d.daftar.map((x, i) => h('li', h('a' + (x.selesai ? '.selesai' : '') + (x.id === m.id ? '.aktif' : ''), { href: ke(x.id) },
      h('span.no', x.selesai ? ikon('check', 'kecil') : String(i + 1)), h('span.jdl', x.judul)))))));
    el.appendChild(h('div.kisi.kisi-utama', kiri, kanan));
  }
};
/** Orang tua: sertakan NIS anak yang sedang dipilih di permintaan dan tautan. */
function dataAnak(p, me, d) { return me.peran === 'ortu' && p.nis ? Object.assign({}, d, { nis: p.nis }) : d; }
function tautanAnak(p) { return p && p.nis ? '&nis=' + encodeURIComponent(p.nis) : ''; }

/* ================================================================ siswa & orang tua: tugas tautan */
const PLATFORM_LABEL = { wayground: 'Wayground (Quizizz)', formulir: 'Google Formulir', lainnya: 'Tautan' };
function urlAman(u) { return /^https:\/\//i.test(String(u || '')) ? u : ''; }
HALAMAN.tugas = {
  judul: (me) => me.peran === 'ortu' ? 'Tugas Anak' : 'Tugas', peran: ['siswa', 'ortu'],
  muat: (p, me) => [['daftarTugas', me.peran === 'ortu' && p.nis ? { nis: p.nis } : {}]],
  render(el, [d]) {
    const ortu = Sesi.me.peran === 'ortu';
    if (d.kosong) { el.appendChild(h('div.kartu', UI.kosong('Data anak belum terhubung', 'Hubungi admin sekolah agar akun Anda dihubungkan dengan NIS anak.'))); return; }
    if (ortu) el.appendChild(pilihAnak(d.anak, d.siswa.nis, 'tugas'));
    el.appendChild(h('p.redup', { style: { margin: '0 0 14px' } }, ortu ? 'Latihan dari guru yang dikerjakan di Wayground (Quizizz) atau Google Formulir. Nilai diisi guru setelah dikerjakan.' : 'Latihan dari guru yang dikerjakan di luar portal. Tekan Kerjakan, selesaikan di tab baru, lalu guru akan memasukkan nilaimu.'));
    if (!d.tugas.length) { el.appendChild(h('div.kartu', UI.kosong('Belum ada tugas', 'Tugas tautan dari guru akan muncul di sini.'))); return; }
    el.appendChild(h('div.kisi.kisi-2', d.tugas.map(t => {
      const url = urlAman(t.url);
      return h('div.kartu.tugas-kartu',
        h('div.baris', { style: { gap: '6px', marginBottom: '8px' } }, UI.lencana(PLATFORM_LABEL[t.platform] || 'Tautan', t.platform === 'wayground' ? 'ungu' : 'info'), t.elemen ? UI.lencana(ELEMEN[t.elemen]) : null,
          t.nilai !== null ? UI.lencana('Dinilai', 'Selesai') : t.lewat ? UI.lencana('Lewat tenggat', 'Terlambat') : null),
        h('h3', { style: { margin: '0 0 4px' } }, t.judul),
        h('p.redup.kecil-t', (t.tenggat ? 'Tenggat ' + fmtTgl(t.tenggat) : 'Tanpa tenggat') + ' · nilai maksimal ' + fmtAngka(t.nilai_maks)),
        t.petunjuk ? h('p.kecil-t', { style: { margin: '8px 0 0', whiteSpace: 'pre-line' } }, t.petunjuk) : null,
        h('div.baris.antara', { style: { marginTop: '14px' } },
          t.nilai !== null ? h('div', h('b.nilai-sel' + (t.nilai_100 < 60 ? '.rendah' : ''), { style: { fontSize: '22px' } }, fmtAngka(t.nilai)), h('span.redup.kecil-t', ' / ' + fmtAngka(t.nilai_maks) + (t.nilai_maks !== 100 ? ' (setara ' + fmtAngka(t.nilai_100) + ')' : '')), ' ', bintangEl(t.bintang)) : h('span.redup.kecil-t', 'Belum ada nilai'),
          !ortu && url ? h('a.btn' + (t.nilai !== null ? '.garis' : ''), { href: url, target: '_blank', rel: 'noopener noreferrer' }, ikon('send', 'kecil'), t.nilai !== null ? 'Buka lagi' : 'Kerjakan') : null));
    })));
  }
};

/* ================================================================ guru & admin: kelola materi */
HALAMAN['kelola-materi'] = {
  judul: (me) => me.peran === 'admin' ? 'Edit Materi' : 'Kelola Materi', peran: ['guru', 'admin'],
  muat: (p) => [['kelolaMateri', p.kelas ? { kelas: p.kelas } : {}]],
  render(el, [d], p) {
    const f = { elemen: p.el || '', status: '' };
    if (d.kelas.length) el.appendChild(h('div.baris.antara', { style: { marginBottom: '12px' } }, h('div.pilihan-chip', d.kelas.map(k => h('a.chip' + (k === d.dipilih ? '.aktif' : ''), { href: '#/kelola-materi?kelas=' + k }, 'Progres ' + k))), h('span.redup.kecil-t', d.jumlahSiswa + ' siswa di kelas ' + d.dipilih)));
    const daftar = h('div.tumpuk', { style: { gap: '16px' } });
    const gambar = () => {
      kosongkan(daftar);
      const sesuai = d.materi.filter(m => (!f.elemen || m.elemen === f.elemen) && (!f.status || m.status === f.status));
      if (!sesuai.length) { daftar.appendChild(h('div.kartu', UI.kosong('Belum ada materi', 'Tambahkan subbab materi, atau minta admin menjalankan rapikanMateriAwal untuk materi awal.', h('a.btn', { href: '#/edit-materi' }, ikon('plus'), 'Tambah materi')))); return; }
      ['U', 'B', 'A', 'G', 'D'].forEach(k => {
        const list = sesuai.filter(m => m.elemen === k);
        if (!list.length) return;
        const semuaEl = d.materi.filter(m => m.elemen === k);
        daftar.appendChild(h('section.kartu', h('div.kepala', h('h2', ELEMEN[k]), UI.lencana(list.length + ' subbab')),
          h('div.tumpuk', { style: { gap: '8px' } }, list.map(m => {
            const i = semuaEl.indexOf(m);
            return h('div.materi-baris', h('div', { style: { flex: 1, minWidth: '220px' } },
              h('div.baris', { style: { gap: '6px', marginBottom: '4px' } }, UI.lencana(m.status, m.status), m.kelas !== 'SEMUA' ? UI.lencana('Kelas ' + m.kelas) : null, m.adaAlat ? UI.lencana('Alat peraga', 'info') : null, m.adaCek ? UI.lencana('Ada cek', 'info') : null),
              h('b', m.urutan + '. ' + m.judul), h('div.redup.kecil-t', m.menit + ' menit baca' + (m.pengubah ? ' · diubah ' + m.pengubah + ' ' + fmtTgl(m.waktu_ubah, { pendek: true }) : m.pembuat ? ' · ' + m.pembuat : '') + (m.selesaiKelas !== null && d.jumlahSiswa ? ' · selesai ' + m.selesaiKelas + '/' + d.jumlahSiswa + ' siswa ' + d.dipilih : '')),
              m.selesaiKelas !== null && d.jumlahSiswa ? h('div', { style: { marginTop: '6px', maxWidth: '280px' } }, UI.progres(m.selesaiKelas / d.jumlahSiswa * 100, 'cyan')) : null),
            h('div.baris', { style: { gap: '4px' } },
              h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Naikkan', title: 'Naikkan', disabled: i <= 0, onclick: () => geserMateri(d, k, i, -1) }, ikon('chev-l', 'kecil putar-90')),
              h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Turunkan', title: 'Turunkan', disabled: i >= semuaEl.length - 1, onclick: () => geserMateri(d, k, i, 1) }, ikon('chev-r', 'kecil putar-90')),
              h('a.btn.hantu.kecil', { href: '#/materi-baca?id=' + m.id }, ikon('eye', 'kecil'), 'Lihat'),
              h('a.btn.hantu.kecil', { href: '#/edit-materi?id=' + m.id }, ikon('edit', 'kecil'), 'Edit'),
              h('button.btn.hantu.kecil', { type: 'button', onclick: () => modalPpt(d, m) }, ikon('file', 'kecil'), 'PPT' + (m.lampiran.length ? ' (' + m.lampiran.length + ')' : '')),
              Sesi.me.peran === 'admin' ? h('button.btn.hantu.kecil', { type: 'button', onclick: () => modalRiwayat(m) }, ikon('clock', 'kecil'), 'Riwayat') : null,
              m.status !== 'Terbit' ? h('button.btn.kecil', { type: 'button', onclick: () => statusMateri(m, 'Terbit') }, ikon('send', 'kecil'), 'Terbitkan')
                : h('button.btn.hantu.kecil', { type: 'button', onclick: () => statusMateri(m, 'Draf') }, ikon('x', 'kecil'), 'Tarik'),
              m.status !== 'Arsip' ? h('button.btn.ikon-saja.kecil', { type: 'button', title: 'Arsipkan', 'aria-label': 'Arsipkan ' + m.judul, onclick: () => statusMateri(m, 'Arsip') }, ikon('archive', 'kecil')) : null));
          }))));
      });
    };
    const pilih = (nama, opsi) => h('select.input', { style: { maxWidth: '220px' }, onchange: (e) => { f[nama] = e.target.value; gambar(); } }, opsi.map(o => h('option', { value: o[0], selected: f[nama] === o[0] }, o[1])));
    el.appendChild(h('div.alat', pilih('elemen', [['', 'Semua elemen']].concat(['U', 'B', 'A', 'G', 'D'].map(k => [k, ELEMEN[k]]))), pilih('status', [['', 'Semua status'], ['Draf', 'Draf'], ['Terbit', 'Terbit'], ['Arsip', 'Arsip']]),
      h('div.kanan', h('a.btn', { href: '#/edit-materi' }, ikon('plus'), 'Tambah materi'))));
    el.appendChild(daftar);
    gambar();
  }
};
async function geserMateri(d, k, i, arah) {
  const ids = d.materi.filter(m => m.elemen === k).map(m => m.id), j = i + arah;
  if (j < 0 || j >= ids.length) return;
  ids.splice(j, 0, ids.splice(i, 1)[0]);
  const r = await UI.jalankan(null, () => Api.tulis('urutkanMateri', { ids }));
  if (r.ok) Router.segarkan();
}
async function statusMateri(m, status) {
  const t = { Terbit: ['Terbitkan materi?', '"' + m.judul + '" akan tampil di menu Pelajari Materi siswa.', 'Terbitkan', false], Draf: ['Tarik materi?', 'Materi tidak tampil untuk siswa sampai diterbitkan lagi.', 'Tarik', true], Arsip: ['Arsipkan materi?', 'Materi disembunyikan. Progres baca siswa tetap tersimpan.', 'Arsipkan', true] }[status];
  if (!(await UI.konfirmasi(t[0], t[1], t[2], t[3]))) return;
  const r = await UI.jalankan(null, () => Api.tulis('ubahStatusMateri', { id: m.id, status }));
  if (r.ok) Router.segarkan();
}

/* ---------------------------------------------------------------- PPT dan tautan satu materi */
const AMBANG_PPT = /\.(pptx|ppt)$/i;
function bacaBase64(file) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(file); }); }
/** Jendela kelola PPT: unggah, tempel tautan, ubah judul, ganti berkas, urutkan, hapus. */
function modalPpt(d, m) {
  let daftar = m.lampiran.slice(), berubah = false, sibuk = false;
  const admin = Sesi.me.peran === 'admin', wadah = h('div.tumpuk', { style: { gap: '8px' } }), status = h('div', { 'aria-live': 'polite' }), form = h('div');
  const muatUlang = async () => { const r = await Data.ambil('kelolaMateri', {}); if (r.ok) { daftar = (r.data.materi.find(x => x.id === m.id) || { lampiran: [] }).lampiran; m.lampiran = daftar; } gambar(); };
  const selesai = async (r) => { if (r && r.ok) { berubah = true; await muatUlang(); } return r; };
  const unggah = async (file, ganti, idKirim) => {
    if (!file || sibuk) return;
    if (!AMBANG_PPT.test(file.name)) { UI.toast('Pilih berkas PowerPoint (.pptx atau .ppt).', 'galat'); return; }
    if (file.size > d.pptMaksMb * 1048576) { kosongkan(status).appendChild(UI.pesan('peringatan', 'Ukurannya ' + fmtUkuran(file.size / 1024) + ', melebihi ' + d.pptMaksMb + ' MB. Unggah ke Google Drive Anda, atur "Siapa saja yang memiliki link", lalu pakai Tempel tautan.')); return; }
    sibuk = true; idKirim = idKirim || Math.random().toString(36).slice(2) + Date.now().toString(36);
    const mulai = Date.now(), teks = h('span'), hitung = () => { teks.textContent = 'Mengunggah ' + file.name + ' (' + fmtUkuran(file.size / 1024) + ')... ' + Math.round((Date.now() - mulai) / 1000) + ' detik. Jangan tutup halaman ini.'; };
    hitung(); const jam = setInterval(hitung, 1000);
    kosongkan(status).append(h('div.pesan-kotak.info', teks), h('div.progres.berjalan', h('i')));
    let r;
    try { const data = await bacaBase64(file); r = await Api.tulis('unggahLampiran', { id_materi: m.id, judul: '', nama: file.name, data, idKirim, ganti: ganti || '' }, null, { ulang: 0, waktuHabis: 240000 }); }
    catch (e) { r = { ok: false, pesan: 'Berkas tidak bisa dibaca.' }; }
    clearInterval(jam); sibuk = false; kosongkan(status);
    if (r.ok) UI.toast(r.pesan, 'sukses');
    else status.appendChild(h('div', UI.pesan('galat', r.pesan || 'Unggahan gagal.'), h('button.btn.kecil', { type: 'button', style: { marginTop: '8px' }, onclick: () => unggah(file, ganti, idKirim) }, ikon('refresh', 'kecil'), 'Coba lagi')));
    await selesai(r);
  };
  const pilihBerkas = (ganti) => { const i = h('input', { type: 'file', accept: '.pptx,.ppt', onchange: () => unggah(i.files[0], ganti) }); i.click(); };
  const formTautan = (l) => {
    l = l || {}; const ppt = l.jenis === 'ppt';
    const f = h('form.kartu.rapat', { novalidate: true, onsubmit: async (e) => {
      e.preventDefault(); const x = UI.dataForm(f);
      const r = await UI.jalankan(f.querySelector('[type=submit]'), () => Api.tulis('simpanTautanLampiran', { id: l.id || '', id_materi: m.id, judul: x.judul, url: x.url || '' }), f);
      if (r.ok) { kosongkan(form); await selesai(r); }
    } }, UI.medan({ nama: 'judul', label: 'Judul', nilai: l.judul, placeholder: 'mis. PPT Pecahan pertemuan 1' }),
      ppt ? null : UI.medan({ nama: 'url', label: 'Tautan Google Slides, Google Drive, atau sumber lain', tipe: 'url', nilai: l.url, placeholder: 'https://docs.google.com/presentation/d/...', bantu: 'Di Google Drive, atur akses "Siapa saja yang memiliki link" agar siswa bisa membukanya.' }),
      h('div.baris', { style: { gap: '6px' } }, h('button.btn.kecil', { type: 'submit' }, ikon('check', 'kecil'), 'Simpan'), h('button.btn.hantu.kecil', { type: 'button', onclick: () => kosongkan(form) }, 'Batal')));
    kosongkan(form).appendChild(f); f.querySelector('input').focus();
  };
  const geser = async (i, arah) => { const ids = daftar.map(x => x.id); ids.splice(i + arah, 0, ids.splice(i, 1)[0]); await selesai(await UI.jalankan(null, () => Api.tulis('urutkanLampiran', { id_materi: m.id, ids }))); };
  const gambar = () => {
    kosongkan(wadah);
    if (!daftar.length) { wadah.appendChild(h('p.redup', 'Belum ada PPT untuk subbab ini.')); return; }
    daftar.forEach((l, i) => {
      const boleh = admin || l.dibuat_oleh === d.saya, nama = ' ' + l.judul;
      wadah.appendChild(h('div', lampiranEl(l), h('div.baris.ppt-atur', { style: { gap: '4px' } },
        h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Naikkan' + nama, disabled: !i, onclick: () => geser(i, -1) }, ikon('chev-l', 'kecil putar-90')),
        h('button.btn.ikon-saja.kecil', { type: 'button', 'aria-label': 'Turunkan' + nama, disabled: i === daftar.length - 1, onclick: () => geser(i, 1) }, ikon('chev-r', 'kecil putar-90')),
        boleh ? [h('button.btn.hantu.kecil', { type: 'button', onclick: () => formTautan(l) }, l.jenis === 'ppt' ? 'Ubah judul' : 'Ubah'),
          l.jenis === 'ppt' ? h('button.btn.hantu.kecil', { type: 'button', onclick: () => pilihBerkas(l.id) }, 'Ganti berkas') : null,
          h('button.btn.hantu.kecil', { type: 'button', onclick: async () => { if (await UI.konfirmasi('Hapus ' + (l.jenis === 'ppt' ? 'PPT' : 'tautan') + '?', '"' + l.judul + '" tidak akan tampil lagi untuk siswa.', 'Hapus', true)) await selesai(await UI.jalankan(null, () => Api.tulis('hapusLampiran', { id: l.id }))); } }, ikon('trash', 'kecil'), 'Hapus')] : h('span.redup.kecil-t', 'milik ' + (l.guru || 'guru lain')))));
    });
  };
  gambar();
  const jatuh = h('div.ppt-jatuh', { ondragover: (e) => { e.preventDefault(); jatuh.classList.add('siap'); }, ondragleave: () => jatuh.classList.remove('siap'), ondrop: (e) => { e.preventDefault(); jatuh.classList.remove('siap'); unggah(e.dataTransfer.files[0]); } },
    h('div.baris', { style: { gap: '8px', justifyContent: 'center' } }, h('button.btn', { type: 'button', onclick: () => pilihBerkas() }, ikon('upload'), 'Unggah PPT'), h('button.btn.garis', { type: 'button', onclick: () => formTautan() }, ikon('send', 'kecil'), 'Tempel tautan')),
    h('p.redup.kecil-t', 'Berkas .pptx atau .ppt, maksimal ' + d.pptMaksMb + ' MB. Jangan memuat nama, nilai, atau foto siswa karena PPT dapat dibuka siapa pun yang punya tautannya.'));
  return UI.modal('PPT: ' + m.judul, h('div.tumpuk', { style: { gap: '14px' } }, jatuh, status, form, wadah, d.pptTotalKb ? h('p.redup.kecil-t', 'Total PPT di portal: ' + fmtUkuran(d.pptTotalKb) + '.') : null), [{ teks: 'Selesai', nilai: null }], { lebar: true, tanpaFokus: true, wajib: false })
    .then(() => { if (berubah && !$('.ed[data-sunting]')) Router.segarkan(); }); // tulisan yang belum disimpan di editor jangan tertimpa
}
/** Admin: 10 versi terakhir satu materi, lihat dan pulihkan. */
async function modalRiwayat(m) {
  const isi = h('div', UI.kerangka([60, 60]));
  const tutup = UI.modal('Riwayat: ' + m.judul, isi, null, { lebar: true, tanpaFokus: true });
  const r = await Api.panggil('riwayatMateri', { id: m.id });
  kosongkan(isi);
  if (!r.ok) { isi.appendChild(UI.gagal(r)); return tutup; }
  if (!r.data.versi.length) { isi.appendChild(h('p.redup', 'Belum ada versi lama. Versi tersimpan setiap kali judul atau isi materi diubah.')); return tutup; }
  const lihat = h('div.materi-pratinjau', h('p.redup', 'Pilih versi untuk melihat isinya.'));
  isi.append(h('p.redup.kecil-t', 'Versi yang tampil sekarang: ' + r.data.kini + '. Tersimpan paling banyak 10 versi lama.'), h('div.riwayat', h('div.tumpuk', { style: { gap: '6px' } }, r.data.versi.map(v => h('div.materi-baris', h('div', h('b', 'Versi ' + v.versi), h('div.redup.kecil-t', [v.oleh, v.waktu ? fmtTgl(v.waktu, { pendek: true }) : ''].filter(Boolean).join(' · '))),
    h('div.baris', { style: { gap: '4px' } }, h('button.btn.hantu.kecil', { type: 'button', onclick: () => kosongkan(lihat).append(h('h3', v.judul), isiMateriEl(v.isi)) }, 'Lihat'),
      h('button.btn.kecil', { type: 'button', onclick: async (e) => { if (!(await UI.konfirmasi('Pulihkan versi ' + v.versi + '?', 'Isi yang tampil sekarang disimpan di riwayat, jadi bisa dikembalikan lagi.', 'Pulihkan'))) return; const x = await UI.jalankan(e.target, () => Api.tulis('pulihkanMateri', { id: m.id, versi: v.versi })); if (x.ok) { isi.closest('.modal-latar').remove(); Router.segarkan(); } } }, 'Pulihkan'))))), lihat));
  return tutup;
}

/* ================================================================ guru & admin: latihan tautan */
function platformDari(url) { url = String(url || '').toLowerCase(); return /quizizz\.com|wayground\.com/.test(url) ? 'wayground' : /docs\.google\.com\/forms|forms\.gle/.test(url) ? 'formulir' : 'lainnya'; }
HALAMAN.tautan = {
  judul: 'Latihan Tautan', peran: ['guru', 'admin'],
  muat: () => [['daftarTautan', {}]],
  render(el, [d]) {
    const f = { status: '' };
    const daftar = h('div.tumpuk', { style: { gap: '12px' } });
    const gambar = () => {
      kosongkan(daftar);
      const sesuai = d.tautan.filter(t => !f.status || t.status === f.status);
      if (!sesuai.length) { daftar.appendChild(h('div.kartu', UI.kosong('Belum ada latihan tautan', 'Tempel tautan kuis Wayground (Quizizz) atau Google Formulir, terbitkan ke kelas, lalu masukkan nilainya di sini.', h('button.btn', { type: 'button', onclick: () => editorTautan(d, null) }, ikon('plus'), 'Tambah latihan tautan')))); return; }
      sesuai.forEach(t => daftar.appendChild(h('div.kartu.rapat', h('div.baris.antara', { style: { alignItems: 'flex-start' } },
        h('div', { style: { flex: 1, minWidth: '240px' } },
          h('div.baris', { style: { gap: '6px', marginBottom: '6px' } }, UI.lencana(t.status, t.status), UI.lencana(t.platformLabel, t.platform === 'wayground' ? 'ungu' : 'info'), t.elemen ? UI.lencana(ELEMEN[t.elemen]) : null, UI.lencana(t.dinilai + ' dinilai')),
          h('h3', { style: { margin: '0 0 4px' } }, t.judul),
          h('p.redup.kecil-t', 'Kelas ' + String(t.kelas).replace('SEMUA', 'semua') + ' · nilai maks ' + fmtAngka(t.nilai_maks) + (t.tenggat ? ' · tenggat ' + fmtTgl(t.tenggat, { tahun: false }) : '') + (t.pembuat ? ' · ' + t.pembuat : ''))),
        h('div.baris', { style: { gap: '6px' } },
          h('a.btn.kecil', { href: '#/tautan-nilai?id=' + t.id }, ikon('clipboard', 'kecil'), 'Input nilai'),
          urlAman(t.url) ? h('a.btn.hantu.kecil', { href: t.url, target: '_blank', rel: 'noopener noreferrer' }, ikon('eye', 'kecil'), 'Buka') : null,
          h('button.btn.hantu.kecil', { type: 'button', onclick: () => editorTautan(d, t) }, ikon('edit', 'kecil'), 'Ubah'),
          t.status !== 'Terbit' ? h('button.btn.hantu.kecil', { type: 'button', onclick: () => statusTautan(t, 'Terbit') }, ikon('send', 'kecil'), 'Terbitkan') : h('button.btn.hantu.kecil', { type: 'button', onclick: () => statusTautan(t, 'Draf') }, ikon('x', 'kecil'), 'Tarik'),
          t.status !== 'Arsip' ? h('button.btn.ikon-saja.kecil', { type: 'button', title: 'Arsipkan', 'aria-label': 'Arsipkan ' + t.judul, onclick: () => statusTautan(t, 'Arsip') }, ikon('archive', 'kecil')) : null)))));
    };
    el.appendChild(h('div.alat', h('select.input', { style: { maxWidth: '200px' }, onchange: (e) => { f.status = e.target.value; gambar(); } }, [['', 'Semua status'], ['Terbit', 'Terbit'], ['Draf', 'Draf'], ['Arsip', 'Arsip']].map(o => h('option', { value: o[0] }, o[1]))),
      h('div.kanan', h('button.btn', { type: 'button', onclick: () => editorTautan(d, null) }, ikon('plus'), 'Tambah latihan tautan'))));
    el.appendChild(UI.pesan('info', 'Siswa mengerjakan di Wayground (Quizizz) atau Google Formulir. Setelah itu, masukkan nilainya lewat Input nilai: ketik langsung, atau unggah berkas sesuai templat nilai. Nilai ikut rata-rata, nilai per elemen, bintang, dan EXP siswa.'));
    el.appendChild(h('div', { style: { height: '14px' } }));
    el.appendChild(daftar);
    gambar();
  }
};
async function statusTautan(t, status) {
  const k = { Terbit: ['Terbitkan latihan?', '"' + t.judul + '" akan tampil di menu Tugas siswa kelas ' + t.kelas + '.', 'Terbitkan', false], Draf: ['Tarik latihan?', 'Latihan tidak tampil untuk siswa. Nilai tetap tersimpan.', 'Tarik', true], Arsip: ['Arsipkan latihan?', 'Latihan disembunyikan dan nilainya tidak dihitung di rata-rata.', 'Arsipkan', true] }[status];
  if (!(await UI.konfirmasi(k[0], k[1], k[2], k[3]))) return;
  const r = await UI.jalankan(null, () => Api.tulis('ubahStatusTautan', { id: t.id, status }, [['daftarTautan', {}]]));
  if (r.ok) Router.segarkan();
}
async function editorTautan(d, t) {
  t = t || {};
  const form = h('form', { novalidate: true, 'data-sunting': '1' });
  form.appendChild(UI.medan({ nama: 'judul', label: 'Judul latihan', nilai: t.judul, placeholder: 'mis. Kuis Pecahan Wayground' }));
  const info = h('div.bantu', 'Tempel tautan lengkap yang diawali https://');
  const medanUrl = UI.medan({ nama: 'url', label: 'Tautan kuis atau formulir', tipe: 'url', nilai: t.url, placeholder: 'https://wayground.com/join?gc=... atau https://forms.gle/...' });
  medanUrl.appendChild(info);
  const cekUrl = () => { const v = form.querySelector('[name=url]').value.trim(); info.textContent = v ? 'Terdeteksi: ' + PLATFORM_LABEL[platformDari(v)].replace('Tautan', 'tautan lain') + (/^https:\/\//i.test(v) ? '' : ' · tautan harus diawali https://') : 'Tempel tautan lengkap yang diawali https://'; };
  medanUrl.querySelector('input').addEventListener('input', cekUrl);
  form.appendChild(medanUrl);
  form.appendChild(h('div.baris-form',
    UI.medan({ nama: 'elemen', label: 'Elemen', tipe: 'select', nilai: t.elemen || '', pilihan: [['', 'Campuran']].concat(['B', 'A', 'G', 'D'].map(k => [k, ELEMEN[k]])), bantu: 'Menentukan nilai per elemen siswa.' }),
    UI.medan({ nama: 'nilai_maks', label: 'Nilai maksimal', tipe: 'number', nilai: t.nilai_maks || 100, atribut: { min: 1, max: 1000, step: 'any' }, bantu: 'mis. 10 bila skor Wayground 0–10. Disetarakan ke skala 100.' })));
  form.appendChild(h('div.baris-form',
    UI.medan({ nama: 'tenggat', label: 'Tenggat (opsional)', tipe: 'datetime-local', nilai: t.tenggat ? String(t.tenggat).replace(' ', 'T').slice(0, 16) : '', bantu: 'Masuk ke kalender siswa.' }),
    UI.medan({ nama: 'status', label: 'Status', tipe: 'select', nilai: t.status || 'Terbit', pilihan: [['Terbit', 'Terbit ke siswa'], ['Draf', 'Draf']] })));
  const kelasLama = String(t.kelas || '').split(',');
  form.appendChild(h('div.medan', { 'data-medan': 'kelas' }, h('span.label', 'Untuk kelas'), d.kelas.length ? h('div.pilihan-chip', d.kelas.map(k => h('label.chip', h('input', { type: 'checkbox', name: 'kelas', value: k, checked: kelasLama.indexOf(k) >= 0 }), k))) : UI.pesan('peringatan', 'Akun Anda belum dihubungkan ke kelas ajar. Minta admin mengaturnya di Pengaturan.')));
  form.appendChild(UI.medan({ nama: 'petunjuk', label: 'Petunjuk untuk siswa (opsional)', tipe: 'textarea', baris: 3, nilai: t.petunjuk, placeholder: 'mis. Masuk memakai nama lengkap dan kelas, contoh: Ani Lestari 9A.' }));
  cekUrl();
  await UI.modal(t.id ? 'Ubah latihan tautan' : 'Tambah latihan tautan', form, [{ teks: 'Batal', kelas: 'hantu' }, { teks: 'Simpan', ikon: 'check', aksi: async () => {
    const x = UI.dataForm(form);
    const r = await UI.jalankan(null, () => Api.tulis('simpanTautan', { id: t.id || '', judul: x.judul, url: x.url, elemen: x.elemen, nilai_maks: x.nilai_maks, tenggat: x.tenggat, status: x.status, petunjuk: x.petunjuk, kelas: [].concat(x.kelas || []) }, [['daftarTautan', {}]]), form);
    if (!r.ok) return false;
    Router.segarkan();
  } }]);
}

/* ---------------------------------------------------------------- input nilai tautan */
HALAMAN['tautan-nilai'] = {
  judul: 'Input Nilai Latihan Tautan', peran: ['guru', 'admin', 'wali'],
  muat: (p) => [['nilaiTautan', { id: p.id || '', kelas: p.kelas || '' }]],
  render(el, [d], p) {
    const t = d.tautan, maks = t.nilai_maks, ubah = {};
    App.judul('Nilai: ' + t.judul);
    el.appendChild(h('div.baris', { style: { gap: '6px', marginBottom: '12px' } }, d.bolehUbah ? h('a.btn.hantu.kecil', { href: '#/tautan' }, ikon('chev-l', 'kecil'), 'Latihan Tautan') : h('a.btn.hantu.kecil', { href: '#/nilai-kelas' }, ikon('chev-l', 'kecil'), 'Nilai'),
      UI.lencana(t.platformLabel, t.platform === 'wayground' ? 'ungu' : 'info'), UI.lencana('Nilai maks ' + fmtAngka(maks)), urlAman(t.url) ? h('a.kecil-t.tebal', { href: t.url, target: '_blank', rel: 'noopener noreferrer' }, 'Buka tautan') : null));
    if (d.kelas.length > 1) el.appendChild(h('div.pilihan-chip', { style: { marginBottom: '14px' } }, d.kelas.map(k => h('a.chip' + (k === d.dipilih ? '.aktif' : ''), { href: '#/tautan-nilai?id=' + t.id + '&kelas=' + k }, 'Kelas ' + k))));
    const ringkas = h('span.redup.kecil-t');
    const tSimpan = h('button.btn', { type: 'button', disabled: true }, ikon('check'), 'Simpan nilai');
    const segarRingkas = () => { const n = Object.keys(ubah).length; ringkas.textContent = d.dinilai + ' dari ' + d.siswa.length + ' siswa sudah dinilai' + (d.rata !== null ? ' · rata-rata ' + fmtAngka(d.rata) : '') + (n ? ' · ' + n + ' perubahan belum disimpan' : ''); tSimpan.disabled = !n; };
    const masukan = {};
    const badan = h('tbody', d.siswa.map(s => {
      const inp = h('input.input.nilai-input', { type: 'number', min: 0, max: maks, step: 'any', inputmode: 'decimal', value: s.nilai === null ? '' : s.nilai, disabled: !d.bolehUbah, 'aria-label': 'Nilai ' + s.nama });
      const setara = h('td.kanan.redup', s.nilai_100 === null ? '–' : fmtAngka(s.nilai_100));
      inp.addEventListener('input', () => {
        const v = inp.value.trim(), lama = s.nilai === null ? '' : String(s.nilai);
        if (v === lama) delete ubah[s.nis]; else ubah[s.nis] = v;
        const n = Number(v.replace(',', '.'));
        inp.classList.toggle('salah', v !== '' && (isNaN(n) || n < 0 || n > maks));
        inp.classList.toggle('berubah', v !== lama);
        setara.textContent = v === '' || isNaN(n) ? '–' : fmtAngka(Math.round(Math.max(0, Math.min(maks, n)) / maks * 1000) / 10);
        segarRingkas();
      });
      masukan[s.nis] = inp;
      return h('tr', h('td.kecil-t', s.nis), h('td', s.nama), h('td', { style: { width: '140px' } }, inp), h('td.kanan', setara), h('td.kecil-t.redup', s.waktu ? fmtTgl(s.waktu, { pendek: true }) : ''));
    }));
    const isiDari = (baris) => {
      const hasil = cocokkanNilai(baris, d.siswa);
      hasil.cocok.forEach(c => { const inp = masukan[c.nis]; inp.value = c.nilai; inp.dispatchEvent(new Event('input')); });
      const isi = h('div', UI.pesan(hasil.cocok.length ? 'sukses' : 'peringatan', hasil.cocok.length + ' nilai cocok dan sudah diisi ke tabel. Periksa, lalu tekan Simpan nilai.'));
      if (hasil.lewat.length) isi.appendChild(h('div', { style: { marginTop: '12px' } }, h('b', hasil.lewat.length + ' baris dilewati:'), h('ul.kecil-t', { style: { maxHeight: '220px', overflowY: 'auto' } }, hasil.lewat.slice(0, 100).map(x => h('li', x)))));
      UI.modal('Hasil membaca berkas', isi);
    };
    const berkas = h('input', { type: 'file', accept: '.xlsx,.csv,.txt,text/csv', hidden: true, onchange: async (e) => {
      const f0 = e.target.files[0]; e.target.value = ''; if (!f0) return;
      try { isiDari(await bacaBerkasTabel(f0)); } catch (x) { UI.toast(x.message || 'Berkas tidak bisa dibaca.', 'galat'); }
    } });
    const tempel = () => {
      const ta = h('textarea.input', { rows: 10, placeholder: 'NIS\tNama\tKelas\tNilai\n00001\tAni Lestari\t9A\t85' });
      UI.modal('Tempel nilai dari Excel atau Sheets', h('div', h('p.redup.kecil-t', { style: { marginTop: 0 } }, 'Salin kolom dari spreadsheet (dengan baris judul), lalu tempel di sini. Kolom yang dibaca: NIS atau Nama, dan Nilai/Skor.'), ta),
        [{ teks: 'Batal', kelas: 'hantu' }, { teks: 'Baca', ikon: 'check', aksi: () => { isiDari(UI.bacaTempel(ta.value)); } }]);
    };
    tSimpan.onclick = async () => {
      const baris = Object.keys(ubah).map(nis => ({ nis, nilai: ubah[nis] }));
      if (!baris.length) return;
      const r = await UI.jalankan(tSimpan, () => Api.tulis('simpanNilaiMassal', { id: t.id, baris }, [['nilaiTautan', { id: t.id, kelas: p.kelas || '' }]]));
      if (r.ok && r.data.salah.length) { UI.modal('Perbaiki dulu', h('ul', r.data.salah.map(x => h('li', x.pesan)))); return; }
      if (r.ok) Router.segarkan();
    };
    segarRingkas();
    const templat = () => UI.unduhCSV('templat-nilai-' + t.judul.replace(/[^\w-]+/g, '-').toLowerCase() + '-' + d.dipilih, [['NIS', 'Nama', 'Kelas', 'Nilai']].concat(d.siswa.map(s => [s.nis, s.nama, s.kelas, s.nilai === null ? '' : s.nilai])));
    el.appendChild(h('div.kartu', h('div.kepala', h('h2', 'Kelas ' + d.dipilih), ringkas),
      d.bolehUbah ? h('div.alat', h('button.btn.hantu.kecil', { type: 'button', onclick: templat }, ikon('download', 'kecil'), 'Unduh templat'), h('button.btn.hantu.kecil', { type: 'button', onclick: () => berkas.click() }, ikon('upload', 'kecil'), 'Unggah berkas'), h('button.btn.hantu.kecil', { type: 'button', onclick: tempel }, ikon('clipboard', 'kecil'), 'Tempel'), berkas, h('div.kanan', tSimpan)) : null,
      d.bolehUbah ? h('p.redup.kecil-t', { style: { margin: '0 0 12px' } }, 'Ketik nilai langsung (0 sampai ' + fmtAngka(maks) + '), atau unduh templat, isi kolom Nilai di Excel, lalu unggah kembali (.xlsx atau .csv). Hasil ekspor Wayground atau Google Formulir juga bisa diunggah: siswa dicocokkan lewat NIS, atau lewat nama bila NIS tidak ada. Kosongkan sel untuk menghapus nilai.') : null,
      d.siswa.length ? h('div.tabel-wadah', h('table.tabel', h('thead', h('tr', h('th', 'NIS'), h('th', 'Nama'), h('th', 'Nilai'), h('th.kanan', 'Skala 100'), h('th', 'Diperbarui'))), badan))
        : UI.kosong('Belum ada siswa', 'Admin perlu mengisi data siswa kelas ini.')));
  }
};

/** Cocokkan baris tabel (baris pertama = judul) dengan siswa kelas: lewat NIS, atau nama bila NIS tidak ada. */
function cocokkanNilai(baris, siswa) {
  const bersih = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const hasil = { cocok: [], lewat: [] };
  if (!baris || baris.length < 2) { hasil.lewat.push('Berkas kosong atau tanpa baris judul.'); return hasil; }
  const judul = baris[0].map(bersih);
  const cari = (re) => judul.findIndex(x => re.test(x));
  const iNis = cari(/^(nis|nisn|no induk|nomor induk)/), iNilai = cari(/^(nilai|skor|score|poin|points|total|accuracy|akurasi)/);
  const iNama = cari(/^(nama|name|nama lengkap|full name|student|siswa)$/), iDepan = cari(/^(first name|nama depan)/), iBelakang = cari(/^(last name|nama belakang)/);
  if (iNilai < 0) { hasil.lewat.push('Kolom Nilai atau Skor tidak ditemukan di baris judul.'); return hasil; }
  if (iNis < 0 && iNama < 0 && iDepan < 0) { hasil.lewat.push('Kolom NIS atau Nama tidak ditemukan di baris judul.'); return hasil; }
  const perNis = {}, perNama = {};
  siswa.forEach(s => { perNis[String(s.nis).replace(/^0+/, '')] = s; const k = bersih(s.nama); perNama[k] = perNama[k] ? 'ganda' : s; });
  const sudah = {};
  baris.slice(1).forEach((b, i) => {
    if (!b.some(x => String(x || '').trim())) return;
    const no = 'Baris ' + (i + 2);
    let s = null;
    const nis = iNis >= 0 ? String(b[iNis] || '').trim().replace(/^0+/, '') : '';
    const nama = iNama >= 0 ? b[iNama] : [iDepan >= 0 ? b[iDepan] : '', iBelakang >= 0 ? b[iBelakang] : ''].join(' ');
    if (nis) s = perNis[nis] || null;
    if (!s && nama && bersih(nama)) { const k = bersih(nama); s = perNama[k] === 'ganda' ? 'ganda' : perNama[k] || null; }
    if (s === 'ganda') { hasil.lewat.push(no + ': nama "' + nama + '" dimiliki lebih dari satu siswa, isi NIS-nya.'); return; }
    if (!s) { hasil.lewat.push(no + ': ' + (nis ? 'NIS ' + nis : '"' + String(nama).trim() + '"') + ' bukan siswa kelas ini.'); return; }
    const m = String(b[iNilai] === undefined ? '' : b[iNilai]).replace(',', '.').match(/-?\d+(\.\d+)?/);
    if (!m) { if (String(b[iNilai] || '').trim()) hasil.lewat.push(no + ': nilai "' + b[iNilai] + '" bukan angka.'); return; }
    if (sudah[s.nis]) { hasil.lewat.push(no + ': ' + s.nama + ' tertulis lebih dari sekali, baris pertama dipakai.'); return; }
    sudah[s.nis] = 1;
    hasil.cocok.push({ nis: s.nis, nilai: m[0] });
  });
  return hasil;
}

/* ---------------------------------------------------------------- baca .xlsx / .csv di browser tanpa pustaka */
async function bacaBerkasTabel(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('Berkas terlalu besar (maks 5 MB).');
  if (/\.xlsx$/i.test(file.name)) return bacaXlsx(new Uint8Array(await file.arrayBuffer()));
  if (/\.xls$/i.test(file.name)) throw new Error('Format .xls lama belum didukung. Simpan ulang sebagai .xlsx atau .csv.');
  return UI.bacaTempel((await file.text()).replace(/^\ufeff/, '')).map(r => r.map(x => x.replace(/^"(.*)"$/, '$1').replace(/""/g, '"')));
}
async function bacaXlsx(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Berkas .xlsx rusak atau bukan Excel.');
  const n = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const entri = {}, dek = new TextDecoder();
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const metode = dv.getUint16(p + 10, true), ukuran = dv.getUint32(p + 20, true), pn = dv.getUint16(p + 28, true), pe = dv.getUint16(p + 30, true), pk = dv.getUint16(p + 32, true), lokal = dv.getUint32(p + 42, true);
    entri[dek.decode(buf.subarray(p + 46, p + 46 + pn))] = { metode, ukuran, lokal };
    p += 46 + pn + pe + pk;
  }
  const baca = async (nama) => {
    const e = entri[nama]; if (!e) return null;
    const mulai = e.lokal + 30 + dv.getUint16(e.lokal + 26, true) + dv.getUint16(e.lokal + 28, true), data = buf.subarray(mulai, mulai + e.ukuran);
    if (e.metode === 0) return dek.decode(data);
    if (e.metode !== 8 || typeof DecompressionStream === 'undefined') throw new Error('Browser ini belum bisa membuka .xlsx. Simpan sebagai .csv lalu unggah lagi.');
    return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  const xml = (t) => new DOMParser().parseFromString(t, 'application/xml');
  let lembar = 'xl/worksheets/sheet1.xml';
  const wb = await baca('xl/workbook.xml'), rel = await baca('xl/_rels/workbook.xml.rels');
  if (wb && rel) {
    const s1 = xml(wb).getElementsByTagName('sheet')[0], rid = s1 && (s1.getAttribute('r:id') || s1.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    const r = Array.from(xml(rel).getElementsByTagName('Relationship')).find(x => x.getAttribute('Id') === rid);
    if (r) { const tg = r.getAttribute('Target').replace(/^\//, ''); lembar = tg.indexOf('xl/') === 0 ? tg : 'xl/' + tg; }
  }
  const ss = await baca('xl/sharedStrings.xml');
  const teksSi = ss ? Array.from(xml(ss).getElementsByTagName('si')).map(si => Array.from(si.getElementsByTagName('t')).map(t => t.textContent).join('')) : [];
  const sh = await baca(lembar);
  if (!sh) throw new Error('Lembar pertama tidak ditemukan di berkas .xlsx.');
  const kolom = (ref) => { let c = 0; const m = String(ref).match(/^[A-Z]+/); (m ? m[0] : 'A').split('').forEach(ch => { c = c * 26 + ch.charCodeAt(0) - 64; }); return c - 1; };
  const hasil = [];
  Array.from(xml(sh).getElementsByTagName('row')).forEach(row => {
    const r = [];
    Array.from(row.getElementsByTagName('c')).forEach(c => {
      const tipe = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
      let isi = '';
      if (tipe === 's') isi = teksSi[Number(v ? v.textContent : 0)] || '';
      else if (tipe === 'inlineStr') isi = Array.from(c.getElementsByTagName('t')).map(t => t.textContent).join('');
      else isi = v ? v.textContent : '';
      r[kolom(c.getAttribute('r'))] = String(isi).trim();
    });
    for (let i = 0; i < r.length; i++) if (r[i] === undefined) r[i] = '';
    hasil.push(r);
  });
  return hasil;
}
