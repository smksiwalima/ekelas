/* E-Kelas Siwa Lima: tampilan web (GitHub Pages). Data disimpan oleh server Apps Script. */
'use strict';

// ===================================================================
// DASAR
// ===================================================================
const C = window.CONFIG || {};
const LOGO = 'img/logo.png';
const FACE_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const fe = (f, n) => f.querySelector('[name="' + n + '"]');
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STAF = ['admin', 'coadmin'], GURU = ['admin', 'coadmin', 'guru'], SISWA = ['siswa', 'ketua'], ABSEN = ['admin', 'coadmin', 'operator'];
const PERAN_NAMA = { admin: 'Kapro (Admin)', coadmin: 'Co-admin', operator: 'Operator absen & jurnal', guru: 'Guru', ketua: 'Ketua kelas', siswa: 'Siswa' };
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const WARNA = { H: 's-ok', T: 's-or', S: 's-or', I: 's-blu', A: 's-red', B: 's-red', '-': 's-abu' };
const ARTI = { H: 'Hadir', T: 'Hanya absen pulang', S: 'Sakit', I: 'Izin', A: 'Alpa', B: 'Bolos (tidak absen pulang)', '-': 'Belum waktunya' };
const JENIS_CATATAN = ['Ribut di kelas', 'Terlambat', 'Tidak berseragam', 'Bertengkar', 'Merusak fasilitas', 'Main HP saat pelajaran', 'Prestasi', 'Lainnya'];

const S = {
  token: localStorage.getItem('ek_t') || '',
  user: JSON.parse(localStorage.getItem('ek_u') || 'null'),
  set: {}, kelas: null, timer: []
};
const isStaf = () => !!S.user && STAF.includes(S.user.peran);
const isGuru = () => !!S.user && GURU.includes(S.user.peran);
const isAbsen = () => !!S.user && ABSEN.includes(S.user.peran);
const isOperator = () => !!S.user && S.user.peran === 'operator';
const isSiswa = () => !!S.user && SISWA.includes(S.user.peran);
const simpanUser = () => { localStorage.setItem('ek_t', S.token); localStorage.setItem('ek_u', JSON.stringify(S.user)); };
const namaDepan = n => String(n || '').split(' ')[0];
const inisial = n => (String(n || '?').replace(/[^A-Za-z ]/g, '').trim() || '?').split(/\s+/).slice(0, 2).map(x => x.charAt(0)).join('').toUpperCase();
const pad = n => String(n).padStart(2, '0');
function hariIni() { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function tglID(t) { if (!t) return ''; const p = String(t).slice(0, 10).split('-'); return +p[2] + ' ' + BULAN[+p[1] - 1] + ' ' + p[0]; }
function blnID(b) { const p = String(b).split('-'); return BULAN[+p[1] - 1] + ' ' + p[0]; }
function urlWeb() { return C.URL_WEB || (location.origin + location.pathname); }

async function api(a, d) {
  if (!C.API) throw new Error('Alamat server belum diisi di config.js. Lihat panduan pasang.');
  let r;
  try {
    const res = await fetch(C.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({}, d || {}, { a: a, t: S.token })) });
    r = await res.json();
  } catch (e) {
    const er = new Error('Tidak tersambung ke server. Periksa sinyal lalu coba lagi.'); er.jaringan = true; throw er;
  }
  if (!r.ok) {
    if (r.keluar) keluar(true);
    const er = new Error(r.msg || 'Gagal'); er.data = r; throw er;
  }
  return r;
}

function toast(msg, err) {
  const d = document.createElement('div');
  d.className = err ? 'err' : ''; d.textContent = msg; d.setAttribute('role', err ? 'alert' : 'status');
  $('#toast').appendChild(d);
  setTimeout(() => d.remove(), err ? 6000 : 3500);
}
const gagal = e => toast(e && e.message ? e.message : String(e), true);

/** Menjalankan aksi dengan tombol dinonaktifkan selama menunggu. */
async function sibuk(btn, fn) {
  const t = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = 'Menyimpan...'; }
  try { return await fn(); } catch (e) { gagal(e); } finally { if (btn) { btn.disabled = false; btn.innerHTML = t; } }
}

