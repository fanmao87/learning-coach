// Minimal LevelDB SSTable reader + Snappy decoder for Chromium Local Storage inspection.
const fs = require('fs');
const [,, ldbPath, needle] = process.argv;
const b = fs.readFileSync(ldbPath);

function varint(buf, state) {
  let r = 0, s = 0, c;
  do { c = buf[state.p++]; r += (c & 0x7f) * Math.pow(2, s); s += 7; } while (c & 0x80);
  return r;
}

function snappyDecompress(src) {
  const st = { p: 0 };
  const outLen = varint(src, st);
  const out = Buffer.alloc(outLen);
  let o = 0, i = st.p;
  while (i < src.length) {
    const tag = src[i++];
    const type = tag & 3;
    if (type === 0) {
      let len = tag >>> 2;
      if (len < 60) len += 1;
      else {
        const extra = len - 59;
        len = 0;
        for (let k = 0; k < extra; k++) len += src[i + k] * Math.pow(2, 8 * k);
        i += extra;
        len += 1;
      }
      if (i + len > src.length || o + len > outLen) throw new Error('bad literal');
      src.copy(out, o, i, i + len); i += len; o += len;
      continue;
    }
    let len, off;
    if (type === 1) {
      len = 4 + ((tag >>> 2) & 7);
      off = ((tag >>> 5) << 8) | src[i++];
    } else if (type === 2) {
      len = 1 + (tag >>> 2);
      off = src[i] | (src[i + 1] << 8);
      i += 2;
    } else {
      len = 1 + (tag >>> 2);
      off = src.readUInt32LE(i);
      i += 4;
    }
    if (off === 0 || off > o || o + len > outLen) throw new Error('bad copy off=' + off + ' o=' + o + ' len=' + len + ' outLen=' + outLen);
    for (let k = 0; k < len; k++) out[o + k] = out[o - off + k];
    o += len;
  }
  if (o !== outLen) throw new Error('length mismatch ' + o + ' vs ' + outLen);
  return out;
}

function readBlock(offset, size) {
  const type = b[offset + size];
  const raw = b.subarray(offset, offset + size);
  if (type === 0) return Buffer.from(raw);
  if (type === 1) return snappyDecompress(raw);
  throw new Error('unknown block compression ' + type);
}

function parseBlock(data) {
  const restarts = data.readUInt32LE(data.length - 4);
  const end = data.length - 4 - restarts * 4;
  const st = { p: 0 };
  let prev = Buffer.alloc(0);
  const entries = [];
  while (st.p < end) {
    const shared = varint(data, st);
    const nonShared = varint(data, st);
    const valueLen = varint(data, st);
    const key = Buffer.concat([prev.subarray(0, shared), data.subarray(st.p, st.p + nonShared)]);
    st.p += nonShared;
    const value = data.subarray(st.p, st.p + valueLen);
    st.p += valueLen;
    entries.push({ key, value });
    prev = key;
  }
  return entries;
}

const footerStart = b.length - 48;
const fst = { p: footerStart };
const metaOff = varint(b, fst), metaSize = varint(b, fst);
const idxOff = varint(b, fst), idxSize = varint(b, fst);
console.error('index block', idxOff, idxSize, 'meta', metaOff, metaSize);
const indexEntries = parseBlock(readBlock(idxOff, idxSize));
console.error('index entries', indexEntries.length);
let found = 0;
for (const ie of indexEntries) {
  const hs = { p: 0 };
  const off = varint(ie.value, hs), size = varint(ie.value, hs);
  let blockEntries;
  try { blockEntries = parseBlock(readBlock(off, size)); }
  catch (e) { console.error('skip block at', off, 'size', size, e.message); continue; }
  for (const ent of blockEntries) {
    const keyStr = ent.key.toString('utf8');
    if (keyStr.indexOf(needle) !== -1) {
      found++;
      console.error('FOUND key=' + keyStr + ' valueLen=' + ent.value.length);
      let val = ent.value;
      console.error('value first bytes: ' + val.subarray(0, 24).toString('hex'));
      // Chromium EncodeString: 0x00 prefix = UTF-16BE, otherwise UTF-8/Latin-1.
      let text;
      const vv = Buffer.from(val);
      if (vv[0] === 0x00) { text = vv.subarray(1).toString('utf16le'); }
      else { text = vv.toString('utf8'); }
      console.error('text starts: ' + JSON.stringify(text.slice(0, 80)));
      const obj = JSON.parse(text);
      console.error('threads=' + obj.threads.length + ' updatedAt=' + new Date(obj.updatedAt || obj.threads[0].updatedAt).toISOString());
      if (process.argv[4]) { fs.writeFileSync(process.argv[4], text, 'utf8'); console.error('wrote ' + process.argv[4]); }
      process.stdout.write(JSON.stringify(obj));
    }
  }
}
console.error('found=' + found);
if (!found) process.exit(1);
