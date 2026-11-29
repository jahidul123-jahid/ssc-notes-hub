const fs = require('fs');
const path = require('path');
const { PDFDocument } = require('pdf-lib');

const bgsChapters = [
  {
    chapNum: '06',
    chapBanglaNum: '৬ষ্ঠ',
    chapName: 'রাষ্ট্র, নাগরিকতা ও আইন',
    softPdf: '06 বাংলাদেশ ও বিশ্বপরিচয় - রাষ্ট্র, নাগরিকতা ও আইন.pdf',
    hardSrc: 'source_notes/bgs_notes/ch06_rashtro_nagorikota_o_ain.pdf',
    asciiSlug: 'rashtro_nagorikota_o_ain'
  },
  {
    chapNum: '07',
    chapBanglaNum: '৭ম',
    chapName: 'বাংলাদেশ সরকারের বিভিন্ন অঙ্গ ও প্রশাসন ব্যবস্থা',
    softPdf: '07 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশ সরকারের বিভিন্ন অঙ্গ ও প্রশাসন ব্যবস্থা.pdf',
    hardSrc: 'source_notes/bgs_notes/ch07_shorkarer_onggo_o_proshashon.pdf',
    asciiSlug: 'shorkarer_onggo_o_proshashon'
  },
  {
    chapNum: '08',
    chapBanglaNum: '৮ম',
    chapName: 'বাংলাদেশের গণতন্ত্র ও নির্বাচন',
    softPdf: '08 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের গণতন্ত্র ও নির্বাচন.pdf',
    hardSrc: 'source_notes/bgs_notes/ch08_gonotontro_o_nirbachon.pdf',
    asciiSlug: 'gonotontro_o_nirbachon'
  },
  {
    chapNum: '09',
    chapBanglaNum: '৯ম',
    chapName: 'জাতিসংঘ ও বাংলাদেশ',
    softPdf: '09 বাংলাদেশ ও বিশ্বপরিচয় - জাতিসংঘ ও বাংলাদেশ.pdf',
    hardSrc: 'source_notes/bgs_notes/ch09_jati_songho_o_bangladesh.pdf',
    asciiSlug: 'jati_songho_o_bangladesh'
  },
  {
    chapNum: '10',
    chapBanglaNum: '১০ম',
    chapName: 'জাতীয় সম্পদ ও অর্থনৈতিক ব্যবস্থা',
    softPdf: '10 বাংলাদেশ ও বিশ্বপরিচয় - জাতীয় সম্পদ ও অর্থনৈতিক ব্যবস্থা.pdf',
    hardSrc: 'source_notes/bgs_notes/ch10_jatiyo_sompod_o_orthonoitik_bebostha.pdf',
    asciiSlug: 'jatiyo_sompod_o_orthonoitik_bebostha'
  },
  {
    chapNum: '11',
    chapBanglaNum: '১১শ',
    chapName: 'বাংলাদেশের অর্থনৈতিক নির্দেশকসমূহ ও অর্থনীতির প্রকৃতি',
    softPdf: '11 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের অর্থনৈতিক নির্দেশকসমূহ ও অর্থনীতির প্রকৃতি.pdf',
    hardSrc: 'source_notes/bgs_notes/ch11_orthonoitik_nirdeshok_part1.pdf',
    asciiSlug: 'orthonoitik_nirdeshok_o_orthonitir_prokiti'
  },
  {
    chapNum: '12',
    chapBanglaNum: '১২শ',
    chapName: 'বাংলাদেশ সরকারের অর্থব্যবস্থা ও ব্যাংকিং',
    softPdf: '12 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশ সরকারের অর্থব্যবস্থা ও ব্যাংকিং.pdf',
    hardSrc: 'source_notes/bgs_notes/ch12_ortho_o_bank_bebostha.pdf',
    asciiSlug: 'ortho_o_bank_bebostha'
  },
  {
    chapNum: '13',
    chapBanglaNum: '১৩শ',
    chapName: 'বাংলাদেশের পরিবার কাঠামো ও সামাজিকীকরণ',
    softPdf: '13 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের পরিবার কাঠামো ও সামাজিকীকরণ.pdf',
    hardSrc: 'source_notes/bgs_notes/ch13_poribar_o_shamajikikoron.pdf',
    asciiSlug: 'poribar_o_shamajikikoron'
  },
  {
    chapNum: '14',
    chapBanglaNum: '১৪শ',
    chapName: 'বাংলাদেশের সামাজিক পরিবর্তন',
    softPdf: '14 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের সামাজিক পরিবর্তন.pdf',
    hardSrc: 'source_notes/bgs_notes/ch14_shamajik_poriborton.pdf',
    asciiSlug: 'shamajik_poriborton'
  },
  {
    chapNum: '15',
    chapBanglaNum: '১৫শ',
    chapName: 'বাংলাদেশের সামাজিক সমস্যা ও প্রতিকার',
    softPdf: '15 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের সামাজিক সমস্যা ও প্রতিকার.pdf',
    hardSrc: 'source_notes/bgs_notes/ch15_shamajik_somossha_o_protikar.pdf',
    asciiSlug: 'shamajik_somossha_o_protikar'
  }
];