function modal(html, opt) {
  opt = opt || {};
  tutupModal();
  const bg = document.createElement('div');
  bg.className = 'mbg'; bg.id = 'mdl';
  bg.innerHTML = `<div class="mdl ${opt.lebar ? 'lebar' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  if (!opt.tetap) bg.addEventListener('click', e => { if (e.target === bg) tutupModal(); });
  document.body.appendChild(bg);
  $$('[data-tutup]', bg).forEach(b => b.onclick = tutupModal);
  const f = $('input,select,textarea', bg); if (f && !opt.tanpaFokus) setTimeout(() => f.focus(), 50);
  return bg;
}
function tutupModal() { const m = $('#mdl'); if (m) m.remove(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#mdl') && !$('#mdl [data-tetap]')) tutupModal(); });

const memuat = (t) => `<div class="memuat">${esc(t || 'Memuat...')}</div>`;
const kosong = t => `<div class="kosong">${esc(t)}</div>`;
const opsi = (list, pilih, kosongTeks) => (kosongTeks !== undefined ? `<option value="">${esc(kosongTeks)}</option>` : '') +
  list.map(x => { const v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return `<option value="${esc(v)}" ${String(v) === String(pilih) ? 'selected' : ''}>${esc(l)}</option>`; }).join('');

async function daftarKelas(segar) {
  if (!S.kelas || segar) { const r = await api('kelas'); S.kelas = r.kelas.sort((a, b) => a.kelas < b.kelas ? -1 : 1); }
  return S.kelas;
}

/** Kompres gambar menjadi JPEG data URL. Berkas PDF dibaca apa adanya. */
function bacaBerkas(file, max, q) {
  max = max || 1280; q = q || 0.8;
  return new Promise((ok, no) => {
    if (!file) return ok('');
    if (!/^image\//.test(file.type)) {
      if (file.size > 10 * 1024 * 1024) return no(new Error('Berkas maksimal 10 MB'));
      const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('Berkas tidak terbaca')); r.readAsDataURL(file); return;
    }
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => no(new Error('Gambar tidak terbaca'));
    img.src = url;
  });
}
function kotakUnggah(id, teks, terima) {
  return `<label class="up" for="${id}"><span id="${id}-p">${esc(teks)}<br><small class="muted">Ketuk untuk memilih</small></span><input type="file" id="${id}" accept="${terima || 'image/*'}"></label>`;
}
function pasangPratinjau(id) {
  const inp = $('#' + id); if (!inp) return;
  inp.onchange = () => {
    const f = inp.files[0], p = $('#' + id + '-p'); if (!f) return;
    if (/^image\//.test(f.type)) { p.innerHTML = `<img alt="Pratinjau" src="${URL.createObjectURL(f)}">`; } else { p.textContent = f.name; }
  };
}

function cetak(html, landscape) {
  const el = $('#cetak');
  el.innerHTML = (landscape ? '<style>@page{size:A4 landscape;margin:8mm}</style>' : '<style>@page{size:A4;margin:12mm}</style>') + html;
  const imgs = $$('img', el).map(i => i.complete ? Promise.resolve() : new Promise(r => { i.onload = i.onerror = r; }));
  Promise.race([Promise.all(imgs), new Promise(r => setTimeout(r, 2500))]).then(() => setTimeout(() => window.print(), 150));
}
// ===================================================================
// EXCEL (.xlsx) TANPA PUSTAKA LUAR: unduh format/data dan baca berkas impor
// ===================================================================
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
/** Zip tanpa kompresi (cukup untuk xlsx kecil). berkas: [[nama, teks]] */
function buatZip(berkas) {
  const enc = new TextEncoder(), lokal = [], pusat = []; let off = 0;
  berkas.forEach(([nama, isi]) => {
    const n = enc.encode(nama), d = enc.encode(isi), c = crc32(d);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    lokal.push(new Uint8Array(h.buffer), n, d);
    const p = new DataView(new ArrayBuffer(46));
    p.setUint32(0, 0x02014b50, true); p.setUint16(4, 20, true); p.setUint16(6, 20, true); p.setUint16(8, 0x0800, true); p.setUint32(16, c, true); p.setUint32(20, d.length, true); p.setUint32(24, d.length, true); p.setUint16(28, n.length, true); p.setUint32(42, off, true);
    pusat.push(new Uint8Array(p.buffer), n);
    off += 30 + n.length + d.length;
  });
  const ukPusat = pusat.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, berkas.length, true); e.setUint16(10, berkas.length, true); e.setUint32(12, ukPusat, true); e.setUint32(16, off, true);
  return new Blob([...lokal, ...pusat, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xmlEsc = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
function kolomHuruf(i) { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
/**
 * Membuat berkas .xlsx. lembar: [{ nama, baris: [[...]], lebar: [..] }]. Baris pertama ditebalkan (judul kolom).
 * Sel teks disimpan sebagai teks (angka JS tetap angka) dan kolom diformat teks, sehingga NISN 008... tidak kehilangan angka nol.
 */
function buatXlsx(lembar) {
  const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', nr = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const sheet = l => {
    const lebar = l.lebar || (l.baris[0] || []).map((_, i) => Math.min(45, Math.max(10, ...l.baris.map(r => String(r[i] == null ? '' : r[i]).length + 2))));
    const rows = l.baris.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => v === '' || v == null ? '' : typeof v === 'number' && isFinite(v) ? `<c r="${kolomHuruf(ci)}${ri + 1}"><v>${v}</v></c>` : `<c r="${kolomHuruf(ci)}${ri + 1}" t="inlineStr" s="${ri === 0 && l.judul !== false ? 1 : 2}"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`).join('')}</row>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${ns}" xmlns:r="${nr}">${l.judul !== false ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : ''}<cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" style="2" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData></worksheet>`;
  };
  const f = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${nr}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${ns}" xmlns:r="${nr}"><sheets>${lembar.map((l, i) => `<sheet name="${xmlEsc(String(l.nama).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${nr}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${lembar.length + 1}" Type="${nr}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF28C28"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`]
  ];
  lembar.forEach((l, i) => f.push([`xl/worksheets/sheet${i + 1}.xml`, sheet(l)]));
  return buatZip(f);
}
function unduhBlob(blob, nama) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Berkas ' + nama + ' diunduh. Cek folder Unduhan (Downloads).');
}
function unduhExcel(nama, lembar) { unduhBlob(buatXlsx(lembar), nama.replace(/[\\/:*?"<>|]+/g, '-') + '.xlsx'); }

/** Membaca lembar pertama berkas .xlsx atau .csv menjadi baris (array teks). */
async function bacaExcel(file) {
  if (!file) return [];
  if (/\.(csv|txt|tsv)$/i.test(file.name)) {
    const t = await file.text(), garis = t.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim() && !/^sep=/i.test(l));
    const sep = (garis[0] || '').includes('\t') ? '\t' : (garis[0] || '').split(';').length >= (garis[0] || '').split(',').length ? ';' : ',';
    return garis.map(l => l.split(sep).map(x => x.trim().replace(/^"(.*)"$/, '$1')));
  }
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Pilih berkas Excel .xlsx (atau .csv). Berkas .xls lama: buka di Excel lalu Simpan Sebagai .xlsx.');
  const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let e = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Berkas Excel rusak atau bukan .xlsx');
  const isi = {}, dec = new TextDecoder();
  let p = dv.getUint32(e + 16, true);
  for (let k = 0, n = dv.getUint16(e + 10, true); k < n; k++) {
    const metode = dv.getUint16(p + 10, true), uk = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), lx = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const nama = dec.decode(buf.subarray(p + 46, p + 46 + ln));
    isi[nama] = { metode, uk, off };
    p += 46 + ln + lx + lc;
  }
  const ambil = async nama => {
    const x = isi[nama]; if (!x) return '';
    const mulai = x.off + 30 + dv.getUint16(x.off + 26, true) + dv.getUint16(x.off + 28, true), data = buf.subarray(mulai, mulai + x.uk);
    if (x.metode === 0) return dec.decode(data);
    if (typeof DecompressionStream === 'undefined') throw new Error('Browser ini belum bisa membaca Excel. Pakai Chrome/Edge terbaru, atau salin-tempel isi Excel.');
    return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  const xml = t => new DOMParser().parseFromString(t, 'application/xml');
  const tag = (el, n) => Array.from(el.getElementsByTagName(n));
  const teksDari = el => tag(el, 't').map(t => t.textContent).join('');
  const ss = tag(xml(await ambil('xl/sharedStrings.xml') || '<sst/>'), 'si').map(teksDari);
  // lembar pertama menurut urutan di workbook
  let jalur = 'xl/worksheets/sheet1.xml';
  try {
    const wb = xml(await ambil('xl/workbook.xml')), rel = xml(await ambil('xl/_rels/workbook.xml.rels'));
    const s1 = tag(wb, 'sheet')[0], rid = s1 && (s1.getAttribute('r:id') || s1.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    const r = tag(rel, 'Relationship').find(x => x.getAttribute('Id') === rid);
    if (r) { const tg = r.getAttribute('Target').replace(/^\//, ''); jalur = tg.startsWith('xl/') ? tg : 'xl/' + tg; }
  } catch (er) { }
  const sh = xml(await ambil(jalur));
  return tag(sh, 'row').map(row => {
    const out = [];
    tag(row, 'c').forEach((c, i) => {
      const ref = c.getAttribute('r') || '', huruf = (ref.match(/^[A-Z]+/) || [''])[0];
      const col = huruf ? huruf.split('').reduce((a, h) => a * 26 + h.charCodeAt(0) - 64, 0) - 1 : i;
      const t = c.getAttribute('t'), v = tag(c, 'v')[0];
      let val = t === 's' ? ss[+(v ? v.textContent : 0)] : t === 'inlineStr' ? teksDari(c) : v ? v.textContent : '';
      if (!t && /^-?\d+(\.\d+)?(E[+-]?\d+)?$/i.test(val)) { const num = Number(val); if (Number.isInteger(num)) val = String(num); }
      out[col] = String(val == null ? '' : val).trim();
    });
    for (let i = 0; i < out.length; i++) if (out[i] == null) out[i] = '';
    return out;
  }).filter(r => r.some(x => x));
}
/** Tombol "Pilih berkas Excel" di dialog impor: isi berkas dituang ke kotak tempel sebagai baris bertab. */
function kotakBerkasImpor(id) {
  return `<label class="btn g k" for="${id}" style="cursor:pointer">Pilih berkas Excel (.xlsx)</label><input type="file" id="${id}" accept=".xlsx,.csv" style="display:none">`;
}
function pasangBerkasImpor(id, tx) {
  const inp = $('#' + id); if (!inp) return;
  inp.onchange = async () => {
    try {
      const b = await bacaExcel(inp.files[0]);
      if (!b.length) throw new Error('Berkas kosong');
      const t = $(tx); t.value = b.map(r => r.join('\t')).join('\n'); t.dispatchEvent(new Event('input'));
      toast(b.length + ' baris dibaca dari ' + inp.files[0].name + '. Periksa, lalu klik Impor.');
    } catch (e) { gagal(e); }
    inp.value = '';
  };
}

function kop(s) {
  s = s || {};
  if (s.kop_gambar) return `<div class="kop" style="display:block;padding-bottom:6px"><img src="${esc(s.kop_gambar)}" alt="Kop surat" referrerpolicy="no-referrer" style="width:100%;max-height:48mm;object-fit:contain;display:block"></div>`;
  return `<div class="kop"><img src="${LOGO}" alt=""><div><b>${esc(s.nama_sekolah || 'SMK Siwa Lima St. Josep Langgur')}</b><small>Program Keahlian Rekayasa Perangkat Lunak dan Teknik Jaringan Komputer dan Telekomunikasi</small><small>${esc(s.alamat_sekolah || '')}</small></div></div>`;
}

// ===================================================================
// GRAFIK SEDERHANA (SVG)
// ===================================================================
function grafikArea(vals, label) {
  if (!vals.length) return kosong('Belum ada data kehadiran');
  const w = 600, h = 200, p = 10, n = vals.length;
  const mn = Math.max(0, Math.min.apply(null, vals) - 10), mx = 100;
  const X = i => n < 2 ? w / 2 : p + i * (w - 2 * p) / (n - 1), Y = v => h - p - (v - mn) / ((mx - mn) || 1) * (h - 2 * p);
  const d = vals.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join('');
  return `<div class="area"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a1f" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a1f" stop-opacity="0"/></linearGradient></defs><path d="${d}L${X(n - 1)},${h}L${X(0)},${h}Z" fill="url(#ga)"/><path d="${d}" fill="none" stroke="#ffb547" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg></div>`;
}
function grafikBatang(vals, labels) {
  const mx = Math.max.apply(null, vals.concat([1]));
  return `<div class="vbars">${vals.map((v, i) => `<div><b>${v}</b><i style="height:${v / mx * 100}%" class="${i === vals.length - 1 ? 'hl' : ''}"></i><span>${esc(labels[i])}</span></div>`).join('')}</div>`;
}
function grafikMendatar(list) {
  if (!list.length) return kosong('Belum ada catatan');
  const mx = Math.max.apply(null, list.map(x => x[1]).concat([1]));
  return list.map(([k, v]) => `<div class="hb"><span>${esc(k)}</span><div class="bar"><i style="width:${v / mx * 100}%"></i></div><b>${v}</b></div>`).join('');
}
function ilRPL() { return `<svg viewBox="0 0 320 170" role="img" aria-label="Ilustrasi jendela kode dan aplikasi"><defs><linearGradient id="g1" x1="0" x2="1"><stop offset="0" stop-color="#ffb547"/><stop offset="1" stop-color="#e5531a"/></linearGradient></defs><rect x="20" y="18" width="190" height="130" rx="12" fill="#151517" stroke="#2c2c30"/><circle cx="36" cy="32" r="4" fill="#f87171"/><circle cx="48" cy="32" r="4" fill="#ffb547"/><circle cx="60" cy="32" r="4" fill="#4ade80"/>${[[34, 52, 70, '#ffb547'], [110, 52, 60, '#9a958e'], [46, 70, 90, '#60a5fa'], [46, 88, 120, '#9a958e'], [58, 106, 70, '#4ade80'], [46, 124, 50, '#ffb547']].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="8" rx="4" fill="${c}" opacity=".85"/>`).join('')}<rect x="200" y="40" width="96" height="120" rx="16" fill="#0e0e10" stroke="url(#g1)" stroke-width="2"/><rect x="212" y="58" width="72" height="34" rx="8" fill="url(#g1)"/><rect x="212" y="100" width="72" height="8" rx="4" fill="#3a3a3e"/><rect x="212" y="114" width="50" height="8" rx="4" fill="#3a3a3e"/><rect x="212" y="134" width="72" height="14" rx="7" fill="#ff8a1f"/></svg>`; }
function ilTJKT() { const n = [[160, 40], [70, 95], [250, 95], [40, 150], [110, 150], [210, 150], [285, 150]], e = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]; return `<svg viewBox="0 0 320 170" role="img" aria-label="Ilustrasi jaringan komputer dari router ke perangkat"><defs><radialGradient id="g2"><stop offset="0" stop-color="#ffb547"/><stop offset="1" stop-color="#e5531a"/></radialGradient></defs>${e.map(([a, b]) => `<line x1="${n[a][0]}" y1="${n[a][1]}" x2="${n[b][0]}" y2="${n[b][1]}" stroke="#ff8a1f" stroke-width="2" stroke-dasharray="4 4" opacity=".7"/>`).join('')}<circle cx="160" cy="40" r="26" fill="rgba(255,138,31,.15)"/><rect x="138" y="28" width="44" height="24" rx="6" fill="url(#g2)"/>${[148, 158, 168].map(x => `<circle cx="${x}" cy="40" r="2.5" fill="#1a0d02"/>`).join('')}${n.slice(1, 3).map(([x, y]) => `<rect x="${x - 20}" y="${y - 12}" width="40" height="24" rx="5" fill="#1d1d20" stroke="#ffb547"/>`).join('')}${n.slice(3).map(([x, y]) => `<rect x="${x - 16}" y="${y - 12}" width="32" height="20" rx="3" fill="#151517" stroke="#3a3a3e"/><rect x="${x - 6}" y="${y + 8}" width="12" height="4" fill="#3a3a3e"/>`).join('')}</svg>`; }
const tglPendek = t => { const p = String(t).split('-'); return +p[2] + ' ' + BULAN[+p[1] - 1].slice(0, 3); };

// ===================================================================
// MASUK, KELUAR, GANTI PIN
// ===================================================================
const PILIHAN_PERAN = [
  ['admin', 'KP', 'Kapro (Admin)', 'Kepala Program Keahlian'],
  ['coadmin', 'CA', 'Co-admin', 'Guru jurusan pengelola'],
  ['operator', 'OP', 'Operator absen & jurnal', 'Layar QR, absen siswa, jurnal kelas'],
  ['guru', 'GR', 'Guru mapel / wali kelas', 'Periksa tugas, rekap kelas'],
  ['ketua', 'KK', 'Ketua kelas', 'Jurnal guru dan catatan kelas'],
  ['siswa', 'SW', 'Siswa', 'Absen, tugas, dan nilai']
];
function bukaMasuk(peran, judul, lanjut) {
  if (!peran) {
    const m = modal(`<div class="ch"><div><h2>Masuk ke E-Kelas</h2><div class="sub">Pilih peranmu dulu</div></div><button class="btn g k" data-tutup>Tutup</button></div>
      <div class="lrs">${PILIHAN_PERAN.map(p => `<button data-p="${p[0]}"><i>${p[1]}</i><span><b>${p[2]}</b><small>${p[3]}</small></span></button>`).join('')}</div>`, { tanpaFokus: true });
    $$('[data-p]', m).forEach(b => b.onclick = () => bukaMasuk(b.dataset.p, null, lanjut));
    return;
  }
  const label = SISWA.includes(peran) ? 'NISN' : 'ID pengguna';
  const m = modal(`<form id="fmasuk"><div class="ch"><div><h2>${esc(judul || 'Masuk sebagai ' + PERAN_NAMA[peran])}</h2><div class="sub">Masukkan ${label} dan PIN 6 angka</div></div><button type="button" class="btn g k" id="kembali">Ganti peran</button></div>
    <label class="f">${label}<input class="inp" name="uid" autocomplete="username" required inputmode="${SISWA.includes(peran) ? 'numeric' : 'text'}"></label>
    <label class="f">PIN<input class="inp" name="pin" type="password" inputmode="numeric" autocomplete="current-password" required maxlength="6"></label>
    <button class="btn" style="width:100%">Masuk</button><p class="muted small">Lupa PIN? Minta Kapro atau co-admin mereset PIN-mu.</p></form>`);
  $('#kembali', m).onclick = () => bukaMasuk(null, null, lanjut);
  $('#fmasuk', m).onsubmit = e => {
    e.preventDefault();
    const f = e.target;
    sibuk($('button.btn:not(.g)', f), async () => {
      const r = await api('masuk', { id: fe(f, 'uid').value.trim(), pin: fe(f, 'pin').value, peran: peran === 'admin' ? '' : peran });
      if (peran === 'admin' && r.user.peran !== 'admin') throw new Error('Akun ini bukan akun Kapro.');
      S.token = r.token; S.user = r.user; simpanUser(); tutupModal();
      toast('Selamat datang, ' + namaDepan(r.user.nama) + '!');
      if (r.pinAwal) gantiPin(true, lanjut); else if (lanjut) lanjut(); else { pergi('#/beranda'); }
    });
  };
}
function gantiPin(wajib, lanjut) {
  const m = modal(`<form id="fpin" data-tetap="${wajib ? 1 : ''}"><h2>${wajib ? 'Ganti PIN awal dulu' : 'Ganti PIN'}</h2><div class="sub">${wajib ? 'PIN 123456 hanya untuk masuk pertama. Buat PIN baru 6 angka yang hanya kamu tahu.' : 'PIN baru harus 6 angka.'}</div>
    <label class="f">PIN lama<input class="inp" name="lama" type="password" inputmode="numeric" maxlength="6" required></label>
    <label class="f">PIN baru<input class="inp" name="baru" type="password" inputmode="numeric" maxlength="6" required pattern="\\d{6}"></label>
    <label class="f">Ulangi PIN baru<input class="inp" name="ulang" type="password" inputmode="numeric" maxlength="6" required></label>
    <button class="btn" style="width:100%">Simpan PIN baru</button>${wajib ? '' : '<button type="button" class="btn g" style="width:100%;margin-top:8px" data-tutup>Batal</button>'}</form>`, { tetap: wajib });
  $('#fpin', m).onsubmit = e => {
    e.preventDefault(); const f = e.target;
    if (fe(f, 'baru').value !== fe(f, 'ulang').value) return toast('PIN baru dan ulangannya tidak sama', true);
    sibuk($('button.btn', f), async () => {
      await api('gantiPin', { lama: fe(f, 'lama').value, baru: fe(f, 'baru').value });
      tutupModal(); toast('PIN baru tersimpan');
      if (lanjut) lanjut(); else if (wajib) { pergi('#/beranda'); }
    });
  };
}
function keluar(paksa) {
  S.token = ''; S.user = null; S.kelas = null;
  localStorage.removeItem('ek_t'); localStorage.removeItem('ek_u');
  if (paksa) toast('Sesi habis, silakan masuk lagi', true);
  pergi('#/');
}
function pergi(h) { if (location.hash === h || (h === '#/' && !location.hash)) rute(); else location.hash = h; }

// ===================================================================
// RUTE
// ===================================================================
function hentikanTimer() { S.timer.forEach(t => clearTimeout(t)); S.timer = []; if (S.kamera) { S.kamera.getTracks().forEach(t => t.stop()); S.kamera = null; } }
function rute() {
  hentikanTimer(); tutupModal(); document.body.classList.remove('menu-buka');
  const h = decodeURIComponent(location.hash.slice(1));
  const app = $('#app');
  if (!C.API) return halamanSetup(app);
  if (h.indexOf('absen/') === 0) return alurAbsen(app, h.slice(6));
  const p = h.replace(/^\//, '').split('/').filter(Boolean);
  if (!S.token || !S.user || p[0] === 'publik') return berandaPublik(app);
  if (p[0] === 'layar') return layarPenuh(app);
  if (isSiswa()) return halamanSiswa(app, p);
  return halamanStaf(app, p);
}
window.addEventListener('hashchange', rute);

function halamanSetup(app) {
  app.innerHTML = `<div class="setup"><div class="card"><img src="${LOGO}" alt="" style="width:56px"><h2 style="margin-top:10px">Web belum tersambung ke server</h2><p class="muted">Isi alamat Apps Script di berkas <b>config.js</b> (bagian API), lalu muat ulang halaman ini. Langkahnya ada di PANDUAN-PASANG.</p></div></div>`;
}

// ===================================================================
// BERANDA PUBLIK
// ===================================================================
async function berandaPublik(app) {
  const masuk = S.user ? `<a class="btn" href="#/beranda">Buka dasbor</a>` : `<button class="btn" id="bmasuk">Masuk</button>`;
  app.innerHTML = `<div class="pub"><nav class="pnav"><a class="logo" href="#/publik"><img src="${LOGO}" alt="Logo sekolah"><span>WEB PROGRAM KEAHLIAN RPL DAN TJKT<small>SMK Siwa Lima Langgur</small></span></a>
    <div class="plinks"><button data-ke="jurusan">Jurusan</button><button data-ke="statistik">Statistik</button><button data-ke="karya">Karya siswa</button></div>${masuk}</nav><div id="isiPub">${memuat()}</div></div>`;
  if ($('#bmasuk')) $('#bmasuk').onclick = () => bukaMasuk();
  $$('[data-ke]').forEach(b => b.onclick = () => { const t = document.getElementById(b.dataset.ke); if (t) t.scrollIntoView({ behavior: 'smooth' }); });
  let r;
  try { r = await api('publik'); } catch (e) { $('#isiPub').innerHTML = `<div class="card" style="margin-top:20px">${esc(e.message)}</div>`; return; }
  const st = r.stat, jur = st.jurusan || {};
  const sikapJenis = (st.sikapJenis || []).slice(0, 6).map(x => [x.jenis, x.n]);
  const tk = {}; (st.tingkat || []).forEach(x => { (tk[x.tingkat] = tk[x.tingkat] || {})[x.jurusan] = x.p; });
  const banner = (r.banner || []);
  $('#isiPub').innerHTML = `
  <section class="hero"><div class="orb" aria-hidden="true"></div><div class="hx"><span class="pill">Program Keahlian RPL dan TJKT</span>
    <h1 style="margin-top:14px">Belajar, hadir, dan <span>berkarya</span> setiap hari.</h1>
    <p>Ruang belajar digital dan daftar hadir siswa ${esc(r.sekolah || 'SMK Siwa Lima St. Josep Langgur')}.</p></div>
    <div class="hstat">${[[st.siswa, 'Siswa', 'RPL dan TJKT'], [st.guru, 'Guru', 'pengajar dan wali kelas'], [st.rombel, 'Rombel', 'kelas aktif'], [st.kehadiran + '%', 'Kehadiran', 'rata-rata semester ini'], [st.hariIni + '%', 'Hadir hari ini', 'absen masuk']].map(([n, l, d]) => `<div><strong>${esc(n)}</strong><span>${l}</span><small>${d}</small></div>`).join('')}</div></section>
  ${banner.length ? `<section class="sec"><h2 class="st2">Kegiatan terbaru</h2><div class="ban" id="ban">${banner.map(b => `<figure><img src="${esc(b.gambar_url)}" alt="${esc(b.judul || 'Kegiatan sekolah')}" loading="lazy" referrerpolicy="no-referrer"><figcaption>${esc(b.judul)}</figcaption></figure>`).join('')}</div></section>` : ''}
  <section id="jurusan" class="sec"><h2 class="st2">Dua jurusan, satu semangat</h2><div class="g2">
    <div class="card jc"><div class="ill">${ilRPL()}</div><h3>Rekayasa Perangkat Lunak</h3><p>Membuat aplikasi web, mobile, basis data, dan gim. Siswa belajar dari proyek nyata.</p><div class="tags"><span>Pemrograman Web</span><span>Basis Data</span><span>PBO</span><span>Gim</span></div><div class="jfoot"><b>${jur.RPL || 0} siswa</b><span>Rekayasa Perangkat Lunak</span></div></div>
    <div class="card jc"><div class="ill">${ilTJKT()}</div><h3>Teknik Jaringan Komputer dan Telekomunikasi</h3><p>Merakit dan mengelola jaringan, server, keamanan, dan telekomunikasi lewat praktik langsung.</p><div class="tags"><span>Jaringan Dasar</span><span>Server</span><span>Mikrotik</span><span>Fiber optik</span></div><div class="jfoot"><b>${jur.TJKT || 0} siswa</b><span>Teknik Jaringan</span></div></div>
  </div></section>
  <section id="statistik" class="sec"><h2 class="st2">Kehadiran dan sikap, terbuka untuk semua</h2><p class="lead">Angka gabungan seluruh siswa. Nama siswa tidak ditampilkan di halaman ini.</p>
  <div class="g3">
    <div class="card"><h2>Tren kehadiran</h2><div class="sub">Hari sekolah terakhir, persen siswa absen masuk</div>${grafikArea(st.tren.map(x => x.p), 'Grafik tren kehadiran')}<div class="xl">${st.tren.length ? `<span>${tglPendek(st.tren[0].t)}</span><span>${tglPendek(st.tren[st.tren.length - 1].t)}</span>` : ''}</div></div>
    <div class="card"><h2>Catatan sikap per minggu</h2><div class="sub">8 minggu terakhir, dari jurnal ketua kelas dan wali kelas</div>${grafikBatang(st.sikapMinggu, st.sikapMinggu.map((_, i) => 'M' + (i + 1)))}</div>
    <div class="card"><h2>Jenis catatan sikap</h2><div class="sub">Semester ini</div>${grafikMendatar(sikapJenis)}</div>
  </div>
  <div class="g2" style="margin-top:14px">
    <div class="card"><h2>Kehadiran per tingkat</h2><div class="sub">Semester ini</div>${Object.keys(tk).sort().map(t => `<div class="tier"><b>Kelas ${esc(t)}</b><div><div class="bar"><i style="width:${tk[t].RPL || 0}%"></i></div><small>RPL ${tk[t].RPL != null ? tk[t].RPL + '%' : '-'}</small></div><div><div class="bar"><i class="tj" style="width:${tk[t].TJKT || 0}%"></i></div><small>TJKT ${tk[t].TJKT != null ? tk[t].TJKT + '%' : '-'}</small></div></div>`).join('') || kosong('Belum ada data')}</div>
    <div class="card"><h2>Papan peringkat kelas</h2><div class="sub">Kehadiran 5 hari sekolah terakhir</div><div class="rows">${st.peringkat.slice(0, 6).map((k, i) => `<div><span class="num ${i < 3 ? 'medal m' + i : ''}">${i + 1}</span><span><b>${esc(k.kelas)}</b><div class="bar"><i style="width:${k.p}%"></i></div></span><span style="font-weight:800">${k.p}%</span></div>`).join('') || kosong('Belum ada data')}</div></div>
  </div></section>
  <section id="karya" class="sec"><h2 class="st2">Karya siswa terbaru</h2>${galeriHTML(r.karya || [])}
  <div class="card cbar"><span><b>Penerima sertifikat kehadiran terbaik</b><small>Semester ini: alpa 0, bolos 0, tanpa catatan sikap</small></span><span class="pill">${r.sertifikat || 0} siswa</span></div></section>
  <footer class="pfoot"><span><b>${esc(r.sekolah || 'SMK Siwa Lima St. Josep Langgur')}</b><br>Program Keahlian RPL dan TJKT · Langgur, Kabupaten Maluku Tenggara</span><span>E-Kelas Siwa Lima</span></footer>`;
  const ban = $('#ban');
  if (ban && banner.length > 1) {
    let i = 0;
    const geser = () => { i = (i + 1) % banner.length; ban.scrollTo({ left: ban.clientWidth * i, behavior: 'smooth' }); S.timer.push(setTimeout(geser, 5000)); };
    S.timer.push(setTimeout(geser, 5000));
  }
}
function galeriHTML(list) {
  if (!list.length) return kosong('Belum ada karya di galeri. Guru dapat memilih karya terbaik saat menilai tugas.');
  return `<div class="gal">${list.map(k => `<div class="card">${k.gambar ? `<img class="th" style="width:100%;object-fit:cover;display:block" src="${esc(k.gambar)}" alt="Karya ${esc(k.judul)}" loading="lazy" referrerpolicy="no-referrer">` : '<div class="th"></div>'}<h2>${esc(k.judul)}</h2><div class="sub" style="margin:4px 0 0">${esc(k.siswa)} · ${esc(k.kelas)} · ${esc(k.mapel)}</div>${k.tautan ? `<a class="small" href="${esc(k.tautan)}" target="_blank" rel="noopener">Lihat karya</a>` : ''}</div>`).join('')}</div>`;
}

// ===================================================================
// KERANGKA HALAMAN STAF (Kapro, co-admin, guru)
// ===================================================================
function menuStaf() {
  const u = S.user, st = isStaf(), adm = u.peran === 'admin', op = isOperator(), ab = isAbsen();
  const absen = [ab && ['qr', 'Layar QR'], ab && ['kios', 'Absen wajah HP sekolah'], ['hari', 'Hari ini'], ['rekap', 'Rekap & peringatan'], ab && ['cara', 'Cara verifikasi']].filter(Boolean);
  const data = [['pengguna', 'Pengguna'], ['kelas', 'Kelas & jadwal'], ['banner', 'Gambar beranda'], ['libur', 'Kalender pendidikan'], ['atur', adm ? 'Pengaturan' : 'Pengaturan (lihat)']];
  return [
    { grp: 'Utama' },
    { p: 'beranda', t: 'Beranda', i: 'BR' },
    { p: 'absen', t: 'Absen Siswa', i: 'AB', sub: absen },
    !op && { p: 'lms', t: 'LMS', i: 'LM', sub: [['mapel', 'Mapel & tugas'], ['periksa', 'Periksa tugas'], ['galeri', 'Galeri karya']] },
    (ab || u.wali_kelas) && { p: 'kelas', t: 'Jurnal & catatan kelas', i: 'KK', sub: [['jurnal', 'Jurnal guru'], ['catatan', 'Catatan kelas']] },
    { p: 'sertifikat', t: 'Sertifikat', i: 'SR' },
    { p: 'jadwal', t: 'Jadwal pelajaran', i: 'JD' },
    st && { grp: 'Kelola' },
    st && { p: 'data', t: 'Data & pengaturan', i: 'DT', sub: data },
    { grp: 'Akun' },
    { p: 'profil', t: 'Profil & PIN', i: 'PR' },
    { p: 'publik', t: 'Beranda publik', i: 'WB' }
  ].filter(Boolean);
}
function halamanStaf(app, p) {
  const menu = menuStaf();
  const m = menu.find(x => x.p === (p[0] || 'beranda')) || menu.find(x => x.p === 'beranda');
  const sub = m.sub ? (m.sub.find(s => s[0] === p[1]) || m.sub[0])[0] : null;
  const u = S.user;
  app.innerHTML = `<div class="shell"><aside class="sb" aria-label="Menu utama"><a class="logo" href="#/beranda"><img src="${LOGO}" alt=""><span>WEB PROGRAM KEAHLIAN RPL DAN TJKT<small>SMK Siwa Lima Langgur</small></span></a>
    <nav class="nav">${menu.map(x => x.grp ? `<div class="grp">${x.grp}</div>` : `<a href="#/${x.p}" class="${x === m ? 'on' : ''}"><i>${x.i}</i>${x.t}</a>`).join('')}</nav>
    <button class="btn g" style="width:100%;margin-top:18px" id="bkeluar">Keluar</button></aside>
    <div class="tirai" id="tirai"></div>
    <div class="mainw"><header class="tb"><button class="burger" id="burger" aria-label="Buka menu">☰</button><span class="judul">${esc(m.t)}</span>
      <span class="who"><b>${esc(PERAN_NAMA[u.peran])}${u.wali_kelas ? ' · Wali ' + esc(u.wali_kelas) : ''}</b><a class="av" href="#/profil" aria-label="Profil">${esc(inisial(u.nama))}</a></span></header>
      <main>${m.sub && m.sub.length > 1 ? `<nav class="subt">${m.sub.map(s => `<a href="#/${m.p}/${s[0]}" class="${s[0] === sub ? 'on' : ''}">${s[1]}</a>`).join('')}</nav>` : ''}<div id="isi">${memuat()}</div></main></div></div>`;
  $('#burger').onclick = () => document.body.classList.add('menu-buka');
  $('#tirai').onclick = () => document.body.classList.remove('menu-buka');
  $('#bkeluar').onclick = () => keluar();
  const el = $('#isi');
  const V = {
    beranda: () => vBerandaStaf(el),
    absen: () => ({ qr: vLayarQR, kios: vKios, hari: vHariIni, rekap: vRekap, cara: vCara })[sub](el),
    lms: () => p[1] === 'm' && p[2] ? vMapelDetail(el, p[2]) : ({ mapel: vMapel, periksa: vPeriksa, galeri: vGaleri })[sub](el),
    kelas: () => ({ jurnal: vJurnal, catatan: vCatatan })[sub](el),
    sertifikat: () => vSertifikat(el),
    jadwal: () => vJadwalFile(el),
    data: () => ({ pengguna: vPengguna, kelas: vKelas, banner: vBanner, libur: vKalender, atur: vAtur })[sub](el),
    profil: () => vProfil(el)
  };
  Promise.resolve().then(V[m.p]).catch(e => { el.innerHTML = `<div class="card">${esc(e.message)}</div>`; });
}
function pilihKelasHTML(list, pilih, id, semua) {
  return `<select class="inp" id="${id || 'pk'}" style="margin:0;max-width:220px">${opsi(list.map(k => k.kelas), pilih, semua)}</select>`;
}

// ---------- Beranda staf ----------
async function vBerandaStaf(el) {
  const r = await api('dasbor'), u = S.user, st = r.stat;
  const jam = new Date().getHours(), salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 19 ? 'Selamat sore' : 'Selamat malam';
  const sesi = r.sesi ? `<span class="st s-ok">Absen ${r.sesi} dibuka</span>` : '<span class="st s-abu">Absen sedang ditutup</span>';
  const persen = r.hari.siswa ? Math.round(r.hari.masuk / r.hari.siswa * 100) : 0;
  el.innerHTML = `<div class="hd"><div><h1>${salam}, ${esc(u.peran === 'admin' ? 'Pak Kapro' : namaDepan(u.nama))}!</h1><p>${HARI[new Date().getDay()]}, ${tglID(hariIni())} · ${sesi}</p></div>${isAbsen() ? '<a class="btn" href="#/absen/qr">Buka layar QR</a>' : '<a class="btn" href="#/lms/periksa">Periksa tugas</a>'}</div>
  ${r.peringatan.length ? `<div class="alarm" role="alert"><h2>Peringatan keras: ${r.peringatan.length} siswa melewati batas</h2><small>Batas per semester: sakit, izin, atau alpa lebih dari 10 kali, atau bolos lebih dari 5 kali.</small>${r.peringatan.slice(0, 8).map(s => `<div class="ar"><span><b>${esc(s.nama)}</b> · ${esc(s.kelas)}<small>${esc(s.alasan)}</small></span><a class="btn r k" href="#/absen/rekap" data-kls="${esc(s.kelas)}">Buka rekap & surat</a></div>`).join('')}${r.peringatan.length > 8 ? `<small>dan ${r.peringatan.length - 8} siswa lainnya</small>` : ''}</div>` : ''}
  <div class="kpis">
    <div class="card kpi"><span>${u.peran === 'guru' ? 'Kelas perwalian' : 'Seluruh siswa'} hadir hari ini</span><strong>${r.hari.masuk}<small class="muted" style="font-size:16px"> / ${r.hari.siswa}</small></strong><em>${persen}% sudah absen masuk, ${r.hari.pulang} absen pulang</em></div>
    <div class="card kpi"><span>Kehadiran semester</span><strong>${st.kehadiran}%</strong><em>${st.siswa} siswa, ${st.rombel} rombel</em></div>
    ${isOperator() ? '' : `<div class="card kpi"><span>Tugas menunggu dinilai</span><strong>${r.perluDinilai || 0}</strong><em>${isStaf() ? 'dari mapel yang Anda kelola' : 'dari mapel Anda'}</em></div>`}
    <div class="card kpi"><span>Guru tidak masuk hari ini</span><strong>${r.guruAbsen.length}</strong><em>menurut jurnal ketua kelas</em></div>
  </div>
  <div class="g2 mb">
    <div class="card"><h2>Tren kehadiran</h2><div class="sub">Persen siswa absen masuk per hari sekolah</div>${grafikArea(st.tren.map(x => x.p), 'Tren kehadiran')}<div class="xl">${st.tren.length ? `<span>${tglPendek(st.tren[0].t)}</span><span>${tglPendek(st.tren[st.tren.length - 1].t)}</span>` : ''}</div></div>
    ${isOperator() ? '<div class="card"><h2>Tugas operator</h2><div class="sub">Akun ini khusus Absen Siswa dan jurnal kelas.</div><div class="rows"><div><span class="mini">QR</span><span><b>Buka layar QR di gerbang</b><small>Pada jam absen masuk dan pulang</small></span><a class="btn g k" href="#/absen/qr">Buka</a></div><div><span class="mini">HI</span><span><b>Pantau absen hari ini</b><small>Siapa yang belum absen</small></span><a class="btn g k" href="#/absen/hari">Buka</a></div><div><span class="mini">JR</span><span><b>Isi atau cek jurnal guru</b><small>Per kelas, per jam pelajaran</small></span><a class="btn g k" href="#/kelas/jurnal">Buka</a></div></div></div>' : `<div class="card"><h2>Antrean pemeriksaan guru</h2><div class="sub">Batas periksa ${esc(S.set.batas_periksa_hari || 3)} hari. Merah berarti terlambat.</div><div class="rows">${r.antreanGuru.length ? r.antreanGuru.map(g => `<div><span class="mini">${esc(inisial(g.guru))}</span><span><b>${esc(g.guru)}</b><small>${esc(g.mapel)}</small></span><span class="st ${g.lewat ? 's-red' : 's-or'}">${g.jumlah} tugas · ${g.terlama} hari</span></div>`).join('') : kosong('Tidak ada antrean. Semua tugas sudah dinilai.')}</div></div>`}
  </div>
  <div class="g2">
    <div class="card"><h2>Guru tidak masuk hari ini</h2><div class="sub">Dari jurnal ketua kelas</div><div class="rows">${r.guruAbsen.map(j => `<div><span class="num">${esc(j.jam)}</span><span><b>${esc(j.guru)}</b><small>${esc(j.mapel)} · ${esc(j.kelas)}</small></span><span class="st s-red">Tidak masuk</span></div>`).join('') || kosong('Belum ada laporan guru tidak masuk')}</div></div>
    <div class="card"><h2>Catatan kelas terbaru</h2><div class="sub">3 hari terakhir</div><div class="rows">${r.catatanBaru.map(c => `<div>${c.foto_url ? `<a class="thumb" href="${esc(c.foto_url)}" target="_blank" rel="noopener" style="background-image:url('${esc(c.foto_url)}')" aria-label="Lihat foto"></a>` : '<span class="mini">' + esc(c.kelas.slice(-5)) + '</span>'}<span><b>${esc(c.jenis)}</b> · ${esc(c.kelas)}<small>${esc(c.keterangan)}</small></span><span class="muted small">${tglPendek(c.tanggal)}</span></div>`).join('') || kosong('Belum ada catatan')}</div></div>
  </div>`;
  $$('[data-kls]', el).forEach(a => a.onclick = () => sessionStorage.setItem('ek_kls', a.dataset.kls));
}

// ===================================================================
// ABSEN SISWA (staf)
// ===================================================================
function svgQR(teks) {
  const q = qrcode(0, 'M'); q.addData(teks); q.make();
  return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true, alt: 'QR absen' });
}
/** Memutar QR yang berganti tiap 30 detik di elemen kotak. */
function putarQR(kotak, info, sisaEl) {
  let sisa = 0;
  const detak = () => { if (sisaEl) sisaEl.textContent = Math.max(sisa, 0); sisa--; S.timer.push(setTimeout(detak, 1000)); };
  const ambil = async () => {
    try {
      const r = await api('qr');
      if (!r.sesi) { kotak.innerHTML = `<div class="off">Absen sedang ditutup<small>QR muncul otomatis pada jam absen masuk dan pulang, atau saat Kapro membuka mode absen.</small></div>`; info(null); S.timer.push(setTimeout(ambil, 30000)); return; }
      kotak.innerHTML = `<div class="qrbox">${svgQR(urlWeb() + '#absen/' + r.kode)}</div>`;
      info(r.sesi); sisa = r.sisa;
      S.timer.push(setTimeout(ambil, r.sisa * 1000 + 400));
    } catch (e) { kotak.innerHTML = `<div class="off">Tidak tersambung<small>${esc(e.message)} Mencoba lagi...</small></div>`; S.timer.push(setTimeout(ambil, 10000)); }
  };
  detak(); ambil();
}
async function vLayarQR(el) {
  const r = await api('pengaturan'), mode = r.set.mode_absen || 'otomatis', adm = S.user.peran === 'admin';
  const MODE = [['otomatis', 'Otomatis terjadwal'], ['buka_masuk', 'Buka absen masuk'], ['buka_pulang', 'Buka absen pulang'], ['tutup', 'Tutup absen']];
  el.innerHTML = `<div class="hd"><div><h1>Layar QR gerbang</h1><p>Tampilkan halaman ini di laptop atau TV di gerbang. QR berganti setiap 30 detik, jadi foto QR yang dikirim lewat WhatsApp tidak bisa dipakai.</p></div><a class="btn" href="#/layar" id="bpenuh">Layar penuh</a></div>
  <div class="g2"><div class="card layar"><div id="qrk">${memuat()}</div><div class="cd">Absen <b id="qsesi">-</b> · berganti dalam <b id="qsisa">-</b> detik</div></div>
  <div class="card"><h2>Mode absen</h2><div class="sub">${adm ? 'Pilih Otomatis agar QR muncul sendiri sesuai jam. Gunakan Buka atau Tutup untuk keadaan khusus.' : 'Hanya Kapro yang dapat mengubah mode absen.'}</div>
    <div class="seg" id="mode">${MODE.map(m => `<button data-m="${m[0]}" class="${m[0] === mode ? 'on' : ''}" ${adm ? '' : 'disabled'}>${m[1]}</button>`).join('')}</div>
    <div class="tgl" style="margin-top:14px"><span>Jam absen masuk<small>${esc(r.set.jam_masuk_mulai)} sampai ${esc(r.set.jam_masuk_selesai)} WIT</small></span></div>
    <div class="tgl"><span>Jam absen pulang hari ini<small>${esc(r.pulang.mulai)} sampai ${esc(r.pulang.selesai)} WIT${r.pulang.jenis === 'khusus' ? ' (pulang lebih awal hari ini)' : r.pulang.jenis === 'rutin' ? ' (hari pulang awal rutin)' : ''}</small></span></div>
    ${isStaf() ? `<h2 style="margin-top:18px">Pulang lebih awal</h2><div class="sub">Untuk hari tertentu saja, misal setelah ulangan. Besoknya jam pulang kembali normal sendiri. Siswa tetap absen pulang pada jam baru ini, jadi tidak dihitung bolos.</div>
    ${r.set.pulang_awal_tanggal && r.set.pulang_awal_tanggal >= (r.hariIni || hariIni()) ? `<div class="tgl"><span><b>${esc(tglID(r.set.pulang_awal_tanggal))}</b><small>Absen pulang ${esc(r.set.pulang_awal_mulai)} sampai ${esc(r.set.pulang_awal_selesai)} WIT</small></span><button class="btn g k" id="pabatal">Batalkan</button></div>` : ''}
    <div class="frow"><label class="f">Tanggal<input class="inp" type="date" id="patgl" value="${r.hariIni || hariIni()}" min="${r.hariIni || hariIni()}"></label><label class="f">Absen pulang dibuka<input class="inp" type="time" id="pamulai" value="11:00"></label><label class="f">Ditutup<input class="inp" type="time" id="paselesai" value="12:00"></label></div>
    <button class="btn" id="pasimpan">Atur pulang lebih awal</button>` : ''}
    <div class="tgl"><span>Verifikasi aktif<small>${[r.set.wajib_sidik_jari === 'ya' && 'sidik jari', r.set.wajah_aktif === 'ya' && 'wajah', r.set.radius_aktif === 'ya' && 'radius ' + r.set.radius_m + ' m'].filter(Boolean).join(', ') || 'PIN saja'}</small></span><a class="btn g k" href="#/absen/cara">Ubah</a></div>
    <p class="muted small">Siswa yang absen masuk tetapi tidak absen pulang dihitung bolos.</p></div></div>`;
  $$('#mode button').forEach(b => b.onclick = () => sibuk(null, async () => {
    await api('pengaturanSimpan', { nilai: { mode_absen: b.dataset.m } });
    $$('#mode button').forEach(x => x.classList.toggle('on', x === b)); toast('Mode absen diubah'); hentikanTimer(); putarQR($('#qrk'), s => $('#qsesi').textContent = s || '-', $('#qsisa'));
  }));
  putarQR($('#qrk'), s => $('#qsesi').textContent = s || '-', $('#qsisa'));
  if ($('#pasimpan')) $('#pasimpan').onclick = e => sibuk(e.target, async () => {
    await api('pulangAwal', { tanggal: $('#patgl').value, mulai: $('#pamulai').value, selesai: $('#paselesai').value });
    toast('Pulang lebih awal diatur'); rute();
  });
  if ($('#pabatal')) $('#pabatal').onclick = e => sibuk(e.target, async () => { await api('pulangAwal', { hapus: true }); toast('Pulang lebih awal dibatalkan'); rute(); });
}
function layarPenuh(app) {
  if (!isAbsen()) { location.hash = '#/beranda'; return; }
  app.innerHTML = `<div class="layar-penuh"><img src="${LOGO}" alt="" style="width:54px"><h1 id="lj">Pindai untuk absen</h1><div class="jam" id="ljam"></div><div id="lqr" style="width:100%"></div><div class="cd" style="font-size:22px;font-weight:700">QR berganti dalam <b id="lsisa" style="color:var(--or2)">-</b> detik</div><p class="muted">Buka kamera HP, arahkan ke QR, lalu ikuti langkah di HP. <a href="#/absen/qr">Kembali</a></p></div>`;
  const jam = () => { const d = new Date(); $('#ljam').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()); S.timer.push(setTimeout(jam, 15000)); };
  jam();
  putarQR($('#lqr'), s => $('#lj').textContent = s ? 'Pindai untuk absen ' + s.toUpperCase() : 'Absen sedang ditutup', $('#lsisa'));
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen'); } catch (e) { }
  app.onclick = () => { if (document.fullscreenElement == null && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { }); };
}

async function vHariIni(el) {
  const kls = await daftarKelas(), awal = sessionStorage.getItem('ek_kls') || S.user.wali_kelas || (kls[0] || {}).kelas || '';
  el.innerHTML = `<div class="hd"><div><h1>Absen hari ini</h1><p>${HARI[new Date().getDay()]}, ${tglID(hariIni())}</p></div>${pilihKelasHTML(kls, awal)}</div><div id="hi">${memuat()}</div>`;
  const muat = async () => {
    const k = $('#pk').value; sessionStorage.setItem('ek_kls', k);
    $('#hi').innerHTML = memuat();
    const r = await api('hariIni', { kelas: k });
    const m = r.siswa.filter(s => s.masuk).length, p = r.siswa.filter(s => s.pulang).length;
    $('#hi').innerHTML = `<div class="kpis"><div class="card kpi"><span>Absen masuk</span><strong>${m} / ${r.siswa.length}</strong></div><div class="card kpi"><span>Absen pulang</span><strong>${p} / ${r.siswa.length}</strong></div><div class="card kpi"><span>Belum absen masuk</span><strong>${r.siswa.length - m}</strong><em>termasuk yang sudah dikoreksi sakit atau izin</em></div></div>
    <div class="card scroll"><table class="stack"><thead><tr><th>Nama</th><th>Masuk</th><th>Pulang</th><th>Cara</th><th>Koreksi</th></tr></thead><tbody>${r.siswa.map(s => `<tr><td data-l="Nama"><b>${esc(s.nama)}</b><br><small class="muted">${esc(s.id)}</small></td><td data-l="Masuk">${s.masuk ? `<span class="st s-ok">${esc(s.masuk)}</span>${isAbsen() ? ` <button class="btn g k" data-batal="masuk" data-n="${esc(s.id)}" title="Batalkan absen masuk yang keliru">Batalkan</button>` : ''}` : '<span class="st s-abu">belum</span>'}</td><td data-l="Pulang">${s.pulang ? `<span class="st s-ok">${esc(s.pulang)}</span>${isAbsen() ? ` <button class="btn g k" data-batal="pulang" data-n="${esc(s.id)}" title="Batalkan absen pulang yang keliru">Batalkan</button>` : ''}` : '<span class="st s-abu">belum</span>'}</td><td data-l="Cara">${esc(/^kios-cek/.test(s.metode) ? 'Wajah (HP sekolah, dicek petugas)' : /^kios/.test(s.metode) ? 'Wajah (HP sekolah)' : { sidik: 'Sidik jari', wajah: 'Wajah', pin: 'PIN' }[s.metode] || '')}</td><td data-l="Koreksi">${s.koreksi ? `<span class="c1 ${WARNA[s.koreksi]}">${s.koreksi}</span> ${ARTI[s.koreksi]}` : ''}</td></tr>`).join('') || `<tr><td colspan="5">${kosong('Belum ada siswa di kelas ini')}</td></tr>`}</tbody></table></div>`;
  };
  $('#pk').onchange = () => muat().catch(gagal);
  $('#hi').onclick = e => {
    const b = e.target.closest('[data-batal]'); if (!b) return;
    const nama = b.closest('tr').querySelector('b').textContent;
    if (!confirm('Batalkan absen ' + b.dataset.batal + ' ' + nama + ' hari ini? Pakai ini bila absen tercatat atas nama orang yang salah.')) return;
    sibuk(b, async () => { await api('absenBatal', { nisn: b.dataset.n, sesi: b.dataset.batal }); toast('Absen ' + b.dataset.batal + ' ' + nama + ' dibatalkan'); await muat(); });
  };
  await muat();
}

/** Daftar keterangan dan bukti (surat sakit, foto kegiatan) bulan ini, supaya bisa dibuka lagi. */
function buktiHTML(R) {
  const list = [];
  R.siswa.forEach(s => Object.keys(s.koreksi || {}).sort().forEach(t => { const k = s.koreksi[t]; if (k.bukti || k.ket) list.push({ s, t, k }); }));
  if (!list.length) return '';
  return `<div class="card mb" id="dbukti"><h2>Keterangan dan bukti bulan ini</h2><div class="sub">Titik biru di tabel berarti ada bukti. Bukti diunggah lewat Koreksi kehadiran.</div><div class="rows">${list.map(({ s, t, k }) => `<div><span class="c1 ${WARNA[k.status]}">${esc(k.status)}</span><span><b>${esc(s.nama)}</b><small>${tglID(t)}${k.ket ? ' · ' + esc(k.ket) : ''}</small></span>${k.bukti ? `<a class="btn g k" href="${esc(k.bukti)}" target="_blank" rel="noopener">Lihat bukti</a>` : '<span class="st s-abu">Tanpa bukti</span>'}</div>`).join('')}</div></div>`;
}
async function vRekap(el) {
  const kls = await daftarKelas(), awal = sessionStorage.getItem('ek_kls') || S.user.wali_kelas || (kls[0] || {}).kelas || '';
  el.innerHTML = `<div class="hd"><div><h1>Rekap kehadiran</h1><p>Ketuk kotak status untuk mengoreksi (sakit, izin, alpa). Hanya wali kelas dan Kapro yang dapat mengoreksi.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">${pilihKelasHTML(kls, awal)}<input type="month" class="inp" id="pb" style="margin:0;max-width:180px" value="${hariIni().slice(0, 7)}"></div></div><div id="rk">${memuat()}</div>`;
  let R;
  const muat = async () => {
    sessionStorage.setItem('ek_kls', $('#pk').value);
    $('#rk').innerHTML = memuat();
    R = await api('rekap', { kelas: $('#pk').value, bulan: $('#pb').value });
    const w = R.siswa.filter(s => s.peringatan.length);
    $('#rk').innerHTML = `${w.length ? `<div class="alarm" role="alert"><h2>Peringatan keras: ${w.length} siswa</h2><small>Melewati batas semester: sakit, izin, atau alpa lebih dari ${R.batas.A} kali, bolos lebih dari ${R.batas.B} kali.</small>${w.map(s => `<div class="ar"><span><b>${esc(s.nama)}</b><small>${esc(s.peringatan.join(', '))}</small></span><button class="btn r k" data-surat="${esc(s.id)}">Unduh surat panggilan</button></div>`).join('')}${w.length > 1 ? '<div class="ar"><span></span><button class="btn g k" id="semuaSurat">Unduh semua surat</button></div>' : ''}</div>` : ''}
    <div class="card mb"><div class="ch"><div><h2>${esc(R.kelas)} · ${blnID(R.bulan)}</h2><div class="sub">H hadir, S sakit, I izin, A alpa, B bolos (tidak absen pulang), T hanya absen pulang</div>${R.efektif ? `<div class="sub">Hari efektif bulan ini: <b>${R.efektif.bulan}</b>${R.efektif.resmiBulan !== '' ? ` (kalender sekolah: ${R.efektif.resmiBulan})` : ''} · semester sampai hari ini: <b>${R.efektif.semester}</b> · dihitung sejak ${tglID(R.efektif.mulai)}</div>` : ''}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn g k" id="xrekap">Unduh Excel</button><button class="btn g k" id="crekap">Cetak rekap kelas</button><button class="btn k" id="crapor">Cetak rapor bulanan siswa</button></div></div>
    <div class="scroll"><table><thead><tr><th>Nama</th>${R.tanggal.map(t => `<th class="c">${+t.slice(8)}</th>`).join('')}<th class="c">S</th><th class="c">I</th><th class="c">A</th><th class="c">B</th><th class="c">% smt</th></tr></thead>
    <tbody>${R.siswa.map(s => `<tr><td style="white-space:nowrap"><b>${esc(s.nama)}</b>${s.sikap ? ` <span class="st s-or" title="Catatan sikap">${s.sikap} catatan</span>` : ''}</td>${R.tanggal.map(t => { const v = s.bulan[t] || '-'; const kr = (s.koreksi || {})[t]; return `<td class="c ${R.bisaKoreksi ? 'k' : ''}" data-n="${esc(s.id)}" data-t="${t}"><span class="c1 ${WARNA[v]}" title="${ARTI[v]}${kr && kr.ket ? ': ' + esc(kr.ket) : ''}${kr && kr.bukti ? ' (ada bukti)' : ''}" style="position:relative">${v}${kr && kr.bukti ? '<i aria-hidden="true" style="position:absolute;top:-3px;right:-3px;width:8px;height:8px;border-radius:50%;background:var(--blu);border:1px solid #111"></i>' : ''}</span></td>`; }).join('')}
      <td class="c">${s.semester.S}</td><td class="c">${s.semester.I}</td><td class="c ${s.semester.A > R.batas.A ? 'red' : ''}">${s.semester.A}</td><td class="c ${s.semester.B > R.batas.B ? 'red' : ''}">${s.semester.B}</td><td class="c"><b>${s.semester.persen}%</b></td></tr>`).join('') || `<tr><td colspan="9">${kosong('Belum ada siswa')}</td></tr>`}</tbody></table></div>${R.tanggal.length ? '' : kosong('Belum ada hari sekolah di bulan ini')}</div>${buktiHTML(R)}`;
    $$('[data-surat]').forEach(b => b.onclick = () => formSurat([R.siswa.find(s => s.id === b.dataset.surat)], R));
    if ($('#semuaSurat')) $('#semuaSurat').onclick = () => formSurat(w, R);
    $('#crekap').onclick = () => cetak(rekapKelasHTML(R), true);
    $('#xrekap').onclick = () => {
      const hit = s => { const c = { H: 0, T: 0, S: 0, I: 0, A: 0, B: 0 }; R.tanggal.forEach(t => { const v = s.bulan[t]; if (c[v] != null) c[v]++; }); return c; };
      unduhExcel('Rekap kehadiran ' + R.kelas + ' ' + R.bulan, [{ nama: 'Rekap ' + R.bulan, baris: [['No', 'NISN', 'Nama'].concat(R.tanggal.map(t => String(+t.slice(8))), ['H', 'T', 'S', 'I', 'A', 'B', 'Smt S', 'Smt I', 'Smt A', 'Smt B', '% smt', 'Catatan sikap', 'Peringatan'])]
        .concat(R.siswa.map((s, i) => { const c = hit(s); return [i + 1, s.id, s.nama].concat(R.tanggal.map(t => s.bulan[t] || ''), [c.H, c.T, c.S, c.I, c.A, c.B, s.semester.S, s.semester.I, s.semester.A, s.semester.B, s.semester.persen + '%', s.sikap || '', s.peringatan.join(', ')]); })),
        lebar: [5, 14, 30].concat(R.tanggal.map(() => 4), [5, 5, 5, 5, 5, 5, 7, 7, 7, 7, 8, 12, 40]) }]);
    };
    $('#crapor').onclick = () => cetak(R.siswa.map(s => raporHTML(s, R)).join(''));
    if (R.bisaKoreksi) $$('td.k').forEach(td => td.onclick = () => koreksi(td.dataset.n, td.dataset.t));
  };
  const koreksi = (nisn, tgl) => {
    const s = R.siswa.find(x => x.id === nisn), lama = (s.koreksi || {})[tgl] || {};
    const m = modal(`<h2>Koreksi kehadiran</h2><div class="sub">${esc(s.nama)} · ${tglID(tgl)} · sekarang: ${ARTI[s.bulan[tgl]]}</div>
      <div class="seg" id="ks">${['H', 'S', 'I', 'A'].map(k => `<button data-s="${k}" class="${k} ${lama.status === k ? 'on' : ''}">${k} ${ARTI[k]}</button>`).join('')}</div>
      <label class="f" style="margin-top:12px">Keterangan (misal: surat dokter)<input class="inp" id="kket" value="${esc(lama.ket || '')}"></label>
      ${lama.bukti ? `<div class="it" id="kblama" style="margin:0 0 10px"><span class="ic">BK</span><span style="flex:1"><b>Bukti sudah diunggah</b><small>Unggah lagi untuk mengganti</small></span><a class="btn g k" href="${esc(lama.bukti)}" target="_blank" rel="noopener">Lihat bukti</a><button type="button" class="btn g k" id="khb">Hapus bukti</button></div>` : ''}
      ${kotakUnggah('kbukti', 'Unggah bukti: foto surat sakit, surat izin, atau foto kegiatan (foto atau PDF, boleh kosong)', 'image/*,application/pdf')}<div style="height:10px"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="ksimpan">Simpan</button><button class="btn g" id="khapus">Hapus koreksi</button><button class="btn g" data-tutup>Batal</button></div>`);
    let pilih = lama.status || '', hapusBukti = false;
    pasangPratinjau('kbukti');
    if ($('#khb', m)) $('#khb', m).onclick = () => { hapusBukti = true; $('#kblama', m).classList.add('hide'); toast('Bukti dihapus saat Anda menekan Simpan'); };
    $$('#ks button', m).forEach(b => b.onclick = () => { pilih = b.dataset.s; $$('#ks button', m).forEach(x => x.classList.toggle('on', x === b)); });
    const kirim = (status, btn) => sibuk(btn, async () => {
      const bukti = status ? await bacaBerkas($('#kbukti').files[0], 1600) : '';
      await api('koreksi', { nisn: nisn, tanggal: tgl, status: status, ket: $('#kket').value, bukti: bukti, hapusBukti: hapusBukti }); tutupModal(); toast('Koreksi tersimpan'); await muat();
    });
    $('#ksimpan', m).onclick = e => pilih ? kirim(pilih, e.target) : toast('Pilih status dulu', true);
    $('#khapus', m).onclick = e => kirim('', e.target);
  };
  $('#pk').onchange = $('#pb').onchange = () => muat().catch(gagal);
  await muat();
}
function tabelHitung(c) {
  return `<table class="pt"><tr><th>Hadir</th><th>Sakit</th><th>Izin</th><th>Alpa</th><th>Bolos</th><th>Kehadiran</th></tr><tr><td>${c.H + c.T}</td><td>${c.S}</td><td>${c.I}</td><td>${c.A}</td><td>${c.B}</td><td>${c.persen}%</td></tr></table>`;
}
/** Baris NIP di bawah nama penanda tangan; tidak tampil bila NIP kosong. */
const nipHTML = nip => String(nip || '').trim() ? `<br>NIP. ${esc(String(nip).trim())}` : '';
function suratPanggilan(s, R, isi) {
  const set = R.set || {}, x = isi || {}, titik = '..............................................';
  const wali = x.wali !== undefined ? x.wali : (set.nama_wali || (S.user.wali_kelas === R.kelas ? S.user.nama : ''));
  return `<div class="paper hal">${kop(set)}
  <p style="text-align:right">Langgur, ${tglID(x.tglSurat || hariIni())}</p>
  <p>Nomor: ${x.nomor ? `<b>${esc(x.nomor)}</b>` : '........../SMK-SL/' + new Date().getFullYear()}<br>Lampiran: ${esc(x.lampiran || '-')}<br>Perihal: <b>Panggilan Orang Tua/Wali Siswa</b></p>
  <p>Kepada Yth.<br>Bapak/Ibu Orang Tua/Wali dari <b>${esc(s.nama)}</b><br>di tempat</p>
  <p>Dengan hormat,</p><p>Berdasarkan catatan kehadiran semester ini, putra/putri Bapak/Ibu:</p>
  <table style="margin:0 0 10px 20px"><tr><td style="border:0;padding:2px 10px 2px 0">Nama</td><td style="border:0;padding:2px">: <b>${esc(s.nama)}</b></td></tr><tr><td style="border:0;padding:2px 10px 2px 0">NISN</td><td style="border:0;padding:2px">: ${esc(s.id)}</td></tr><tr><td style="border:0;padding:2px 10px 2px 0">Kelas</td><td style="border:0;padding:2px">: ${esc(R.kelas)}</td></tr></table>
  <p>tercatat dengan rincian berikut:</p>${tabelHitung(s.semester)}
  <p>Jumlah tersebut telah melewati batas yang ditetapkan sekolah (${esc(s.peringatan.join(', '))}). Oleh karena itu, kami mengundang Bapak/Ibu untuk hadir di sekolah pada:</p>
  <p style="margin-left:20px">Hari/tanggal: ${x.hari ? `<b>${esc(x.hari)}</b>` : titik}<br>Pukul: ${x.pukul ? `<b>${esc(x.pukul)}</b>` : titik}<br>Tempat: ${x.tempat ? `<b>${esc(x.tempat)}</b>` : 'Ruang Program Keahlian RPL dan TJKT'}</p>
  <p>Mengingat pentingnya hal ini bagi masa depan putra/putri Bapak/Ibu, kami mohon Bapak/Ibu dapat hadir tepat waktu. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.</p>
  <div class="ttd"><div>Wali Kelas ${esc(R.kelas)}<br><br><br><br><b>${esc(wali || '(..............................)')}</b>${nipHTML(x.nipWali)}</div><div>Kepala Program Keahlian<br><br><br><br><b>${esc(set.nama_kaprodi || '(..............................)')}</b>${nipHTML(set.nip_kaprodi)}</div></div></div>`;
}
/** Nomor berikutnya: bagian nomor urut (angka saja di antara garis miring, bukan tahun) dinaikkan satu,
 *  panjangnya tetap: 421.5/045/SMK-SL/XII/2026 -> 421.5/046/..., 800/010/... -> 800/011/..., 045/SMK-SL/2026 -> 046/... Tanpa nomor urut: tetap. */
function nomorBerikut(n) {
  const b = String(n || '').split('/');
  // kode klasifikasi di depan (800, 421.5) dilewati: ambil angka terakhir sebelum bagian huruf pertama
  let i = -1;
  for (let k = 0; k < b.length && /^[\d.]+$/.test(b[k]); k++) if (/^\d{1,4}$/.test(b[k]) && !(b[k].length === 4 && +b[k] > 1900)) i = k;
  if (i < 0) return String(n || '');
  b[i] = String(+b[i] + 1).padStart(b[i].length, '0');
  return b.join('/');
}
/** Isian sebelum cetak surat panggilan, supaya tidak ada titik-titik yang ditulis tangan. */
function formSurat(list, R) {
  const set = R.set || {}, lama = localStorage.getItem('ek_nomor_surat') || '';
  const besok = new Date(Date.now() + 2 * 864e5), tglDef = besok.getFullYear() + '-' + String(besok.getMonth() + 1).padStart(2, '0') + '-' + String(besok.getDate()).padStart(2, '0');
  let n = lama ? nomorBerikut(lama) : '';
  const nomor = list.map((x, i) => { const v = n; if (n) n = nomorBerikut(n); return v; });
  const d = modal(`<form id="fsp"><h2>Cetak surat panggilan orang tua</h2><div class="sub">${list.length === 1 ? esc(list[0].nama) + ' · ' + esc(R.kelas) : list.length + ' siswa · ' + esc(R.kelas)}. Isi sekali, lalu cetak tanpa titik-titik.</div>
    <h3 style="margin:16px 0 8px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--or2)">Data surat</h3>${list.map((x, i) => `<label class="f">Nomor surat${list.length > 1 ? ' untuk ' + esc(x.nama) : ''} (dari TU)<input class="inp" name="nomor${i}" data-no="${i}" required value="${esc(nomor[i])}" placeholder="421.5/045/SMK-SL/XII/${new Date().getFullYear()}"></label>`).join('')}
    ${list.length > 1 ? '<p class="muted small" style="margin-top:-4px">Nomor berikutnya terisi berurutan dari nomor pertama. Bisa diubah satu per satu.</p>' : ''}
    <div class="frow"><label class="f">Lampiran<input class="inp" name="lampiran" value="-"></label><label class="f">Tanggal surat<input class="inp" type="date" name="tglSurat" value="${hariIni()}"></label></div>
    <h3 style="margin:16px 0 8px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--or2)">Jadwal pertemuan</h3>
    <div class="frow"><label class="f">Tanggal pertemuan<input class="inp" type="date" name="hari" required value="${tglDef}"></label><label class="f">Pukul<input class="inp" name="pukul" required value="09.00 WIT s.d. selesai"></label></div>
    <label class="f">Tempat<input class="inp" name="tempat" required value="Ruang Program Keahlian RPL dan TJKT"></label>
    <h3 style="margin:16px 0 8px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--or2)">Penanda tangan</h3>
    <div class="frow"><label class="f">Wali kelas ${esc(R.kelas)}<input class="inp" name="wali" value="${esc(set.nama_wali || '')}" placeholder="Nama wali kelas"></label><label class="f">NIP wali kelas (boleh kosong)<input class="inp" name="nipWali"></label></div>
    <p class="muted small">Kepala Program Keahlian: ${esc(set.nama_kaprodi || '(belum diisi di Pengaturan)')}${set.nip_kaprodi ? ' · NIP ' + esc(set.nip_kaprodi) : ''}. Nama dan NIP Kapro diubah di Pengaturan.</p>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="btn">Cetak surat</button><button type="button" class="btn g" data-tutup>Batal</button></div></form>`, { lebar: true, tanpaFokus: true });
  const f = $('#fsp', d), ubah = {};
  $$('[data-no]', f).forEach(inp => inp.addEventListener('input', () => {
    const i = +inp.dataset.no; ubah[i] = true;
    let v = inp.value;
    for (let k = i + 1; k < list.length; k++) { v = nomorBerikut(v); if (!ubah[k]) fe(f, 'nomor' + k).value = v; }
  }));
  f.onsubmit = e => {
    e.preventDefault();
    const hari = fe(f, 'hari').value, h = new Date(hari + 'T12:00:00');
    const bersama = { lampiran: fe(f, 'lampiran').value.trim(), tglSurat: fe(f, 'tglSurat').value, hari: HARI[h.getDay()] + ', ' + tglID(hari), pukul: fe(f, 'pukul').value.trim(), tempat: fe(f, 'tempat').value.trim(), wali: fe(f, 'wali').value.trim(), nipWali: fe(f, 'nipWali').value.trim() };
    const nomorAkhir = list.map((x, i) => fe(f, 'nomor' + i).value.trim());
    if (nomorAkhir.some(v => !v)) return toast('Isi nomor surat dari TU', true);
    localStorage.setItem('ek_nomor_surat', nomorAkhir[nomorAkhir.length - 1]);
    tutupModal();
    cetak(list.map((x, i) => suratPanggilan(x, R, Object.assign({ nomor: nomorAkhir[i] }, bersama))).join(''));
  };
}
function rekapKelasHTML(R) {
  return `<div class="paper">${kop(R.set)}<p style="text-align:center"><b>REKAP KEHADIRAN SISWA KELAS ${esc(R.kelas)}<br>${blnID(R.bulan).toUpperCase()}</b></p>
  <table class="pt"><tr><th>No</th><th>Nama</th>${R.tanggal.map(t => `<th>${+t.slice(8)}</th>`).join('')}<th>S</th><th>I</th><th>A</th><th>B</th><th>%</th></tr>
  ${R.siswa.map((s, i) => { const c = { S: 0, I: 0, A: 0, B: 0 }; R.tanggal.forEach(t => { const v = s.bulan[t]; if (c[v] != null) c[v]++; }); return `<tr><td>${i + 1}</td><td style="text-align:left">${esc(s.nama)}</td>${R.tanggal.map(t => `<td>${s.bulan[t] === 'H' ? '' : esc(s.bulan[t] || '')}</td>`).join('')}<td>${c.S}</td><td>${c.I}</td><td>${c.A}</td><td>${c.B}</td><td>${s.semester.persen}</td></tr>`; }).join('')}</table>
  <p style="font-size:12px">Kotak kosong berarti hadir. S sakit, I izin, A alpa, B bolos, T hanya absen pulang. Kolom % adalah kehadiran semester.${R.efektif ? ` Hari efektif bulan ini: ${R.efektif.bulan}; semester sampai hari ini: ${R.efektif.semester}.` : ''}</p>
  <div class="ttd"><div></div><div>Langgur, ${tglID(hariIni())}<br>Wali Kelas<br><br><br><br>(..............................)</div></div></div>`;
}
function raporHTML(s, R) {
  const c = { H: 0, T: 0, S: 0, I: 0, A: 0, B: 0, total: 0 };
  R.tanggal.forEach(t => { const v = s.bulan[t]; if (v && v !== '-') { c[v]++; c.total++; } });
  c.persen = c.total ? Math.round((c.H + c.T) / c.total * 100) : 100;
  return `<div class="paper hal">${kop(R.set)}<p style="text-align:center"><b>RAPOR KEHADIRAN BULANAN<br>${blnID(R.bulan).toUpperCase()}</b></p>
  <p>Nama: <b>${esc(s.nama)}</b> &nbsp; NISN: ${esc(s.id)} &nbsp; Kelas: ${esc(R.kelas)}${R.efektif ? ` &nbsp; Hari efektif bulan ini: ${R.efektif.bulan}` : ''}</p>
  <table class="pt"><tr>${R.tanggal.map(t => `<th>${+t.slice(8)}</th>`).join('')}</tr><tr>${R.tanggal.map(t => `<td>${esc(s.bulan[t] || '')}</td>`).join('')}</tr></table>
  <p><b>Bulan ini</b></p>${tabelHitung(c)}<p><b>Semester berjalan</b></p>${tabelHitung(s.semester)}
  <p>${s.peringatan.length ? 'Perhatian: ' + esc(s.peringatan.join(', ')) + '. Mohon orang tua/wali berkoordinasi dengan wali kelas.' : (s.semester.persen >= 97 && !s.semester.A && !s.semester.B ? 'Kehadiran sangat baik. Pertahankan!' : 'Tetap jaga kehadiran setiap hari.')}</p>
  <div class="ttd"><div>Orang Tua/Wali<br><br><br><br>(..............................)</div><div>Langgur, ${tglID(hariIni())}<br>Wali Kelas<br><br><br><br>(..............................)</div></div></div>`;
}

async function vCara(el) {
  const r = await api('pengaturan'), s = r.set, adm = S.user.peran === 'admin';
  const tg = (k, judul, ket) => `<div class="tgl"><span><b>${judul}</b><small>${ket}</small></span><button class="swt" role="switch" aria-label="${judul}" aria-checked="${s[k] === 'ya'}" data-k="${k}" ${adm ? '' : 'disabled'}><i></i></button></div>`;
  el.innerHTML = `<div class="hd"><div><h1>Cara verifikasi absen</h1><p>Siswa selalu memindai QR di gerbang. Setelah itu HP memeriksa lokasi, lalu sidik jari atau wajah.</p></div></div>
  <div class="g2"><div class="card"><h2>Lapisan verifikasi</h2><div class="sub">${adm ? 'Perubahan langsung berlaku.' : 'Hanya Kapro yang dapat mengubah.'}</div>
    ${tg('wajib_sidik_jari', 'Sidik jari', 'Memakai sensor sidik jari HP siswa (passkey). Satu HP terdaftar untuk satu siswa.')}
    ${tg('wajah_aktif', 'Wajah lewat kamera', 'Wajah dicocokkan dengan wajah yang didaftarkan siswa. Butuh cahaya cukup.')}
    ${tg('hp_pribadi_aktif', 'Absen pakai HP pribadi (pindai QR) untuk semua siswa', 'Bawaan mati: siswa absen dengan wajah di HP sekolah. Nyalakan hanya bila semua siswa boleh memakai HP sendiri.')}
    <label class="f">NISN yang tetap boleh pakai HP pribadi walau saklar mati (misal siswa PKL). Pisahkan dengan koma atau baris baru.<textarea class="inp" id="hpnisn" style="min-height:70px" ${adm ? '' : 'disabled'}>${esc(s.hp_pribadi_nisn || '')}</textarea></label>
    ${adm ? '<button class="btn g k" id="hpsimpan" style="margin-bottom:10px">Simpan daftar NISN</button>' : ''}
    ${tg('kios_pilih_nama', 'Absen wajah: siswa menekan namanya dulu', 'Mati = cukup tunjukkan wajah (paling cepat). Nyala = siswa menekan namanya lalu wajah dicocokkan hanya dengan nama itu (paling aman bila sering salah orang).')}
    ${tg('kios_aktif', 'Absen wajah di HP sekolah', 'Ketua, wakil, dan sekretaris membuka mode absen wajah di HP sekolah. Siswa cukup menghadap kamera, tanpa QR dan tanpa HP sendiri.')}
    ${tg('radius_aktif', 'Radius lokasi sekolah', 'Absen hanya bisa di dalam lingkungan sekolah.')}
    <div class="tgl"><span><b>Jarak maksimal</b><small>Minimal 50 meter. GPS HP bisa meleset 10 sampai 30 meter.</small></span><input class="inp" id="rm" type="number" min="50" step="10" value="${esc(s.radius_m || 50)}" style="max-width:110px;margin:0" ${adm ? '' : 'disabled'}></div>
    <div class="tgl"><span><b>Titik sekolah</b><small id="titik">${s.lat_sekolah ? esc(s.lat_sekolah + ', ' + s.lng_sekolah) : 'Belum diatur. Radius tidak diperiksa sampai titik diatur.'}</small></span>${adm ? '<button class="btn k" id="lok">Pakai lokasi saya</button>' : ''}</div>
    <p class="muted small">Atur titik sekolah sambil berdiri di tengah halaman sekolah. Bila sidik jari dan wajah dimatikan semua, siswa absen dengan PIN.</p></div>
  <div class="card"><h2>Reset sidik jari atau wajah siswa</h2><div class="sub">Gunakan bila siswa ganti HP atau wajahnya sulit dikenali.</div>
    <label class="f">NISN siswa<input class="inp" id="rnisn" inputmode="numeric"></label>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn g" data-r="sidik">Reset sidik jari</button><button class="btn g" data-r="wajah">Reset wajah</button><button class="btn g" data-r="semua">Reset keduanya</button></div>
    ${adm ? '<button class="btn g" id="rsemua" style="margin-top:10px">Hapus SEMUA wajah terdaftar (mulai dari awal)</button>' : ''}
    <h2 style="margin-top:20px">Catatan jujur</h2><ul class="muted small"><li>Sidik jari diperiksa oleh HP siswa. Server hanya memastikan HP yang dipakai sama dengan yang didaftarkan.</li><li>Pemeriksaan wajah tidak bisa membedakan wajah asli dengan foto yang sangat jelas. QR yang berganti tiap 30 detik dan radius sekolah menutup celah ini.</li><li>Data wajah dan sidik jari adalah data pribadi. Mintalah izin tertulis orang tua sebelum dipakai.</li></ul></div></div>`;
  const simpan = nilai => api('pengaturanSimpan', { nilai: nilai }).then(() => toast('Tersimpan')).catch(gagal);
  $$('.swt', el).forEach(b => b.onclick = () => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); simpan({ [b.dataset.k]: on ? 'ya' : 'tidak' }); });
  $('#rm').onchange = e => { const v = Math.max(50, +e.target.value || 50); e.target.value = v; simpan({ radius_m: v }); };
  if ($('#lok')) $('#lok').onclick = e => sibuk(e.target, async () => {
    const p = await lokasiHP();
    if (p.acc > 60) toast('Akurasi GPS ' + Math.round(p.acc) + ' m. Sebaiknya coba lagi di tempat terbuka.', true);
    await api('pengaturanSimpan', { nilai: { lat_sekolah: p.lat.toFixed(6), lng_sekolah: p.lng.toFixed(6) } });
    $('#titik').textContent = p.lat.toFixed(6) + ', ' + p.lng.toFixed(6) + ' (akurasi ' + Math.round(p.acc) + ' m)'; toast('Titik sekolah tersimpan');
  });
  if ($('#hpsimpan')) $('#hpsimpan').onclick = e => sibuk(e.target, async () => {
    const daftar = $('#hpnisn').value.split(/[\s,;]+/).map(x => x.trim()).filter(Boolean);
    await api('pengaturanSimpan', { nilai: { hp_pribadi_nisn: daftar.join(',') } });
    $('#hpnisn').value = daftar.join(', '); toast(daftar.length + ' siswa boleh absen pakai HP pribadi');
  });
  if ($('#rsemua')) $('#rsemua').onclick = e => {
    if (!confirm('Hapus wajah terdaftar SEMUA siswa? Semua siswa harus mendaftar ulang wajahnya. Data absen tidak terhapus.')) return;
    sibuk(e.target, async () => { const r = await api('resetSemuaWajah'); toast(r.jumlah + ' wajah dihapus. Siswa bisa mendaftar ulang.'); });
  };
  $$('[data-r]', el).forEach(b => b.onclick = () => sibuk(b, async () => {
    if (!$('#rnisn').value.trim()) throw new Error('Isi NISN dulu');
    await api('resetVerifikasi', { id: $('#rnisn').value.trim(), jenis: b.dataset.r }); toast('Sudah direset. Siswa mendaftar ulang saat absen berikutnya.');
  }));
}
function lokasiHP() {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no(new Error('HP ini tidak bisa membaca lokasi'));
    navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      e => no(new Error(e.code === 1 ? 'Izin lokasi ditolak. Izinkan lokasi untuk situs ini di pengaturan browser, lalu coba lagi.' : 'Lokasi belum terbaca. Nyalakan GPS, lalu coba lagi di tempat terbuka.')),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  });
}

