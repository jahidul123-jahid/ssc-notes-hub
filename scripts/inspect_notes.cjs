const fs = require('fs');
const content = fs.readFileSync('src/data/initialData.ts', 'utf8');

// Find INITIAL_CHAPTERS
const match = content.match(/export const INITIAL_CHAPTERS: Record<string, Chapter\[\]> = ({[\s\S]*?^};)/m);
if (match) {
  const text = match[1];
  const keys = [...text.matchAll(/'([a-zA-Z0-9_-]+)':\s*\[/g)].map(m => m[1]);
  console.log('Chapter keys in INITIAL_CHAPTERS:', keys);
}

// Let's print physics chapters
const phyMatch = content.match(/'physics':\s*\[([\s\S]*?)\]\s*,/);
if (phyMatch) {
  console.log('\n--- PHYSICS CHAPTERS ---');
  const chaps = [...phyMatch[1].matchAll(/chapterId:\s*'([^']+)'[\s\S]*?chapterName:\s*'([^']+)'/g)];
  chaps.forEach(c => console.log(`${c[1]} -> ${c[2]}`));
}
