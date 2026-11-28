const { PDFDocument } = require('pdf-lib');
const fs = require('fs');
const path = require('path');

const brainDir = 'C:/Users/12/.gemini/antigravity/brain/911597cf-8f06-4d95-87ea-8ee6c301d007';

async function mergePdfs(pdfPaths, outputPath) {
  const mergedPdf = await PDFDocument.create();
  for (const p of pdfPaths) {
    if (!fs.existsSync(p)) {
      console.error(`File not found: ${p}`);
      continue;
    }
    const pdfBytes = fs.readFileSync(p);
    const pdf = await PDFDocument.load(pdfBytes);
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    copiedPages.forEach(page => mergedPdf.addPage(page));
  }
  const mergedPdfBytes = await mergedPdf.save();
  fs.writeFileSync(outputPath, mergedPdfBytes);
  console.log(`Saved merged PDF: ${outputPath} (${mergedPdfBytes.length} bytes, ${mergedPdf.getPageCount()} pages)`);
}

async function run() {
  // Ensure source_notes exists
  if (!fs.existsSync('source_notes')) fs.mkdirSync('source_notes');

  // Merge Chapter 1
  const ch1Parts = [
    path.join(brainDir, 'note1.pdf'),
    path.join(brainDir, 'note2.pdf'),
    path.join(brainDir, 'note3.pdf')
  ];
  await mergePdfs(ch1Parts, 'source_notes/chm_ch01_hard_copy.pdf');

  // Merge Chapter 2
  const ch2Parts = [
    path.join(brainDir, 'ch2_note1.pdf'),
    path.join(brainDir, 'ch2_note2.pdf'),
    path.join(brainDir, 'ch2_note3.pdf'),
    path.join(brainDir, 'ch2_note4.pdf')
  ];
  await mergePdfs(ch2Parts, 'source_notes/chm_ch02_hard_copy.pdf');

  console.log('Merge complete!');
}

run().catch(console.error);