// ===================================================================
// LMS (staf dan guru)
// ===================================================================
async function vMapel(el) {
  const r = await api('mapel'), st = isStaf();
  el.innerHTML = `<div class="hd"><div><h1>Mapel & tugas</h1><p>${st ? 'Kapro dan co-admin membuat mapel lalu menunjuk guru pengampunya.' : 'Mapel yang Anda ampu.'} Tugas di setiap mapel bersifat berjenjang.</p></div>${st ? '<button class="btn" id="bmapel">Tambah mapel</button>' : ''}</div>
  <div class="g3">${r.mapel.map(m => `<a class="card" style="text-decoration:none;color:inherit" href="#/lms/m/${esc(m.id)}"><div class="ch"><h2>${esc(m.nama)}</h2><span class="pill">${esc(m.kelas)}</span></div><div class="sub">${esc(m.guru || 'Belum ada guru')}</div><span class="st s-or">${m.jumlahTugas} tugas</span></a>`).join('') || `<div class="card">${kosong(st ? 'Belum ada mapel. Tekan Tambah mapel.' : 'Belum ada mapel. Kapro menambahkan mapel untuk Anda di menu ini.')}</div>`}</div>`;
  if ($('#bmapel')) $('#bmapel').onclick = () => formMapel();
}
async function formMapel(m) {
  m = m || {};
  const [kls, g] = await Promise.all([daftarKelas(), api('pengguna', {})]);
  const guru = g.pengguna.filter(p => GURU.includes(p.peran) && p.aktif === 'ya');
  const d = modal(`<form id="fm"><h2>${m.id ? 'Ubah' : 'Tambah'} mapel</h2><div class="sub">Satu mapel untuk satu kelas.</div>
    <label class="f">Nama mapel<input class="inp" name="nama" required value="${esc(m.nama || '')}" placeholder="Pemrograman Web"></label>
    <label class="f">Kelas<select class="inp" name="kelas" required>${opsi(kls.map(k => k.kelas), m.kelas, 'Pilih kelas')}</select></label>
    <label class="f">Guru pengampu<select class="inp" name="guru_id">${opsi(guru.map(x => ({ v: x.id, l: x.nama })), m.guru_id, 'Pilih guru')}</select></label>
    <div style="display:flex;gap:8px"><button class="btn">Simpan</button><button type="button" class="btn g" data-tutup>Batal</button></div></form>`);
  $('#fm', d).onsubmit = e => { e.preventDefault(); const f = e.target; sibuk($('.btn', f), async () => { await api('mapelSimpan', { id: m.id, nama: fe(f, 'nama').value, kelas: fe(f, 'kelas').value, guru_id: fe(f, 'guru_id').value }); tutupModal(); toast('Mapel tersimpan'); rute(); }); };
}
async function vMapelDetail(el, id) {
  const [rm, rt, rmat] = await Promise.all([api('mapel'), api('tugas', { mapel: id }), api('materi', { mapel: id })]);
  const m = rm.mapel.find(x => x.id === id) || { nama: 'Mapel', id: id };
  el.innerHTML = `<div class="hd"><div><a href="#/lms/mapel" class="small">Kembali ke daftar mapel</a><h1>${esc(m.nama)} · ${esc(m.kelas || '')}</h1><p>${esc(m.guru || '')}</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">${isStaf() ? '<button class="btn g" id="umapel">Ubah mapel</button><button class="btn g" id="hmapel">Hapus mapel</button>' : ''}<button class="btn" id="btugas">Tambah tugas</button></div></div>
  <div class="g2"><div class="card"><h2>Tugas berjenjang</h2><div class="sub">Tugas berikutnya terbuka bagi siswa setelah tugas sebelumnya Anda periksa dan beri nilai.</div><div class="rows">${rt.tugas.map(t => `<div><span class="num">${esc(t.urutan)}</span><span><b>${esc(t.judul)}</b><small>${t.tenggat ? 'Tenggat ' + tglID(t.tenggat) + ' · ' : ''}${t.terkumpul}/${t.siswa} mengumpulkan · ${t.dinilai} dinilai${t.tempel === 'tidak' ? ' · tempel dilarang' : ''}</small><div class="bar"><i style="width:${t.siswa ? t.dinilai / t.siswa * 100 : 0}%"></i></div></span><span style="display:flex;gap:6px"><button class="btn g k" data-ut="${esc(t.id)}">Ubah</button><button class="btn g k" data-ht="${esc(t.id)}">Hapus</button></span></div>`).join('') || kosong('Belum ada tugas')}</div></div>
  <div class="card"><div class="ch"><div><h2>Materi</h2><div class="sub">Bahan bacaan, tautan video, atau berkas</div></div><button class="btn k" id="bmateri">Tambah materi</button></div><div class="rows">${rmat.materi.map(x => `<div><span class="mini">MT</span><span><b>${esc(x.judul)}</b><small>${esc(x.isi).slice(0, 120)}</small>${x.tautan ? `<a class="small" href="${esc(x.tautan)}" target="_blank" rel="noopener">Buka tautan</a> ` : ''}${x.file_url ? `<a class="small" href="${esc(x.file_url)}" target="_blank" rel="noopener">Buka berkas</a>` : ''}</span><button class="btn g k" data-hm="${esc(x.id)}">Hapus</button></div>`).join('') || kosong('Belum ada materi')}</div></div></div>`;
  $('#btugas').onclick = () => formTugas(id);
  $$('[data-ut]').forEach(b => b.onclick = () => formTugas(id, rt.tugas.find(t => t.id === b.dataset.ut)));
  $$('[data-ht]').forEach(b => b.onclick = () => { if (confirm('Hapus tugas ini?')) sibuk(b, async () => { await api('tugasHapus', { id: b.dataset.ht }); toast('Tugas dihapus'); rute(); }); });
  $$('[data-hm]').forEach(b => b.onclick = () => { if (confirm('Hapus materi ini?')) sibuk(b, async () => { await api('materiHapus', { id: b.dataset.hm }); toast('Materi dihapus'); rute(); }); });
  if ($('#umapel')) $('#umapel').onclick = () => formMapel(m);
  if ($('#hmapel')) $('#hmapel').onclick = () => { if (confirm('Hapus mapel ' + m.nama + '? Tugas dan nilai lama tetap tersimpan di Google Sheets.')) sibuk(null, async () => { await api('mapelHapus', { id: id }); location.hash = '#/lms/mapel'; }); };
  $('#bmateri').onclick = () => {
    const d = modal(`<form id="fmt"><h2>Tambah materi</h2><label class="f">Judul<input class="inp" name="judul" required></label><label class="f">Isi atau ringkasan<textarea class="inp" name="isi"></textarea></label><label class="f">Tautan (YouTube, Google Drive, dan lainnya)<input class="inp" name="tautan" type="url" placeholder="https://"></label>${kotakUnggah('fmf', 'Lampirkan gambar atau PDF (boleh kosong)', 'image/*,application/pdf')}<div style="display:flex;gap:8px;margin-top:12px"><button class="btn">Simpan</button><button type="button" class="btn g" data-tutup>Batal</button></div></form>`);
    pasangPratinjau('fmf');
    $('#fmt', d).onsubmit = e => { e.preventDefault(); const f = e.target; sibuk($('.btn', f), async () => { const file = await bacaBerkas($('#fmf').files[0], 1600); await api('materiSimpan', { mapel: id, judul: fe(f, 'judul').value, isi: fe(f, 'isi').value, tautan: fe(f, 'tautan').value, file: file, namaFile: fe(f, 'judul').value }); tutupModal(); toast('Materi tersimpan'); rute(); }); };
  };
}
function formTugas(mapel, t) {
  t = t || {};
  const d = modal(`<form id="ft"><h2>${t.id ? 'Ubah tugas ' + esc(t.urutan) : 'Tambah tugas'}</h2><div class="sub">Tugas baru ditaruh di urutan paling akhir.</div>
    <label class="f">Judul<input class="inp" name="judul" required value="${esc(t.judul || '')}"></label>
    <label class="f">Petunjuk pengerjaan<textarea class="inp" name="deskripsi">${esc(t.deskripsi || '')}</textarea></label>
    <label class="f">Tenggat (boleh kosong)<input class="inp" type="date" name="tenggat" value="${esc(t.tenggat || '')}"></label>
    <label class="chk"><input type="checkbox" name="tolakTempel" ${t.tempel === 'tidak' ? 'checked' : ''}> Larang menempel (paste) jawaban, siswa harus mengetik sendiri</label>
    <div style="display:flex;gap:8px"><button class="btn">Simpan</button><button type="button" class="btn g" data-tutup>Batal</button></div></form>`);
  $('#ft', d).onsubmit = e => { e.preventDefault(); const f = e.target; sibuk($('.btn', f), async () => { await api('tugasSimpan', { id: t.id, mapel: mapel, judul: fe(f, 'judul').value, deskripsi: fe(f, 'deskripsi').value, tenggat: fe(f, 'tenggat').value, tolakTempel: fe(f, 'tolakTempel').checked }); tutupModal(); toast('Tugas tersimpan'); rute(); }); };
}
/** Label penyaring jawaban: hanya petunjuk untuk guru, bukan bukti. */
function tandaHTML(tanda) {
  return (tanda || []).length ? `<div class="tanda" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${tanda.map(x => `<span class="st ${x.w ? 's-or' : 's-abu'}">${x.w ? '⚠ ' : ''}${esc(x.t)}</span>`).join('')}</div>` : '';
}
async function vPeriksa(el) {
  const r = await api('antrean');
  el.innerHTML = `<div class="hd"><div><h1>Periksa tugas</h1><p>Batas periksa ${r.batas} hari sejak dikumpulkan. Siswa tidak bisa lanjut ke tugas berikutnya sebelum Anda memberi nilai. Label ⚠ hanya petunjuk (ditempel, pindah tab, terlalu cepat, mirip teman), bukan bukti: Bapak/Ibu yang memutuskan.</p></div><span class="pill">${r.antrean.length} menunggu</span></div>
  <div class="card"><div class="rows">${r.antrean.map(k => `<div><span class="mini">${esc(inisial(k.siswa))}</span><span><b>${esc(k.siswa)}</b> · ${esc(k.kelas)}<small>${esc(k.mapel)} · Tugas ${esc(k.urutan)}: ${esc(k.tugas)} · dikumpulkan ${esc(k.waktu.slice(0, 16))}</small>${tandaHTML(k.tanda)}</span><span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:end"><span class="st ${k.sisa < 0 ? 's-red' : k.sisa === 0 ? 's-or' : 's-ok'}">${k.sisa < 0 ? 'Terlambat ' + -k.sisa + ' hari' : k.sisa === 0 ? 'Hari terakhir' : 'Sisa ' + k.sisa + ' hari'}</span><button class="btn k" data-k="${esc(k.id)}">Periksa</button></span></div>`).join('') || kosong('Tidak ada tugas yang menunggu. Terima kasih!')}</div></div>`;
  $$('[data-k]').forEach(b => b.onclick = () => formNilai(r.antrean.find(k => k.id === b.dataset.k)));
}
function formNilai(k) {
  const gambar = /thumbnail/.test(k.file_url || '');
  const d = modal(`<form id="fn"><h2>${esc(k.siswa)} · Tugas ${esc(k.urutan)}</h2><div class="sub">${esc(k.mapel)} · ${esc(k.tugas)}</div>
    ${(k.tanda || []).length ? `<div class="tanda" style="margin:8px 0">${tandaHTML(k.tanda)}<small class="muted" style="display:block;margin-top:6px">Petunjuk saja. Bila ragu, minta siswa menjelaskan jawabannya secara lisan atau pilih Minta perbaikan.</small></div>` : ''}
    ${k.jawaban ? `<div class="jawab">${esc(k.jawaban)}</div>` : ''}
    ${k.tautan ? `<p><a href="${esc(k.tautan)}" target="_blank" rel="noopener">Buka tautan jawaban</a></p>` : ''}
    ${k.file_url ? (gambar ? `<a href="${esc(k.file_url)}" target="_blank" rel="noopener"><img class="foto" src="${esc(k.file_url)}" alt="Lampiran jawaban" referrerpolicy="no-referrer"></a>` : `<p><a href="${esc(k.file_url)}" target="_blank" rel="noopener">Buka berkas jawaban</a></p>`) : ''}
    <label class="chk"><input type="checkbox" name="diperiksa"> Saya sudah memeriksa dan memverifikasi jawaban ini</label>
    <div class="seg" id="sn" style="margin-bottom:12px"><button type="button" class="on H" data-s="nilai">Beri nilai</button><button type="button" data-s="revisi" class="A">Minta perbaikan</button></div>
    <label class="f" id="ln">Nilai (0 sampai 100)<input class="inp" name="nilai" type="number" min="0" max="100"></label>
    <label class="f">Catatan untuk siswa<textarea class="inp" name="catatan"></textarea></label>
    <label class="chk"><input type="checkbox" name="karya"> Tampilkan di galeri karya (beranda publik)</label>
    <div id="kg" class="hide">${kotakUnggah('fkg', gambar ? 'Gambar karya (kosongkan untuk memakai lampiran siswa)' : 'Gambar tampilan karya (tangkapan layar)')}</div>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="btn">Simpan penilaian</button><button type="button" class="btn g" data-tutup>Batal</button></div></form>`, { lebar: true, tanpaFokus: true });
  pasangPratinjau('fkg');
  let status = 'nilai';
  $$('#sn button', d).forEach(b => b.onclick = () => { status = b.dataset.s; $$('#sn button', d).forEach(x => x.classList.toggle('on', x === b)); $('#ln', d).classList.toggle('hide', status === 'revisi'); });
  const f = $('#fn', d);
  fe(f, 'karya').onchange = () => $('#kg', d).classList.toggle('hide', !fe(f, 'karya').checked);
  f.onsubmit = e => {
    e.preventDefault();
    if (!fe(f, 'diperiksa').checked) return toast('Centang dulu bahwa jawaban sudah diperiksa', true);
    sibuk($('button.btn:not(.g)', f), async () => {
      const g = fe(f, 'karya').checked ? await bacaBerkas($('#fkg').files[0], 1280) : '';
      await api('nilai', { id: k.id, nilai: fe(f, 'nilai').value, catatan: fe(f, 'catatan').value, status: status, diperiksa: true, karya: fe(f, 'karya').checked && status === 'nilai', gambar: g });
      tutupModal(); toast(status === 'nilai' ? 'Nilai tersimpan. Tugas berikutnya terbuka untuk siswa.' : 'Permintaan perbaikan terkirim'); rute();
    });
  };
}
async function vGaleri(el) {
  const r = await api('galeri');
  el.innerHTML = `<div class="hd"><div><h1>Galeri karya</h1><p>Karya terbaik pilihan guru saat menilai. Tampil juga di beranda publik.</p></div></div>${galeriHTML(r.karya)}`;
}

