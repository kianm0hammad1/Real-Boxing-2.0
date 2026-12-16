#!/usr/bin/env node
/* ==========================================================================
   REAL BOXING — asset sync
   Run this every time photos or videos are added, replaced or removed:

       node tools/sync-assets.js

   It
     1. matches the files in /images and /videos to the slots in js/config.js
        (capital letters and .jpg/.jpeg/.png/.webp/.avif, .mp4/.webm are all fine)
     2. writes js/assets-live.js — the list of files the live site may request,
        so the browser never asks for a photo that is not there (clean console)
     3. prints what is still missing and flags problems: wrong format,
        very large files, low resolution, wrong shape

   Options:  --dry   print the report only, write nothing
             --all   also list every missing optional slot
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const ALL = args.includes('--all');

/* ---- read the slot registry from js/config.js ---- */
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'js/config.js'), 'utf8'), sandbox);
const assets = sandbox.window.RB_CONFIG.assets;
const keys = Object.keys(assets);

/* ---- settings ---- */
const IMG = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
const VID = ['.mp4', '.webm'];
const SITE_FILES = ['logo.png', 'logo-192.png', 'logo-96.png', 'favicon-64.png', 'apple-touch-icon.png', 'og-default.jpg'];
const IMG_WARN = 600 * 1024, IMG_BIG = 2 * 1024 * 1024;
const VID_WARN = 12 * 1024 * 1024;

const stem = (f) => path.parse(f).name.toLowerCase();
const ext = (f) => path.extname(f).toLowerCase();
const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB');

function list(dir) {
  try { return fs.readdirSync(path.join(root, dir)).filter((f) => !f.startsWith('.') && !/^readme/i.test(f) && fs.statSync(path.join(root, dir, f)).isFile()); }
  catch (e) { return []; }
}
const found = { images: list('images').filter((f) => !SITE_FILES.includes(f.toLowerCase())), videos: list('videos') };