async function syncAll() {
  console.log('Starting Master Sync for BGS Chapters 06 to 15...');

  // Ensure public/notes and dist/notes exist
  ['public/notes', 'dist/notes'].forEach(d => {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  });

  const generatedEntries = [];

  for (const item of bgsChapters) {
    if (!fs.existsSync(item.softPdf)) {
      console.error(`Missing soft PDF: ${item.softPdf}`);
      continue;
    }
    if (!fs.existsSync(item.hardSrc)) {
      console.error(`Missing hard PDF: ${item.hardSrc}`);
      continue;
    }

    const softBytes = fs.readFileSync(item.softPdf);
    const softDoc = await PDFDocument.load(softBytes);
    const softPages = softDoc.getPageCount();
    const softMb = (softBytes.length / (1024 * 1024)).toFixed(1) + ' MB';

    const hardBytes = fs.readFileSync(item.hardSrc);
    const hardDoc = await PDFDocument.load(hardBytes);
    const hardPages = hardDoc.getPageCount();
    const hardMb = (hardBytes.length / (1024 * 1024)).toFixed(1) + ' MB';

    console.log(`Ch ${item.chapNum}: Soft ${softPages}p (${softMb}), Hard ${hardPages}p (${hardMb})`);

    // Copy soft files
    const softNames = [
      item.softPdf,
      item.softPdf.replace('বিশ্বপরিচয়', 'বিশ্ব পরিচয়'),
      item.softPdf.replace('বিশ্বপরিচয়', 'বিশ্বপরিচয়'),
      `bgs_ch${item.chapNum}_${item.asciiSlug}.pdf`
    ];

    softNames.forEach(name => {
      fs.copyFileSync(item.softPdf, name);
      ['public/notes', 'dist/notes'].forEach(d => {
        fs.copyFileSync(item.softPdf, path.join(d, name));
      });
    });

    // Copy hard files
    const hardNames = [
      `${item.chapNum} বাংলাদেশ ও বিশ্বপরিচয় - ${item.chapName} - হার্ড কপি.pdf`,
      `bgs_ch${item.chapNum}_hard_copy.pdf`
    ];

    hardNames.forEach(name => {
      fs.copyFileSync(item.hardSrc, name);
      ['public/notes', 'dist/notes'].forEach(d => {
        fs.copyFileSync(item.hardSrc, path.join(d, name));
      });
    });

    // Create Note objects
    const hardEntry = `  {
    noteId: 'note-bgs-ch${item.chapNum}-hardcopy',
    subjectId: 'bgs',
    chapterId: 'bgs-chap-${item.chapNum}',
    title: '${item.chapBanglaNum} অধ্যায়: ${item.chapName} — মূল হার্ড কপি (হাতে লেখা)',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ${item.chapBanglaNum} অধ্যায় (${item.chapName}) মূল স্ক্যানকৃত সম্পূর্ণ ${hardPages} পৃষ্ঠার হাতে লেখা হার্ড কপি নোট।',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '/notes/bgs_ch${item.chapNum}_hard_copy.pdf',
    fileType: 'pdf',
    fileSize: '${hardMb}',
    pageCount: ${hardPages},
    downloadCount: 0,
    status: 'approved',
    createdAt: '2026-11-26T04:10:00.000Z'
  }`;

    const softEntry = `  {
    noteId: 'note-bgs-ch${item.chapNum}-handmaking',
    subjectId: 'bgs',
    chapterId: 'bgs-chap-${item.chapNum}',
    title: '${item.chapBanglaNum} অধ্যায়: ${item.chapName} — সফট কপি',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ${item.chapBanglaNum} অধ্যায় (${item.chapName}) প্রমিত বানান ও মার্জিনসহ সম্পূর্ণ এ৪ সাইজ সফট কপি নোট।',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '/notes/bgs_ch${item.chapNum}_${item.asciiSlug}.pdf',
    fileType: 'pdf',
    fileSize: '${softMb}',
    pageCount: ${softPages},
    downloadCount: 0,
    status: 'approved',
    createdAt: '2026-11-26T04:10:00.000Z'
  }`;

    generatedEntries.push(hardEntry);
    generatedEntries.push(softEntry);
  }

  // Update src/data/initialData.ts
  let dataContent = fs.readFileSync('src/data/initialData.ts', 'utf8');

  // Find target after note-bgs-ch05-handmaking
  const ch05Pattern = /noteId:\s*['"]note-bgs-ch05-handmaking['"],[\s\S]*?createdAt:\s*['"]2026-11-26T04:10:00.000Z['"]\s*}/;
  if (!ch05Pattern.test(dataContent)) {
    console.error('Target pattern for bgs ch05 not found in initialData.ts');
    return;
  }

  // Check if ch06 already exists to avoid duplication
  if (dataContent.includes('note-bgs-ch06-handmaking')) {
    console.log('Chapters 6-15 already in initialData.ts. Cleaning up older block before updating...');
    // Cut from note-bgs-ch06-hardcopy to end of initial notes array
    const startIdx = dataContent.indexOf("noteId: 'note-bgs-ch06-hardcopy'");
    if (startIdx !== -1) {
      const prevBlock = dataContent.slice(0, dataContent.lastIndexOf('{', startIdx));
      const endBlock = dataContent.slice(dataContent.lastIndexOf('];', dataContent.length));
      dataContent = prevBlock.trimEnd();
      if (!dataContent.endsWith(',')) dataContent += ',';
      dataContent += '\n' + generatedEntries.join(',\n') + '\n' + endBlock;
      fs.writeFileSync('src/data/initialData.ts', dataContent, 'utf8');
      console.log('initialData.ts updated cleanly!');
      return;
    }
  }

  dataContent = dataContent.replace(ch05Pattern, (match) => {
    return `${match},\n${generatedEntries.join(',\n')}`;
  });

  fs.writeFileSync('src/data/initialData.ts', dataContent, 'utf8');
  console.log('src/data/initialData.ts successfully updated with all BGS Chapters 06 to 15!');

  // Bump STORAGE_KEYS.NOTES in src/services/dataService.ts
  let serviceContent = fs.readFileSync('src/services/dataService.ts', 'utf8');
  const vMatch = serviceContent.match(/NOTES:\s*['"]([^'"]+)['"]/);
  if (vMatch) {
    const currentKey = vMatch[1];
    const newKey = 'ssc_hub_notes_nctb_2027_v6';
    serviceContent = serviceContent.replace(currentKey, newKey);
    fs.writeFileSync('src/services/dataService.ts', serviceContent, 'utf8');
    console.log(`Bumped dataService storage key from ${currentKey} to ${newKey}`);
  }
}

syncAll().catch(console.error);