// ===================================================================
// JURNAL GURU DAN CATATAN KELAS (ketua kelas, wali kelas, staf)
// ===================================================================
async function kelasAktif(el, judul, ket) {
  if (S.user.peran === 'ketua') return S.user.kelas;
  const kls = await daftarKelas();
  const awal = sessionStorage.getItem('ek_kls') || S.user.wali_kelas || (kls[0] || {}).kelas || '';
  const daftar = S.user.peran === 'guru' ? kls.filter(k => k.kelas === S.user.wali_kelas) : kls;
  el.innerHTML = `<div class="hd"><div><h1>${judul}</h1><p>${ket}</p></div>${pilihKelasHTML(daftar, awal)}</div><div id="kk"></div>`;
  $('#pk').onchange = () => { sessionStorage.setItem('ek_kls', $('#pk').value); rute(); };
  return $('#pk').value;
}
async function vJurnal(el) {
  const kelas = await kelasAktif(el, 'Jurnal guru hari ini', 'Ketua kelas mencatat apakah guru mapel masuk, hanya memberi tugas, atau tidak masuk.');
  const wadah = $('#kk') || el;
  wadah.innerHTML = memuat();
  const r = await api('jadwalHariIni', { kelas: kelas });
  const bisa = ['ketua', 'admin', 'coadmin', 'operator'].includes(S.user.peran);
  const ST = [['Masuk', 'Masuk'], ['Tugas saja', 'Tugas'], ['Tidak masuk', 'Tidak']];
  wadah.innerHTML = `${S.user.peran === 'ketua' ? `<h1 style="font-size:24px">Jurnal guru</h1><p class="muted">${HARI[new Date().getDay()]}, ${tglID(r.tanggal)} · ${esc(r.kelas)}</p>` : ''}
  <div class="card"><div class="rows">${r.jadwal.map((j, i) => `<div><span class="num">${esc(j.jam)}</span><span><b>${esc(j.mapel)}</b><small>${esc(j.guru)}</small></span><div class="seg" data-i="${i}">${ST.map(s => `<button class="${s[1]} ${j.status === s[0] ? 'on' : ''}" data-s="${s[0]}" ${bisa ? '' : 'disabled'}>${s[0]}</button>`).join('')}</div></div>`).join('') || kosong('Jadwal hari ini kosong. Kapro mengisi jadwal di menu Data, Kelas & jadwal.')}</div>
  ${bisa && r.jadwal.some(j => !j.manual) ? '<button class="btn" id="sjurnal" style="margin-top:14px;width:100%">Simpan jurnal</button>' : ''}
  ${bisa ? `<form class="card" id="fjm" style="margin-top:14px"><h2>${r.jadwalKosong ? 'Jadwal per jam belum diisi: catat manual' : 'Jam pelajaran tidak ada di daftar?'}</h2><div class="sub">Isi jam ke berapa, mapel, dan guru, lalu pilih status. Bisa diulang untuk setiap jam.${(r.jadwalFile || []).length ? ' Lihat jadwal di bawah.' : ''}</div>
    <div class="frow"><label class="f">Jam ke<input class="inp" name="jam" placeholder="1-2" required></label><label class="f">Status<select class="inp" name="status">${opsi(ST.map(x => x[0]))}</select></label></div>
    <label class="f">Mata pelajaran<input class="inp" name="mapel" required></label><label class="f">Nama guru<input class="inp" name="guru"></label>
    <button class="btn g" style="width:100%">Tambah ke jurnal</button></form>
    ${(r.jadwalFile || []).length ? `<div class="card" style="margin-top:14px"><h2>Jadwal pelajaran</h2>${jadwalFileHTML(r.jadwalFile, false, r.jadwalFile[0].jurusan)}</div>` : ''}` : ''}${bisa ? '' : '<p class="muted small">Jurnal diisi oleh ketua kelas. Halaman ini hanya untuk melihat.</p>'}</div>
  ${S.user.peran !== 'ketua' ? '<div class="card" style="margin-top:14px"><div class="ch"><div><h2>Unduh jurnal</h2><div class="sub">Rekap jurnal guru per rentang tanggal dalam berkas Excel</div></div><button class="btn g k" id="ujurnal">Unduh jurnal</button></div></div>' : ''}`;
  const pilih = {};
  r.jadwal.forEach((j, i) => { if (j.status) pilih[i] = j.status; });
  $$('.seg[data-i] button', wadah).forEach(b => b.onclick = () => { const s = b.parentNode; pilih[s.dataset.i] = b.dataset.s; $$('button', s).forEach(x => x.classList.toggle('on', x === b)); });
  if ($('#ujurnal')) $('#ujurnal').onclick = () => unduhJurnal(kelas);
  if ($('#fjm')) $('#fjm').onsubmit = e => {
    e.preventDefault(); const f = e.target;
    sibuk($('.btn', f), async () => {
      await api('jurnalSimpan', { kelas: kelas, items: [{ jam: fe(f, 'jam').value.trim(), mapel: fe(f, 'mapel').value.trim(), guru: fe(f, 'guru').value.trim(), status: fe(f, 'status').value }] });
      toast('Jam ' + fe(f, 'jam').value.trim() + ' tercatat di jurnal'); vJurnal(el);
    });
  };
  if ($('#sjurnal')) $('#sjurnal').onclick = e => sibuk(e.target, async () => {
    const items = Object.keys(pilih).map(i => Object.assign({}, r.jadwal[i], { status: pilih[i] }));
    if (!items.length) throw new Error('Pilih status minimal satu jam pelajaran');
    await api('jurnalSimpan', { kelas: kelas, items: items }); toast('Jurnal tersimpan. Terima kasih!');
  });
}
function unduhJurnal(kelas) {
  const semua = ABSEN.includes(S.user.peran), h = hariIni();
  const d = modal(`<h2>Unduh jurnal guru</h2><div class="sub">Hasilnya berkas Excel: lembar rincian per jam dan lembar ringkasan per guru.</div>
    ${semua ? `<label class="f">Kelas<select class="inp" id="ujk">${opsi((S.kelas || []).map(k => k.kelas), kelas, 'Semua kelas')}</select></label>` : `<p>Kelas: <b>${esc(S.user.wali_kelas || kelas)}</b></p>`}
    <div class="frow"><label class="f">Dari tanggal<input type="date" class="inp" id="ujd" value="${h.slice(0, 8)}01"></label><label class="f">Sampai tanggal<input type="date" class="inp" id="ujs" value="${h}"></label></div>
    <div style="display:flex;gap:8px"><button class="btn" id="ujok">Unduh</button><button class="btn g" data-tutup>Batal</button></div>`);
  $('#ujok', d).onclick = e => sibuk(e.target, async () => {
    const k = semua ? $('#ujk').value : '', dari = $('#ujd').value, sampai = $('#ujs').value;
    if (dari && sampai && dari > sampai) throw new Error('Tanggal "dari" harus sebelum "sampai"');
    const r = await api('jurnalUnduh', { kelas: k, dari: dari, sampai: sampai });
    if (!r.jurnal.length) throw new Error('Tidak ada jurnal pada rentang itu');
    const rk = {};
    r.jurnal.forEach(j => { const g = rk[j.guru + '|' + j.mapel] = rk[j.guru + '|' + j.mapel] || { guru: j.guru, mapel: j.mapel, kelas: {}, M: 0, T: 0, X: 0 }; g.kelas[j.kelas] = 1; g[j.status === 'Masuk' ? 'M' : j.status === 'Tugas saja' ? 'T' : 'X']++; });
    const ring = Object.values(rk).sort((a, b) => a.guru < b.guru ? -1 : a.guru > b.guru ? 1 : a.mapel < b.mapel ? -1 : 1);
    unduhExcel('Jurnal guru ' + (r.kelas || 'semua kelas') + ' ' + dari + ' sd ' + sampai, [
      { nama: 'Rincian', baris: [['Tanggal', 'Hari', 'Kelas', 'Jam ke', 'Mapel', 'Guru', 'Status', 'Diisi oleh', 'Waktu isi']].concat(r.jurnal.map(j => [j.tanggal, HARI[new Date(j.tanggal + 'T12:00:00').getDay()] || '', j.kelas, j.jam, j.mapel, j.guru, j.status, j.oleh, j.waktu])) },
      { nama: 'Ringkasan per guru', baris: [['Guru', 'Mapel', 'Kelas', 'Masuk (jam)', 'Tugas saja (jam)', 'Tidak masuk (jam)', '% masuk']].concat(ring.map(g => { const t = g.M + g.T + g.X; return [g.guru, g.mapel, Object.keys(g.kelas).sort().join(', '), g.M, g.T, g.X, t ? Math.round(g.M / t * 100) + '%' : '']; })) }
    ]);
    tutupModal();
  });
}
async function vCatatan(el) {
  const kelas = await kelasAktif(el, 'Catatan kelas', 'Kejadian di kelas beserta foto. Catatan sikap memengaruhi syarat sertifikat kehadiran terbaik.');
  const wadah = $('#kk') || el;
  wadah.innerHTML = memuat();
  const [rs, rc] = await Promise.all([api('siswaKelas', { kelas: kelas }), api('catatan', { kelas: kelas })]);
  wadah.innerHTML = `${S.user.peran === 'ketua' ? `<h1 style="font-size:24px">Catatan kelas</h1><p class="muted">${esc(kelas)} · tulis kejadian penting di kelas</p>` : ''}
  <div class="g2"><form class="card" id="fc"><h2>Tulis catatan</h2><div class="sub">Wali kelas dan Kapro langsung dapat melihatnya.</div>
    <label class="f">Jenis kejadian<select class="inp" name="jenis">${opsi(JENIS_CATATAN, 'Ribut di kelas')}</select></label>
    <div class="f" style="font-size:13.5px;font-weight:600;color:#cfc9c1;margin-bottom:6px">Siswa yang terlibat (boleh kosong)</div>
    <div class="pilih-siswa">${rs.siswa.map(s => `<label class="chk"><input type="checkbox" value="${esc(s.id)}"> ${esc(s.nama)}</label>`).join('') || kosong('Belum ada siswa')}</div>
    <label class="f" style="margin-top:10px">Apa yang terjadi?<textarea class="inp" name="ket" required placeholder="Contoh: Jam ke-3 kelas ribut saat guru belum masuk."></textarea></label>
    ${kotakUnggah('fcf', 'Tambah foto (boleh kosong)')}
    <button class="btn" style="width:100%;margin-top:12px">Kirim catatan</button></form>
  <div class="card"><h2>Catatan 30 hari terakhir</h2><div class="rows">${rc.catatan.map(c => `<div><span class="mini">${tglPendek(c.tanggal).split(' ')[0]}</span><span><b>${esc(c.jenis)}</b> <span class="muted small">${tglPendek(c.tanggal)} · oleh ${esc(c.namaPenulis)}</span><small>${esc(c.keterangan)}</small>${c.namaSiswa ? `<small>Siswa: ${esc(c.namaSiswa)}</small>` : ''}${c.foto_url ? `<a href="${esc(c.foto_url)}" target="_blank" rel="noopener"><img class="foto" src="${esc(c.foto_url)}" alt="Foto catatan" loading="lazy" referrerpolicy="no-referrer" style="max-height:200px"></a>` : ''}</span><span></span></div>`).join('') || kosong('Belum ada catatan')}</div></div></div>`;
  pasangPratinjau('fcf');
  $('#fc').onsubmit = e => {
    e.preventDefault(); const f = e.target;
    sibuk($('.btn', f), async () => {
      const foto = await bacaBerkas($('#fcf').files[0], 1280, 0.75);
      await api('catatanSimpan', { kelas: kelas, jenis: fe(f, 'jenis').value, keterangan: fe(f, 'ket').value, siswa: $$('.pilih-siswa input:checked', f).map(x => x.value), foto: foto });
      toast('Catatan terkirim'); rute();
    });
  };
}

