// Dev helper: replace whole lines by line number from a JSON map.
// Usage: node scripts/i18n_apply.cjs edits.json
// edits.json: { "path/to/file.tsx": { "12": "new full line", ... }, ... }
// Each target line must still contain Bangla text, to avoid editing the wrong line.
const fs = require('fs');
const edits = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let total = 0;
for (const [file, map] of Object.entries(edits)) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  for (const [no, text] of Object.entries(map)) {
    const i = Number(no) - 1;
    if (!/[ঀ-৿]/.test(lines[i] || '')) throw new Error(`${file}:${no} has no Bangla text (line moved?)`);
    const indent = lines[i].match(/^\s*/)[0];
    lines[i] = text === null ? null : indent + text.trimStart();
    total++;
  }
  fs.writeFileSync(file, lines.filter(l => l !== null).join('\n'));
}
console.log('updated lines:', total);