/* ---- read image width and height without any dependency ---- */
function imageSize(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2, orient = 1, size = null;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const m = buf[i + 1];
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7) || m === 0xff) { i += (m === 0xff ? 1 : 2); continue; }
      const len = buf.readUInt16BE(i + 2);
      if (m === 0xe1 && buf.toString('ascii', i + 4, i + 8) === 'Exif') {          // phone photos: rotation lives in EXIF
        const t = i + 10, le = buf.toString('ascii', t, t + 2) === 'II';
        const u16 = (o) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
        const u32 = (o) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
        const ifd = t + u32(t + 4), n = u16(ifd);
        for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; if (e + 10 < buf.length && u16(e) === 0x0112) orient = u16(e + 8); }
      }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { size = { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) }; break; }
      i += 2 + len;
    }
    if (size && orient >= 5 && orient <= 8) size = { w: size.h, h: size.w };
    return size;
  }
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const t = buf.toString('ascii', 12, 16);
    if (t === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
    if (t === 'VP8L') { const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
    if (t === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  }
  return null;
}

/* ---- "did you mean" for misspelt file names ---- */
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/* ---- match files to slots ---- */
const live = {};
const used = new Set();
const missing = { essential: [], optional: [] };
const warnings = [];
let filled = 0, filledEssential = 0;

keys.forEach((key) => {
  const a = assets[key];
  const folder = a.kind === 'video' ? 'videos' : 'images';
  const okExt = a.kind === 'video' ? VID : IMG;
  const pool = found[folder];
  const want = stem(a.file);
  const pref = [ext(a.file)].concat(okExt);
  const hits = pool.filter((f) => stem(f) === want && okExt.includes(ext(f)))
    .sort((x, y) => (x === a.file ? -1 : y === a.file ? 1 : pref.indexOf(ext(x)) - pref.indexOf(ext(y))));
  const wrong = pool.filter((f) => stem(f) === want && !okExt.includes(ext(f)));
  wrong.forEach((f) => { used.add(folder + '/' + f); warnings.push(folder + '/' + f + ' — ' + ext(f) + ' does not play in browsers. Export it as ' + (a.kind === 'video' ? '.mp4 (H.264)' : '.jpg') + ' with the name ' + a.file + '.'); });

  if (!hits.length) { (a.essential ? missing.essential : missing.optional).push({ key, a, folder }); return; }

  const file = hits[0];
  const full = path.join(root, folder, file);
  const buf = fs.readFileSync(full);
  hits.forEach((f) => used.add(folder + '/' + f));
  if (hits.length > 1) warnings.push(folder + '/' + hits.slice(1).join(', ') + ' — also matches ' + key + '; using ' + file + '. Delete the spare.');
  live[key] = file + '?v=' + crypto.createHash('md5').update(buf).digest('hex').slice(0, 8);
  filled++; if (a.essential) filledEssential++;

  const where = folder + '/' + file;
  if (a.kind === 'video') {
    if (buf.length > VID_WARN) warnings.push(where + ' is ' + kb(buf.length) + ' — compress it (aim for under ~8 MB) so the page loads quickly.');
    return;
  }
  if (buf.length > IMG_BIG) warnings.push(where + ' is ' + kb(buf.length) + ' — far too large. Export at JPG quality 80 and aim for under ~400 KB.');
  else if (buf.length > IMG_WARN) warnings.push(where + ' is ' + kb(buf.length) + ' — compress it (aim for under ~400 KB).');
  const sz = imageSize(buf);
  if (!sz) return;
  const need = String(a.minRes || '').match(/(\d{3,5})\s*[×x]\s*(\d{3,5})/);
  if (need && sz.w < Number(need[1]) * 0.85) warnings.push(where + ' is ' + sz.w + '×' + sz.h + 'px; ' + need[1] + '×' + need[2] + 'px is recommended, so it may look soft.');
  const r = String(a.ratio || '').split(':').map(Number);
  if (r.length === 2 && r[0] && r[1]) {
    const slot = r[0] / r[1], have = sz.w / sz.h;
    if (have / slot > 1.25 || have / slot < 0.8) warnings.push(where + ' is ' + sz.w + '×' + sz.h + ' (' + (have >= 1 ? 'landscape' : 'portrait') + ') but this slot is ' + a.ratio + '; it will be cropped heavily.');
  }
});

/* ---- files that match nothing ---- */
const slotStems = keys.map((k) => ({ k, folder: assets[k].kind === 'video' ? 'videos' : 'images', s: stem(assets[k].file), f: assets[k].file }));
Object.keys(found).forEach((folder) => found[folder].forEach((f) => {
  if (used.has(folder + '/' + f)) return;
  const other = folder === 'images' ? VID : IMG;
  if (other.includes(ext(f))) { warnings.push(folder + '/' + f + ' — this looks like a ' + (folder === 'images' ? 'video' : 'photo') + '; it belongs in /' + (folder === 'images' ? 'videos' : 'images') + '.'); return; }
  const best = slotStems.filter((s) => s.folder === folder).map((s) => ({ s, d: distance(stem(f), s.s) })).sort((x, y) => x.d - y.d)[0];
  const hint = best && best.d <= Math.max(3, Math.round(best.s.s.length * 0.25)) ? ' Did you mean ' + best.s.f + '?' : ' It is not used by any slot (see ASSETS-GUIDE.md for the exact names).';
  warnings.push(folder + '/' + f + ' — not recognised.' + hint);
}));

/* ---- write js/assets-live.js ---- */
const body = Object.keys(live).sort().map((k) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(live[k])).join(',\n');
const out = '/* Written by tools/sync-assets.js — do not edit by hand.\n   The photos and videos the live site may load. Run  node tools/sync-assets.js  after adding or replacing files. */\n' +
  'window.RB_LIVE = {' + (body ? '\n' + body + '\n' : '') + '};\n';
if (!DRY) fs.writeFileSync(path.join(root, 'js/assets-live.js'), out);

/* ---- report ---- */
const essTotal = keys.filter((k) => assets[k].essential).length;
console.log('\nREAL BOXING — asset sync' + (DRY ? ' (dry run, nothing written)' : ''));
console.log('  ' + filled + ' of ' + keys.length + ' slots filled   ·   essential ' + filledEssential + ' of ' + essTotal + '\n');
if (missing.essential.length) {
  console.log('Still needed (essential):');
  missing.essential.forEach((m) => console.log('  ' + m.folder + '/' + m.a.file + '   ' + m.a.section));
  console.log('');
}
if (missing.optional.length) {
  if (ALL) { console.log('Optional, not added yet:'); missing.optional.forEach((m) => console.log('  ' + m.folder + '/' + m.a.file + '   ' + m.a.section)); }
  else console.log(missing.optional.length + ' optional slots empty (run with --all to list them).');
  console.log('');
}
if (warnings.length) { console.log('Check these:'); warnings.forEach((w) => console.log('  ! ' + w)); console.log(''); }
if (!DRY) console.log('js/assets-live.js updated. Upload the whole site folder (images, videos and js included).\n');
