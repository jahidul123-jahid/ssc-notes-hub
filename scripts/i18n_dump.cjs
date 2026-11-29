// Dev helper: list lines containing Bangla text (for translating the UI).
// Usage: node scripts/i18n_dump.cjs file1 file2 ...
const fs = require('fs');
for (const f of process.argv.slice(2)) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  console.log('=== ' + f);
  lines.forEach((l, i) => {
    if (/[ঀ-৿]/.test(l) && !/^\s*\/\//.test(l)) console.log(i + 1 + ': ' + l.trim().slice(0, 300));
  });
}