// ===================================================================
// SERTIFIKAT
// ===================================================================
async function vSertifikat(el) {
  const kls = await daftarKelas();
  const awal = S.user.peran === 'guru' ? (S.user.wali_kelas || '') : '';
  el.innerHTML = `<div class="hd"><div><h1>Sertifikat kehadiran terbaik</h1><p>Syarat semester ini: alpa 0, bolos 0, tanpa catatan sikap, dan kehadiran minimal sesuai pengaturan.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">${pilihKelasHTML(kls, awal, 'pk', 'Semua kelas')}<button class="btn" id="bcs">Cetak yang dicentang</button></div></div><div id="sk">${memuat()}</div>`;
  let R;
  const muat = async () => {
    $('#sk').innerHTML = memuat();
    R = await api('sertifikat', { kelas: $('#pk').value });
    const layak = R.calon.filter(c => c.layak).length;
    $('#sk').innerHTML = `<div class="kpis"><div class="card kpi"><span>Memenuhi syarat</span><strong>${layak}</strong><em>kehadiran minimal ${R.min}%</em></div><div class="card kpi"><span>Hampir memenuhi</span><strong>${R.calon.length - layak}</strong><em>perlu dorongan sedikit lagi</em></div></div>
    <div class="card scroll"><table class="stack"><thead><tr><th></th><th>Nama</th><th>Kelas</th><th class="c">Hadir</th><th class="c">Alpa</th><th class="c">Bolos</th><th class="c">Catatan sikap</th><th>Status</th></tr></thead><tbody>${R.calon.map((c, i) => `<tr><td data-l="Pilih"><input type="checkbox" data-i="${i}" ${c.layak ? 'checked' : 'disabled'} aria-label="Pilih ${esc(c.nama)}"></td><td data-l="Nama"><b>${esc(c.nama)}</b></td><td data-l="Kelas">${esc(c.kelas)}</td><td class="c" data-l="Hadir">${c.hadir}%</td><td class="c" data-l="Alpa">${c.alpa}</td><td class="c" data-l="Bolos">${c.bolos}</td><td class="c" data-l="Catatan sikap">${c.sikap}</td><td data-l="Status">${c.layak ? '<span class="st s-ok">Layak</span>' : '<span class="st s-abu">Belum</span>'}</td></tr>`).join('') || `<tr><td colspan="8">${kosong('Belum ada calon')}</td></tr>`}</tbody></table></div>`;
  };
  $('#pk').onchange = () => muat().catch(gagal);
  $('#bcs').onclick = () => {
    const pilih = $$('#sk input[data-i]:checked').map(x => R.calon[x.dataset.i]);
    if (!pilih.length) return toast('Belum ada siswa yang dicentang', true);
    cetak(pilih.map(c => sertifikatHTML(c, R)).join(''), true);
  };
  await muat();
}
function sertifikatHTML(c, R) {
  const s = R.set || {};
  return `<div class="hal" style="padding:4mm"><div class="cert"><img src="${LOGO}" alt=""><small>${esc((s.nama_sekolah || '').toUpperCase())}</small><small>PROGRAM KEAHLIAN RPL DAN TJKT</small>
  <h3>Sertifikat Kehadiran Terbaik</h3><p>diberikan kepada</p><div class="nm">${esc(c.nama)}</div><p>Kelas ${esc(c.kelas)} · NISN ${esc(c.id)}</p>
  <p>atas kehadiran ${c.hadir}% tanpa alpa, tanpa bolos, dan tanpa catatan sikap pada semester yang dimulai ${tglID(R.semester)}. Teruslah menjadi teladan bagi teman-temanmu.</p>
  <div class="ttd" style="max-width:640px;margin:26px auto 0;width:100%"><div>Kepala Sekolah<br><br><br><b>${esc(s.nama_kepsek || '(....................)')}</b>${nipHTML(s.nip_kepsek)}</div><div>Langgur, ${tglID(hariIni())}<br>Kepala Program Keahlian<br><br><b>${esc(s.nama_kaprodi || '(....................)')}</b>${nipHTML(s.nip_kaprodi)}</div></div></div></div>`;
}

