const fs = require('fs');

let content = fs.readFileSync('src/data/initialData.ts', 'utf8');

const chemEntries = fs.readFileSync('scripts/chem_entries.txt', 'utf8');
const bgsEntries = fs.readFileSync('scripts/bgs_entries.txt', 'utf8');

// Replace the chemistry section (from note-phy-ch01-handmaking or note-chm-ch01 until chapter 12)
const chemStartPattern = /{\s*noteId:\s*['"]note-(?:phy-ch01-handmaking|chm-ch01-softcopy)['"],[\s\S]*?noteId:\s*['"]note-chm-ch12-softcopy['"],[\s\S]*?createdAt:\s*['"]2026-11-26T04:10:00.000Z['"]\s*}/;

if (!chemStartPattern.test(content)) {
  console.error('Could not find chemistry pattern in initialData.ts');
  process.exit(1);
}

content = content.replace(chemStartPattern, chemEntries);

// Replace BGS section
const bgsStartPattern = /\/\/ ================= 3\. BGS NOTES[\s\S]*?noteId:\s*['"]note-bgs-ch03-handmaking['"],[\s\S]*?createdAt:\s*['"]2026-11-26T08:50:00.000Z['"]\s*}/;

if (!bgsStartPattern.test(content)) {
  console.error('Could not find BGS pattern in initialData.ts');
  process.exit(1);
}

const newBgsSection = `// ================= 3. BGS NOTES (বাংলাদেশ ও বিশ্বপরিচয় নোটসমূহ) =================
${bgsEntries}`;

content = content.replace(bgsStartPattern, newBgsSection);

fs.writeFileSync('src/data/initialData.ts', content, 'utf8');
console.log('Successfully updated src/data/initialData.ts!');
