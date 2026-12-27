const fs = require('fs');
const zlib = require('zlib');

const logPath = process.argv[2];
const outPath = process.argv[3];
const raw = zlib.zstdDecompressSync(fs.readFileSync(logPath)).toString('utf8');
const events = raw.split('\n').filter(Boolean).map((l) => JSON.parse(l));

const userMessages = [];
const finals = [];
let curTurn = null;

for (const e of events) {
  if (e.type === 'turn/start') {
    const t = e.data.turn ?? e.data.turnId ?? e.turn;
    curTurn = typeof t === 'number' ? t : (curTurn === null ? 1 : curTurn + 1);
  }
  if (e.type === 'user/message') {
    const d = e.data;
    const src = d.source && d.source.kind;
    const texts = (d.content || []).filter((c) => c.type === 'text').map((c) => c.text);
    if (src === 'user') {
      userMessages.push({ time: e.time, text: texts.join('\n'), seq: e.seq });
    }
  }
  if (e.type === 'assistant/message') {
    const content = (e.data.message && e.data.message.content) || [];
    const texts = content.filter((c) => c.type === 'text' && c.text && c.text.trim()).map((c) => c.text);
    if (texts.length) {
      finals.push({ turn: e.data.turn, step: e.data.step, time: e.time, text: texts.join('\n\n') });
    }
  }
}

fs.writeFileSync(outPath, JSON.stringify({ userMessages, finals }, null, 1), 'utf8');
console.log('users', userMessages.length, 'assistant text entries', finals.length);
for (const u of userMessages) console.log('USER', new Date(u.time).toISOString(), JSON.stringify(u.text.slice(0, 60)));
for (const f of finals) console.log('ASSISTANT', f.turn, f.step, new Date(f.time).toISOString(), f.text.length);
