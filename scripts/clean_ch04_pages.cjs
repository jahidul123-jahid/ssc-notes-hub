const fs = require('fs');
const path = require('path');
const cleanDir = 'source_notes/bgs_notes/ch04_clean_pages';
if (!fs.existsSync(cleanDir)) fs.mkdirSync(cleanDir, { recursive: true });

let p = 1;
for (let i = 2; i <= 36; i += 2) {
  const src = `source_notes/bgs_notes/ch04_pages/page_${i}.jpg`;
  const dest = path.join(cleanDir, `page_${p}.jpg`);
  fs.copyFileSync(src, dest);
  console.log(`Page ${p} copied from page_${i}.jpg (${fs.statSync(dest).size} bytes)`);
  p++;
}
