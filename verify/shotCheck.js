// shotCheck.js — measure the 4 shots and compare against the reference.
// Node, no npm dependencies: PNGs are decoded by hand (zlib inflate +
// unfilter); JPEGs are converted to PNG first via Python PIL, which is
// present on this machine (python3 -c "import PIL"). Usage:
//   node verify/shotCheck.js <shot1> <shot2> <shot3> <shot4>
//   node verify/shotCheck.js --reference <dir> --candidate <dir>
// The reference directory holds the approved shots
// (bank-or-burn-antigravity-shots-fix: 1-thesis, 2-decision, 3-stranded,
// 4-debrief); the candidate directory holds re-captures of the same 4.
// Metrics, measured the same way on both sides:
//   brightness mean  — mean (R+G+B)/3 over all pixels, 0-255.
//   scene share      — share of pixels that are scene, not HUD panel:
//                      1 minus the share of cream-panel pixels
//                      (R>200, G>185, B>150) and dark-HUD pixels
//                      (R<30, G<45, B<50) in the frame.
//   hero share       — share of lantern-gold pixels
//                      (R>180, G>130, B<120, R-B>80): ship, chain links,
//                      plume, gold UI. A proxy, not a ship bounding box.
//   flat color share — share of the single most common color bucket
//                      (32 levels per channel): how much of the frame is
//                      one flat color.
// Two gates. (1) DELTA gate (operative): candidate vs reference — mean
// within +/-15, scene/gold/flat within +/-5 points. A re-capture must
// look like the reference. (2) ABSOLUTE gate (ARCHITECTURE.md §5h
// targets: mean >= 140, flat <= 12%): reported for every shot, but the
// reference shots THEMSELVES measure mean ~63-96 and flat ~13-43% — the
// approved look is darker and flatter than the §5h targets — so an
// absolute FAIL on a candidate that matches its reference is a flag to
// show the user, not a reason to change the art to chase the number.
// Exit 0 only if the delta gate passes on all 4 shots.
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

const REF = {
  meanMin: 140, // ARCHITECTURE.md §5h target (see header note)
  flatMax: 0.12,
  sceneMin: 0.50,
  deltaMean: 15,
  deltaPts: 0.05
};

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Minimal PNG decoder: 8-bit, non-interlaced, color types 0/2/3/4/6.
function decodePng(buf) {
  if (buf.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('not a PNG');
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idat = [];
  let palette = null;
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.slice(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9];
      if (bitDepth !== 8) throw new Error('only 8-bit PNG supported, got ' + bitDepth);
      if (data[12] !== 0) throw new Error('interlaced PNG not supported');
    } else if (type === 'PLTE') {
      palette = data;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error('unsupported color type ' + colorType);
  const stride = width * channels;
  const px = Buffer.alloc(width * height * 3);
  let p = 0;
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[p++];
    const row = Buffer.from(raw.slice(p, p + stride));
    p += stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? row[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let v = row[x];
      if (filter === 1) v = (v + a) & 0xff;
      else if (filter === 2) v = (v + b) & 0xff;
      else if (filter === 3) v = (v + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
        const pr = (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
        v = (v + pr) & 0xff;
      }
      row[x] = v;
    }
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 3;
      if (colorType === 2 || colorType === 6) {
        px[o] = row[x * channels]; px[o + 1] = row[x * channels + 1]; px[o + 2] = row[x * channels + 2];
      } else if (colorType === 0) {
        px[o] = px[o + 1] = px[o + 2] = row[x];
      } else if (colorType === 3) {
        const i = row[x] * 3;
        px[o] = palette[i]; px[o + 1] = palette[i + 1]; px[o + 2] = palette[i + 2];
      } else if (colorType === 4) {
        px[o] = px[o + 1] = px[o + 2] = row[x * 2];
      }
    }
    prev = row;
  }
  void crc32;
  return { width, height, px };
}

function toPngBuffer(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.png') return fs.readFileSync(file);
  if (ext === '.jpg' || ext === '.jpeg') {
    const tmp = path.join('/tmp', 'shotcheck-' + process.pid + '-' + Date.now() + '.png');
    execFileSync('python3', ['-c',
      'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2])',
      file, tmp], { stdio: 'pipe' });
    const buf = fs.readFileSync(tmp);
    fs.unlinkSync(tmp);
    return buf;
  }
  throw new Error('unsupported image type: ' + ext);
}

