const fs = require('fs');
const path = require('path');
const { PDFDocument } = require('pdf-lib');

async function run() {
  const softPdf = '04 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু.pdf';
  const hardSrc = 'source_notes/bgs_notes/ch04_bangladesher_jolobayu_o_bhuprokiti.pdf';

  const softBytes = fs.readFileSync(softPdf);
  const softDoc = await PDFDocument.load(softBytes);
  const softPages = softDoc.getPageCount();
  const softMb = (softBytes.length / (1024 * 1024)).toFixed(1) + ' MB';

  const hardBytes = fs.readFileSync(hardSrc);
  const hardDoc = await PDFDocument.load(hardBytes);
  const hardPages = hardDoc.getPageCount();
  const hardMb = (hardBytes.length / (1024 * 1024)).toFixed(1) + ' MB';

  console.log(`Soft: ${softPages} p, ${softMb} | Hard: ${hardPages} p, ${hardMb}`);

  // Copy soft variants
  const softNames = [
    '04 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু.pdf',
    '04 বাংলাদেশ ও বিশ্ব পরিচয় - বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু.pdf',
    '04 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু.pdf',
    'bgs_ch04_bangladesher_bhuprokiti_o_jolobayu.pdf'
  ];

  softNames.forEach(name => {
    fs.copyFileSync(softPdf, name);
    ['public/notes', 'dist/notes'].forEach(dir => {
      fs.copyFileSync(softPdf, path.join(dir, name));
    });
  });

  // Copy hard variants
  const hardNames = [
    '04 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু - হার্ড কপি.pdf',
    'bgs_ch04_hard_copy.pdf'
  ];

  hardNames.forEach(name => {
    fs.copyFileSync(hardSrc, name);
    ['public/notes', 'dist/notes'].forEach(dir => {
      fs.copyFileSync(hardSrc, path.join(dir, name));
    });
  });

  console.log('All files copied and synced to public/notes and dist/notes!');

  // Now update src/data/initialData.ts
  let dataContent = fs.readFileSync('src/data/initialData.ts', 'utf8');

  const bgs4Entries = `  {
    noteId: 'note-bgs-ch04-hardcopy',
    subjectId: 'bgs',
    chapterId: 'bgs-chap-04',
    title: '৪র্থ অধ্যায়: বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু — মূল হার্ড কপি (হাতে লেখা)',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ৪র্থ অধ্যায় (বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু) মূল স্ক্যানকৃত সম্পূর্ণ ১৮ পৃষ্ঠার হাতে লেখা হার্ড কপি নোট।',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '/notes/bgs_ch04_hard_copy.pdf',
    fileType: 'pdf',
    fileSize: '${hardMb}',
    pageCount: ${hardPages},
    downloadCount: 0,
    status: 'approved',
    createdAt: '2026-11-26T04:10:00.000Z'
  },
  {
    noteId: 'note-bgs-ch04-handmaking',
    subjectId: 'bgs',
    chapterId: 'bgs-chap-04',
    title: '৪র্থ অধ্যায়: বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু — সফট কপি',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ৪র্থ অধ্যায় (বাংলাদেশের ভূপ্রকৃতি ও জলবায়ু) রঙিন মানচিত্র ও নির্ভুল টাইপড সম্পূর্ণ সফট কপি নোট।',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '/notes/bgs_ch04_bangladesher_bhuprokiti_o_jolobayu.pdf',
    fileType: 'pdf',
    fileSize: '${softMb}',
    pageCount: ${softPages},
    downloadCount: 0,
    status: 'approved',
    createdAt: '2026-11-26T04:10:00.000Z'
  }`;

  // Insert right after note-bgs-ch03-handmaking block
  const targetPattern = /noteId:\s*['"]note-bgs-ch03-handmaking['"],[\s\S]*?createdAt:\s*['"]2026-11-26T04:10:00.000Z['"]\s*}/;
  if (!targetPattern.test(dataContent)) {
    console.error('Target pattern for bgs ch03 not found in initialData.ts');
    process.exit(1);
  }

  dataContent = dataContent.replace(targetPattern, (match) => {
    return `${match},\n${bgs4Entries}`;
  });

  fs.writeFileSync('src/data/initialData.ts', dataContent, 'utf8');
  console.log('src/data/initialData.ts updated with Chapter 4 entries!');
}

run().catch(console.error);
