import type { BlogDraft } from './blogDraftsPart1';

export const BLOG_DRAFTS_PART_2: BlogDraft[] = [
  {
    status: 'draft',
    slug: 'pdf-vs-image-which-format-should-you-use-for-resume-uploads',
    title: 'PDF vs Image: Which Format Should You Use for Resume Uploads?',
    seoTitle: 'PDF vs Image: Best Format for Resume Uploads | AJN PDF',
    seoDescription:
      'Compare PDF and JPG/PNG formats for job portals, recruiter emails, and Applicant Tracking Systems (ATS), and learn how to prepare a clean, compact resume PDF.',
    excerpt:
      'Submitting a resume as a JPG screenshot or scanned image can hurt readability and ATS parsing. Learn when PDF is the right choice and how to fix common resume file problems.',
    category: 'Formats',
    author: 'Anjan Kumar',
    publishedAt: '',
    publishedIso: null,
    modifiedAt: '',
    modifiedIso: null,
    readTime: '7 min read',
    relatedToolPath: '/merge-pdf',
    relatedToolName: 'Open Merge PDF',
    internalLinks: [
      { label: 'Merge PDF', path: '/merge-pdf' },
      { label: 'Split PDF', path: '/split-pdf' },
      { label: 'Compress PDF', path: '/compress-pdf' },
      { label: 'Text to PDF', path: '/text-to-pdf' },
      { label: 'PDF to JPG', path: '/pdf-to-jpg' },
    ],
    relatedSlugs: [
      'pdf-vs-jpg-which-format-should-you-use-and-when',
      'how-to-make-a-pdf-smaller-for-online-form-and-portal-uploads',
    ],
    sections: [
      {
        heading: 'Why file format matters before a recruiter ever reads your resume',
        paragraphs: [
          'Job seekers spend hours refining project bullet points, tightening work history, and checking spelling—yet a surprising number of applications stumble at the final export step. Uploading a resume saved as a JPG screenshot, a phone photo of a printed CV, or a heavy multi-megabyte scanned PDF can cause real problems on hiring portals and inside recruiter inboxes.',
          'Understanding how recruitment portals, email clients, and Applicant Tracking Systems (ATS) handle PDF files versus image files (JPG or PNG) helps ensure your resume opens cleanly, remains searchable, and fits comfortably under upload limits.',
        ],
      },
      {
        heading: 'How a text-based PDF protects layout and ATS readability',
        paragraphs: [
          'A standard digital PDF exported directly from a word processor, document editor, or plain-text generator stores every character as selectable vector text alongside exact page geometry (typically A4 or US Letter). That gives a text-based PDF three decisive advantages for job applications.',
          'First, automated ATS software used by employers and campus placement portals extracts text directly from the PDF text stream to match skills, job titles, degrees, and contact details. Second, recruiters can highlight and copy your email address, phone number, or portfolio link—and click embedded hyperlinks directly—without manually retyping anything. Third, multi-page resumes stay bound together in a single ordered document that prints cleanly on office laser printers without shifted margins or substituted fonts.',
        ],
      },
      {
        heading: 'Why JPG or PNG images usually fail for resume uploads',
        paragraphs: [
          'A JPG or PNG file is purely a flat grid of colored pixels. Even if your name and experience look sharp to human eyes, an image file contains zero selectable text characters. Most corporate job portals reject .jpg and .png files in the resume upload field outright, restricting uploads to .pdf or .docx.',
          'Even when a form or messaging channel does accept an image, sending a resume as a JPG creates unnecessary friction: ATS parsers cannot read standard bitmap pixels without running Optical Character Recognition (OCR), links are dead, text blurs when zoomed on a large monitor, and a two-page resume breaks into two separate image attachments that can arrive out of order. The only times a JPG version of a resume makes sense are when an online portfolio gallery explicitly asks for a visual thumbnail preview, or when sharing a quick visual draft for layout feedback on WhatsApp—for which PDF to JPG (/pdf-to-jpg) can generate a crisp preview image while you keep your master PDF for actual applications.',
        ],
      },
      {
        heading: 'The hidden trap: image-only PDFs vs true text PDFs',
        paragraphs: [
          'Not every file ending in .pdf is searchable. If you photograph a printed resume with a smartphone and convert the photo with JPG to PDF, or if you design a resume in an image editor and export a flattened bitmap PDF, the resulting file is an image-only PDF. It opens in a PDF viewer, but you cannot drag your mouse cursor across the words to copy text.',
          'Here is a five-second test to run before submitting any resume PDF: open the file in Chrome, Edge, Safari, or your PDF reader, press Ctrl+A (or Cmd+A on Mac), and try highlighting one line of text. If you can highlight individual words and copy-paste them cleanly into a blank notepad, your resume is a true text-based PDF. If the entire page selects as one single blue rectangle—or nothing highlights at all—the file is rasterized image data and should be re-exported directly as text from your document editor.',
        ],
      },
      {
        heading: 'Practical workflows for assembling and sizing resume PDFs safely',
        paragraphs: [
          'Several common resume tasks can be completed safely in your browser without damaging selectable text. If a job portal offers a single upload slot and asks for a cover letter plus resume (or resume plus academic certificates), combine them using Merge PDF (/merge-pdf). Because Merge PDF copies PDF page objects losslessly with pdf-lib, every page of your digital resume stays selectable and sharp.',
          'If your exported resume accidentally spilled over onto an empty third page—or if you want to remove an outdated annexure from a placement dossier—trim the unwanted page cleanly with Split PDF (/split-pdf). If you maintain a clean, ATS-friendly plain-text resume or project summary and want a lightweight, strictly text-based PDF with zero formatting clutter, Text to PDF (/text-to-pdf) generates a compact vector-text PDF directly in your browser.',
          'What if your resume PDF includes a high-resolution portrait photo or portfolio graphics that push the file over a portal’s size limit? Before using raster compression, try reducing the embedded photo resolution inside your word processor and re-exporting a text PDF first. Use Compress PDF (/compress-pdf) specifically when a scanned certificate packet or image-heavy portfolio PDF needs to shrink under a tight cap—picking Best Quality (1.5x / 88%), Balanced (1.0x / 72%), Maximum (0.7x / 50%), or Manual Target Size (KB/MB).',
        ],
      },
      {
        heading: 'Important limitations to remember before applying',
        paragraphs: [
          'Because client-side compression in Compress PDF renders pages onto an HTML5 Canvas as JPEG images, running a text-based resume through Compress PDF will convert its selectable text into non-selectable page images and flatten clickable LinkedIn or GitHub links. For that reason, avoid running a pure text resume through canvas compression if the employer uses an ATS—keep the original text-based export whenever it already fits the portal’s size cap.',
          'Finally, always check each employer’s stated file rules: while a clean text-based PDF works across most hiring workflows, some staffing agencies explicitly request an editable Word document (.docx). Follow the instructions on the application form and name your file professionally (such as anjan-kumar-resume.pdf).',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is PDF always better than JPG for uploading a resume?',
        answer:
          'Yes, for job applications a text-based PDF is far better than JPG or PNG. PDF keeps layout identical across devices, holds multiple pages in one file, preserves clickable links, and lets Applicant Tracking Systems read your text directly.',
      },
      {
        question: 'Should I run my text-based resume through Compress PDF before uploading?',
        answer:
          'Only if you have no other way to meet a strict size limit on an image-heavy portfolio or scanned packet. Canvas-based compression turns pages into JPEG images, which makes text non-selectable and can prevent ATS software from reading your resume.',
      },
      {
        question: 'Does merging my cover letter and resume in Merge PDF affect ATS readability?',
        answer:
          'No. Merge PDF copies the original PDF page structures directly with pdf-lib without converting pages into images, so selectable text and fonts remain intact.',
      },
      {
        question: 'When is converting a resume PDF to JPG actually useful?',
        answer:
          'Converting a resume page with PDF to JPG (/pdf-to-jpg) is helpful when you want to share a quick layout preview in a chat group or post a portfolio graphic where PDF files are not displayed inline.',
      },
    ],
  },
  {
    status: 'draft',
    slug: 'why-client-side-pdf-tools-can-offer-better-file-privacy',
    title: 'Why Client-Side PDF Tools Can Offer Better File Privacy',
    seoTitle: 'Why Client-Side PDF Tools Offer Better File Privacy | AJN PDF',
    seoDescription:
      'Learn how client-side browser PDF tools process documents locally without uploading them to remote servers, how to verify zero-upload claims, and what limits still apply.',
    excerpt:
      'Many everyday documents—salary slips, leases, tax filings, and ID scans—are too sensitive to upload casually. Learn how client-side PDF processing reduces exposure and how to test it yourself.',
    category: 'Privacy and Safety',
    author: 'Anjan Kumar',
    publishedAt: '',
    publishedIso: null,
    modifiedAt: '',
    modifiedIso: null,
    readTime: '7 min read',
    relatedToolPath: '/merge-pdf',
    relatedToolName: 'Try Client-Side PDF Tools',
    internalLinks: [
      { label: 'Merge PDF', path: '/merge-pdf' },
      { label: 'Split PDF', path: '/split-pdf' },
      { label: 'Compress PDF', path: '/compress-pdf' },
      { label: 'Privacy Policy', path: '/privacy-policy' },
      { label: 'About AJN PDF', path: '/about' },
    ],
    relatedSlugs: [
      'is-it-safe-to-use-online-pdf-tools-what-to-check',
      'how-to-merge-pdf-files-on-your-phone-android-and-iphone',
    ],
    sections: [
      {
        heading: 'The hidden privacy risk inside routine PDF tasks',
        paragraphs: [
          'Think about the kinds of PDFs most people merge, split, or compress during an ordinary month: monthly salary slips, bank statements, income tax returns, rental agreements, medical lab reports, academic transcripts, and scanned identity documents. These files routinely contain permanent account numbers, home addresses, phone numbers, account balances, and personal signatures.',
          'When a user opens a traditional server-based online PDF website and selects one of these files, the browser uploads the entire document over the internet to remote cloud storage so backend software can process it. Even when a provider uses HTTPS encryption in transit and states that uploaded files are deleted automatically after one or two hours, your private document still leaves your device, passes through external servers, and temporarily depends on third-party infrastructure, access rules, and cleanup scripts.',
        ],
      },
      {
        heading: 'How client-side PDF processing changes the data flow',
        paragraphs: [
          'Client-side (in-browser) PDF tools reverse that architecture completely. Instead of sending your document to a remote computer where the software lives, the website sends lightweight JavaScript libraries (such as pdf-lib for assembling and extracting PDFs, Mozilla’s pdf.js for rendering pages, and JSZip for packaging multi-file outputs) into your own browser tab.',
          'Once the webpage finishes loading, selecting a file triggers the browser’s local File API. Your laptop or smartphone reads the file bytes straight from local storage into temporary browser tab RAM, runs the merge, split, compression, or conversion on your own processor, and creates a local Blob object that saves straight to your Downloads folder. Zero bytes of your PDF or image leave your device over the network, and when you reset the tool or close the tab, temporary memory and object URLs are released.',
        ],
      },
      {
        heading: 'Why local execution reduces—rather than eliminates—every privacy risk',
        paragraphs: [
          'Being honest about privacy means explaining both what client-side processing prevents and what it does not magically solve. Processing locally eliminates server-side data breaches of uploaded documents, removes the risk of forgotten temporary files sitting in a remote storage bucket, and prevents third-party server operators from viewing, logging, or indexing the contents of your paperwork.',
          'However, local processing does not replace basic device hygiene. Your browser still makes normal web requests to load the site’s HTML, CSS, JavaScript, and fonts—and standard hosting servers log basic connection metadata such as IP address and page URLs (documented clearly in the AJN PDF Privacy Policy at /privacy-policy). Furthermore, if you use a shared computer at an office, library, or cyber cafe, any file you download stays in that computer’s local Downloads folder until you manually delete it and clear browser history. Client-side architecture protects your file in transit and on remote servers, while you remain in control of your local device.',
        ],
      },
      {
        heading: 'How anyone can verify whether a PDF website actually uploads files',
        paragraphs: [
          'You never have to take a website’s privacy banner on faith. Modern desktop browsers include built-in inspection tools that let you verify local execution in under a minute.',
          'Step 1: Open any AJN PDF tool—such as Merge PDF (/merge-pdf), Split PDF (/split-pdf), or Compress PDF (/compress-pdf)—and let the page finish loading. Step 2: Press F12 (or right-click anywhere and click Inspect) to open Developer Tools, then click the Network tab and clear the request log. Step 3: Add a sample PDF, run the merge or split, and download the output while watching the Network panel.',
          'On a server-based website, you will immediately see an outgoing POST or PUT request carrying your document’s megabytes to a remote API endpoint, followed by a download request pulling the finished file back. On a genuine client-side tool, the only network activity you may see the first time a tool runs is fetching the static JavaScript library bundle (such as the pdf.js worker file)—never any request uploading your document bytes. You can also test this directly by loading a tool page, disconnecting Wi-Fi or enabling Airplane Mode, and processing a local PDF completely offline.',
        ],
      },
      {
        heading: 'Practical trade-offs of running PDF tools on your own device',
        paragraphs: [
          'Keeping all computation inside the browser tab involves real engineering trade-offs that every user should understand. Because your own phone or laptop CPU and RAM perform the work instead of a large data-center server, file sizes and rendering loads have to be bounded to keep tabs stable. That is why AJN PDF enforces a 100 MB per-file ceiling across tools, displays up to the first 48 visual thumbnails in Split PDF (while still allowing range extraction across every page), caps rendered canvases at 4096 pixels on the longest edge in Compress PDF and PDF to JPG, and downscales oversized photos above 3000 pixels in JPG to PDF.',
          'In addition, browser-side compression works by rendering pages onto an HTML5 Canvas as JPEG images (using Best Quality at 1.5x / 88%, Balanced at 1.0x / 72%, Maximum at 0.7x / 50%, or Manual KB/MB targeting), which trades selectable text for reliable local size reduction. For everyday merging, splitting, image conversion, plain-text PDF creation, and upload compression, these trade-offs give most users a strong balance of speed, zero-upload privacy, and predictability.',
        ],
      },
    ],
    faqs: [
      {
        question: 'If AJN PDF runs locally, why does my browser still need internet to open the site?',
        answer:
          'Your browser needs an internet connection to fetch the website pages and JavaScript tool bundles from the web host. Once the tool is loaded in your tab, your actual PDF and image files are read and processed strictly in local device memory without uploading document data.',
      },
      {
        question: 'Can AJN PDF recover a file if I accidentally close my browser tab?',
        answer:
          'No. Because your documents are never uploaded to or stored on any server, AJN PDF has no copy of your files. Your original file remains untouched on your own device, and you can simply reopen the tool and run the task again.',
      },
      {
        question: 'Does a client-side PDF tool protect my files on a shared or public computer?',
        answer:
          'Client-side processing prevents remote server uploads, but downloaded files are still saved to the local computer’s Downloads folder. On any shared device, delete your source and output files from Downloads and empty the Recycle Bin before logging out.',
      },
      {
        question: 'Can I verify zero-upload behavior without installing special software?',
        answer:
          'Yes. Open your browser’s Developer Tools (F12), switch to the Network tab, and process a test PDF—you will see no outgoing request transmitting your file data. You can also test offline after the tool scripts have loaded.',
      },
    ],
  },
  {
    status: 'draft',
    slug: 'troubleshooting-pdf-merge-problems-and-password-protected-files',
    title: 'Troubleshooting PDF Merge Problems and Password-Protected Files',
    seoTitle: 'Fix PDF Merge Problems & Password-Protected Files | AJN PDF',
    seoDescription:
      'Solve the most common PDF merging errors—password-locked statements, corrupted files, mismatched page sizes, and mobile browser memory limits—step by step.',
    excerpt:
      'Blocked by a password-protected bank statement, a file that will not load, or uneven page widths after merging? Follow these clear fixes to combine PDFs smoothly.',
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
      { label: 'Merge PDF', path: '/merge-pdf' },
      { label: 'Split PDF', path: '/split-pdf' },
      { label: 'JPG to PDF', path: '/jpg-to-pdf' },
      { label: 'Compress PDF', path: '/compress-pdf' },
    ],
    relatedSlugs: [
      'how-to-merge-pdf-files-on-your-phone-android-and-iphone',
      'how-to-split-a-pdf-and-extract-specific-pages',
    ],
    sections: [
      {
        heading: 'Why combining PDFs fails even when every file opens fine on its own',
        paragraphs: [
          'Combining three or four documents into one packet usually takes a few seconds, yet every so often a single stubborn PDF halts the entire batch. A bank statement opens normally when you double-click it, or a downloaded invoice displays cleanly in Chrome, yet the merger rejects it with an error message—or produces a combined file with oddly sized pages.',
          'Almost every PDF merging failure traces back to one of five concrete technical causes: password or owner encryption, a damaged or misnamed file that is not actually a valid PDF, file size or mobile RAM limits, mixed page dimensions across sources, or complex interactive forms and digital signatures. Knowing which cause applies lets you fix the issue in a couple of minutes without risking private documents on questionable sites.',
        ],
      },
      {
        heading: 'Problem 1: Password-protected or owner-restricted PDFs',
        paragraphs: [
          'This is the single most common obstacle in India and worldwide. Monthly bank statements, credit card bills, insurance policy schedules, mutual fund summaries, and e-tax documents are routinely encrypted with a user password (such as a combination of your name and date of birth). Some official portals also apply "owner permissions" encryption that lets you view the PDF without typing a password while blocking external software from copying or assembling its pages.',
          'Client-side PDF tools like AJN PDF Merge PDF (/merge-pdf) inspect each file locally and refuse to guess passwords or bypass encryption. To merge an encrypted PDF legitimately when you already have the right to access it, open the document in Chrome, Edge, Safari, or your device’s built-in PDF viewer, enter your password so the pages display, and choose Print -> Save as PDF (on desktop or Android) or Share -> Print -> Save to Files (on iPhone). That creates a clean, unlocked copy on your device that loads smoothly into Merge PDF.',
        ],
      },
      {
        heading: 'Problem 2: Damaged headers, incomplete downloads, or renamed non-PDF files',
        paragraphs: [
          'Sometimes a file ends with .pdf in your Downloads folder yet triggers an "invalid or corrupted PDF" message when added to the queue. Every genuine PDF begins with the ASCII header signature %PDF-. If a weak mobile connection cut off a portal download halfway, the file may be truncated or may actually contain an HTML "Session Expired" error page saved with a .pdf filename.',
          'Test the suspect file by trying to open it directly in a fresh browser tab. If your browser displays an error instead of your document, re-download the file from the original source. Similarly, if one of your items is actually a camera photo (.jpg, .png, or .webp) of a receipt or ID card, Merge PDF will reject it because it accepts PDF documents only—convert those images into a PDF page first using JPG to PDF (/jpg-to-pdf), then combine the resulting PDF with your other documents.',
        ],
      },
      {
        heading: 'Problem 3: Oversized files and mobile browser memory limits',
        paragraphs: [
          'Because AJN PDF merges documents strictly inside your browser tab memory with zero server uploads, each individual file is capped at 100 MB, and total batch capacity depends on your device’s available RAM. Trying to combine twelve heavy 25 MB camera-scanned PDFs simultaneously on an entry-level smartphone can cause the mobile browser tab to slow down or reload.',
          'Three practical workarounds solve large batches cleanly. First, close unneeded background browser tabs before merging. Second, if a source PDF contains unneeded pages, trim it down first with Split PDF (/split-pdf) so you are not carrying dead weight into memory. Third, if oversized scanned PDFs are pushing total size too high, shrink heavy individual scans first in Compress PDF (/compress-pdf)—using Best Quality (1.5x / 88%) or Balanced (1.0x / 72%)—before combining them, or merge the batch in two halves on a desktop computer.',
        ],
      },
      {
        heading: 'Problem 4: Mismatched page widths, sideways sheets, and mixed orientations',
        paragraphs: [
          'Users occasionally finish a merge, open merged.pdf, and worry that the tool distorted their layout because page 3 looks much wider or smaller than page 2. In reality, lossless merging with pdf-lib preserves the exact physical dimensions of every source page—so combining an A4 vertical invoice (595 × 842 pt) with a wide 16:9 presentation slide or a landscape spreadsheet export naturally creates mixed page widths inside the same PDF.',
          'For on-screen reading, mixed page sizes are normal and harmless. If you plan to print the merged packet neatly on uniform A4 paper, enable "Fit to printable area" (or "Fit to paper") in your print dialog. If one of your source files was converted from a sideways photo, rotate it upright inside JPG to PDF before converting and re-merging.',
        ],
      },
      {
        heading: 'Problem 5: Interactive XFA forms, bookmarks, and digital signatures',
        paragraphs: [
          'Certain government tax utilities and legacy enterprise portals generate dynamic XFA PDF forms or apply cryptographic digital signatures (such as DSC or eSign certificates showing a green verification tick). Copying pages from those specialized files into a brand-new PDF container can flatten interactive XFA fields, drop document-level outline bookmarks, or invalidate cryptographic signatures because the original signed byte range changes.',
          'When preserving a cryptographic digital signature is legally mandatory, submit that signed PDF as its own untouched standalone file rather than merging it with other paperwork. Always inspect your finished merged.pdf inside the built-in AJN PDF Preview modal before sharing or uploading it to confirm every page, order, and visual detail looks right.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why does Merge PDF say a file is password protected when I did not enter a password to view it?',
        answer:
          'Some PDFs use owner-permission encryption that allows viewing without a prompt while locking page copying and merging. Opening the file in your browser and choosing Print -> Save as PDF usually produces an unlocked copy if printing is permitted.',
      },
      {
        question: 'Can I merge a JPG photo directly with a PDF inside Merge PDF?',
        answer:
          'No. Merge PDF accepts valid PDF files only. First convert your JPG, PNG, or WebP images into a PDF using JPG to PDF (/jpg-to-pdf), then combine that PDF with your other PDF documents in Merge PDF.',
      },
      {
        question: 'Will merging PDFs invalidate a digitally signed certificate or eSign tick?',
        answer:
          'Yes. Cryptographic signatures verify the exact unmodified bytes of the original file, so copying a signed page into a new merged PDF invalidates the digital signature. Keep cryptographically signed documents separate when signature verification is required.',
      },
      {
        question: 'What is the maximum file size I can add to Merge PDF?',
        answer:
          'Each individual PDF file can be up to 100 MB. Because all merging runs inside local browser RAM, combining very large multi-file batches works best on a desktop browser or after trimming unnecessary pages with Split PDF.',
      },
    ],
  },
];