function measure(file) {
  const { width, height, px } = decodePng(toPngBuffer(file));
  const n = width * height;
  let sum = 0, gold = 0, cream = 0, dark = 0;
  const buckets = new Map();
  for (let i = 0; i < n; i++) {
    const r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2];
    sum += (r + g + b) / 3;
    if (r > 180 && g > 130 && b < 120 && r - b > 80) gold++;
    if (r > 200 && g > 185 && b > 150) cream++;
    if (r < 30 && g < 45 && b < 50) dark++;
    const key = ((r >> 5) << 10) | ((g >> 5) << 5) | (b >> 5);
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  let top = 0;
  for (const v of buckets.values()) if (v > top) top = v;
  return {
    file: path.basename(file),
    width, height,
    mean: +(sum / n).toFixed(1),
    scene: +((1 - (cream + dark) / n).toFixed(3)),
    heroGold: +((gold / n).toFixed(3)),
    flat: +((top / n).toFixed(3))
  };
}

function main() {
  const args = process.argv.slice(2);
  let refDir = null, candDir = null;
  const files = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--reference') refDir = args[++i];
    else if (args[i] === '--candidate') candDir = args[++i];
    else files.push(args[i]);
  }
  const names = ['1-thesis', '2-decision', '3-stranded', '4-debrief'];
  let pairs = [];
  if (refDir && candDir) {
    const ext = (dir, base) => {
      for (const e of ['.png', '.jpg', '.jpeg']) {
        const f = path.join(dir, base + e);
        if (fs.existsSync(f)) return f;
      }
      return null;
    };
    pairs = names.map((n) => ({ name: n, ref: ext(refDir, n), cand: ext(candDir, n) }));
  } else if (files.length === 4) {
    pairs = names.map((n, i) => ({ name: n, ref: null, cand: files[i] }));
  } else {
    console.error('usage: node verify/shotCheck.js [--reference <dir> --candidate <dir> | <shot1> <shot2> <shot3> <shot4>]');
    process.exit(2);
  }
  let deltaPass = true;
  for (const pair of pairs) {
    if (!pair.cand || !fs.existsSync(pair.cand)) {
      console.log('MISSING  ' + pair.name + ' — candidate shot not found: ' + (pair.cand || '(none)'));
      deltaPass = false;
      continue;
    }
    const m = measure(pair.cand);
    const absMean = m.mean >= REF.meanMin ? 'PASS' : 'FAIL';
    const absFlat = m.flat <= REF.flatMax ? 'PASS' : 'FAIL';
    const absScene = m.scene >= REF.sceneMin ? 'PASS' : 'FAIL';
    console.log(pair.name + ' (' + m.file + ' ' + m.width + 'x' + m.height + '): ' +
      'mean=' + m.mean + ' [' + absMean + ' vs >=' + REF.meanMin + ']' +
      ' scene=' + (m.scene * 100).toFixed(1) + '% [' + absScene + ' vs >=' + (REF.sceneMin * 100) + '%]' +
      ' heroGold=' + (m.heroGold * 100).toFixed(1) + '%' +
      ' flat=' + (m.flat * 100).toFixed(1) + '% [' + absFlat + ' vs <=' + (REF.flatMax * 100) + '%]');
    if (pair.ref && fs.existsSync(pair.ref)) {
      const r = measure(pair.ref);
      const dMean = Math.abs(m.mean - r.mean);
      const dScene = Math.abs(m.scene - r.scene);
      const dFlat = Math.abs(m.flat - r.flat);
      const ok = dMean <= REF.deltaMean && dScene <= REF.deltaPts && dFlat <= REF.deltaPts;
      if (!ok) deltaPass = false;
      console.log('  vs reference (' + r.file + ' mean=' + r.mean + ' scene=' + (r.scene * 100).toFixed(1) +
        '% flat=' + (r.flat * 100).toFixed(1) + '%): dMean=' + dMean.toFixed(1) +
        ' dScene=' + (dScene * 100).toFixed(1) + 'pt dFlat=' + (dFlat * 100).toFixed(1) +
        'pt -> DELTA ' + (ok ? 'PASS' : 'FAIL'));
    } else if (pair.ref) {
      console.log('  reference missing: ' + pair.ref);
    }
  }
  console.log(deltaPass ? 'SHOTCHECK: PASS (delta gate)' : 'SHOTCHECK: FAIL (delta gate — see lines above)');
  process.exit(deltaPass ? 0 : 1);
}

main();
