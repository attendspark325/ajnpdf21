import type { ToolContentData } from './toolsData';

/** Page content for Repair, Crop and Compare PDF. */
export const NEW_TOOLS_CONTENT: Record<'repair' | 'crop' | 'compare' | 'batch' | 'translate', ToolContentData> = {
  repair: {
    id: 'repair',
    seoTitle: 'Repair PDF Online Free – Fix Damaged or Corrupted PDF Files | AJN PDF',
    seoDescription:
      'Fix PDFs that will not open, show errors or have a broken structure. Free, private PDF repair that runs in your browser with no upload.',
    h1: 'Repair PDF',
    subtitle: 'Fix PDFs that will not open or report errors, right in your browser.',
    whatIsHeading: 'What Repair PDF does',
    whatIsParagraphs: [
      'A PDF keeps an internal index that tells a reader where every page, font and image is stored. When a download is interrupted, an email system changes the file, or a program saves it badly, that index breaks and readers refuse to open the file or show blank pages.',
      'Repair PDF reads every object it can still find, rebuilds the index and writes a clean new copy. It uses QPDF, a widely used open-source PDF engine, running inside your browser, so the file never leaves your device.',
    ],
    howToHeading: 'How to repair a PDF in 3 steps',
    steps: [
      { title: 'Add the damaged PDF', description: 'Drop the file that will not open into the box above, or tap Select PDF.' },
      { title: 'Repair it', description: 'Tap Repair PDF. The structure is rebuilt and every readable page is saved into a new file.' },
      { title: 'Check and download', description: 'Download the repaired copy and look through every page before you delete the original.' },
    ],
    whyUseHeading: 'Why use AJN PDF to repair files',
    whyUseParagraphs: [
      'Damaged files are often private: bank statements, contracts and certificates. Repairing them in your browser means nobody else ever receives them.',
      'The repaired file keeps the original text, fonts and images wherever they could be read, instead of turning pages into pictures.',
    ],
    tipsHeading: 'Tips',
    tips: [
      'If the file came from email or a website, download it again first; a fresh copy is often not damaged at all.',
      'After repairing, open the file in Edit PDF or Compress PDF to continue working on it.',
      'Keep the original until you have checked the repaired copy.',
    ],
    limitationsHeading: 'Limitations',
    limitations: [
      'Pages whose data is missing from the file, for example because a download stopped half way, cannot be brought back.',
      'Password-protected PDFs must be unlocked first.',
      'Files that are not PDFs (for example a renamed image) cannot be repaired.',
    ],
    problemsHeading: 'Common problems and fixes',
    problems: [
      { problem: 'Some pages are blank after repair.', fix: 'Their content was lost before the file reached you. Ask the sender for a new copy.' },
      { problem: 'It says the file is not a PDF.', fix: 'The file may be an image or Word document with a .pdf name. Open it with the right program or convert it with JPG to PDF.' },
    ],
    faqs: [
      { question: 'Is my file uploaded?', answer: 'No. The repair runs in your browser and the file stays on your device.' },
      { question: 'Will repair change my document?', answer: 'Readable content is kept as it is. Only the file’s internal structure is rebuilt.' },
      { question: 'Can every PDF be repaired?', answer: 'Most structural damage can be fixed. Content that is missing from the file cannot be recreated.' },
      { question: 'Is it free?', answer: 'Yes, with no sign-up and no watermark.' },
    ],
  },
  crop: {
    id: 'crop',
    seoTitle: 'Crop PDF Online Free – Trim Margins and Borders | AJN PDF',
    seoDescription:
      'Crop PDF pages to remove white margins, borders, headers or footers. Drag to choose the area, apply to all pages. Free, private, in your browser.',
    h1: 'Crop PDF',
    subtitle: 'Trim margins, borders, headers and footers from PDF pages.',
    whatIsHeading: 'What Crop PDF does',
    whatIsParagraphs: [
      'Crop PDF changes the visible area of each page. Use it to remove wide white margins from a scanned page, cut off a header or footer, or make slides and e-books easier to read on a phone.',
      'Cropping sets the page’s crop box, which is how PDF readers decide what to show and print. Nothing is re-rendered, so text stays selectable and images stay sharp.',
    ],
    howToHeading: 'How to crop a PDF in 4 steps',
    steps: [
      { title: 'Add your PDF', description: 'Drop the PDF into the box above, or tap Select PDF.' },
      { title: 'Choose the area', description: 'Drag the blue handles on the page preview, type exact percentages, or pick a quick choice.' },
      { title: 'Pick the pages', description: 'Apply the crop to all pages, only the page you are viewing, or odd or even pages.' },
      { title: 'Download', description: 'Tap Crop PDF and download the cropped file.' },
    ],
    whyUseHeading: 'Why use AJN PDF to crop',
    whyUseParagraphs: [
      'The crop is lossless: no re-compression, no conversion to images, and no watermark.',
      'Your file stays on your device the whole time.',
    ],
    tipsHeading: 'Tips',
    tips: [
      'Use Odd and Even for scanned books, where the binding margin alternates sides.',
      'Check a few pages after cropping; scans are not always aligned the same way on every page.',
    ],
    limitationsHeading: 'Limitations',
    limitations: [
      'Cropping hides the area outside the box; the hidden content is still inside the file. To remove sensitive content permanently, use Secure redact in Edit PDF.',
      'The preview shows up to 60 pages; the crop is still applied to every page you choose.',
    ],
    problemsHeading: 'Common problems and fixes',
    problems: [
      { problem: 'The printed page still shows the old margins.', fix: 'Choose “Actual size” rather than “Fit to page” in the print dialog.' },
      { problem: 'Text near the edge was cut off.', fix: 'Make the margin smaller and crop the original again.' },
    ],
    faqs: [
      { question: 'Does cropping reduce file size?', answer: 'Usually not, because the hidden area is kept in the file. Use Compress PDF to make it smaller.' },
      { question: 'Can I crop just one page?', answer: 'Yes. Go to the page and choose This page under Apply to.' },
      { question: 'Is my file uploaded?', answer: 'No. Cropping happens in your browser.' },
      { question: 'Is it free?', answer: 'Yes, with no sign-up and no watermark.' },
    ],
  },
  compare: {
    id: 'compare',
    seoTitle: 'Compare PDF Online Free – Find Differences Between Two PDFs | AJN PDF',
    seoDescription:
      'Compare two versions of a PDF and see every added and removed word, highlighted side by side. Free, private, no upload.',
    h1: 'Compare PDF',
    subtitle: 'See exactly which words changed between two versions of a document.',
    whatIsHeading: 'What Compare PDF does',
    whatIsParagraphs: [
      'Compare PDF reads the text of two versions of a document, such as a contract before and after the other side edited it, and finds every word that was removed or added.',
      'You get a list of changes for each page and a report PDF that puts the two versions side by side, with removed words highlighted in red and added words in green.',
    ],
    howToHeading: 'How to compare two PDFs',
    steps: [
      { title: 'Add the original', description: 'Drop the earlier version into the Original box.' },
      { title: 'Add the changed version', description: 'Drop the newer version into the Changed version box.' },
      { title: 'Compare', description: 'Tap Compare PDFs to see the changes and download the side-by-side report.' },
    ],
    whyUseHeading: 'Why use AJN PDF to compare',
    whyUseParagraphs: [
      'Contracts, offer letters and agreements are confidential. Comparing them in your browser keeps both versions on your device.',
      'Word-level highlighting shows small but important edits, such as a changed amount or date, that are easy to miss when reading.',
    ],
    tipsHeading: 'Tips',
    tips: [
      'Run OCR PDF first on scanned documents so they contain text to compare.',
      'Always read the highlighted parts in context before you sign.',
    ],
    limitationsHeading: 'Limitations',
    limitations: [
      'Only text is compared. Changes to images, colors or layout are not detected.',
      'Pages are compared in order; if a page was inserted, the following pages will show as changed.',
      'Each PDF can have up to 200 pages.',
    ],
    problemsHeading: 'Common problems and fixes',
    problems: [
      { problem: 'It says there is no text to compare.', fix: 'The PDFs are scans. Run OCR PDF on both, then compare the results.' },
      { problem: 'Many words are marked even though little changed.', fix: 'The text may have been reflowed onto different pages. Compare a smaller range with Split PDF.' },
    ],
    faqs: [
      { question: 'Are my files uploaded?', answer: 'No. Both files are read in your browser.' },
      { question: 'Does it work with scanned PDFs?', answer: 'Yes, after you run OCR PDF on both files.' },
      { question: 'Is it free?', answer: 'Yes, with no sign-up and no watermark.' },
    ],
  },
  batch: {
    id: 'batch',
    seoTitle: 'Batch PDF Online Free – Compress, Watermark or Number Many PDFs at Once | AJN PDF',
    seoDescription:
      'Process many PDFs at once: compress, watermark, add page numbers, rotate or password-protect them, then download one ZIP. Free for 5 files, private.',
    h1: 'Batch PDF',
    subtitle: 'Apply one action to many PDFs at once and download them together.',
    whatIsHeading: 'What Batch PDF does',
    whatIsParagraphs: [
      'Batch PDF runs one action over a whole set of files: compress them, stamp a watermark, add page numbers, rotate every page or protect each file with a password.',
      'Files are processed one after another on your device, so even large sets do not overload your browser. If one file fails, the others still finish, and you see the reason for the one that failed.',
    ],
    howToHeading: 'How to process many PDFs at once',
    steps: [
      { title: 'Add your PDFs', description: 'Drop your PDFs into the box above: up to 5 at once on the free plan, or up to 50 (500 MB in total) with Premium.' },
      { title: 'Choose the action', description: 'Pick Compress, Watermark, Page numbers, Rotate or Password, and set its options.' },
      { title: 'Process and download', description: 'Tap Process. Download everything as one ZIP, or any single file from the list.' },
    ],
    whyUseHeading: 'Why use Batch PDF',
    whyUseParagraphs: [
      'Office work often means the same change on many documents: invoices to compress before emailing, reports to mark Confidential, scans to number. Doing them together saves time.',
      'Nothing is uploaded, so you can safely batch-process private documents.',
    ],
    tipsHeading: 'Tips',
    tips: [
      'Use Compress with Recommended for email attachments; choose Strong only when the size limit is very small.',
      'Write the password down before you protect files; it cannot be recovered.',
    ],
    limitationsHeading: 'Limitations',
    limitations: [
      'Free plan: up to 5 files and 250 MB per batch. Premium: up to 50 files and 500 MB.',
      'Files that need a password to open are skipped with a message; unlock them first.',
    ],
    problemsHeading: 'Common problems and fixes',
    problems: [
      { problem: 'One file failed.', fix: 'The reason is shown next to it. Damaged files can usually be fixed with Repair PDF.' },
      { problem: 'The ZIP will not open on my phone.', fix: 'Use the download button next to each file instead.' },
    ],
    faqs: [
      { question: 'Are my files uploaded?', answer: 'No. Every file is processed in your browser.' },
      { question: 'How many files can I process?', answer: 'Up to 5 PDFs per batch for free, or up to 50 PDFs (500 MB in total) with Premium.' },
      { question: 'Is it free?', answer: 'Yes, with no sign-up and no watermark of ours.' },
    ],
  },
  translate: {
    id: 'translate',
    seoTitle: 'Translate PDF Online Free – Private, On-Device PDF Translation | AJN PDF',
    seoDescription:
      'Translate the text of a PDF between English, Hindi, Telugu, Tamil and 20 more languages using the translator built into Chrome. No upload.',
    h1: 'Translate PDF',
    subtitle: 'Translate a PDF’s text on your own device, without uploading it.',
    whatIsHeading: 'What Translate PDF does',
    whatIsParagraphs: [
      'Translate PDF reads the text of your document page by page and translates it with the translator built into Google Chrome. The translation runs on your computer, so the document is never sent to a translation service.',
      'You see the original and the translation side by side, and can copy the result or download it as a text file or a new PDF.',
    ],
    howToHeading: 'How to translate a PDF',
    steps: [
      { title: 'Open Chrome on a computer', description: 'The tool needs Google Chrome 138 or newer on Windows, Mac or Linux.' },
      { title: 'Add your PDF', description: 'Drop the PDF into the box above. The language is detected automatically.' },
      { title: 'Pick the language', description: 'Choose the language to translate into and tap Translate PDF. The first time, Chrome downloads that language pack.' },
      { title: 'Copy or download', description: 'Copy the translation, or download it as text or as a PDF.' },
    ],
    whyUseHeading: 'Why translate with AJN PDF',
    whyUseParagraphs: [
      'Online translators usually upload your document. Here the translation model runs inside your browser, which matters for contracts, medical reports and letters.',
      'There is no character limit per day and no cost.',
    ],
    tipsHeading: 'Tips',
    tips: [
      'For scanned documents, run OCR PDF first so the text can be read.',
      'Translations between two non-English languages may not be offered; translate via English in that case.',
    ],
    limitationsHeading: 'Limitations',
    limitations: [
      'Works only in Google Chrome on a computer for now; phones and other browsers are not supported yet.',
      'The output is a clean text version of the translation; the original layout, images and tables are not recreated.',
      'Up to 100 pages per document.',
      'Machine translation can be wrong. Check names, amounts and legal wording.',
    ],
    problemsHeading: 'Common problems and fixes',
    problems: [
      { problem: 'It says translation is not available.', fix: 'Update Google Chrome, or open the page in Chrome on a computer.' },
      { problem: 'It says there is no text.', fix: 'The PDF is a scan. Run OCR PDF on it first, then translate the result.' },
    ],
    faqs: [
      { question: 'Is my PDF uploaded to translate it?', answer: 'No. Chrome’s built-in translator runs on your device.' },
      { question: 'Which languages are supported?', answer: 'English, Hindi, Telugu, Tamil, Kannada, Marathi, Bengali and many international languages, depending on what Chrome offers.' },
      { question: 'Is it free?', answer: 'Yes.' },
    ],
  },
};
