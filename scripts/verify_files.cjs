const fs = require('fs');

const content = fs.readFileSync('src/data/initialData.ts', 'utf8');
const fileUrls = [...content.matchAll(/fileURL:\s*['"]\/notes\/([^'"]+)['"]/g)].map(m => m[1]);
console.log('Total local note URLs in initialData.ts:', fileUrls.length);

['public/notes', 'dist/notes'].forEach(dir => {
  console.log('Checking dir:', dir);
  let missing = 0;
  fileUrls.forEach(f => {
    const p = dir + '/' + f;
    if (!fs.existsSync(p)) {
      console.error('MISSING in', dir, ':', f);
      missing++;
    } else {
      const stats = fs.statSync(p);
      console.log(`  OK: ${f} (${stats.size} bytes)`);
    }
  });
  if (missing === 0) console.log('All files exist in', dir, '!\n');
});