// ===================================================================
// DATA DAN PENGATURAN (Kapro dan co-admin)
// ===================================================================
async function vPengguna(el) {
  const [r, kls] = await Promise.all([api('pengguna', {}), daftarKelas()]);
  const hitung = p => r.pengguna.filter(x => x.peran === p).length;
  el.innerHTML = `<div class="hd"><div><h1>Pengguna</h1><p>${hitung('siswa') + hitung('ketua')} siswa, ${hitung('guru')} guru, ${hitung('coadmin')} co-admin, ${hitung('operator')} operator, ${hitung('admin')} admin</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn g" id="bformat">Unduh format</button><button class="btn g" id="bunduhp">Unduh daftar</button><button class="btn g" id="bimpor">Impor dari Excel</button><button class="btn" id="bbaru">Tambah pengguna</button></div></div>
  <div class="card mb"><div class="frow"><label class="f">Cari nama atau ID<input class="inp" id="cari"></label><label class="f">Peran<select class="inp" id="fper">${opsi(Object.keys(PERAN_NAMA).map(k => ({ v: k, l: PERAN_NAMA[k] })), '', 'Semua peran')}</select></label><label class="f">Kelas<select class="inp" id="fkls">${opsi(kls.map(k => k.kelas), '', 'Semua kelas')}</select></label></div></div>
  <div class="card scroll"><table class="stack"><thead><tr><th>Nama</th><th>ID / NISN</th><th>Peran</th><th>Kelas</th><th>Verifikasi</th><th></th></tr></thead><tbody id="tp"></tbody></table></div>`;
  const saring = () => {
    const q = $('#cari').value.toLowerCase(), p = $('#fper').value, k = $('#fkls').value;
    return r.pengguna.filter(u => (!q || (u.nama + ' ' + u.id).toLowerCase().includes(q)) && (!p || u.peran === p) && (!k || u.kelas === k || u.wali_kelas === k));
  };
  const tampil = () => {
    const q = $('#cari').value.toLowerCase(), p = $('#fper').value, k = $('#fkls').value;
    const list = r.pengguna.filter(u => (!q || (u.nama + ' ' + u.id).toLowerCase().includes(q)) && (!p || u.peran === p) && (!k || u.kelas === k || u.wali_kelas === k));
    $('#tp').innerHTML = list.slice(0, 300).map(u => `<tr><td data-l="Nama"><b>${esc(u.nama)}</b>${u.aktif !== 'ya' ? ' <span class="st s-abu">nonaktif</span>' : ''}</td><td data-l="ID">${esc(u.id)}</td><td data-l="Peran">${esc(PERAN_NAMA[u.peran] || u.peran)}</td><td data-l="Kelas">${esc(u.kelas || '')}${u.wali_kelas ? ' <span class="st s-blu">wali ' + esc(u.wali_kelas) + '</span>' : ''}</td><td data-l="Verifikasi">${SISWA.includes(u.peran) ? `${u.passkey ? '<span class="st s-ok">sidik</span> ' : ''}${u.wajah ? '<span class="st s-ok">wajah</span>' : ''}${!u.passkey && !u.wajah ? '<span class="muted small">belum</span>' : ''}${u.peran === 'ketua' || u.petugas === 'ya' ? ' <span class="st s-blu">petugas</span>' : ''}` : ''}</td><td><button class="btn g k" data-u="${esc(u.id)}">Ubah</button></td></tr>`).join('') || `<tr><td colspan="6">${kosong('Tidak ada pengguna yang cocok')}</td></tr>`;
    $$('[data-u]').forEach(b => b.onclick = () => formPengguna(r.pengguna.find(u => u.id === b.dataset.u), kls));
  };
  $('#cari').oninput = $('#fper').onchange = $('#fkls').onchange = tampil;
  tampil();
  $('#bbaru').onclick = () => formPengguna(null, kls);
  $('#bimpor').onclick = () => imporPengguna(kls);
  $('#bformat').onclick = () => formatPengguna(kls);
  $('#bunduhp').onclick = () => {
    const list = saring(), k = $('#fkls').value, p = $('#fper').value;
    const ya = v => v ? 'ya' : '';
    unduhExcel('Daftar pengguna' + (k ? ' ' + k : '') + (p ? ' ' + (PERAN_NAMA[p] || p) : '') + ' ' + hariIni(), [{ nama: 'Pengguna', baris: [['ID/NISN', 'Nama', 'Peran', 'Kelas', 'Wali kelas', 'Aktif', 'Petugas absen wajah', 'Sidik jari', 'Wajah', 'Boleh PIN', 'Telegram']]
      .concat(list.map(u => [u.id, u.nama, u.peran, u.kelas || '', u.wali_kelas || '', u.aktif === 'ya' ? 'ya' : 'tidak', u.peran === 'ketua' || u.petugas === 'ya' ? 'ya' : '', ya(u.passkey), ya(u.wajah), u.izin_pin === 'ya' ? 'ya' : '', u.telegram || ''])) }]);
  };
}
function formatPengguna(kls) {
  unduhExcel('Format impor pengguna', [
    { nama: 'Isi di sini', baris: [['ID/NISN', 'Nama', 'Peran', 'Kelas', 'Wali kelas']], lebar: [16, 34, 12, 14, 14] },
    { nama: 'Petunjuk', judul: false, lebar: [22, 40, 14, 14, 14], baris: [
      ['PETUNJUK IMPOR PENGGUNA E-KELAS'], [''],
      ['1. Isi lembar "Isi di sini" mulai baris 2. Satu baris = satu orang. Jangan ubah urutan kolom.'],
      ['2. ID/NISN: NISN untuk siswa, kode bebas untuk guru (misal G001). Tidak boleh sama.'],
      ['3. Peran diisi salah satu: siswa, ketua, guru' + (S.user.peran === 'admin' ? ', operator, coadmin' : '') + '.'],
      ['4. Kelas: untuk siswa dan ketua kelas. Wali kelas: diisi nama kelas bila guru itu wali kelas.'],
      ['5. Simpan, lalu di web: Data & pengaturan > Pengguna > Impor dari Excel > Pilih berkas Excel > Impor.'],
      ['6. PIN tiap akun muncul sekali setelah impor. Langsung cetak kartu akun.'],
      [''], ['CONTOH'], ['ID/NISN', 'Nama', 'Peran', 'Kelas', 'Wali kelas'],
      ['0081234567', 'Maria Rahanra', 'siswa', (kls[0] || {}).kelas || 'X RPL 1', ''],
      ['0081234568', 'Yosef Ohoiwutun', 'ketua', (kls[0] || {}).kelas || 'X RPL 1', ''],
      ['G001', 'Bapak Agus Renyaan', 'guru', '', (kls[0] || {}).kelas || 'X RPL 1'],
      [''], ['NAMA KELAS YANG TERDAFTAR']].concat(kls.map(k => [k.kelas])) }
  ]);
}
function formPengguna(u, kls) {
  const baru = !u; u = u || { peran: 'siswa', aktif: 'ya' };
  const adm = S.user.peran === 'admin';
  const peran = Object.keys(PERAN_NAMA).filter(p => adm || !ABSEN.includes(p));
  const d = modal(`<form id="fu"><h2>${baru ? 'Tambah pengguna' : 'Ubah ' + esc(u.nama)}</h2><div class="sub">${baru ? 'PIN acak dibuat otomatis dan ditampilkan sekali.' : 'ID tidak dapat diubah.'}</div>
    <div class="frow"><label class="f">ID / NISN<input class="inp" name="uid" required value="${esc(u.id || '')}" ${baru ? '' : 'readonly'}></label><label class="f">Nama lengkap<input class="inp" name="nama" required value="${esc(u.nama || '')}"></label></div>
    <div class="frow"><label class="f">Peran<select class="inp" name="peran">${opsi(peran.map(p => ({ v: p, l: PERAN_NAMA[p] })), u.peran)}</select></label><label class="f">Kelas (untuk siswa dan ketua)<select class="inp" name="kelas">${opsi(kls.map(k => k.kelas), u.kelas, '-')}</select></label></div>
    <div class="frow"><label class="f">Wali kelas dari (untuk guru)<select class="inp" name="wali">${opsi(kls.map(k => k.kelas), u.wali_kelas, '-')}</select></label><label class="f">Chat id Telegram (boleh kosong)<input class="inp" name="tg" value="${esc(u.telegram || '')}"></label></div>
    <label class="chk"><input type="checkbox" name="aktif" ${u.aktif === 'ya' ? 'checked' : ''}> Akun aktif</label>
    <label class="chk"><input type="checkbox" name="izin" ${u.izin_pin === 'ya' ? 'checked' : ''}> Boleh absen dengan PIN (misal HP tanpa sidik jari dan kamera rusak)</label>
    <label class="chk"><input type="checkbox" name="petugas" ${u.petugas === 'ya' ? 'checked' : ''}> Petugas absen wajah di HP sekolah (wakil ketua, sekretaris). Ketua kelas otomatis petugas.</label>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn">Simpan</button>${baru ? '' : '<button type="button" class="btn g" id="rpin">Reset PIN</button>'}<button type="button" class="btn g" data-tutup>Batal</button></div></form>`, { lebar: true });
  const f = $('#fu', d);
  f.onsubmit = e => {
    e.preventDefault();
    sibuk($('.btn', f), async () => {
      const r = await api('penggunaSimpan', { id: fe(f, 'uid').value.trim(), nama: fe(f, 'nama').value.trim(), peran: fe(f, 'peran').value, kelas: fe(f, 'kelas').value, wali_kelas: fe(f, 'wali').value, telegram: fe(f, 'tg').value, aktif: fe(f, 'aktif').checked, izin_pin: fe(f, 'izin').checked, petugas: fe(f, 'petugas').checked });
      S.kelas = null;
      if (r.pin) tampilPIN([{ id: fe(f, 'uid').value.trim(), nama: fe(f, 'nama').value.trim(), peran: fe(f, 'peran').value, kelas: fe(f, 'kelas').value, pin: r.pin }]); else { tutupModal(); toast('Tersimpan'); rute(); }
    });
  };
  if ($('#rpin', d)) $('#rpin', d).onclick = e => { if (confirm('Buat PIN baru untuk ' + u.nama + '?')) sibuk(e.target, async () => { const r = await api('resetPin', { id: u.id }); tampilPIN([{ id: u.id, nama: u.nama, peran: u.peran, kelas: u.kelas, pin: r.pin }]); }); };
}
function tampilPIN(akun) {
  const d = modal(`<h2>${akun.length} akun siap</h2><div class="sub">Catat atau cetak PIN ini sekarang. PIN tidak bisa dilihat lagi, hanya bisa direset.</div>
    <div class="scroll" style="max-height:50vh"><table><thead><tr><th>Nama</th><th>ID</th><th>Peran</th><th>PIN</th></tr></thead><tbody>${akun.map(a => `<tr><td>${esc(a.nama)}</td><td>${esc(a.id)}</td><td>${esc(PERAN_NAMA[a.peran] || a.peran)}</td><td><b>${esc(a.pin)}</b></td></tr>`).join('')}</tbody></table></div>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="ckartu">Cetak kartu akun</button><button class="btn g" id="sls">Selesai</button></div>`, { lebar: true, tetap: true });
  $('#ckartu', d).onclick = () => cetak(`<div class="kartu-akun">${akun.map(a => `<div><b>${esc(a.nama)}</b><br>${esc(PERAN_NAMA[a.peran] || a.peran)}${a.kelas ? ' · ' + esc(a.kelas) : ''}<br>ID: <code>${esc(a.id)}</code><br>PIN: <code>${esc(a.pin)}</code><br><small>${esc(urlWeb())}</small></div>`).join('')}</div>`);
  $('#sls', d).onclick = () => { tutupModal(); rute(); };
}
function imporPengguna(kls) {
  const d = modal(`<h2>Impor pengguna dari Excel</h2><div class="sub">Unduh format, isi di Excel, lalu pilih berkasnya. Bisa juga salin kolom dari Excel atau Google Sheets dengan urutan: <b>ID/NISN, Nama, Peran, Kelas, Wali kelas</b>. Peran diisi: siswa, ketua, guru, operator, coadmin. Baris judul boleh ikut, akan dilewati.</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn g k" id="iformat">Unduh format</button>${kotakBerkasImpor('ifile')}</div>
    <div class="code" style="margin-bottom:10px">0081234567	Maria Rahanra	siswa	X RPL 1
0081234568	Yosef Ohoiwutun	ketua	X RPL 1
G001	Bapak Agus Renyaan	guru		X RPL 1</div>
    <label class="f">Tempel di sini<textarea class="inp" id="itx" style="min-height:180px" placeholder="Tempel baris dari Excel"></textarea></label>
    <p class="muted small" id="ihit"></p>
    <div style="display:flex;gap:8px"><button class="btn" id="iok">Impor</button><button class="btn g" data-tutup>Batal</button></div>`, { lebar: true });
  const baca = () => $('#itx').value.split(/\r?\n/).map(l => l.split(/\t|;/).map(x => x.trim())).filter(r => r[0] && r[1] && !/^(id|nisn|no)/i.test(r[0])).map(r => { r[2] = (r[2] || 'siswa').toLowerCase().replace(/[^a-z]/g, ''); if (r[2] === 'coadmin' || r[2] === 'koadmin') r[2] = 'coadmin'; return r; });
  $('#itx').oninput = () => { $('#ihit').textContent = baca().length + ' baris terbaca'; };
  $('#iformat', d).onclick = () => formatPengguna(kls || S.kelas || []);
  pasangBerkasImpor('ifile', '#itx');
  $('#iok', d).onclick = e => sibuk(e.target, async () => {
    const b = baca(); if (!b.length) throw new Error('Belum ada baris yang terbaca');
    const r = await api('penggunaImpor', { baris: b }); S.kelas = null;
    toast(r.akun.length + ' akun dibuat' + (r.dilewati ? ', ' + r.dilewati + ' baris dilewati (ID sudah ada atau peran salah)' : ''));
    if (r.akun.length) tampilPIN(r.akun); else tutupModal();
  });
}
// ---------- Jadwal pelajaran berupa gambar/PDF per jurusan ----------
const JURUSAN = ['RPL', 'TJKT'];
function jadwalFileHTML(list, kelola, jurusan) {
  const daftar = jurusan ? [jurusan] : JURUSAN;
  return `<div class="${kelola || daftar.length > 1 ? 'g2' : ''}">${daftar.map(j => {
    const fs = (list || []).filter(f => f.jurusan === j);
    return `<div><h3 style="margin:6px 0 8px">Jurusan ${j}</h3>${fs.map(f => `<div class="it" style="display:block"><div class="ch"><span><b>${esc(f.judul)}</b><small>Diunggah ${esc((f.waktu || '').slice(0, 10))}</small></span>${kelola ? `<button class="btn g k" data-hj="${esc(f.id)}">Hapus</button>` : ''}</div>
      ${f.jenis === 'gambar' ? `<a href="${esc(f.file_url)}" target="_blank" rel="noopener"><img class="foto" style="width:100%;margin-top:8px" src="${esc(f.file_url)}" alt="${esc(f.judul)}" loading="lazy" referrerpolicy="no-referrer"></a><small class="muted">Ketuk gambar untuk memperbesar</small>` : `<a class="btn g" style="margin-top:8px" href="${esc(f.file_url)}" target="_blank" rel="noopener">Buka PDF jadwal</a>`}</div>`).join('') || kosong('Belum ada jadwal ' + j)}
      ${kelola ? `<form data-uj="${j}" style="margin-top:10px"><label class="f">Judul (boleh kosong)<input class="inp" name="judul" placeholder="Jadwal ${j} semester genap"></label>${kotakUnggah('uj' + j, 'Pilih gambar atau PDF jadwal ' + j, 'image/*,application/pdf')}<button class="btn" style="width:100%;margin-top:8px">Unggah jadwal ${j}</button></form>` : ''}</div>`;
  }).join('')}</div>`;
}
async function muatJadwalFile(w, kelola, data) {
  let r = data;
  if (!r) {
    try { r = await api('jadwalFile'); } catch (e) {
      const lama = /tidak dikenal|belum ada|pasang/i.test(e.message);
      w.innerHTML = `<div class="kosong">${esc(lama ? 'Server belum diperbarui. Tempel Code.gs terbaru di Apps Script, jalankan fungsi "pasang", lalu Terapkan > Kelola deployment > Versi baru.' : e.message)}<br><small class="muted">Pesan server: ${esc(e.message)}</small></div>`;
      return;
    }
  }
  w.innerHTML = jadwalFileHTML(r.file, kelola, r.jurusan);
  if (!kelola) return;
  JURUSAN.forEach(j => pasangPratinjau('uj' + j));
  $$('[data-uj]', w).forEach(f => f.onsubmit = e => {
    e.preventDefault();
    sibuk($('.btn', f), async () => {
      const berkas = $('#uj' + f.dataset.uj).files[0];
      if (!berkas) throw new Error('Pilih gambar atau PDF dulu');
      const isi = await bacaBerkas(berkas, 2400, 0.85);
      const h = await api('jadwalFileSimpan', { jurusan: f.dataset.uj, judul: fe(f, 'judul').value, file: isi });
      toast('Jadwal ' + f.dataset.uj + ' tersimpan'); muatJadwalFile(w, true, { file: h.file });
    });
  });
  $$('[data-hj]', w).forEach(b => b.onclick = () => { if (confirm('Hapus jadwal ini?')) sibuk(b, async () => { const h = await api('jadwalFileHapus', { id: b.dataset.hj }); toast('Jadwal dihapus'); muatJadwalFile(w, true, { file: h.file }); }); });
}
async function vJadwalFile(el) {
  el.innerHTML = `<div class="hd"><div><h1>Jadwal pelajaran</h1><p>Jadwal resmi per jurusan yang diunggah Kapro.</p></div></div><div class="card" id="jfile">${memuat()}</div>`;
  await muatJadwalFile($('#jfile'), false);
}
async function vKelas(el) {
  const kls = await daftarKelas(true);
  el.innerHTML = `<div class="hd"><div><h1>Kelas & jadwal</h1><p>${kls.length} rombel. Jadwal dipakai ketua kelas untuk mengisi jurnal guru.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn g" id="bfj">Unduh format jadwal</button><button class="btn g" id="buj">Unduh kelas & jadwal</button><button class="btn" id="bk">Tambah kelas</button></div></div>
  <div class="g2"><div class="card"><h2>Daftar kelas</h2><div class="rows">${kls.map(k => `<div><span class="mini">${esc(k.tingkat || '?')}</span><span><b>${esc(k.kelas)}</b><small>${esc(k.jurusan || '')}${k.telegram_wali ? ' · Telegram wali terhubung' : ''}</small></span><button class="btn g k" data-k="${esc(k.kelas)}">Ubah</button></div>`).join('') || kosong('Belum ada kelas')}</div></div>
  <div class="card"><h2>Jadwal pelajaran</h2><div class="sub">Pilih kelas untuk melihat, atau impor dari Excel untuk mengganti jadwal.</div>${pilihKelasHTML(kls, (kls[0] || {}).kelas)}<div id="jd" style="margin-top:10px"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn g" id="ij">Impor jadwal dari Excel</button><button class="btn g" id="ij2">Unduh format</button></div></div></div>
  <div class="card" style="margin-top:14px"><h2>Jadwal pelajaran (gambar/PDF) per jurusan</h2><div class="sub">Unggah jadwal resmi berupa gambar atau PDF. Siswa dan ketua kelas melihat jadwal jurusannya di Beranda; guru melihat semua di menu Jadwal pelajaran. Jadwal per jam di atas tetap dipakai untuk jurnal guru (boleh kosong).</div><div id="jfile">${memuat()}</div></div>`;
  muatJadwalFile($('#jfile'), true);
  const form = k => {
    k = k || {};
    const d = modal(`<form id="fk"><h2>${k.kelas ? 'Ubah kelas' : 'Tambah kelas'}</h2>
      <label class="f">Nama kelas<input class="inp" name="kelas" required value="${esc(k.kelas || '')}" placeholder="X RPL 1"></label>
      <div class="frow"><label class="f">Jurusan<select class="inp" name="jurusan">${opsi(['RPL', 'TJKT'], k.jurusan)}</select></label><label class="f">Tingkat<select class="inp" name="tingkat">${opsi(['X', 'XI', 'XII'], k.tingkat)}</select></label></div>
      <label class="f">Chat id Telegram wali kelas (boleh kosong)<input class="inp" name="tg" value="${esc(k.telegram_wali || '')}"></label>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn">Simpan</button>${k.kelas ? '<button type="button" class="btn g" id="hk">Hapus kelas</button>' : ''}<button type="button" class="btn g" data-tutup>Batal</button></div></form>`);
    const f = $('#fk', d);
    f.onsubmit = e => { e.preventDefault(); sibuk($('.btn', f), async () => { await api('kelasSimpan', { lama: k.kelas, kelas: fe(f, 'kelas').value.trim(), jurusan: fe(f, 'jurusan').value, tingkat: fe(f, 'tingkat').value, telegram_wali: fe(f, 'tg').value }); S.kelas = null; tutupModal(); toast('Kelas tersimpan'); rute(); }); };
    if ($('#hk', d)) $('#hk', d).onclick = e => { if (confirm('Hapus kelas ' + k.kelas + '? Data siswa tidak ikut terhapus.')) sibuk(e.target, async () => { await api('kelasSimpan', { kelas: k.kelas, hapus: true }); S.kelas = null; tutupModal(); rute(); }); };
  };
  $('#bk').onclick = () => form();
  $('#bfj').onclick = $('#ij2').onclick = () => formatJadwal(kls);
  $('#buj').onclick = e => sibuk(e.target, async () => {
    const r = await api('jadwal', {}), urut = (a, b) => a.kelas < b.kelas ? -1 : a.kelas > b.kelas ? 1 : (+a.hari - +b.hari) || parseInt(a.jam) - parseInt(b.jam);
    unduhExcel('Kelas dan jadwal ' + hariIni(), [
      { nama: 'Jadwal', baris: [['Kelas', 'Hari', 'Jam ke', 'Mapel', 'Nama guru', 'Nama hari']].concat(r.jadwal.slice().sort(urut).map(j => [j.kelas, j.hari, j.jam, j.mapel, j.guru, HARI[+j.hari % 7] || ''])) },
      { nama: 'Kelas', baris: [['Kelas', 'Jurusan', 'Tingkat', 'Telegram wali']].concat(kls.map(k => [k.kelas, k.jurusan || '', k.tingkat || '', k.telegram_wali || ''])) }
    ]);
  });
  $$('[data-k]').forEach(b => b.onclick = () => form(kls.find(k => k.kelas === b.dataset.k)));
  const jadwal = async () => {
    if (!$('#pk').value) { $('#jd').innerHTML = ''; return; }
    const r = await api('jadwal', { kelas: $('#pk').value });
    const byHari = {}; r.jadwal.forEach(j => (byHari[j.hari] = byHari[j.hari] || []).push(j));
    $('#jd').innerHTML = Object.keys(byHari).sort().map(h => `<p style="margin:10px 0 4px"><b>${HARI[+h % 7]}</b></p>${byHari[h].sort((a, b) => parseInt(a.jam) - parseInt(b.jam)).map(j => `<div class="small">Jam ${esc(j.jam)} · ${esc(j.mapel)} · <span class="muted">${esc(j.guru)}</span></div>`).join('')}`).join('') || kosong('Belum ada jadwal untuk kelas ini');
  };
  $('#pk').onchange = () => jadwal().catch(gagal);
  jadwal().catch(gagal);
  $('#ij').onclick = () => {
    const d = modal(`<h2>Impor jadwal</h2><div class="sub">Unduh format, isi di Excel, lalu pilih berkasnya (atau salin-tempel). Urutan kolom: <b>Kelas, Hari (1 Senin sampai 6 Sabtu), Jam ke, Mapel, Nama guru</b>. Jadwal lama kelas yang ada di berkas akan diganti.</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn g k" id="jformat">Unduh format</button>${kotakBerkasImpor('jfile')}</div>
      <div class="code" style="margin-bottom:10px">X RPL 1	1	1	Pemrograman Web	Bapak Agus Renyaan
X RPL 1	1	2	Pemrograman Web	Bapak Agus Renyaan
X RPL 1	1	3	Bahasa Indonesia	Ibu Maria Ngabalin</div>
      <textarea class="inp" id="jtx" style="min-height:180px" placeholder="Tempel baris dari Excel"></textarea><p class="muted small" id="jhit"></p><div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="jok">Impor</button><button class="btn g" data-tutup>Batal</button></div>`, { lebar: true });
    const bacaJ = () => $('#jtx').value.split(/\r?\n/).map(l => l.split(/\t|;/).map(x => x.trim())).filter(r => r[0] && /^\d/.test(r[1] || ''));
    $('#jtx').oninput = () => { $('#jhit').textContent = bacaJ().length + ' baris jadwal terbaca'; };
    $('#jformat', d).onclick = () => formatJadwal(kls);
    pasangBerkasImpor('jfile', '#jtx');
    $('#jok', d).onclick = e => sibuk(e.target, async () => {
      const b = bacaJ();
      if (!b.length) throw new Error('Belum ada baris yang terbaca');
      const r = await api('jadwalImpor', { baris: b }); S.kelas = null; tutupModal(); toast(r.jumlah + ' baris jadwal tersimpan'); rute();
    });
  };
}
function formatJadwal(kls) {
  const k1 = (kls[0] || {}).kelas || 'X RPL 1';
  unduhExcel('Format impor jadwal', [
    { nama: 'Isi di sini', baris: [['Kelas', 'Hari', 'Jam ke', 'Mapel', 'Nama guru']], lebar: [14, 8, 8, 32, 32] },
    { nama: 'Petunjuk', judul: false, lebar: [22, 10, 10, 32, 32], baris: [
      ['PETUNJUK IMPOR JADWAL PELAJARAN E-KELAS'], [''],
      ['1. Isi lembar "Isi di sini" mulai baris 2. Satu baris = satu jam pelajaran. Jangan ubah urutan kolom.'],
      ['2. Kelas harus sama persis dengan nama kelas di web (daftar di bawah).'],
      ['3. Hari diisi angka: 1 Senin, 2 Selasa, 3 Rabu, 4 Kamis, 5 Jumat, 6 Sabtu.'],
      ['4. Jam ke diisi angka (1, 2, 3, ...). Mapel 2 jam berturut-turut ditulis 2 baris.'],
      ['5. Jadwal lama kelas yang ada di berkas akan DIGANTI. Kelas lain tidak berubah.'],
      ['6. Simpan, lalu di web: Data & pengaturan > Kelas & jadwal > Impor jadwal dari Excel > Pilih berkas Excel > Impor.'],
      [''], ['CONTOH'], ['Kelas', 'Hari', 'Jam ke', 'Mapel', 'Nama guru'],
      [k1, '1', '1', 'Pemrograman Web', 'Bapak Agus Renyaan'], [k1, '1', '2', 'Pemrograman Web', 'Bapak Agus Renyaan'], [k1, '1', '3', 'Bahasa Indonesia', 'Ibu Maria Ngabalin'],
      [''], ['NAMA KELAS YANG TERDAFTAR']].concat(kls.map(k => [k.kelas])) }
  ]);
}
async function vBanner(el) {
  const r = await api('banner');
  el.innerHTML = `<div class="hd"><div><h1>Gambar beranda</h1><p>Gambar kegiatan sekolah yang tampil bergeser di beranda publik. Ganti kapan saja saat ada kegiatan baru.</p></div></div>
  <div class="g2"><form class="card" id="fb"><h2>Tambah gambar</h2><div class="sub">Gambar mendatar lebih bagus (misal 1600 x 600). Gambar otomatis diperkecil.</div>${kotakUnggah('fbf', 'Pilih gambar kegiatan')}
    <label class="f" style="margin-top:10px">Judul singkat<input class="inp" name="judul" placeholder="Lomba LKS tingkat kabupaten 2026"></label><button class="btn" style="width:100%">Unggah</button></form>
  <div class="card"><h2>Gambar aktif</h2><div class="rows">${r.banner.map(b => `<div><img class="thumb" src="${esc(b.gambar_url)}" alt="" referrerpolicy="no-referrer" style="object-fit:cover"><span><b>${esc(b.judul || 'Tanpa judul')}</b><small>Urutan ${esc(b.urutan)}</small></span><button class="btn g k" data-h="${esc(b.id)}">Hapus</button></div>`).join('') || kosong('Belum ada gambar. Beranda memakai ilustrasi jurusan.')}</div></div></div>`;
  pasangPratinjau('fbf');
  $('#fb').onsubmit = e => { e.preventDefault(); const f = e.target; sibuk($('.btn', f), async () => { const g = await bacaBerkas($('#fbf').files[0], 1800, 0.82); if (!g) throw new Error('Pilih gambar dulu'); await api('bannerSimpan', { gambar: g, judul: fe(f, 'judul').value }); toast('Gambar terunggah'); rute(); }); };
  $$('[data-h]').forEach(b => b.onclick = () => { if (confirm('Hapus gambar ini dari beranda?')) sibuk(b, async () => { await api('bannerHapus', { id: b.dataset.h }); rute(); }); });
}
const HARI_NAMA = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
async function vKalender(el) {
  const K = await api('kalender'), bisa = isStaf(), dis = bisa ? '' : 'disabled';
  const hs = String(K.set.hari_sekolah || '').split(',');
  const jumlah = k => K.bulan.reduce((a, b) => a + (+b[k] || 0), 0);
  const adaResmi = K.bulan.some(b => b.resmi !== '');
  const rentang = l => l.sampai ? `${tglID(l.tanggal)} s.d. ${tglID(l.sampai)}` : tglID(l.tanggal);
  el.innerHTML = `<div class="hd"><div><h1>Kalender pendidikan</h1><p>Isi sesuai kalender pendidikan sekolah. Rekap, persen kehadiran, alpa, peringatan, sertifikat, dan rapor hanya menghitung hari efektif di sini.</p></div></div>
  <div class="g2"><form class="card" id="fsem"><h2>Semester</h2><div class="sub">Hari sebelum <b>web mulai dipakai</b> tidak dihitung alpa.</div>
    <label class="f">Awal semester<input class="inp" type="date" name="semester_mulai" value="${esc(K.set.semester_mulai)}" required ${dis}></label>
    <label class="f">Akhir semester<input class="inp" type="date" name="semester_selesai" value="${esc(K.set.semester_selesai)}" ${dis}></label>
    <label class="f">Web absen mulai dipakai<input class="inp" type="date" name="absen_mulai" value="${esc(K.set.absen_mulai)}" ${dis}></label>
    <div class="f">Hari sekolah<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">${[1, 2, 3, 4, 5, 6, 7].map(h => `<label style="display:flex;gap:4px;align-items:center"><input type="checkbox" name="hs" value="${h}" ${hs.includes(String(h)) ? 'checked' : ''} ${dis}>${HARI_NAMA[h]}</label>`).join('')}</div></div>
    ${bisa ? '<button class="btn" style="margin-top:12px">Simpan semester</button>' : ''}
    <p class="muted small" style="margin-top:10px">Dihitung mulai <b>${tglID(K.mulaiHitung)}</b> sampai <b>${tglID(K.akhirHitung)}</b>.</p></form>
  <form class="card" id="fl"><h2>Tambah libur / hari tidak efektif</h2><div class="sub">Satu hari: isi tanggal mulai saja. Beberapa hari (libur semester, Natal, kegiatan): isi juga tanggal sampai.</div>
    <label class="f">Tanggal mulai<input class="inp" type="date" name="tgl" required ${dis}></label>
    <label class="f">Sampai tanggal (boleh kosong)<input class="inp" type="date" name="sampai" ${dis}></label>
    <label class="f">Jenis<select class="inp" name="jenis" ${dis}>${opsi(['Libur', 'Libur semester', 'Kegiatan', 'Lainnya'], 'Libur')}</select></label>
    <label class="f">Keterangan<input class="inp" name="ket" placeholder="Libur Natal dan Tahun Baru" ${dis}></label>
    ${bisa ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn">Simpan</button><button type="button" class="btn g" id="kimpor">Impor dari Excel</button><button type="button" class="btn g" id="kformat">Unduh format Excel</button></div>` : ''}</form></div>
  <div class="card mb" style="margin-top:14px"><div class="ch"><div><h2>Hari efektif per bulan</h2><div class="sub">Kolom <b>Kalender sekolah</b> diisi sendiri dari kalender pendidikan resmi. Bila angkanya berbeda dengan hitungan web, tambahkan hari libur yang belum tercatat.</div></div>${bisa ? '<button class="btn k" id="sresmi">Simpan angka kalender sekolah</button>' : ''}</div>
    <div class="scroll"><table><thead><tr><th>Bulan</th><th class="c">Hitungan web</th><th class="c">Kalender sekolah (isi sendiri)</th><th class="c">Selisih</th><th class="c">Sudah dihitung absen</th></tr></thead><tbody>
    ${K.bulan.map(b => { const sl = b.resmi === '' ? '' : b.efektif - b.resmi; return `<tr><td><b>${blnID(b.bulan)}</b></td><td class="c">${b.efektif}</td><td class="c"><input class="inp" type="number" min="0" max="31" data-resmi="${b.bulan}" value="${esc(b.resmi)}" style="width:80px;margin:0 auto" ${dis}></td><td class="c ${sl ? 'red' : ''}">${sl === '' ? '' : sl === 0 ? 'cocok' : (sl > 0 ? '+' : '') + sl}</td><td class="c">${b.dihitung}</td></tr>`; }).join('')}
    <tr><td><b>Jumlah semester</b></td><td class="c"><b>${jumlah('efektif')}</b></td><td class="c"><b>${adaResmi ? jumlah('resmi') : ''}</b></td><td></td><td class="c"><b>${jumlah('dihitung')}</b></td></tr></tbody></table></div>
    <p class="muted small">Hitungan web = hari sekolah dalam semester dikurangi libur di bawah. Sudah dihitung absen = hari efektif sejak web mulai dipakai sampai hari ini.</p></div>
  <div class="card"><h2>Daftar libur dan hari tidak efektif</h2><div class="sub">Pada tanggal ini QR dan absen wajah otomatis tidak dibuka dan siswa tidak dihitung alpa.</div><div class="rows">${K.libur.map(l => `<div><span class="mini">${+l.tanggal.slice(8)}</span><span><b>${rentang(l)}</b><small>${esc([l.jenis, l.keterangan].filter(Boolean).join(' · '))}</small></span>${bisa ? `<button class="btn g k" data-h="${esc(l.tanggal)}">Hapus</button>` : ''}</div>`).join('') || kosong('Belum ada hari libur')}</div></div>`;
  if (!bisa) return;
  $('#fsem').onsubmit = e => {
    e.preventDefault(); const f = e.target;
    const hari = $$('[name=hs]', f).filter(x => x.checked).map(x => x.value).join(',');
    sibuk($('.btn', f), async () => { await api('kalenderSimpan', { nilai: { semester_mulai: fe(f, 'semester_mulai').value, semester_selesai: fe(f, 'semester_selesai').value, absen_mulai: fe(f, 'absen_mulai').value, hari_sekolah: hari } }); toast('Semester tersimpan'); rute(); });
  };
  $('#fl').onsubmit = e => { e.preventDefault(); const f = e.target; sibuk($('.btn', f), async () => { await api('liburSimpan', { tanggal: fe(f, 'tgl').value, sampai: fe(f, 'sampai').value, jenis: fe(f, 'jenis').value, keterangan: fe(f, 'ket').value }); toast('Tersimpan'); rute(); }); };
  $('#sresmi').onclick = e => { const resmi = {}; $$('[data-resmi]').forEach(i => { resmi[i.dataset.resmi] = i.value; }); sibuk(e.target, async () => { await api('kalenderSimpan', { nilai: { resmi: resmi } }); toast('Angka kalender sekolah tersimpan'); rute(); }); };
  $('#kformat').onclick = () => formatKalender();
  $('#kimpor').onclick = () => {
    const d = modal(`<h2>Impor kalender dari Excel</h2><div class="sub">Pakai format dari tombol Unduh format Excel. Kolom: tanggal mulai, tanggal sampai, keterangan, jenis.</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">${kotakBerkasImpor('kfile')}</div>
      <textarea class="inp" id="ktx" style="min-height:160px" placeholder="Atau tempel baris dari Excel"></textarea><p class="muted small" id="khit"></p>
      <label style="display:flex;gap:6px;align-items:center;margin:8px 0"><input type="checkbox" id="kganti"> Hapus dulu semua libur lama, lalu ganti dengan isi berkas ini</label>
      <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="kok">Impor</button><button class="btn g" data-tutup>Batal</button></div>`, { lebar: true });
    const bacaK = () => $('#ktx').value.split(/\r?\n/).map(l => l.split(/\t|;/).map(x => x.trim())).filter(r => /^\d/.test(r[0] || ''));
    $('#ktx').oninput = () => { $('#khit').textContent = bacaK().length + ' baris terbaca'; };
    pasangBerkasImpor('kfile', '#ktx');
    $('#kok', d).onclick = e => sibuk(e.target, async () => {
      const b = bacaK(), ganti = $('#kganti').checked;
      if (!b.length) throw new Error('Belum ada baris yang terbaca');
      if (ganti && !confirm('Semua libur lama akan dihapus dan diganti isi berkas ini. Lanjutkan?')) return;
      const r = await api('liburImpor', { baris: b, ganti: ganti }); tutupModal();
      toast(r.jumlah + ' baris kalender tersimpan' + (r.salah.length ? '. Dilewati: ' + r.salah.join(', ') : ''), !!r.salah.length); rute();
    });
  };
  $$('[data-h]').forEach(b => b.onclick = () => sibuk(b, async () => { await api('liburSimpan', { tanggal: b.dataset.h, hapus: true }); rute(); }));
}
function formatKalender() {
  const th = new Date().getFullYear();
  unduhExcel('Format kalender pendidikan', [
    { nama: 'Isi di sini', baris: [['Tanggal mulai', 'Tanggal sampai', 'Keterangan', 'Jenis']], lebar: [16, 16, 40, 18] },
    { nama: 'Petunjuk', judul: false, lebar: [18, 18, 40, 18], baris: [
      ['PETUNJUK IMPOR KALENDER PENDIDIKAN E-KELAS'], [''],
      ['1. Isi lembar "Isi di sini" mulai baris 2. Satu baris = satu hari libur atau satu rentang hari tidak efektif.'],
      ['2. Tanggal ditulis 2026-12-25 atau 25/12/2026. Untuk libur satu hari, kosongkan Tanggal sampai.'],
      ['3. Masukkan semua hari tidak efektif dari kalender pendidikan: libur nasional, cuti bersama, libur semester, kegiatan sekolah tanpa KBM.'],
      ['4. Jenis boleh: Libur, Libur semester, Kegiatan, Lainnya.'],
      ['5. Simpan, lalu di web: Data & pengaturan > Kalender pendidikan > Impor dari Excel > Pilih berkas Excel > Impor.'],
      [''], ['CONTOH'], ['Tanggal mulai', 'Tanggal sampai', 'Keterangan', 'Jenis'],
      [th + '-12-22', (th + 1) + '-01-03', 'Libur semester ganjil, Natal, dan Tahun Baru', 'Libur semester'],
      [(th + 1) + '-01-01', '', 'Tahun Baru Masehi', 'Libur'],
      ['17/08/' + (th + 1), '', 'HUT Kemerdekaan RI', 'Libur']] }
  ]);
}
const KELOMPOK_ATUR = [
  ['Identitas sekolah', [['nama_sekolah', 'Nama sekolah'], ['alamat_sekolah', 'Alamat'], ['nama_kaprodi', 'Nama Kepala Program Keahlian'], ['nip_kaprodi', 'NIP Kepala Program Keahlian (boleh kosong)'], ['nama_kepsek', 'Nama Kepala Sekolah'], ['nip_kepsek', 'NIP Kepala Sekolah (boleh kosong)']]],
  ['Jam absen (WIT)', [['jam_masuk_mulai', 'Absen masuk dibuka', 'time'], ['jam_masuk_selesai', 'Absen masuk ditutup', 'time'], ['jam_pulang_mulai', 'Absen pulang dibuka', 'time'], ['jam_pulang_selesai', 'Absen pulang ditutup', 'time'], ['pulang_awal_hari', 'Hari pulang awal rutin (5 = Jumat; kosongkan bila tidak ada)'], ['jam_pulang_awal_mulai', 'Hari pulang awal: absen pulang dibuka', 'time'], ['jam_pulang_awal_selesai', 'Hari pulang awal: absen pulang ditutup', 'time']]],
  ['Peringatan keras (per semester)', [['batas_sakit', 'Sakit lebih dari', 'number'], ['batas_izin', 'Izin lebih dari', 'number'], ['batas_alpa', 'Alpa lebih dari', 'number'], ['batas_bolos', 'Bolos lebih dari', 'number']]],
  ['LMS dan sertifikat', [['tugas_berjenjang', 'Tugas berjenjang', 'yatidak'], ['batas_periksa_hari', 'Batas hari guru memeriksa tugas', 'number'], ['sertifikat_min_hadir', 'Kehadiran minimal penerima sertifikat (%)', 'number']]],
  ['Notifikasi Telegram (boleh kosong)', [['telegram_token', 'Token bot Telegram'], ['telegram_admin', 'Chat id Telegram Kapro']]]
];
async function vAtur(el) {
  const r = await api('pengaturan'), s = r.set, adm = S.user.peran === 'admin';
  el.innerHTML = `<div class="hd"><div><h1>Pengaturan</h1><p>${adm ? 'Ubah lalu tekan Simpan.' : 'Hanya Kapro yang dapat mengubah pengaturan.'} Mode absen ada di Absen Siswa, Layar QR. Sidik jari, wajah, dan radius ada di Cara verifikasi. Semester, hari sekolah, dan hari libur ada di Kalender pendidikan.</p></div></div>
  <form id="fa"><div class="g2">${KELOMPOK_ATUR.map(([g, f]) => `<div class="card"><h2>${g}</h2><div style="margin-top:12px">${f.map(([k, l, t]) => t === 'yatidak' ? `<label class="f">${l}<select class="inp" name="${k}" ${adm ? '' : 'disabled'}>${opsi([{ v: 'ya', l: 'Ya' }, { v: 'tidak', l: 'Tidak' }], s[k])}</select></label>` : `<label class="f">${l}<input class="inp" name="${k}" type="${t || 'text'}" value="${esc(s[k] || '')}" ${adm ? '' : 'disabled'}></label>`).join('')}</div></div>`).join('')}</div>
  ${adm ? '<button class="btn" style="margin-top:14px">Simpan pengaturan</button>' : ''}</form>
  <div class="card" style="margin-top:14px"><h2>Kop surat</h2><div class="sub">Gambar kop yang sudah jadi (JPG atau PNG, lebar penuh, misalnya 2000 x 300 piksel). Dipakai di surat panggilan, rekap, dan rapor. Bila kosong, dipakai kop teks (logo, nama sekolah, alamat).</div>
    <div id="kopPrev" style="margin-top:10px">${s.kop_gambar ? `<img src="${esc(s.kop_gambar)}" alt="Kop surat" referrerpolicy="no-referrer" style="width:100%;max-height:160px;object-fit:contain;background:#fff;border-radius:10px;padding:6px;box-sizing:border-box">` : kosong('Belum ada kop gambar. Surat memakai kop teks.')}</div>
    ${adm ? `${kotakUnggah('fkop', 'Pilih gambar kop surat')}<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="bkop">Unggah kop surat</button>${s.kop_gambar ? '<button class="btn g" id="hkop">Hapus, pakai kop teks</button>' : ''}</div>` : ''}</div>`;
  pasangPratinjau('fkop');
  if ($('#bkop')) $('#bkop').onclick = e => sibuk(e.target, async () => {
    const g = $('#fkop').files[0]; if (!g) throw new Error('Pilih gambar kop surat dulu');
    await api('kopSimpan', { gambar: await bacaBerkas(g, 2000, 0.9) }); toast('Kop surat tersimpan'); rute();
  });
  if ($('#hkop')) $('#hkop').onclick = e => { if (confirm('Hapus kop gambar dan kembali ke kop teks?')) sibuk(e.target, async () => { await api('kopSimpan', { hapus: true }); toast('Kop gambar dihapus'); rute(); }); };
  $('#fa').onsubmit = e => {
    e.preventDefault(); const f = e.target, nilai = {};
    KELOMPOK_ATUR.forEach(([, fs]) => fs.forEach(([k]) => { nilai[k] = fe(f, k).value; }));
    sibuk($('.btn', f), async () => { await api('pengaturanSimpan', { nilai: nilai }); toast('Pengaturan tersimpan'); });
  };
}

// ===================================================================
// PROFIL
// ===================================================================
async function vProfil(el) {
  const r = await api('saya'); S.user = r.user; simpanUser();
  const u = r.user, sis = isSiswa();
  el.innerHTML = `<div class="${sis ? '' : 'g2'}"><div class="card mb"><div style="display:flex;gap:14px;align-items:center"><span class="av" style="width:56px;height:56px;font-size:20px">${esc(inisial(u.nama))}</span><div><h2>${esc(u.nama)}</h2><div class="muted">${esc(PERAN_NAMA[u.peran])} · ${esc(u.id)}${u.kelas ? ' · ' + esc(u.kelas) : ''}${u.wali_kelas ? ' · Wali ' + esc(u.wali_kelas) : ''}</div></div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button class="btn g" id="gpin">Ganti PIN</button><button class="btn g" id="klr">Keluar</button></div></div>
  ${sis ? `<div class="card mb"><h2>Verifikasi absen</h2><div class="sub">Daftarkan sekali di HP-mu sendiri. Bila ganti HP, minta Kapro mereset.</div>
    <div class="tgl"><span><b>Sidik jari</b><small>${u.passkey ? 'Sudah terdaftar' : 'Belum terdaftar'}</small></span>${u.passkey ? '<span class="st s-ok">Aktif</span>' : '<button class="btn k" id="dsidik">Daftarkan</button>'}</div>
    <div class="tgl"><span><b>Wajah</b><small>${u.wajah ? 'Sudah terdaftar' : 'Belum terdaftar'}</small></span>${u.wajah ? '<span class="st s-ok">Aktif</span>' : '<button class="btn k" id="dwajah">Daftarkan</button>'}</div>
    <p class="muted small">Data wajah disimpan sebagai deretan angka, bukan foto. Sidik jari tidak pernah keluar dari HP-mu.</p></div>` : `<div class="card mb"><h2>Tentang akun ini</h2><p class="muted">${u.peran === 'admin' ? 'Sebagai Kapro, Anda dapat membuka semua menu, termasuk Data & pengaturan.' : u.peran === 'coadmin' ? 'Sebagai co-admin, Anda membantu Kapro mengelola data, absen, dan LMS.' : u.peran === 'operator' ? 'Sebagai operator, Anda membantu Kapro mengurus Absen Siswa (layar QR, absen hari ini, rekap, koreksi, reset sidik jari/wajah) serta jurnal dan catatan kelas. Menu LMS dan Data tidak tersedia untuk akun ini.' : 'Anda dapat memeriksa tugas mapel Anda' + (u.wali_kelas ? ' dan mengelola kehadiran kelas ' + esc(u.wali_kelas) : '') + '.'}</p></div>`}</div>`;
  $('#gpin').onclick = () => gantiPin(false);
  $('#klr').onclick = () => keluar();
  if ($('#dsidik')) $('#dsidik').onclick = e => sibuk(e.target, async () => { await daftarSidik(); toast('Sidik jari terdaftar'); rute(); });
  if ($('#dwajah')) $('#dwajah').onclick = () => daftarWajahModal(() => rute());
}

// ===================================================================
// HALAMAN SISWA DAN KETUA KELAS (tampilan HP)
// ===================================================================
function halamanSiswa(app, p) {
  const u = S.user, ketua = u.peran === 'ketua';
  const tab = [['beranda', 'Beranda', '⌂'], ['absen', 'Absen', '◎'], ['lms', 'LMS', '▤'], ketua && ['kelas', 'Kelas', '✎'], (ketua || u.petugas) && ['kios', 'Absen wajah', '◉'], ['profil', 'Profil', '☺']].filter(Boolean);
  const aktif = tab.find(t => t[0] === p[0]) ? p[0] : 'beranda';
  app.innerHTML = `<div class="hp"><div class="hp-top"><img src="${LOGO}" alt=""><b>WEB PROGRAM KEAHLIAN RPL DAN TJKT</b><span class="who"><b>${esc(u.kelas || '')}</b><a class="av" href="#/profil" aria-label="Profil">${esc(inisial(u.nama))}</a></span></div><div id="isi">${memuat()}</div></div>
  <nav class="bnav" style="grid-template-columns:repeat(${tab.length},1fr)">${tab.map(t => `<a href="#/${t[0]}" class="${t[0] === aktif ? 'on' : ''}"><i aria-hidden="true">${t[2]}</i>${t[1]}</a>`).join('')}</nav>`;
  const el = $('#isi');
  const V = {
    beranda: () => vBerandaSiswa(el), absen: () => vAbsenSiswa(el),
    lms: () => p[1] ? vMapelSiswa(el, p[1]) : vLmsSiswa(el),
    kelas: () => kelasKetua(el, p[1]), kios: () => vKios(el), profil: () => vProfil(el)
  };
  Promise.resolve().then(V[aktif]).catch(e => { el.innerHTML = `<div class="card">${esc(e.message)}</div>`; });
}
async function vBerandaSiswa(el) {
  const r = await api('berandaSiswa'), u = S.user;
  const st = r.sesi ? (r.hariIni[r.sesi] ? `<span class="st s-ok">Sudah absen ${r.sesi}</span>` : `<span class="st s-or">Absen ${r.sesi} dibuka</span>`) : '<span class="st s-abu">Absen ditutup</span>';
  el.innerHTML = `<h1>Halo, ${esc(namaDepan(u.nama))}!</h1><p class="muted" style="margin:0">${HARI[new Date().getDay()]}, ${tglID(hariIni())}</p>
  <div class="card" style="margin-top:14px"><div class="ch"><h2>Absen hari ini</h2>${st}</div>
    <div class="g2" style="margin-top:12px;grid-template-columns:1fr 1fr"><div class="it" style="margin:0"><span class="ic">IN</span><span><b>${esc(r.hariIni.masuk || '--:--')}</b><small>Masuk</small></span></div><div class="it" style="margin:0"><span class="ic">OUT</span><span><b>${esc(r.hariIni.pulang || '--:--')}</b><small>Pulang</small></span></div></div>
    ${r.sesi && !r.hariIni[r.sesi] ? (r.hpPribadi ? '<button class="btn" style="width:100%;margin-top:12px" id="scan">Pindai QR absen</button>' : '<p class="muted small" style="margin:12px 0 0">Absen dengan wajah di HP sekolah yang dipegang petugas kelas.</p>') : ''}</div>
  <div class="big" style="margin-top:14px"><b>${r.streak}</b><span><strong>hari hadir berturut-turut</strong><small>Jangan putus! Absen masuk dan pulang setiap hari.</small></span></div>
  <h3>Kehadiran semester</h3><div class="g2" style="grid-template-columns:1fr 1fr">
    <div class="card kpi"><span>Kehadiran</span><strong>${r.semester.persen}%</strong></div>
    <div class="card kpi"><span>Peringkat kelasmu</span><strong>${r.peringkat ? '#' + r.peringkat : '-'}</strong><em>dari ${r.jumlahKelas} kelas</em></div></div>
  <div class="card" style="margin-top:14px"><div class="rows">${[['S', 'Sakit'], ['I', 'Izin'], ['A', 'Alpa'], ['B', 'Bolos (lupa absen pulang)']].map(([k, l]) => `<div><span class="c1 ${WARNA[k]}">${k}</span><span>${l}</span><b>${r.semester[k]}</b></div>`).join('')}</div></div>
  <h3>Lencana</h3><div class="badges">${r.lencana.map(b => `<div class="bdg ${b.dapat ? 'on' : ''}"><i>${esc(b.ikon)}</i>${esc(b.nama)}</div>`).join('')}</div>
  <a class="it" href="#/lms" style="margin-top:14px;text-decoration:none;color:inherit"><span class="ic">LMS</span><span><b>Lihat tugas dan materi</b><small>Selesaikan tugas berurutan untuk membuka level berikutnya</small></span></a>
  ${(r.jadwalFile || []).length ? `<h3>Jadwal pelajaran</h3><div class="card">${jadwalFileHTML(r.jadwalFile, false, r.jadwalFile[0].jurusan)}</div>` : ''}`;
  if ($('#scan')) $('#scan').onclick = () => pindaiQR();
}
async function vAbsenSiswa(el) {
  const r = await api('berandaSiswa'), u = S.user;
  el.innerHTML = `<h1>Absen</h1>${r.hpPribadi ? `<p class="muted" style="margin:0 0 12px">Pindai QR di layar gerbang sekolah, lalu verifikasi dengan ${[S.set.sidik !== false && 'sidik jari', 'wajah'].filter(Boolean).join(' atau ')}.</p>
  <button class="btn" style="width:100%" id="scan">Pindai QR absen</button>
  <p class="muted small">Bisa juga memakai aplikasi kamera HP: arahkan ke QR, lalu ketuk tautan yang muncul.</p>` : `<div class="card"><h2>Absen di HP sekolah</h2><p class="muted" style="margin:0">Datangi petugas kelas (ketua, wakil, atau sekretaris) yang memegang HP sekolah. Hadapkan wajah ke kamera, lalu tolehkan kepala pelan ke kiri dan kanan.</p></div>`}
  <div class="card" style="margin-top:12px"><h2>Bulan ini</h2><div class="rows">${[['H', 'Hadir'], ['S', 'Sakit'], ['I', 'Izin'], ['A', 'Alpa'], ['B', 'Bolos']].map(([k, l]) => `<div><span class="c1 ${WARNA[k]}">${k}</span><span>${l}</span><b>${k === 'H' ? r.bulan.H + r.bulan.T : r.bulan[k]}</b></div>`).join('')}</div></div>
  <div class="card" style="margin-top:12px"><h2>Verifikasi di HP ini</h2>
    <div class="tgl"><span><b>Sidik jari</b><small>${u.passkey ? 'Terdaftar' : 'Belum. Didaftarkan otomatis saat absen pertama.'}</small></span><span class="st ${u.passkey ? 's-ok' : 's-abu'}">${u.passkey ? 'Aktif' : 'Belum'}</span></div>
    <div class="tgl"><span><b>Wajah</b><small>${u.wajah ? 'Terdaftar' : 'Belum. Didaftarkan saat absen pertama.'}</small></span><span class="st ${u.wajah ? 's-ok' : 's-abu'}">${u.wajah ? 'Aktif' : 'Belum'}</span></div></div>`;
  if ($('#scan')) $('#scan').onclick = () => pindaiQR();
}
/** Memindai QR dengan kamera di dalam web (Chrome Android). Bila tidak didukung, beri petunjuk memakai kamera HP. */
async function pindaiQR() {
  if (!('BarcodeDetector' in window)) {
    modal(`<h2>Pindai dengan kamera HP</h2><p>Buka aplikasi <b>Kamera</b> atau <b>Google Lens</b>, arahkan ke QR di layar gerbang, lalu ketuk tautan yang muncul. Halaman absen akan terbuka di sini.</p><button class="btn" data-tutup style="width:100%">Mengerti</button>`);
    return;
  }
  const d = modal(`<h2>Arahkan ke QR</h2><div class="sub">QR ada di layar gerbang sekolah</div><video class="cam" id="qv" playsinline muted style="transform:none"></video><button class="btn g" data-tutup style="width:100%;margin-top:10px">Batal</button>`, { tanpaFokus: true });
  let st;
  try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); } catch (e) { tutupModal(); return toast('Kamera tidak bisa dibuka. Izinkan kamera untuk situs ini.', true); }
  S.kamera = st;
  const v = $('#qv', d); v.srcObject = st; await v.play();
  const det = new BarcodeDetector({ formats: ['qr_code'] });
  const cari = async () => {
    if (!document.body.contains(v)) { st.getTracks().forEach(t => t.stop()); return; }
    try {
      const h = await det.detect(v);
      const ada = h.map(x => x.rawValue).find(x => /#absen\//.test(x));
      if (ada) { st.getTracks().forEach(t => t.stop()); S.kamera = null; tutupModal(); location.hash = '#absen/' + ada.split('#absen/')[1]; return; }
    } catch (e) { }
    setTimeout(cari, 300);
  };
  cari();
}
async function vLmsSiswa(el) {
  const r = await api('mapel');
  el.innerHTML = `<h1>LMS</h1><p class="muted" style="margin:0 0 12px">Tugas terbuka satu per satu. Tugas berikutnya terbuka setelah tugas sebelumnya dinilai guru.</p>
  ${r.mapel.map(m => `<a class="it" href="#/lms/${esc(m.id)}" style="text-decoration:none;color:inherit"><span class="ic">${esc(inisial(m.nama))}</span><span style="flex:1"><b>${esc(m.nama)}</b><small>${esc(m.guru)} · ${m.lulus || 0} dari ${m.jumlahTugas} tugas tuntas</small><div class="bar"><i style="width:${m.jumlahTugas ? (m.lulus || 0) / m.jumlahTugas * 100 : 0}%"></i></div></span></a>`).join('') || kosong('Belum ada mapel untuk kelasmu')}`;
}
async function vMapelSiswa(el, id) {
  const [rm, rt, rmat] = await Promise.all([api('mapel'), api('tugas', { mapel: id }), api('materi', { mapel: id })]);
  const m = rm.mapel.find(x => x.id === id) || { nama: 'Mapel' };
  const IKON = { nilai: ['✓', 'Nilai '], tunggu: ['…', 'Menunggu diperiksa guru'], revisi: ['!', 'Perlu diperbaiki'], buka: ['▶', 'Kerjakan sekarang'], kunci: ['🔒', 'Terkunci'] };
  el.innerHTML = `<a href="#/lms" class="small">Kembali</a><h1>${esc(m.nama)}</h1><p class="muted" style="margin:0 0 12px">${esc(m.guru || '')}</p>
  <h3>Peta level tugas</h3>${rt.tugas.map(t => { const i = IKON[t.status]; return `<button class="it ${t.status === 'kunci' ? 'lock' : ''}" style="width:100%;text-align:left;color:inherit;font:inherit" data-t="${esc(t.id)}"><span class="ic" style="${t.status === 'nilai' ? 'background:rgba(74,222,128,.15);color:var(--ok)' : ''}">${i[0]}</span><span style="flex:1"><b>Level ${esc(t.urutan)}: ${esc(t.judul)}</b><small>${t.status === 'nilai' ? 'Nilai ' + esc(t.kumpul.nilai) : i[1]}${t.tenggat ? ' · tenggat ' + tglID(t.tenggat) : ''}</small></span></button>`; }).join('') || kosong('Belum ada tugas')}
  <h3>Materi</h3>${rmat.materi.map(x => `<div class="it"><span class="ic">MT</span><span><b>${esc(x.judul)}</b><small>${esc(x.isi)}</small>${x.tautan ? `<a class="small" href="${esc(x.tautan)}" target="_blank" rel="noopener">Buka tautan</a> ` : ''}${x.file_url ? `<a class="small" href="${esc(x.file_url)}" target="_blank" rel="noopener">Buka berkas</a>` : ''}</span></div>`).join('') || kosong('Belum ada materi')}`;
  $$('[data-t]').forEach(b => b.onclick = () => bukaTugas(rt.tugas.find(t => t.id === b.dataset.t)));
}
/** Catat cara jawaban diketik: jumlah huruf ditempel, diketik, lama mengetik, dan pindah tab. Tidak mengirim isi papan klip. */
function pantauJawaban(form, larang) {
  const ta = fe(form, 'jawaban'), berkas = form.querySelector('input[type=file]');
  let pilihBerkas = false; // membuka pemilih berkas/kamera tidak dihitung pindah tab
  if (berkas) { berkas.addEventListener('click', () => { pilihBerkas = true; }); berkas.addEventListener('change', () => setTimeout(() => { pilihBerkas = false; }, 1500)); window.addEventListener('focus', () => setTimeout(() => { pilihBerkas = false; }, 1500)); }
  const j = { tempel: 0, tempelKali: 0, sekaligus: 0, ketik: 0, ms: 0, tab: 0 };
  const mulai = Date.now(); let awal = 0, akhir = 0, pjg = ta.value.length, tempelan = false, terakhirPergi = 0;
  const tolak = e => { e.preventDefault(); toast('Guru meminta jawaban tugas ini diketik sendiri, tidak boleh ditempel.', true); };
  ta.addEventListener('paste', e => { if (larang) return tolak(e); tempelan = true; });
  ta.addEventListener('drop', e => { if (larang) return tolak(e); tempelan = true; });
  ta.addEventListener('beforeinput', e => { if (/FromPaste|FromDrop/.test(e.inputType || '')) { if (larang) return tolak(e); tempelan = true; } });
  ta.addEventListener('input', e => {
    const n = ta.value.length, tambah = n - pjg; pjg = n;
    const kini = Date.now(); if (!awal) awal = kini; akhir = kini;
    if (tambah > 0) {
      if (tempelan || /FromPaste|FromDrop/.test(e.inputType || '')) { j.tempel += tambah; j.tempelKali++; }
      else if (tambah > 30) j.sekaligus += tambah;
      else j.ketik += tambah;
    }
    tempelan = false;
  });
  const pergi = () => {
    if (!ta.isConnected) return lepas();
    if (pilihBerkas) return;
    const kini = Date.now(); if (kini - terakhirPergi > 1500) j.tab++;
    terakhirPergi = kini;
  };
  const vis = () => { if (document.hidden) pergi(); };
  const lepas = () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('blur', pergi); };
  document.addEventListener('visibilitychange', vis); window.addEventListener('blur', pergi);
  return () => Object.assign({}, j, { ms: akhir - awal, lama: Date.now() - mulai });
}
function bukaTugas(t) {
  const k = t.kumpul || {};
  const info = { kunci: 'Tugas ini masih terkunci. Selesaikan tugas sebelumnya dan tunggu guru memberi nilai.', tunggu: 'Jawabanmu sudah terkirim dan sedang menunggu diperiksa guru.', nilai: 'Nilai: ' + k.nilai };
  const bisa = t.status === 'buka' || t.status === 'revisi';
  const d = modal(`<h2>Level ${esc(t.urutan)}: ${esc(t.judul)}</h2>${t.tenggat ? `<div class="sub">Tenggat ${tglID(t.tenggat)}</div>` : ''}
    ${t.deskripsi ? `<div class="jawab" style="margin:10px 0">${esc(t.deskripsi)}</div>` : ''}
    ${info[t.status] ? `<p><b>${esc(info[t.status])}</b></p>` : ''}${k.catatan_guru ? `<p class="muted">Catatan guru: ${esc(k.catatan_guru)}</p>` : ''}
    ${bisa ? `<form id="fk"><label class="f">Jawaban${t.tempel === 'tidak' ? '<small class="muted" style="display:block;font-weight:500">Guru meminta jawaban diketik sendiri. Menempel (paste) tidak bisa.</small>' : ''}<textarea class="inp" name="jawaban">${esc(t.status === 'revisi' ? k.jawaban || '' : '')}</textarea></label><label class="f">Tautan hasil kerja (boleh kosong)<input class="inp" name="tautan" type="url" placeholder="https://"></label>${kotakUnggah('fkf', 'Lampirkan foto atau PDF (boleh kosong)', 'image/*,application/pdf')}<button class="btn" style="width:100%;margin-top:12px">Kumpulkan</button></form>` : ''}
    <button class="btn g" data-tutup style="width:100%;margin-top:8px">Tutup</button>`, { tanpaFokus: true });
  if (!bisa) return;
  pasangPratinjau('fkf');
  const jejak = pantauJawaban($('#fk', d), t.tempel === 'tidak');
  $('#fk', d).onsubmit = e => {
    e.preventDefault(); const f = e.target;
    sibuk($('.btn', f), async () => { const file = await bacaBerkas($('#fkf').files[0], 1600); await api('kumpul', { tugas: t.id, jejak: jejak(), jawaban: fe(f, 'jawaban').value, tautan: fe(f, 'tautan').value, file: file, namaFile: 'tugas-' + S.user.id }); tutupModal(); toast('Tugas terkirim. Tunggu guru memeriksa.'); rute(); });
  };
}
async function kelasKetua(el, sub) {
  el.innerHTML = `<nav class="subt" style="margin-top:4px"><a href="#/kelas/jurnal" class="${sub !== 'catatan' ? 'on' : ''}">Jurnal guru</a><a href="#/kelas/catatan" class="${sub === 'catatan' ? 'on' : ''}">Catatan kelas</a></nav><div id="kk2"></div>`;
  const w = $('#kk2');
  return sub === 'catatan' ? vCatatan(w) : vJurnal(w);
}

// ===================================================================
// ALUR ABSEN: QR, LOKASI, SIDIK JARI / WAJAH / PIN
// ===================================================================
let A = null;
function langkah(n) {
  return `<div class="steps">${['QR', 'Lokasi', 'Verifikasi', 'Selesai'].map((t, i) => `<span class="${i < n ? 'on' : ''}">${i + 1}. ${t}</span>`).join('')}</div>`;
}
function bingkaiAbsen(app, n, isi) {
  app.innerHTML = `<div class="hp"><div class="hp-top"><img src="${LOGO}" alt=""><b>Absen ${A && A.sesi ? esc(A.sesi) : ''}</b>${S.user ? `<span class="who"><b>${esc(namaDepan(S.user.nama))}</b></span>` : ''}</div>${langkah(n)}<div id="ab">${isi}</div></div>`;
  return $('#ab');
}
async function alurAbsen(app, kode) {
  A = JSON.parse(sessionStorage.getItem('ek_tiket') || 'null');
  if (!A || A.kode !== kode || Date.now() > A.exp) {
    A = null;
    bingkaiAbsen(app, 1, memuat('Memeriksa QR...'));
    try {
      const r = await api('cekQR', { q: kode });
      A = { kode: kode, tiket: r.tiket, sesi: r.sesi, set: r.set, exp: Date.now() + 9.5 * 60000 };
      sessionStorage.setItem('ek_tiket', JSON.stringify(A));
    } catch (e) { return gagalAbsen(app, e.message, false); }
  }
  if (!S.token || !isSiswa()) {
    const ab = bingkaiAbsen(app, 1, `<div class="card"><h2>QR terbaca</h2><p class="muted">Sekarang masuk dengan NISN dan PIN. Kamu punya waktu 10 menit.</p><button class="btn" style="width:100%" id="lg">Masuk</button></div>`);
    $('#lg', ab).onclick = () => bukaMasuk('siswa', 'Masuk untuk absen', () => alurAbsen(app, kode));
    if (S.user && !isSiswa()) $('#lg', ab).insertAdjacentHTML('afterend', '<p class="muted small">Akun yang sedang masuk bukan akun siswa. Masuk dengan akun siswa.</p>');
    return;
  }
  try { const r = await api('saya'); S.user = r.user; simpanUser(); } catch (e) { if (!e.jaringan) return; }
  if (A.set.radius) return langkahLokasi(app);
  A.lok = {}; langkahVerifikasi(app);
}
function gagalAbsen(app, pesan, ulang) {
  const ab = bingkaiAbsen(app, 0, `<div class="card"><h2 class="red">Absen belum berhasil</h2><p>${esc(pesan)}</p>${ulang ? '<button class="btn" style="width:100%" id="ul">Coba lagi</button>' : ''}<a class="btn g" style="width:100%;margin-top:8px" href="#/beranda">Kembali ke beranda</a></div>`);
  if (ulang) $('#ul', ab).onclick = ulang;
}
async function langkahLokasi(app) {
  const ab = bingkaiAbsen(app, 2, memuat('Membaca lokasi HP... Pastikan GPS menyala.'));
  try {
    const p = await lokasiHP();
    A.lok = { lat: p.lat, lng: p.lng, acc: p.acc };
    langkahVerifikasi(app);
  } catch (e) { gagalAbsen(app, e.message, () => langkahLokasi(app)); }
}
function langkahVerifikasi(app) {
  const u = S.user, set = A.set, cara = [];
  if (set.sidik) cara.push(['sidik', 'SJ', 'Sidik jari', u.passkey ? 'Sentuh sensor sidik jari HP' : 'Daftar sekali, lalu sentuh sensor']);
  if (set.wajah) cara.push(['wajah', 'WJ', 'Wajah lewat kamera', u.wajah ? 'Lihat ke kamera depan' : 'Daftar wajah sekali, lalu absen']);
  if (!cara.length || u.izin_pin) cara.push(['pin', 'PIN', 'PIN', 'Masukkan PIN 6 angka']);
  const ab = bingkaiAbsen(app, 3, `<h1 style="font-size:22px">Pilih cara verifikasi</h1><p class="muted">${A.lok && A.lok.acc ? 'Lokasi terbaca (akurasi ' + Math.round(A.lok.acc) + ' m). ' : ''}Sisa waktu tiket ${Math.max(0, Math.round((A.exp - Date.now()) / 60000))} menit.</p>
    ${cara.map(c => `<button class="vb" data-c="${c[0]}"><i>${c[1]}</i><span><b>${c[2]}</b><small>${c[3]}</small></span></button>`).join('')}`);
  $$('[data-c]', ab).forEach(b => b.onclick = () => ({ sidik: absenSidik, wajah: absenWajah, pin: absenPin })[b.dataset.c](app));
}
async function kirimAbsen(app, data) {
  const ab = bingkaiAbsen(app, 3, memuat('Mengirim absen...'));
  try {
    const r = await api('absen', Object.assign({ tiket: A.tiket }, A.lok || {}, data));
    sessionStorage.removeItem('ek_tiket');
    const sesi = A.sesi; A = null;
    bingkaiAbsen(app, 4, `<div class="card" style="text-align:center"><div style="font-size:54px;color:var(--ok)">✓</div><h1 style="font-size:26px">${r.sudah ? 'Sudah tercatat' : 'Absen ' + esc(sesi) + ' berhasil'}</h1><p class="muted">${r.sudah ? esc(r.msg) : 'Tercatat pukul ' + esc(r.waktu) + ' WIT' + (r.jarak !== '' ? ' · ' + esc(r.jarak) + ' m dari titik sekolah' : '')}</p>${sesi === 'masuk' && !r.sudah ? '<p>Jangan lupa absen pulang nanti, supaya tidak dihitung bolos.</p>' : ''}<a class="btn" href="#/beranda" style="width:100%">Ke beranda</a></div>`);
  } catch (e) {
    if (e.jaringan) return gagalAbsen(app, e.message + ' Tiket absen masih berlaku beberapa menit.', () => kirimAbsen(app, data));
    gagalAbsen(app, e.message, Date.now() < A.exp ? () => langkahVerifikasi(app) : false);
  }
}
// ---------- sidik jari (passkey WebAuthn) ----------
const b64u = buf => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ub64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); s += '='.repeat((4 - s.length % 4) % 4); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
async function daftarSidik() {
  if (!window.PublicKeyCredential || !navigator.credentials) throw new Error('Browser ini belum mendukung sidik jari. Pakai Chrome terbaru, atau minta Kapro mengizinkan PIN.');
  let cred;
  try {
    cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'E-Kelas Siwa Lima' },
      user: { id: new TextEncoder().encode(S.user.id), name: S.user.id, displayName: S.user.nama },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      timeout: 60000, attestation: 'none'
    } });
  } catch (e) { throw new Error('Pendaftaran sidik jari dibatalkan atau HP belum punya kunci layar sidik jari.'); }
  await api('daftarPasskey', { cred: cred.id });
  localStorage.setItem('ek_pk_' + S.user.id, cred.id);
  S.user.passkey = true; simpanUser();
}
async function ambilSidik() {
  const id = localStorage.getItem('ek_pk_' + S.user.id);
  const opt = { challenge: crypto.getRandomValues(new Uint8Array(32)), userVerification: 'required', timeout: 60000 };
  if (id) { try { opt.allowCredentials = [{ type: 'public-key', id: ub64u(id) }]; } catch (e) { } }
  try { const c = await navigator.credentials.get({ publicKey: opt }); return c.id; } catch (e) { throw new Error('Sidik jari tidak terbaca atau dibatalkan. Coba lagi.'); }
}
async function absenSidik(app) {
  try {
    if (!S.user.passkey) { bingkaiAbsen(app, 3, memuat('Daftarkan sidik jarimu: sentuh sensor saat diminta HP.')); await daftarSidik(); }
    bingkaiAbsen(app, 3, memuat('Sentuh sensor sidik jari...'));
    const cred = await ambilSidik();
    kirimAbsen(app, { metode: 'sidik', cred: cred });
  } catch (e) { gagalAbsen(app, e.message, () => langkahVerifikasi(app)); }
}
// ---------- wajah (face-api di HP siswa) ----------
let faceSiap = null;
function muatFace() {
  if (faceSiap) return faceSiap;
  faceSiap = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = FACE_URL + 'dist/face-api.js';
    s.onload = async () => {
      try { const M = FACE_URL + 'model/'; await faceapi.nets.tinyFaceDetector.loadFromUri(M); await faceapi.nets.faceLandmark68Net.loadFromUri(M); await faceapi.nets.faceRecognitionNet.loadFromUri(M); ok(); }
      catch (e) { faceSiap = null; no(new Error('Model wajah gagal dimuat. Periksa sinyal lalu coba lagi.')); }
    };
    s.onerror = () => { faceSiap = null; no(new Error('Pustaka wajah gagal dimuat. Periksa sinyal lalu coba lagi.')); };
    document.head.appendChild(s);
  });
  return faceSiap;
}
async function bukaKamera(video) {
  const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false });
  S.kamera = st; video.srcObject = st; await video.play(); return st;
}
async function ambilWajah(video, kali) {
  const opt = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
  for (let i = 0; i < (kali || 12); i++) {
    const r = await faceapi.detectSingleFace(video, opt).withFaceLandmarks().withFaceDescriptor();
    if (r) return Array.from(r.descriptor);
    await new Promise(t => setTimeout(t, 400));
  }
  return null;
}
/**
 * Arah wajah kiri-kanan dari titik hidung terhadap tengah kedua mata (0 = lurus).
 * Foto atau layar HP yang dimiringkan tetap datar, jadi nilainya hampir tidak berubah;
 * kepala sungguhan yang menoleh membuat nilainya berubah jelas. Ini dipakai sebagai cek "wajah asli".
 */
function arahWajah(f) {
  try {
    const p = f.landmarks.positions, rata = a => a.reduce((s, q) => s + q.x, 0) / a.length;
    const ki = rata(p.slice(36, 42)), ka = rata(p.slice(42, 48)), lebar = Math.abs(ka - ki);
    return lebar > 1 ? (p[30].x - (ki + ka) / 2) / lebar : 0;
  } catch (e) { return 0; }
}
const jarakDesk = (a, b) => { let s = 0; for (let i = 0; i < 128; i++) { const t = a[i] - b[i]; s += t * t; } return Math.sqrt(s); };
function tutupKamera() { if (S.kamera) { S.kamera.getTracks().forEach(t => t.stop()); S.kamera = null; } }
/** Pendaftaran wajah dengan cek wajah asli: lurus, menoleh ke satu sisi, menoleh ke sisi lain, lalu lurus lagi. */
async function daftarDenganToleh(v, st) {
  const opt = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
  const LANGKAH = ['Lihat lurus ke kamera', 'Tolehkan kepala pelan ke KIRI', 'Sekarang tolehkan pelan ke KANAN', 'Lihat lurus lagi ke kamera'];
  const lurus = [], batas = Date.now() + 40000;
  let n = 0, sisi = 0;
  while (n < 4) {
    if (!document.body.contains(v)) throw new Error('Pendaftaran dibatalkan.');
    if (Date.now() > batas) throw new Error(n <= 1 ? 'Wajah tidak menoleh. Pendaftaran harus dengan wajah asli (bukan foto), sambil menolehkan kepala pelan.' : 'Waktu habis. Coba lagi di tempat lebih terang.');
    st.textContent = 'Langkah ' + (n + 1) + ' dari 4: ' + LANGKAH[n] + '.';
    const f = await faceapi.detectSingleFace(v, opt).withFaceLandmarks().withFaceDescriptor();
    if (!f) { await new Promise(t => setTimeout(t, 250)); continue; }
    const a = arahWajah(f);
    if (n === 0 || n === 3) { if (Math.abs(a) < 0.08) { lurus.push(Array.from(f.descriptor)); n++; } }
    else if (n === 1) { if (Math.abs(a) > 0.17) { sisi = Math.sign(a); n++; } }
    else if (n === 2) { if (Math.sign(a) === -sisi && Math.abs(a) > 0.17) n++; }
    await new Promise(t => setTimeout(t, 200));
  }
  if (jarakDesk(lurus[0], lurus[1]) > 0.4) throw new Error('Wajah berganti selama pendaftaran. Ulangi dengan satu orang saja di depan kamera.');
  return lurus[0].map((x, i) => (x + lurus[1][i]) / 2);
}
async function rekamWajah(wadah, judul, daftar) {
  wadah.innerHTML = `<h1 style="font-size:22px">${judul}</h1><p class="muted" id="wst">Memuat pemindai wajah (sekitar 7 MB, hanya pertama kali)...</p><video class="cam" id="wv" playsinline muted></video>`;
  await muatFace();
  const v = $('#wv', wadah);
  let aliran;
  try { aliran = await bukaKamera(v); } catch (e) { throw new Error('Kamera tidak bisa dibuka. Izinkan kamera untuk situs ini.'); }
  const st = $('#wst', wadah);
  try {
    if (!daftar) { st.textContent = 'Lihat lurus ke kamera di tempat yang terang...'; const d = await ambilWajah(v); if (!d) throw new Error('Wajah tidak terlihat. Cari tempat lebih terang lalu coba lagi.'); return d; }
    return await daftarDenganToleh(v, st);
  } finally { if (S.kamera === aliran) tutupKamera(); else aliran.getTracks().forEach(t => t.stop()); }
}
async function absenWajah(app) {
  const ab = bingkaiAbsen(app, 3, '');
  try {
    if (!S.user.wajah) {
      const d = await rekamWajah(ab, 'Daftarkan wajahmu', true);
      await api('daftarWajah', { wajah: d }); S.user.wajah = true; simpanUser();
    }
    const d = await rekamWajah(ab, 'Verifikasi wajah', false);
    kirimAbsen(app, { metode: 'wajah', wajah: d });
  } catch (e) { tutupKamera(); gagalAbsen(app, e.message, () => langkahVerifikasi(app)); }
}
function daftarWajahModal(lanjut) {
  const d = modal('<div id="dw"></div><button class="btn g" data-tutup style="width:100%;margin-top:10px">Batal</button>', { tanpaFokus: true });
  rekamWajah($('#dw', d), 'Daftarkan wajah', true)
    .then(w => api('daftarWajah', { wajah: w })).then(() => { S.user.wajah = true; simpanUser(); tutupModal(); toast('Wajah terdaftar'); if (lanjut) lanjut(); })
    .catch(e => { tutupKamera(); tutupModal(); gagal(e); });
}
// ===================================================================
// ABSEN WAJAH DI HP SEKOLAH (KIOS)
// Siswa menekan NAMANYA sendiri, lalu wajahnya dicocokkan HANYA dengan wajah terdaftar
// atas nama itu (1 lawan 1) sambil menoleh pelan. Tidak ada tebakan nama otomatis,
// karena mencocokkan satu wajah dengan ratusan wajah sering salah orang.
// ===================================================================
const KIOS_COCOK = 0.45, KIOS_SELISIH = 0.06, KIOS_TOLEH = 0.2;
/** Mode otomatis: mencari siswa yang wajahnya paling mirip. Hanya dianggap kenal bila cukup dekat DAN jelas lebih mirip daripada calon kedua. */
function cocokWajah(desk, daftar) {
  let a = null, da = 9, db = 9;
  for (const x of daftar) { const j = jarakDesk(desk, x.wajah); if (j < da) { db = da; da = j; a = x; } else if (j < db) db = j; }
  return a ? { siswa: a, jarak: da, yakin: da <= KIOS_COCOK && db - da >= KIOS_SELISIH } : null;
}
/** Terang rata-rata wajah dan seluruh gambar (0-255), untuk memberi tahu bila wajah gelap atau membelakangi cahaya. */
function terangWajah(video, box) {
  try {
    const W = 80, H = Math.round(80 * (video.videoHeight || 480) / (video.videoWidth || 640)), c = terangWajah.c || (terangWajah.c = document.createElement('canvas'));
    c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(video, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, k = W / (video.videoWidth || 640);
    const bx = Math.max(0, Math.floor(box.x * k)), by = Math.max(0, Math.floor(box.y * k)), bw = Math.min(W - bx, Math.ceil(box.width * k)), bh = Math.min(H - by, Math.ceil(box.height * k));
    let semua = 0, wajah = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) semua += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    for (let yy = by; yy < by + bh; yy++) for (let xx = bx; xx < bx + bw; xx++) { const i = (yy * W + xx) * 4; wajah += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; n++; }
    return n ? { wajah: wajah / n, semua: semua / (d.length / 4) } : null;
  } catch (e) { return null; }
}
const mirip = j => Math.max(0, Math.round((1 - j) * 100)) + '%';
function gayaKios() {
  if ($('#gkios')) return;
  const st = document.createElement('style'); st.id = 'gkios';
  st.textContent = `.kios{position:fixed;inset:0;z-index:50;background:#050506;display:flex;flex-direction:column;padding:12px;gap:10px;overflow:auto}
.kios .kt{display:flex;align-items:center;gap:10px}.kios .kt b{flex:1;font-size:18px}
.kios .kv{position:relative;border-radius:20px;overflow:hidden;background:#000;flex:none}
.kios video{width:100%;display:block;transform:scaleX(-1);max-height:38vh;object-fit:cover}
.kios .bingkai{position:absolute;inset:10% 25%;border:3px dashed rgba(255,181,71,.6);border-radius:50%;pointer-events:none}
.kios .hasil{border-radius:18px;padding:14px;text-align:center;background:#151517;border:1px solid var(--line);min-height:80px;display:flex;flex-direction:column;justify-content:center}
.kios .hasil.ok{background:rgba(74,222,128,.15);border-color:var(--ok)}.kios .hasil.ok h2{color:var(--ok)}
.kios .hasil.sdh{background:rgba(96,165,250,.13);border-color:var(--blu)}.kios .hasil.sdh h2{color:var(--blu)}
.kios .hasil.no{background:rgba(248,113,113,.12);border-color:var(--red)}.kios .hasil.no h2{color:var(--red)}
.kios .hasil h2{font-size:clamp(20px,5.5vw,30px);margin:0;font-weight:800}.kios .hasil p{margin:4px 0 0}
.kios .nm{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}
.kios .nm button{text-align:left;padding:12px;border-radius:14px;background:#151517;border:1px solid var(--line);color:var(--ink);min-height:56px;font-weight:700}
.kios .nm button small{display:block;color:var(--mut);font-weight:400}.kios .nm button.sdh{opacity:.45}
.kios .log{font-size:13px}.kios .log div{display:flex;justify-content:space-between;padding:6px 2px;border-bottom:1px solid var(--line)}`;
  document.head.appendChild(st);
}
async function vKios(el) {
  const r = await api('kiosSiswa', {});
  const kls = r.lingkup || [];
  const sis = r.siswa;
  el.innerHTML = `<h1>Absen wajah di HP sekolah</h1>
  <p class="muted">Siswa menekan namanya sendiri di layar, lalu menghadap kamera sambil menoleh pelan. Wajah hanya dicocokkan dengan wajah terdaftar atas nama itu. ${r.sesi ? 'Absen <b>' + esc(r.sesi) + '</b> sedang dibuka.' : '<span class="st s-abu">Absen sedang ditutup</span>'}</p>
  <div class="card mb"><label class="f">Kelas yang antre di HP ini<select class="inp" id="kk">${opsi(kls, '', 'Semua kelas')}</select></label>
    <button class="btn" style="width:100%" id="kmulai">Mulai absen wajah</button>
    <p class="muted small" id="kinfo"></p></div>
  <div class="card"><div class="ch"><h2>Daftarkan wajah siswa</h2><span class="st s-or" id="kjml"></span></div>
    <div class="sub">Sekali saja per siswa, dengan wajah asli (bukan foto). Siswa diminta melihat lurus, menoleh ke kiri, lalu ke kanan. Petugas memastikan nama yang dipilih benar milik siswa di depan kamera.</div>
    <label class="f">Cari nama<input class="inp" id="kcari" placeholder="Ketik nama siswa"></label>
    <label class="chk"><input type="checkbox" id="kbelum" checked> Hanya yang belum terdaftar</label>
    <div class="rows" id="kdaftar"></div></div>
  <p class="muted small" style="margin-top:10px">Wajah yang terdaftar keliru bisa dihapus Kapro atau operator lewat tombol Ulang atau Hapus di sini, atau di Absen Siswa, Cara verifikasi. Absen yang keliru bisa dibatalkan di Absen Siswa, Hari ini.</p>`;
  const pilihKelas = () => $('#kk').value;
  const tampil = () => {
    const k = pilihKelas(), q = $('#kcari').value.toLowerCase(), belum = $('#kbelum').checked;
    const l = sis.filter(x => (!k || x.kelas === k));
    $('#kjml').textContent = l.filter(x => x.wajah).length + ' / ' + l.length + ' terdaftar';
    $('#kinfo').textContent = l.filter(x => x.wajah).length + ' siswa sudah mendaftarkan wajah. ' + (l.some(x => !x.wajah) ? l.filter(x => !x.wajah).length + ' siswa belum.' : '');
    const t = l.filter(x => (!belum || !x.wajah) && (!q || x.nama.toLowerCase().includes(q))).slice(0, 80);
    $('#kdaftar').innerHTML = t.map(x => `<div><span class="c1 ${x.wajah ? 's-ok' : 's-abu'}">${x.wajah ? '✓' : '·'}</span><span>${esc(x.nama)}<br><small class="muted">${esc(x.kelas)}</small></span><span style="display:flex;gap:6px">${x.wajah && isAbsen() ? `<button class="btn g k" data-h="${esc(x.id)}">Hapus</button>` : ''}<button class="btn ${x.wajah ? 'g ' : ''}k" data-d="${esc(x.id)}">${x.wajah ? 'Ulang' : 'Daftarkan'}</button></span></div>`).join('') || kosong(belum ? 'Semua siswa sudah terdaftar' : 'Tidak ada siswa');
    $$('[data-d]', el).forEach(b => b.onclick = () => {
      const x = sis.find(y => y.id === b.dataset.d);
      if (x.wajah && !isAbsen()) return toast('Wajah ' + x.nama + ' sudah terdaftar. Minta Kapro atau operator menghapusnya bila keliru.', true);
      kiosDaftarModal(x, w => { x.wajah = w; tampil(); });
    });
    $$('[data-h]', el).forEach(b => b.onclick = () => {
      const x = sis.find(y => y.id === b.dataset.h);
      if (!confirm('Hapus wajah terdaftar ' + x.nama + '? Siswa perlu mendaftar ulang.')) return;
      sibuk(b, async () => { await api('resetVerifikasi', { id: x.id, jenis: 'wajah' }); x.wajah = null; toast('Wajah ' + x.nama + ' dihapus'); tampil(); });
    });
  };
  $('#kk').onchange = $('#kcari').oninput = $('#kbelum').onchange = tampil;
  tampil();
  $('#kmulai').onclick = () => kiosLayar(pilihKelas());
}
function kiosDaftarModal(x, selesai) {
  const d = modal(`<div id="kdw"></div><p class="muted small">Pastikan yang di depan kamera adalah <b>${esc(x.nama)}</b> (${esc(x.kelas)}), dengan wajah asli, bukan foto. Wajah menghadap cahaya (jangan membelakangi jendela atau atap terang).</p><button class="btn g" id="kbatal" style="width:100%;margin-top:6px">Batal</button>`, { tanpaFokus: true, tetap: true });
  let batal = false;
  $('#kbatal', d).onclick = () => { batal = true; tutupKamera(); tutupModal(); };
  rekamWajah($('#kdw', d), 'Daftarkan wajah ' + esc(namaDepan(x.nama)), true)
    .then(w => { if (batal) throw null; return api('kiosDaftar', { nisn: x.id, wajah: w }); })
    .then(r => { tutupModal(); toast('Wajah ' + x.nama + ' terdaftar'); selesai(r.wajah); })
    .catch(e => { if (batal) return; tutupKamera(); tutupModal(); if (e) gagal(e); });
}
async function kiosLayar(kelas) {
  gayaKios();
  const app = $('#app');
  app.innerHTML = `<div class="kios"><div class="kt"><img src="${LOGO}" alt="" style="width:34px"><b id="kj">Absen wajah</b><span class="st s-or" id="kjam"></span><button class="btn g k" id="kselesai">Selesai</button></div>
    <div class="kv"><video id="kvid" playsinline muted></video><div class="bingkai"></div></div>
    <div class="hasil" id="khasil"><h2>Memuat...</h2><p class="muted">Memuat pemindai wajah (sekitar 7 MB, hanya pertama kali)</p></div>
    <input class="inp" id="kq" placeholder="Cari namamu" style="margin:0">
    <div class="nm" id="knm"></div>
    <div class="card log"><div class="ch"><b>Baru tercatat</b><span class="muted small" id="kn"></span></div><div id="klog"></div></div></div>`;
  $('#kselesai').onclick = () => { hentikanTimer(); rute(); };
  const hasil = (cls, judul, ket) => { const h = $('#khasil'); if (!h) return; h.className = 'hasil ' + cls; h.innerHTML = `<h2>${judul}</h2><p class="muted">${ket || ''}</p>`; };
  const K = { sesi: null, siswa: [], lok: null, n: 0, target: null, kirim: false };
  const sudah = x => !!x[K.sesi];
  const daftarNama = () => {
    const q = ($('#kq') || {}).value ? $('#kq').value.toLowerCase() : '';
    const l = K.siswa.filter(x => !q || x.nama.toLowerCase().includes(q));
    const n = $('#knm'); if (!n) return;
    n.innerHTML = l.slice(0, 120).map(x => `<button data-s="${esc(x.id)}" class="${sudah(x) ? 'sdh' : ''}">${esc(x.nama)}<small>${esc(x.kelas)}${sudah(x) ? ' · sudah ' + esc(x[K.sesi]) : ''}</small></button>`).join('') || kosong(K.siswa.length ? 'Nama tidak ditemukan' : 'Belum ada siswa yang mendaftarkan wajah');
    $$('[data-s]', n).forEach(b => b.onclick = () => pilih(K.siswa.find(x => x.id === b.dataset.s)));
  };
  const siap = () => {
    if (!K.sesi) return hasil('', 'Absen sedang ditutup', 'Absen dibuka sesuai jam di Pengaturan');
    if (!K.siswa.length) return hasil('no', 'Belum ada wajah terdaftar', 'Tekan Selesai, lalu daftarkan wajah siswa dulu.');
    if (K.otomatis) return hasil('', 'Silakan menghadap kamera', 'Lalu tolehkan kepala pelan ke kiri dan kanan');
    hasil('', 'Tekan namamu di bawah', 'Lalu lihat kamera dan tolehkan kepala pelan ke kiri dan kanan');
  };
  const muatData = async ringkas => {
    const r = await api('kiosSiswa', Object.assign(kelas ? { kelas: kelas } : {}, ringkas ? { ringkas: true } : {}));
    K.sesi = r.sesi; K.radius = r.set.radius; K.otomatis = !r.set.kios_pilih_nama;
    if (ringkas) {
      const st = {}; r.siswa.forEach(x => st[x.id] = x);
      K.siswa.forEach(x => { const b = st[x.id]; if (b) { x.masuk = b.masuk || x.masuk; x.pulang = b.pulang || x.pulang; } });
      if (r.siswa.filter(x => x.ada).length === K.siswa.length) return;
      return muatData(false);
    }
    K.siswa = r.siswa.filter(x => x.wajah && x.wajah.length === 128);
    const j = $('#kj'); if (j) j.textContent = (K.sesi ? 'Absen ' + K.sesi : 'Absen ditutup') + ' · ' + (kelas || 'semua kelas');
  };
  const muatLok = async () => { try { const p = await lokasiHP(); K.lok = { lat: p.lat, lng: p.lng, acc: p.acc }; } catch (e) { toast(e.message, true); } };
  try {
    await muatData();
    if (K.radius) await muatLok();
    await muatFace();
    await bukaKamera($('#kvid'));
  } catch (e) { hasil('no', 'Belum bisa mulai', esc(e.message)); return; }
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen'); } catch (e) { }
  const segar = () => { S.timer.push(setTimeout(async () => { try { if (!K.target) { await muatData(true); daftarNama(); if (!K.kirim) siap(); } if (K.radius) await muatLok(); } catch (e) { } segar(); }, 60000)); };
  segar();
  const jam = () => { const d = new Date(), j = $('#kjam'); if (!j) return; j.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()); S.timer.push(setTimeout(jam, 15000)); };
  jam();
  $('#kq').oninput = daftarNama;
  if (K.otomatis) { $('#kq').style.display = 'none'; $('#knm').style.display = 'none'; }
  daftarNama(); siap();
  const opt = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
  const v = $('#kvid');
  const catat = (x, teks) => {
    K.n++; const l = $('#klog'); if (!l) return;
    l.insertAdjacentHTML('afterbegin', `<div><span>${esc(x.nama)} <small class="muted">${esc(x.kelas)}</small></span><b>${esc(teks)}</b></div>`);
    while (l.children.length > 8) l.lastChild.remove();
    $('#kn').textContent = K.n + ' siswa';
  };
  const selesai = (cls, judul, ket) => {
    K.target = null; K.kirim = false; hasil(cls, judul, ket); daftarNama();
    if ($('#kq')) $('#kq').value = '';
    S.timer.push(setTimeout(() => { if (!K.target && !K.kirim) { siap(); daftarNama(); } }, 3500));
  };
  /** Verifikasi 1 lawan 1: wajah harus cocok dengan wajah terdaftar atas nama x, dan kepala harus menoleh (bukan foto). */
  async function pilih(x) {
    if (!x || K.kirim || K.target) return;
    if (!K.sesi) return siap();
    if (sudah(x)) return selesai('sdh', esc(x.nama), 'Sudah absen ' + esc(K.sesi) + ' pukul ' + esc(x[K.sesi]));
    K.target = x; K.kirim = true;
    hasil('', esc(x.nama), 'Lihat kamera, lalu tolehkan kepala pelan ke kiri dan kanan');
    const batas = Date.now() + 9000;
    let cocok = 0, arahMin = 9, arahMax = -9, terbaik = 9, wajahAda = 0, desk = null;
    while (Date.now() < batas && document.body.contains(v)) {
      const f = await faceapi.detectSingleFace(v, opt).withFaceLandmarks().withFaceDescriptor();
      if (f) {
        wajahAda++;
        const d = Array.from(f.descriptor), j = jarakDesk(d, x.wajah), a = arahWajah(f);
        terbaik = Math.min(terbaik, j);
        if (j <= KIOS_COCOK) { cocok++; if (Math.abs(a) < 0.12) desk = d; }
        // gerakan kepala dihitung hanya dari wajah yang memang cocok, supaya tidak bisa dibantu orang lain
        if (j <= KIOS_COCOK + 0.08) { arahMin = Math.min(arahMin, a); arahMax = Math.max(arahMax, a); }
        if (cocok >= 2 && desk && arahMax - arahMin >= KIOS_TOLEH) break;
        if (cocok >= 2 && arahMax - arahMin < KIOS_TOLEH) hasil('', esc(x.nama), 'Wajah cocok. Sekarang tolehkan kepala pelan ke kiri dan kanan.');
      }
      await new Promise(t => setTimeout(t, 150));
    }
    if (!document.body.contains(v)) return;
    if (!wajahAda) return selesai('no', 'Wajah tidak terlihat', 'Mendekat ke kamera dan jangan membelakangi cahaya.');
    if (cocok < 2 || !desk) return selesai('no', 'Bukan wajah ' + esc(x.nama), 'Kemiripan tertinggi ' + mirip(terbaik) + ', perlu ' + mirip(KIOS_COCOK) + '. Pastikan menekan nama sendiri. Bila memang benar, minta Kapro atau operator mendaftarkan ulang wajahnya.');
    if (arahMax - arahMin < KIOS_TOLEH) return selesai('no', 'Kepala belum menoleh', 'Tekan namamu lagi, lalu tolehkan kepala pelan ke kiri dan kanan. Foto tidak bisa dipakai untuk absen.');
    hasil('', esc(x.nama), 'Mencatat absen...');
    try {
      const r = await api('kiosAbsen', Object.assign({ nisn: x.id, wajah: desk }, K.lok || {}));
      const w = r.waktu || '';
      x[r.sesi || K.sesi] = w || 'tadi';
      if (r.sudah) return selesai('sdh', esc(x.nama), 'Sudah absen ' + esc(r.sesi) + ' sebelumnya');
      catat(x, w); try { navigator.vibrate && navigator.vibrate(120); } catch (e) { }
      selesai('ok', '✓ ' + esc(x.nama), esc(x.kelas) + ' · absen ' + esc(r.sesi) + ' pukul ' + esc(w) + ' WIT');
    } catch (e) { selesai('no', 'Belum tercatat', esc(e.message)); }
  }
  /** Mode otomatis: cukup tunjukkan wajah. Wajib dikenali 3 kali berturut dan kepala menoleh (bukan foto). */
  const kirimKios = async (x, desk) => {
    hasil('', esc(x.nama), 'Mencatat absen...');
    try {
      const r = await api('kiosAbsen', Object.assign({ nisn: x.id, wajah: desk }, K.lok || {}));
      const w = r.waktu || '';
      x[r.sesi || K.sesi] = w || 'tadi';
      if (r.sudah) return hasil('sdh', esc(x.nama), 'Sudah absen ' + esc(r.sesi) + ' sebelumnya');
      catat(x, w); try { navigator.vibrate && navigator.vibrate(120); } catch (e) { }
      hasil('ok', '✓ ' + esc(x.nama), esc(x.kelas) + ' · absen ' + esc(r.sesi) + ' pukul ' + esc(w) + ' WIT');
    } catch (e) { hasil('no', 'Belum tercatat', esc(e.message)); }
  };
  let T = null, asing = 0, kosongN = 0, jeda = 0;
  const putar = async () => {
    if (!document.body.contains(v) || !S.kamera) return;
    try {
      if (K.sesi && K.siswa.length && Date.now() > jeda) {
        const f = await faceapi.detectSingleFace(v, opt).withFaceLandmarks().withFaceDescriptor();
        if (!f) { if (++kosongN > 6) { T = null; asing = 0; if (/ok|sdh|no/.test(($('#khasil') || {}).className || '')) siap(); } }
        else {
          kosongN = 0;
          const d = Array.from(f.descriptor), c = cocokWajah(d, K.siswa), a = arahWajah(f);
          if (c && c.yakin) {
            asing = 0;
            const x = c.siswa;
            if (!T || T.id !== x.id) T = { id: x.id, n: 0, min: 9, max: -9, desk: null };
            T.n++; T.min = Math.min(T.min, a); T.max = Math.max(T.max, a); if (Math.abs(a) < 0.12) T.desk = d;
            // "Sudah absen" juga baru ditampilkan setelah dikenali 3 kali, supaya tidak menampilkan nama orang lain
            if (x[K.sesi] && T.n >= 3) { hasil('sdh', esc(x.nama), 'Sudah absen ' + esc(K.sesi) + ' pukul ' + esc(x[K.sesi])); T = null; jeda = Date.now() + 2500; }
            else if (x[K.sesi]) { }
            else if (T.n >= 3 && T.desk && T.max - T.min >= KIOS_TOLEH) { const dk = T.desk; T = null; await kirimKios(x, dk); jeda = Date.now() + 2500; }
            else if (T.n >= 3) hasil('', esc(x.nama), 'Tolehkan kepala pelan ke kiri dan kanan untuk memastikan wajah asli');
          } else {
            T = null;
            // wajah berganti atau tidak dikenali: hasil orang sebelumnya langsung dihapus
            if (/ok|sdh/.test(($('#khasil') || {}).className || '')) siap();
            if (++asing >= 6) {
              asing = 0; jeda = Date.now() + 1800;
              const t = f.detection && f.detection.box ? terangWajah(v, f.detection.box) : null;
              const gelap = t && (t.wajah < 70 || t.semua - t.wajah > 45);
              if (gelap) hasil('no', 'Wajah terlalu gelap', 'Jangan membelakangi jendela atau atap terang. Hadapkan wajah ke arah cahaya, atau pindahkan HP.');
              else hasil('no', 'Wajah belum dikenali', 'Lihat lurus ke kamera dari jarak sekitar 40 cm. Bila belum terdaftar, daftarkan dulu.' + (c ? ' Kemiripan tertinggi ' + mirip(c.jarak) + ', perlu ' + mirip(KIOS_COCOK) + '.' : ''));
            }
          }
        }
      } else if (Date.now() > jeda && /ok|sdh|no/.test(($('#khasil') || {}).className || '')) siap();
    } catch (e) { }
    S.timer.push(setTimeout(putar, 200));
  };
  if (K.otomatis) putar();
}

function absenPin(app) {
  const ab = bingkaiAbsen(app, 3, `<form class="card" id="fp"><h2>Absen dengan PIN</h2><label class="f">PIN<input class="inp" name="pin" type="password" inputmode="numeric" maxlength="6" required autocomplete="current-password"></label><button class="btn" style="width:100%">Kirim absen</button></form>`);
  $('#fp', ab).onsubmit = e => { e.preventDefault(); kirimAbsen(app, { metode: 'pin', pin: fe(e.target, 'pin').value }); };
}

// ===================================================================
// MULAI
// ===================================================================
document.addEventListener('DOMContentLoaded', rute);
