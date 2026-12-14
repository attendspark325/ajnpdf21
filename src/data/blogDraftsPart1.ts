import type { BlogCategory } from './blogPostsPart1';

export interface BlogDraftFaq {
  question: string;
  answer: string;
}

export interface BlogDraftInternalLink {
  label: string;
  path: string;
}

export interface BlogDraft {
  status: 'draft';
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  excerpt: string;
  category: BlogCategory;
  author: 'Anjan Kumar';
  publishedAt: '';
  publishedIso: null;
  modifiedAt: '';
  modifiedIso: null;
  readTime: string;
  relatedToolPath: string;
  relatedToolName: string;
  internalLinks: BlogDraftInternalLink[];
  relatedSlugs: [string, string];
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
  faqs: BlogDraftFaq[];
}

export const BLOG_DRAFTS_PART_1: BlogDraft[] = [
  {
    status: 'draft',
    slug: 'how-to-convert-pdf-pages-to-jpg-for-whatsapp-sharing-and-status',
    title: 'How to Convert PDF Pages to JPG for WhatsApp Sharing and Status',
    seoTitle: 'Convert PDF Pages to JPG for WhatsApp Sharing & Status | AJN PDF',
    seoDescription:
      'Convert PDF notices, flyers, receipts, or schedules into crisp JPG images in your browser so they display directly in WhatsApp chats and Status updates.',
    excerpt:
      'WhatsApp Status does not accept PDF documents, and chat PDFs require an extra tap to open. Learn how to turn PDF pages into clear JPG images privately in your browser.',
    category: 'Guides',
    author: 'Anjan Kumar',
    publishedAt: '',
    publishedIso: null,
    modifiedAt: '',
    modifiedIso: null,
    readTime: '7 min read',
    relatedToolPath: '/pdf-to-jpg',
    relatedToolName: 'Open PDF to JPG',
    internalLinks: [
      { label: 'PDF to JPG', path: '/pdf-to-jpg' },
      { label: 'Split PDF', path: '/split-pdf' },
      { label: 'JPG to PDF', path: '/jpg-to-pdf' },
    ],
    relatedSlugs: [
      'pdf-vs-jpg-which-format-should-you-use-and-when',
      'how-to-split-a-pdf-and-extract-specific-pages',
    ],
    sections: [
      {
        heading: 'Why converting a PDF to JPG helps on WhatsApp and Status',
        paragraphs: [
          'In everyday Indian communication, official circulars, society notices, coaching timetables, wedding invitations, school fee receipts, and festive offers frequently arrive as PDF attachments. While a PDF preserves fonts and print layout cleanly, it does not always behave the way people expect inside WhatsApp. When a PDF is sent in a family or office group, every member sees a plain file card and has to tap it, wait for a PDF viewer app to open, and zoom in to read it. Many group members simply scroll past PDF attachments without opening them.',
          'The limitation is even clearer on WhatsApp Status. Status updates only accept photos, videos, or plain text cards—you cannot upload a PDF file directly to Status at all. Turning a PDF flyer, timetable, or announcement page into a standard JPG image lets the content appear immediately inside the chat preview or Status viewer without requiring recipients to leave WhatsApp. Converting properly rather than taking a quick phone screenshot also avoids notification bars, cropped edges, and blurry text.',
        ],
      },
      {
        heading: 'Why browser conversion beats taking manual phone screenshots',
        paragraphs: [
          'A common shortcut is opening a PDF on a smartphone, pinching to fit the page on screen, and taking a screenshot. That method runs into three predictable problems. First, most smartphone screens have tall, narrow aspect ratios (such as 20:9), whereas an A4 PDF sheet has a wider 1:1.414 proportion, leaving thick black or gray bars above and below the document that require manual cropping.',
          'Second, screenshots capture whatever pixel grid your display shows at that moment, which often makes small tabular figures, phone numbers, and footnotes look fuzzy once WhatsApp applies its own image compression during upload. Third, screenshots regularly capture stray battery icons, scrollbars, or viewer toolbars along the borders. Rendering the PDF directly to a JPG image with a dedicated renderer converts the full PDF page cleanly edge-to-edge at higher pixel density with zero interface clutter.',
        ],
      },
      {
        heading: 'Step 1: Trim long multi-page PDFs before converting (optional)',
        paragraphs: [
          'Suppose a school or college sends a 25-page academic calendar PDF, and you only want to share page 4 (the exam schedule) on a class WhatsApp group or Status. Converting all 25 pages into images wastes time and phone memory, especially on older Android handsets.',
          'In that situation, start with the Split PDF tool (/split-pdf) on AJN PDF. Select your multi-page document, stay on Extract page ranges, enter just the page number you need (for example, 4), and download that one-page PDF. Once you have the single page isolated, rendering it to JPG takes only a second or two.',
        ],
      },
      {
        heading: 'Step 2: Render your PDF pages using AJN PDF PDF to JPG',
        paragraphs: [
          'Open the PDF to JPG tool (/pdf-to-jpg) in Chrome on Android, Safari on iPhone, or any desktop browser. Drop your PDF into the upload box or tap Select PDF file and pick the document from your phone’s Downloads or Files folder. Because AJN PDF uses Mozilla’s pdf.js engine and HTML5 Canvas directly inside your browser tab, the PDF never leaves your device—which is especially reassuring for personal receipts, residential society notices, or internal business circulars.',
          'Before clicking Convert to JPG, select the output quality that matches your document. AJN PDF offers two clear options: Normal quality (2x scale, 85% JPEG) and High quality (3x scale, 95% JPEG). For colorful event posters, store banners, or large-font invitations meant for quick group sharing, Normal quality produces sharp, lightweight JPGs that load fast over mobile data. For dense timetables, price lists, fee structures, or text-heavy notices where small digits must stay crisp even after WhatsApp re-encodes the photo, choose High quality.',
          'Tap Convert to JPG and wait for the progress bar to complete. Every page is rendered sequentially onto a white canvas (up to a 4096-pixel longest-edge cap to protect device RAM) and displayed in an interactive preview grid showing exact pixel dimensions and file size.',
        ],
      },
      {
        heading: 'Step 3: Download single pages or a ZIP and share cleanly on WhatsApp',
        paragraphs: [
          'If you only need one or two pages for WhatsApp Status or a chat message, tap the individual Download page-N.jpg button directly beneath the page you want. Saving an individual JPG places the image straight into your phone’s Downloads or Photos library without needing to unzip a folder. If you need every page of a multi-page catalog or brochure, click Download all as ZIP to save pdf-images.zip and extract it in your phone’s built-in Files app.',
          'When attaching the JPG in WhatsApp, check whether your image contains fine print or small table numbers. WhatsApp’s standard photo upload applies aggressive image re-compression that can soften tiny fonts. On modern versions of WhatsApp, tapping the HD icon at the top of the media preview screen before sending—or sending the JPG as a Document attachment when full original pixels matter in a chat—helps preserve lettering clarity. For WhatsApp Status, preview how the vertical A4 image fits inside the Status frame before posting so top and bottom headers are not covered by the caption bar.',
        ],
      },
      {
        heading: 'Practical limitations to keep in mind',
        paragraphs: [
          'Client-side conversion is private and convenient, but it operates within realistic browser boundaries. Password-protected PDFs (such as locked bank advices or encrypted bills) cannot be rendered directly; unlock the PDF in your viewer and save an unencrypted copy first. Individual input PDFs are capped at 100 MB, and very large architectural or poster sheets are capped at 4096 pixels on the longest edge so mobile browser tabs do not crash.',
          'Also remember that JPG is a flat raster image format: clickable web links, QR code metadata, and selectable text inside the original PDF will no longer be selectable inside the JPG (though printed QR codes remain scannable by phone cameras as long as they are sharp). Whenever recipients need to copy text, search words, or print multiple pages together on A4 sheets, sending the original PDF—or recombining separate photos back via JPG to PDF (/jpg-to-pdf)—is the better option.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Which quality setting is better for WhatsApp: Normal or High?',
        answer:
          'Use Normal quality (2x scale, 85% JPEG) for posters, banners, and large-text flyers where fast loading matters. Use High quality (3x scale, 95% JPEG) for timetables, notices, and tables with small fonts so letters stay sharp after WhatsApp compresses the image.',
      },
      {
        question: 'Can I convert only one page from a long PDF into a JPG?',
        answer:
          'PDF to JPG renders every page of the selected file. To convert just one or two pages from a long document quickly, extract those pages first with Split PDF (/split-pdf) and then pass the smaller PDF into PDF to JPG.',
      },
      {
        question: 'Why does a transparent PDF page turn white when converted to JPG?',
        answer:
          'The JPEG image format does not support transparency. AJN PDF fills the canvas with a clean white background before rendering each page so dark text and logos stay clearly readable on both light and dark WhatsApp themes.',
      },
      {
        question: 'Are my PDF files uploaded to a server during conversion?',
        answer:
          'No. Rendering runs strictly inside your browser tab using pdf.js and HTML5 Canvas. No document or generated image leaves your phone or computer.',
      },
    ],
  },
  {
    status: 'draft',
    slug: 'how-to-reduce-pdf-file-size-for-indian-government-exam-form-uploads',
    title: 'How to Reduce PDF File Size for Indian Government Exam Form Uploads',
    seoTitle: 'Reduce PDF Size for Indian Govt Exam Form Uploads | AJN PDF',
    seoDescription:
      'A practical, privacy-first guide to preparing and compressing PDF certificates, mark sheets, and documents for strict online exam form size limits.',
    excerpt:
      'Online examination and recruitment forms often enforce tight KB or MB limits on PDF uploads. Follow this structured workflow to shrink scanned documents without ruining legibility.',
    category: 'Guides',
    author: 'Anjan Kumar',
    publishedAt: '',
    publishedIso: null,
    modifiedAt: '',
    modifiedIso: null,
    readTime: '8 min read',
    relatedToolPath: '/compress-pdf',
    relatedToolName: 'Open Compress PDF',
    internalLinks: [
      { label: 'Compress PDF', path: '/compress-pdf' },
      { label: 'Split PDF', path: '/split-pdf' },
      { label: 'Merge PDF', path: '/merge-pdf' },
      { label: 'JPG to PDF', path: '/jpg-to-pdf' },
    ],
    relatedSlugs: [
      'how-to-make-a-pdf-smaller-for-online-form-and-portal-uploads',
      'how-to-compress-a-pdf-to-under-100kb-without-losing-quality',
    ],
    sections: [
      {
        heading: 'Why online exam application forms enforce strict PDF size limits',
        paragraphs: [
          'Candidates filling out public-sector recruitment forms, central or state entrance applications, scholarship portals, and university verification forms across India regularly encounter strict file-upload rules. A portal may ask for a caste certificate, domicile document, degree mark sheet, experience letter, or consolidated qualification packet in PDF format while rejecting files that exceed a narrow kilobyte or megabyte boundary—and sometimes also enforcing a minimum file size to catch blank uploads.',
          'Because every examination authority updates its technical instructions from cycle to cycle, never rely on hearsay or old forum posts for exact byte limits. Before preparing any document, read the official information bulletin and the helper text printed directly beside each upload button on the application screen. Note four exact details: required format (PDF vs JPG), minimum and maximum file size, whether multiple semesters or pages must be merged into a single PDF, and any filename restrictions.',
        ],
      },
      {
        heading: 'Start with a clean source scan so compression does not blur details',
        paragraphs: [
          'The biggest reason compressed certificates become unreadable is a poor starting photo. Photographing a laminated mark sheet under a dim tube light with a camera flash leaves glare patches, skewed borders, and dark shadows across the paper. When a compressor tries to squeeze that noisy photo into a tight kilobyte budget, it spends most of the available bytes encoding desk woodgrain and lighting gradients instead of your name, roll number, and official seal.',
          'Place the certificate flat on a clean surface near bright, indirect daylight, hold the phone parallel directly above the page, and turn off the flash. Crop tightly to the four edges of the paper in your phone gallery before converting images to PDF using JPG to PDF (/jpg-to-pdf). When building a multi-page PDF from photos, choose A4 page size with a Small margin and rotate every sheet upright before converting.',
        ],
      },
      {
        heading: 'Step 1: Keep only the required pages in your PDF',
        paragraphs: [
          'Each extra page divides your available byte budget further. If a recruitment form asks only for the final degree certificate or a single semester mark sheet, do not upload an eight-page combined college folder and try to crush all eight pages into a few hundred kilobytes.',
          'Open Split PDF (/split-pdf) on AJN PDF to extract only the specific pages requested by the form. Conversely, if a single upload slot requires three separate certificates (such as Class 10, Class 12, and graduation certificates combined into one PDF), arrange them in chronological order with Merge PDF (/merge-pdf) first so you compress the finished packet once rather than compressing files repeatedly.',
        ],
      },
      {
        heading: 'Step 2: Choose Auto presets or Manual Target Size in Compress PDF',
        paragraphs: [
          'Open Compress PDF (/compress-pdf) on AJN PDF and select your prepared document (up to 100 MB). All processing executes strictly inside your own browser tab—your identity records, certificates, and personal details are never uploaded to any external server or saved on a cyber cafe cloud drive.',
          'AJN PDF offers two clear compression approaches depending on your portal’s stated limit. When you have an exact upload ceiling (for example, a form that requires a PDF under 300 KB, 500 KB, or 1 MB), switch to Manual Target Size, choose KB or MB, and enter a number slightly below the portal’s hard cap (for instance, entering 280 KB for a 300 KB limit leaves a safe margin for rounding differences between operating systems). The local calibration engine adjusts rendering scale and JPEG encoding dynamically to fit under your target while preserving as much visual clarity as possible.',
          'If you prefer fixed presets, Auto mode provides three explicit profiles: Best Quality (1.5x scale, 88% JPEG) when crisp small print, registration numbers, and official stamps are essential; Balanced (1.0x scale, 72% JPEG) for general multi-page document reductions; and Maximum (0.7x scale, 50% JPEG) when aggressive reduction is needed for tight kilobyte caps on one-page or two-page scans.',
        ],
      },
      {
        heading: 'Step 3: Inspect readability, check minimum size, and rename cleanly',
        paragraphs: [
          'Never upload a compressed certificate without inspecting it first. On the AJN PDF result screen, check the original size, new size, and percentage saved, then open the built-in PDF Preview modal (or open the downloaded file in your PDF viewer at 100% zoom). Confirm that your full name, father’s or mother’s name, date of birth, certificate serial number, authority signature, and QR code or hologram remain clearly legible.',
          'Also verify that the file is not below the portal’s minimum size requirement if one is specified, and check that the filename uses simple English letters, digits, and hyphens (such as degree-certificate-2026.pdf) with no spaces, brackets, or special symbols that legacy web forms sometimes reject. Always keep your original high-resolution scans backed up in a safe folder.',
        ],
      },
      {
        heading: 'Honest limitations and compatibility notes',
        paragraphs: [
          'AJN PDF is an independent client-side utility and does not claim official integration or guaranteed acceptance on any specific government or examination portal. Portal validators vary widely and may enforce additional rules such as specific PDF versions, minimum DPI estimates, or mandatory monochrome scans that only a desktop scanner driver controls.',
          'Remember two technical limits of browser compression: first, because Compress PDF renders pages to JPEG images on an HTML5 Canvas, text inside the compressed PDF is no longer selectable or searchable; second, if a multi-page color scan has too many pages for a tiny kilobyte ceiling, no lossy compressor can shrink it past physical limits without making fine print unreadable. Also note that already-small pure text PDFs may not shrink further via rasterization—when re-encoding would make a file larger, AJN PDF returns your original PDF bytes unchanged.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Should I use Auto mode or Manual Target Size for exam form PDFs?',
        answer:
          'When an exam form states a specific ceiling in KB or MB, Manual Target Size is the most direct choice—enter a value slightly below the maximum cap so the calibration engine aims beneath it. If you want a quick fixed profile, choose Best Quality (1.5x / 88%), Balanced (1.0x / 72%), or Maximum (0.7x / 50%).',
      },
      {
        question: 'Why should I enter a target slightly lower than the portal’s stated limit?',
        answer:
          'Operating systems and web servers sometimes calculate kilobytes differently (1,000 bytes vs 1,024 bytes). Aiming 5% to 10% below the stated cap helps prevent borderline size rejections.',
      },
      {
        question: 'Is it safe to compress sensitive documents like certificates and IDs in AJN PDF?',
        answer:
          'AJN PDF runs 100% locally inside your web browser tab using pdf.js and pdf-lib, so zero document bytes are uploaded to a remote server. If you are using a shared computer at a print shop or cyber cafe, remember to delete your downloaded files from the Downloads folder and close the browser when finished.',
      },
      {
        question: 'What if my PDF is password protected when downloaded from an official portal?',
        answer:
          'Password-locked PDFs cannot be compressed directly in the browser and are also frequently rejected by application portals. Open the PDF in your viewer, enter the password, save or print an unlocked copy, and then compress the unlocked file.',
      },
    ],
  },
  {
    status: 'draft',
    slug: 'how-to-scan-a-signature-page-and-merge-it-into-a-contract',
    title: 'How to Scan a Signature Page and Merge It Into a Contract',
    seoTitle: 'Scan a Signature Page & Merge Into a Contract PDF | AJN PDF',
    seoDescription:
      'Step-by-step instructions to replace an unsigned last page in a PDF contract with your scanned signed page using Split PDF, JPG to PDF, and Merge PDF in your browser.',
    excerpt:
      'Need to print, sign, and return just the final page of a multi-page contract or rent agreement? Learn how to swap the signed page back into the clean digital PDF.',
    category: 'Guides',
    author: 'Anjan Kumar',
    publishedAt: '',
    publishedIso: null,
    modifiedAt: '',
    modifiedIso: null,
    readTime: '7 min read',
    relatedToolPath: '/merge-pdf',
    relatedToolName: 'Open Merge PDF',
    internalLinks: [
      { label: 'Split PDF', path: '/split-pdf' },
      { label: 'JPG to PDF', path: '/jpg-to-pdf' },
      { label: 'Merge PDF', path: '/merge-pdf' },
      { label: 'Compress PDF', path: '/compress-pdf' },
    ],
    relatedSlugs: [
      'how-to-scan-documents-with-your-phone-and-turn-them-into-a-single-pdf',
      'how-to-split-a-pdf-and-extract-specific-pages',
    ],
    sections: [
      {
        heading: 'Why replacing only the signature page creates a cleaner contract PDF',
        paragraphs: [
          'When you receive an employment offer letter, residential rent agreement, freelance service contract, or vendor onboarding packet by email, it is usually a crisp digital PDF containing anywhere from four to twenty pages. Only the last page (or a couple of signature sheets) requires a physical wet-ink signature.',
          'Printing every single page just to scan the entire stack back into a blurry 25 MB camera PDF wastes paper, makes all body clauses unsearchable, and leaves the document heavy to email. A much cleaner workflow is to print and sign only the signature page, digitize that single sheet cleanly, remove the blank signature page from the original digital PDF, and merge the signed page into its exact place. Every earlier page stays sharp vector text while the final sheet carries your clear physical signature.',
        ],
      },
      {
        heading: 'Step 1: Print, sign, and photograph the signature page cleanly',
        paragraphs: [
          'Print only the signature page (for example, page 8 of an 8-page agreement) on plain white A4 or US Letter paper matching the original document’s paper size. Sign clearly in blue or black ink and write the date neatly if requested.',
          'Place the signed sheet flat on a dark table near bright, indirect daylight so no hand shadow falls across the signature block. Hold your smartphone parallel above the center of the sheet, tap to focus on the printed text, and take the photo without flash. Crop tightly to the four edges of the paper in your phone’s Gallery or Photos app so no tabletop border remains. (If your phone’s built-in Files or Notes scanner saves directly as a clean PDF, you can skip Step 2 and jump straight to Step 3.)',
        ],
      },
      {
        heading: 'Step 2: Turn the signed photo into a matching PDF page',
        paragraphs: [
          'If your signed page is saved as a JPG, PNG, or WebP photo, open JPG to PDF (/jpg-to-pdf) on AJN PDF. Select the cropped photo of your signature page. Check its orientation thumbnail and click the Rotate 90 degrees button if the page appears sideways.',
          'Match the page geometry to the original contract: if your contract uses standard A4 paper (common across India and Europe), choose A4; if it uses US Letter, choose US Letter. Set Orientation to Portrait and Margin to Small margin (or No margin if the printed page already includes generous paper margins). Click Convert to PDF, inspect the preview, and save the single-page file (for example, signed-page-8.pdf).',
        ],
      },
      {
        heading: 'Step 3: Remove the unsigned page from the original contract PDF',
        paragraphs: [
          'Next, open Split PDF (/split-pdf) on AJN PDF and load the original 8-page digital contract. Stay on the Extract page ranges mode. Using the thumbnail preview grid to double-check page numbering, enter the pages you want to keep—for an 8-page contract where page 8 is the blank signature sheet, enter 1-7.',
          'What if the signature sheet sits in the middle of the document—say, page 5 out of an 8-page PDF where pages 6 to 8 are appendices? Simply extract two separate parts: enter 1-4, 6-8 with the "Combine all selected ranges into one single PDF file" option unchecked. Split PDF packages split-1.pdf (pages 1–4) and split-2.pdf (pages 6–8) into a ZIP archive so you can place your signed page 5 right between them in the next step. Because Split PDF copies original PDF page dictionaries losslessly with pdf-lib, pages 1 through 7 retain their exact selectable vector text and formatting.',
        ],
      },
      {
        heading: 'Step 4: Merge the contract pages and signed sheet in order',
        paragraphs: [
          'Open Merge PDF (/merge-pdf) on AJN PDF. Add your trimmed contract pages (pages 1–7) and your newly created signed page PDF (page 8). If the signature sheet belongs in the middle, add part 1 (pages 1–4), your signed page 5, and part 2 (pages 6–8).',
          'Check the first-page thumbnails and page counts on every row, and drag the rows—or tap the Move up / Move down buttons on mobile—so the top-to-bottom sequence matches the complete agreement. Click Merge PDFs, then open the Preview modal to scroll through the transition from the final digital text page to your scanned signature sheet. Confirm the orientation, page size, and signature visibility before downloading merged.pdf and renaming it clearly (such as rental-agreement-signed.pdf).',
        ],
      },
      {
        heading: 'Optional: Reduce file size and note important legal and technical limits',
        paragraphs: [
          'Because pages 1 through 7 remained vector text and only one page is a camera image, the merged contract is usually already light enough for email. If the single high-resolution phone photo still pushed the file above an email or portal cap, you can optionally run just the single-page signed PDF through Compress PDF (/compress-pdf) with Best Quality (1.5x / 88%) or Balanced (1.0x / 72%) before merging—that way, pages 1 through 7 stay selectable vector text while only the scanned signature sheet is compressed.',
          'Keep three honest limitations in mind: first, if the original contract contains cryptographic digital signatures or dynamic XFA form fields, splitting or merging pages into a new PDF container will invalidate those digital signatures or flatten interactive form behavior. Second, if a contract requires initials on every single page rather than only the final sheet, follow the counterparty’s exact signing instructions. Third, if the received contract is password protected, unlock it in your PDF viewer first before splitting or merging.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Will merging a scanned signature page make the rest of my contract blurry?',
        answer:
          'No. Merge PDF and Split PDF copy original page objects directly with pdf-lib without rasterizing them. All original digital pages keep their sharp vector text and selectable words while only the scanned sheet is an image page.',
      },
      {
        question: 'How do I keep the rest of the contract text selectable if I need to compress the signed page?',
        answer:
          'Compress only the single-page signed PDF in Compress PDF before merging it with the untouched contract pages. Compressing after merging would rasterize every page in the document.',
      },
      {
        question: 'Why does the signed page look slightly wider or narrower than the other pages in the PDF viewer?',
        answer:
          'That happens if the photo was converted using Fit to image size instead of matching the contract’s paper size. Re-run JPG to PDF with Page size set to A4 or US Letter (matching the original contract) and Portrait orientation.',
      },
      {
        question: 'Are confidential contracts uploaded to any server when using AJN PDF?',
        answer:
          'No. Split PDF, JPG to PDF, Merge PDF, and Compress PDF all execute locally inside your browser tab, so sensitive agreements and signatures stay strictly on your device.',
      },
    ],
  },
];
