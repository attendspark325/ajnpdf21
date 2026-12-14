export type BlogCategory = 'Guides' | 'Privacy and Safety' | 'Formats';

export const BLOG_CATEGORIES: readonly BlogCategory[] = [
  'Guides',
  'Privacy and Safety',
  'Formats',
] as const;

export interface BlogPost {
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  excerpt: string;
  category: BlogCategory;
  author: string;
  publishedAt: string;
  publishedIso: string;
  modifiedAt: string;
  modifiedIso: string;
  readTime: string;
  relatedToolPath: string;
  relatedToolName: string;
  relatedSlugs: [string, string];
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
}

export const BLOG_POSTS_PART_1: BlogPost[] = [
  {
    slug: 'how-to-compress-a-pdf-to-under-100kb-without-losing-quality',
    title: 'How to Compress a PDF to Under 100KB Without Losing Quality',
    seoTitle: 'Compress PDF Under 100KB Without Losing Quality | AJN PDF',
    seoDescription:
      'Learn practical steps to shrink bulky PDFs toward strict kilobyte upload limits while keeping text and signatures legible.',
    excerpt:
      'Understand why some PDFs exceed strict upload caps and follow a step-by-step workflow to reduce file size while keeping text readable.',
    category: 'Guides',
    author: 'Anjan Kumar',
    publishedAt: 'November 25, 2026',
    publishedIso: '2026-11-25',
    modifiedAt: 'November 28, 2026',
    modifiedIso: '2026-11-28',
    readTime: '6 min read',
    relatedToolPath: '/compress-pdf-to-100kb',
    relatedToolName: 'Open Compress PDF to 100 KB',
    relatedSlugs: [
      'how-to-make-a-pdf-smaller-for-online-form-and-portal-uploads',
      'how-pdf-compression-works-images-fonts-and-why-file-sizes-differ',
    ],
    sections: [
      {
        heading: 'Why strict kilobyte upload caps still appear on online portals',
        paragraphs: [
          'When you apply for a civil service examination, submit an academic transcript, upload a scanned identity document, or complete an insurance claim, you frequently encounter an upload field with a tight kilobyte ceiling. Seeing a rejection banner that says your document exceeds a 100 KB or 200 KB cap can be frustrating when the PDF on your desktop or phone weighs several megabytes.',
          'Institutional portals keep tight attachment limits because their databases store millions of individual submissions over many years and their review screens need to load quickly for staff working on standard office connections. At the same time, modern phone cameras and flatbed scanners capture far more pixel data than a single screen or standard paper sheet requires. Bridging that gap takes a methodical approach rather than blindly re-saving a file over and over.',
        ],
      },
      {
        heading: 'What actually consumes bytes inside a PDF document',
        paragraphs: [
          'Before you try to squeeze a document under a strict kilobyte ceiling, it helps to examine what kind of data is inside the file. A PDF container can hold two fundamentally different types of page content: vector instructions (such as selectable characters, font glyphs, and mathematical lines exported from a word processor) and raster images (such as photographs, camera scans, and embedded logos made of pixel grids).',
          'Pure digital text uses very little storage space. A single-page letter exported directly from a word processor using standard fonts often weighs only a few dozen kilobytes without any additional compression. What drives a one-page or two-page document into multiple megabytes is almost always high-resolution color imagery—either a full-page photograph captured by a smartphone camera or an uncompressed graphic pasted into the header.',
          'Page count is the second major factor. Every page that is converted or scanned adds its own image data stream to the total file size. If a portal only requires the summary page and signature sheet of a multi-page agreement, trying to cram ten unnecessary pages into a tiny file budget forces every page to use heavy compression, making small lettering hard to read.',
        ],
      },
      {
        heading: 'Step 1: Trim unneeded pages before compressing',
        paragraphs: [
          'The single most effective way to keep text sharp while hitting a low kilobyte target is reducing the number of pages that share your byte budget. Open your PDF and check the instructions on the application form or submission checklist. If you only need page 1 and page 4 out of an eight-page packet, do not compress the full eight-page file.',
          'Instead, open the Split PDF tool on AJN PDF first. Select your document, stay on the Extract page ranges tab, type the exact pages you need (for example, 1, 4), check the option to combine selected ranges into one single PDF file, and download that trimmed document. Starting with fewer pages gives the compressor much more room per page to preserve readable lettering.',
        ],
      },
      {
        heading: 'Step 2: Choose Auto presets or a Manual Target Size in AJN PDF',
        paragraphs: [
          'Next, open Compress PDF and select your trimmed document. Our client-side compressor processes files locally inside your browser tab by rendering each page onto an HTML5 Canvas with Mozilla’s pdf.js engine, encoding that canvas as a JPEG image, and placing the image into a fresh PDF container with pdf-lib. You can pick either Auto mode or Manual Target Size depending on how strict your upload limit is.',
          'When an upload portal states a strict 100 KB or 200 KB cap, switch to Manual Target Size, enter your exact ceiling in KB or MB (for example, 95 KB to stay safely under 100 KB), and click Compress PDF. The local calibration engine tests rendering scales and JPEG quality to fit beneath your target while preserving as much visual clarity as possible. You can then open the built-in PDF preview at 100% zoom to confirm that names, dates, and reference numbers remain sharp.',
          'If you prefer preset controls, Auto mode offers three tuned setups: Best Quality (1.5x scale at 88% JPEG quality) for official contracts and fine print, Balanced (1.0x scale at 72% JPEG quality) for everyday document sharing, and Maximum Compression (0.7x scale at 50% JPEG quality) for aggressive byte reduction on single-page or two-page scans.',
        ],
      },
      {
        heading: 'Common mistakes that ruin readability or increase file size',
        paragraphs: [
          'A frequent mistake is compressing an already-compressed file a second or third time. Once a page has been converted to a 0.7x JPEG image, running that output back through the same preset will not uncover hidden space—it only introduces additional JPEG block artifacts around letters. Always click Start over and test presets against your clean original file.',
          'Another mistake is photographing a paper page at an angle in dim indoor light before converting it to a PDF. Dark gray shadows and uneven lighting patterns across the background force the JPEG encoder to spend thousands of bytes describing background noise instead of the dark ink of the letters. Placing the paper under bright, even window light and cropping out the surrounding desk surface before generating the PDF yields a much smaller, cleaner file.',
          'Finally, remember that pure vector text PDFs that are already under 100 KB rarely benefit from canvas-based compression. Because canvas compression replaces lightweight character codes with a full-page JPEG image, a tiny text-only PDF can actually grow larger when rasterized. AJN PDF guards against this automatically: if the newly generated byte array is equal to or larger than your original file, our tool discards the larger output and returns your original file unchanged with an informational notice.',
        ],
      },
      {
        heading: 'Honest limitations to keep in mind before submitting',
        paragraphs: [
          'Because our browser compressor works by rendering pages to JPEG images, text inside a compressed output file is no longer selectable or searchable with a cursor, and embedded hyperlinks are flattened. Always keep your original uncompressed PDF saved in your personal folder, and use the compressed copy specifically for the upload field that requires a small file.',
          'In addition, a multi-page color brochure or a twenty-page scanned contract cannot physically fit into 100 KB without reducing resolution to the point where body text becomes illegible. A target under 100 KB is realistic for a one-page or two-page document with clean backgrounds, whereas longer multi-page scans generally require a portal limit in the megabyte range or must be split into separate parts.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-merge-pdf-files-on-your-phone-android-and-iphone',
    title: 'How to Merge PDF Files on Your Phone (Android and iPhone)',
    seoTitle: 'Merge PDF Files on Android & iPhone Free | AJN PDF',
    seoDescription:
      'Combine multiple PDFs on iPhone or Android directly in Safari or Chrome without installing an app or uploading private files.',
    excerpt:
      'Follow a practical mobile workflow to gather PDFs from email or chat apps, arrange their exact page sequence, and combine them in your mobile browser.',
    category: 'Guides',
    author: 'Anjan Kumar',
    publishedAt: 'November 25, 2026',
    publishedIso: '2026-11-25',
    modifiedAt: 'November 28, 2026',
    modifiedIso: '2026-11-28',
    readTime: '6 min read',
    relatedToolPath: '/merge-pdf',
    relatedToolName: 'Open Merge PDF',
    relatedSlugs: [
      'how-to-scan-documents-with-your-phone-and-turn-them-into-a-single-pdf',
      'is-it-safe-to-use-online-pdf-tools-what-to-check',
    ],
    sections: [
      {
        heading: 'Why combining PDFs on a smartphone often trips people up',
        paragraphs: [
          'A large share of everyday paperwork now arrives while you are away from a desktop computer. An employer sends an onboarding form by email, a bank statement downloads from a mobile app, and a landlord asks for a single combined PDF containing your signed lease page and proof of address. Opening and reading each of those files on an Android phone or iPhone is simple, yet joining them into one file can feel surprisingly complicated.',
          'Searching an app store for a PDF combiner frequently returns large utility apps that ask for account registration or paid subscriptions before exporting a single document. Meanwhile, mobile operating systems scatter downloaded attachments across separate app sandboxes—one file sitting inside an email thread, another inside a messaging chat, and a third in the browser download list. Solving both problems takes a tidy folder habit and a browser tool that runs directly on your device.',
        ],
      },
      {
        heading: 'Step 1: Collect your PDFs into one accessible folder on iOS or Android',
        paragraphs: [
          'Before you open any web tool on a phone, spend thirty seconds saving every PDF you plan to combine into one directory. When files live in the same folder, your phone’s system file picker lets you select them quickly without jumping back and forth between apps.',
          'On an iPhone or iPad, open each PDF attachment in Mail, Messages, or WhatsApp, tap the Share icon (the square with an upward arrow), and tap Save to Files. Choose a clear location such as the Downloads folder or a temporary folder inside On My iPhone. Giving each file a recognizable name—like 01-cover.pdf and 02-statement.pdf—makes verifying the order much easier on a small screen.',
          'On an Android phone, tap the download icon on each attachment in Gmail, Chrome, or your messaging app so the files land in your device’s main Downloads directory. You can open the built-in Files by Google app (or My Files on Samsung devices) and check the Downloads tab to confirm all the documents you need are sitting side by side and end with the .pdf extension.',
        ],
      },
      {
        heading: 'Step 2: Add and inspect your files in AJN PDF Merge',
        paragraphs: [
          'Open Safari on iOS or Chrome on Android and navigate to the Merge PDF page on AJN PDF. Tap the Select PDF files button. On iPhone, the system menu typically offers Photo Library, Take Photo, and Choose Files—always tap Choose Files when selecting PDF documents, because the Photo Library only holds images. On Android, the system document picker opens directly to your recent downloads.',
          'Select two or more PDFs. If your phone picker only selects one file when you tap it, do not worry: once the first file loads into the queue, tap the Add PDFs button at the top of the workspace list to pick your second and third documents. As each file is added, AJN PDF checks that it is under the 100 MB per-file limit, verifies its %PDF- header bytes in local memory, counts its pages, and renders a small thumbnail preview of its first page.',
        ],
      },
      {
        heading: 'Step 3: Reorder files accurately on a touchscreen',
        paragraphs: [
          'The top-to-bottom sequence displayed in the queue determines the exact page order of your finished merged.pdf. On a desktop monitor with a mouse, dragging rows by their grip handle is natural. On a mobile touchscreen, however, a long drag gesture can occasionally feel finicky or compete with vertical page scrolling.',
          'To make touchscreen ordering reliable, every row in AJN PDF Merge includes dedicated Move up and Move down arrow buttons right next to the trash icon, sized with touch-friendly tap targets. Tap the up arrow on a row to move that file one position higher in the packet, or tap the down arrow to move it lower. If you accidentally added a draft you do not need, tap the trash button on that row to remove it and watch the total page counter update immediately.',
        ],
      },
      {
        heading: 'Step 4: Merge locally and locate merged.pdf on your phone',
        paragraphs: [
          'Once at least two PDFs are arranged in the proper sequence, tap Merge PDFs. Your phone’s browser copies the page structures from each source file into a new PDF container using pdf-lib inside local tab memory. Because no file is uploaded over your cellular connection or public Wi-Fi network, merging uses zero mobile data beyond loading the webpage itself, and private records remain on your phone.',
          'When the green completion screen appears, tap Download merged.pdf. On iPhone Safari, confirm the Download prompt if asked, then tap the small downward arrow icon next to the address bar (or open the Files app and go to the Recents or Downloads tab) to open or share your combined file. On Android Chrome, the file saves straight to your Downloads folder and a notification banner offers to open it immediately.',
        ],
      },
      {
        heading: 'Troubleshooting common mobile merging issues and limits',
        paragraphs: [
          'If you try to add a file and see an error stating that the PDF is password protected, the source file has encryption enabled. Monthly bank statements and tax slips downloaded on mobile frequently use your date of birth or account number as an open password. Open that statement in your phone’s system viewer first, enter the password, use Print or Save as PDF to create an unlocked copy, and then add the unlocked copy to the merger.',
          'What if one of the items you need to combine is a camera photo of a receipt (.jpg or .png) rather than a .pdf? Merge PDF accepts only valid PDF documents. If you have photos to include, open the JPG to PDF tool on AJN PDF first, convert those photos into a PDF page, download that file, and then join it with your other PDFs in Merge PDF.',
          'Finally, keep device memory in mind. Mobile browsers enforce stricter per-tab RAM limits than desktop computers. While individual files up to 100 MB are accepted, combining many massive image-heavy documents at once on an older smartphone can exhaust tab memory. Closing background browser tabs before merging large packets helps your mobile browser finish cleanly.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-convert-jpg-to-pdf-for-free-step-by-step',
    title: 'How to Convert JPG to PDF for Free: Step by Step',
    seoTitle: 'Convert JPG to PDF for Free: Step by Step | AJN PDF',
    seoDescription:
      'Turn JPG, PNG, and WebP images into a properly formatted A4 or US Letter PDF in your browser with rotation, custom margins, and no watermarks.',
    excerpt:
      'Learn how to combine JPG photos, PNG screenshots, and WebP graphics into a clean PDF while controlling page size, orientation, and margins.',
    category: 'Guides',
    author: 'Anjan Kumar',
    publishedAt: 'November 25, 2026',
    publishedIso: '2026-11-25',
    modifiedAt: 'November 28, 2026',
    modifiedIso: '2026-11-28',
    readTime: '6 min read',
    relatedToolPath: '/jpg-to-pdf',
    relatedToolName: 'Open JPG to PDF',
    relatedSlugs: [
      'how-to-scan-documents-with-your-phone-and-turn-them-into-a-single-pdf',
      'pdf-vs-jpg-which-format-should-you-use-and-when',
    ],
    sections: [
      {
        heading: 'When converting images into a PDF is better than sending raw photos',
        paragraphs: [
          'Taking a quick photo or screenshot is the most common way people capture receipts, whiteboard notes, signed permission slips, and software bug reports. However, sending five or ten loose image files to an accounting department, client, or application portal often causes confusion. Email programs display inline images in unpredictable order, recipients have to save each image separately, and printing raw camera photos directly from an image viewer frequently clips edges or wastes paper.',
          'Converting your images into a single PDF document puts you in charge of presentation. Every image is placed on its own page in a locked sequence, rotated upright, and framed onto a consistent paper size so it looks the same on every laptop, tablet, phone, and office printer.',
        ],
      },
      {
        heading: 'Step 1: Add JPG, PNG, or WebP images to the workspace',
        paragraphs: [
          'Open the JPG to PDF tool on AJN PDF and drop your image files into the upload box, or click Select images to browse your device. Although the tool is named JPG to PDF after the most common photo extension, our converter accepts three widely used web and camera formats in the same batch: JPG (or JPEG), PNG, and WebP.',
          'As you add files, the tool checks each file’s size (up to 100 MB per image) and inspects the first magic bytes of the file buffer to confirm it is a genuine JPEG, PNG, or WebP image rather than a renamed file of another type. It also uses the browser’s createImageBitmap API with from-image orientation where supported so smartphone camera EXIF rotation flags are respected automatically when generating the initial preview.',
        ],
      },
      {
        heading: 'Step 2: Rotate sideways images and set your page sequence',
        paragraphs: [
          'Even when camera EXIF headers are read properly, photos taken while holding a phone horizontally over a flat desk are often saved 90 degrees or 180 degrees off upright. Instead of opening a separate photo editor to fix them before uploading, inspect the thumbnail on each row in the AJN PDF queue.',
          'Every image row includes a circular Rotate button. Clicking it rotates that image 90 degrees clockwise (cycling through 0, 90, 180, and 270 degrees) and updates the thumbnail preview immediately. Once every image stands upright, drag rows up or down—or use the arrow buttons—until the first item at the top of the list is your desired Page 1.',
        ],
      },
      {
        heading: 'Step 3: Choose between A4, US Letter, and Fit to image size',
        paragraphs: [
          'Above the image list, you will find three layout dropdowns: Page size, Orientation, and Margin. Choosing the right combination depends on whether your finished PDF is meant for physical paper printing or strictly on-screen reading.',
          'If your PDF might ever be printed on an office or home printer—or uploaded to a formal portal for taxes, HR, or education—choose A4 (210 × 297 mm, standard across India, Europe, and most of the world) or US Letter (8.5 × 11 inches, standard in the United States and Canada). Pair A4 or US Letter with Small margin (24 pt) or Big margin (48 pt). Adding a clean white margin around each image prevents physical printer rollers from cutting off text near the edge of the page.',
          'If you are bundling full-screen desktop screenshots, slide graphics, or digital illustrations meant only to be viewed on a screen, select Fit to image size and set Margin to No margin. In Fit to image mode, every PDF page is sized to match the exact dimensions of its corresponding image so there are no extra white bars on any side.',
          'When using A4 or US Letter, pay attention to the Orientation setting. Leaving Orientation on Auto (match image) tells the converter to inspect each image’s post-rotation width and height: tall images are placed on a portrait page, while wide images are placed on a landscape page. If you want every single sheet in the PDF to face the same direction regardless of image shape, switch Orientation to Portrait or Landscape.',
        ],
      },
      {
        heading: 'How transparency, large dimensions, and memory are handled',
        paragraphs: [
          'Two technical details often catch people off guard when converting PNG or WebP files to PDF: transparent backgrounds and ultra-high megapixel dimensions. Many PNG logos, diagrams, or dark-text screenshots have transparent backgrounds. If a transparent image is converted raw into JPEG or placed over an uninitialized background, transparent pixels can render solid black, turning black text completely unreadable. AJN PDF prevents this by filling the HTML5 Canvas with pure white (#FFFFFF) before drawing every image.',
          'Similarly, modern smartphones can shoot 48-megapixel photos measuring over 6000 × 8000 pixels. Embedding a dozen raw 8000-pixel bitmaps directly into a PDF in browser memory can crash a mobile tab and create an enormous file. To keep conversion smooth and output sizes reasonable, our converter automatically scales any image exceeding 3000 pixels on its longest edge down to 3000 pixels while preserving its exact aspect ratio.',
        ],
      },
      {
        heading: 'Limitations to know before converting',
        paragraphs: [
          'JPG to PDF accepts JPG/JPEG, PNG, and WebP files only. If your iPhone saves camera photos in Apple’s .heic format, or if you have .tiff or .svg files, export or share them as JPG or PNG on your device before selecting them here.',
          'Additionally, converting a photograph of a printed page into a PDF embeds that photograph as a raster image on the PDF page; it does not perform Optical Character Recognition (OCR). The text inside the photo will be clearly visible for reading and printing, but it will not be selectable with a cursor.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-split-a-pdf-and-extract-specific-pages',
    title: 'How to Split a PDF and Extract Specific Pages',
    seoTitle: 'Split a PDF & Extract Specific Pages Free | AJN PDF',
    seoDescription:
      'Learn three practical ways to divide a PDF in your browser: extract custom page ranges, split every page individually, or split into equal N-page chunks.',
    excerpt:
      'Whether you need to pull two signature pages out of a long contract or divide a batch scan into individual invoices, here is how to split PDFs cleanly.',
    category: 'Guides',
    author: 'Anjan Kumar',
    publishedAt: 'November 25, 2026',
    publishedIso: '2026-11-25',
    modifiedAt: 'November 28, 2026',
    modifiedIso: '2026-11-28',
    readTime: '6 min read',
    relatedToolPath: '/split-pdf',
    relatedToolName: 'Open Split PDF',
    relatedSlugs: [
      'how-to-merge-pdf-files-on-your-phone-android-and-iphone',
      'how-to-reduce-pdf-size-for-email-attachments',
    ],
    sections: [
      {
        heading: 'Why extracting only the necessary pages saves time and protects privacy',
        paragraphs: [
          'Multi-page PDF files frequently bundle far more information than a single recipient needs to see. An annual bank statement download might hold twelve months of transactions when a landlord only asked for the most recent month. A sixty-page vendor contract might only require you to return the initialed summary table on page 2 and the signature block on page 58. A sheet-fed office scanner might dump twenty separate single-page receipts into one giant file.',
          'Sending the entire master PDF in those situations forces the recipient to hunt through irrelevant pages, increases email attachment size, and risks exposing private details on pages that were never requested. Splitting a PDF lets you extract or divide the exact pages required while keeping your original file intact on your device.',
        ],
      },
      {
        heading: 'Mode 1: Extract specific page ranges (single PDF or separate files)',
        paragraphs: [
          'When you load a document into Split PDF on AJN PDF, the tool defaults to the Extract page ranges tab. Below the mode controls, pdf.js progressively renders visual thumbnails for up to the first 48 pages of your document. Having visual previews directly on the screen solves one of the oldest headaches in PDF work: the mismatch between a book’s printed footer numbers and the actual PDF page index caused by unnumbered title sheets or Roman-numeral introductions.',
          'You can select pages in two ways that stay synchronized with each other. First, you can click or tap individual page thumbnails in the grid to toggle them on and off. Second, you can type page numbers and hyphenated ranges separated by commas into the text field—for example, 1-3, 5, 8-10. Spaces around commas are handled automatically.',
          'Pay special attention to the checkbox labeled "Combine all selected ranges into one single PDF file" whenever you enter two or more comma-separated groups. If you leave that box unchecked, typing 1-3, 8-10 creates two separate PDF files (split-1.pdf containing pages 1 to 3, and split-2.pdf containing pages 8 to 10) packaged inside split-files.zip. If you check that box, those same pages (1, 2, 3, 8, 9, and 10) are joined into one continuous PDF that downloads directly without a ZIP wrapper.',
        ],
      },
      {
        heading: 'Mode 2: Split every page into standalone one-page PDFs',
        paragraphs: [
          'If you placed a stack of fifteen unrelated single-page invoices or certificates into an automatic document feeder, you end up with one 15-page PDF where every page belongs in a different folder. Typing "1, 2, 3, 4..." manually into a range box would be tedious.',
          'Clicking the Split every page tab tells AJN PDF to iterate through the entire document from page 1 to the final page and save each page into its own independent PDF container. When you click Split PDF, the tool packages all of those one-page documents (named split-1.pdf, split-2.pdf, and so on) into a single split-files.zip archive so your browser does not trigger fifteen separate download prompts.',
        ],
      },
      {
        heading: 'Mode 3: Split every N pages for uniform repeating packets',
        paragraphs: [
          'Many administrative workflows deal with multi-page records of a fixed length—for example, a 40-page PDF generated by batch-scanning twenty two-page employee forms back to back, or a 30-page export containing ten three-page delivery notes.',
          'Switching to the Split every N pages tab displays a numeric input labeled Number of pages per file. Enter 2 for two-page forms or 3 for three-page notes. If your document’s total page count does not divide evenly by N—for instance, splitting an 11-page PDF every 3 pages—the tool creates three 3-page files (pages 1–3, 4–6, and 7–9) and a final 2-page file containing the remaining pages (10–11).',
        ],
      },
      {
        heading: 'How range validation prevents common splitting mistakes',
        paragraphs: [
          'When people type page ranges quickly, small typos can easily produce the wrong packet. To prevent silent errors, our range parser validates your input before enabling the Split PDF button and displays an inline amber warning whenever something is off.',
          'First, every page number must be a whole integer between 1 and the total page count of the loaded PDF; entering 0 or a number higher than the document length is flagged immediately. Second, hyphenated ranges must run in ascending order from a smaller page number to a larger page number (such as 4-9); reversed ranges like 9-4 are rejected with a clear message. Third, overlapping or duplicate page numbers across groups (such as typing 1-4, 3-6) are flagged so you do not accidentally duplicate page 3 and page 4 in your output.',
        ],
      },
      {
        heading: 'Preserving quality and understanding technical limitations',
        paragraphs: [
          'Because Split PDF uses pdf-lib to copy page dictionaries directly from your source buffer into the new PDF buffer inside your browser, splitting is lossless for page content. Vector text remains crisp and selectable, original page dimensions are preserved, and embedded images are not re-compressed.',
          'There are a few honest limits to keep in mind. Password-protected PDFs must be unlocked before they can be loaded. For documents longer than 48 pages, the visual thumbnail grid only renders the first 48 pages to keep browser memory usage low, though typed range inputs work all the way to the last page. Finally, document-level outline bookmarks and cryptographic digital signatures are tied to the original full document structure and are not carried over into split subsets.',
        ],
      },
    ],
  },
  {
    slug: 'is-it-safe-to-use-online-pdf-tools-what-to-check',
    title: 'Is It Safe to Use Online PDF Tools? What to Check Before Uploading',
    seoTitle: 'Are Online PDF Tools Safe? Privacy Checklist | AJN PDF',
    seoDescription:
      'Understand the difference between server-based and client-side browser PDF tools, and learn practical checks before handling private documents.',
    excerpt:
      'Not all online PDF tools work the same way. Learn how to tell whether a website uploads your files to a remote server or processes them inside your browser.',
    category: 'Privacy and Safety',
    author: 'Anjan Kumar',
    publishedAt: 'November 25, 2026',
    publishedIso: '2026-11-25',
    modifiedAt: 'November 28, 2026',
    modifiedIso: '2026-11-28',
    readTime: '6 min read',
    relatedToolPath: '/merge-pdf',
    relatedToolName: 'Try Client-Side PDF Tools',
    relatedSlugs: [
      'how-pdf-compression-works-images-fonts-and-why-file-sizes-differ',
      'how-to-merge-pdf-files-on-your-phone-android-and-iphone',
    ],
    sections: [
      {
        heading: 'Why "online PDF tool" can mean two completely different architectures',
        paragraphs: [
          'When someone searches the web to combine two PDFs, extract a signature page, or shrink an attachment, almost every tool appears similar on the surface: a webpage with a button inviting you to select or drop a file. Underneath that button, however, online PDF utilities fall into two fundamentally different technical categories—server-side processing and client-side (in-browser) processing.',
          'Understanding which architecture a website uses is the most important part of deciding whether it is appropriate for sensitive paperwork such as tax filings, employment contracts, bank statements, medical records, or identity scans.',
        ],
      },
      {
        heading: 'How traditional server-based PDF websites handle your files',
        paragraphs: [
          'On a server-based PDF website, selecting a file from your computer or phone starts an network upload over HTTPS to a remote server operated by the website owner or their cloud hosting provider. Once the file arrives on that remote server, backend software reads the PDF, performs the merge, split, or conversion, saves the resulting output file to temporary server storage, and sends your browser a download link.',
          'Even when a server-based service uses encrypted HTTPS connections in transit and promises in its privacy policy to delete uploaded files after one or two hours, your document still leaves your device. While it resides on remote infrastructure, you are relying on that operator’s server configuration, access controls, cloud storage permissions, and deletion cron jobs to work properly.',
        ],
      },
      {
        heading: 'How client-side browser PDF tools keep files on your device',
        paragraphs: [
          'Modern web browsers are no longer passive document viewers; they include fast JavaScript engines, typed binary array buffers (ArrayBuffer and Uint8Array), Web Workers, and HTML5 Canvas APIs capable of manipulating PDF and image files directly on your own processor.',
          'On a client-side tool like AJN PDF, the sequence is reversed. When you open the webpage, your browser downloads the application scripts (such as pdf-lib and Mozilla’s pdf.js). When you choose a PDF or image from your disk or phone, the browser’s File API reads those bytes straight into local tab RAM. The script merges pages, extracts ranges, or renders canvases locally, and hands you a local Blob URL to save the finished file. Zero bytes of your document are ever transmitted over the internet.',
        ],
      },
      {
        heading: 'Five practical ways to verify how a PDF tool actually works',
        paragraphs: [
          'You do not have to guess whether a website uploads your documents. First, read the site’s Privacy Policy carefully. If the policy says "uploaded files are automatically deleted from our servers after X hours," that confirms the tool uploads and stores your files on remote servers. A purely client-side tool will state unequivocally that files are processed in your browser and never uploaded or stored.',
          'Second, open your browser’s built-in Developer Tools (press F12 or right-click and choose Inspect), click the Network tab, and drop a test PDF into the tool. On a server-based tool, you will immediately see a POST or PUT network request sending megabytes of payload data to an API endpoint. On a client-side tool like AJN PDF, you will see zero network requests carrying your file data when you add or process a document.',
          'Third, test offline behavior after the tool page has loaded. Once a client-side tool and its worker script are loaded in your browser tab, you can temporarily disconnect Wi-Fi or turn on Airplane Mode, add a local PDF, merge or split it, and download the result without an active internet connection. A server-based tool will fail immediately when offline.',
          'Fourth, pay attention to processing speed on large files over a slow connection. Because a client-side tool reads directly from local storage, adding a 40 MB PDF does not wait for a multi-minute network upload bar before showing page counts.',
          'Fifth, examine the page layout for deceptive download buttons. Avoid websites that place banner advertisements styled like fake green "Start Download" buttons directly next to the workspace.',
        ],
      },
      {
        heading: 'Trade-offs of client-side processing you should expect',
        paragraphs: [
          'While running everything inside your browser removes server upload risks, it also comes with honest technical boundaries. Because your own phone or laptop CPU and RAM do all the work, very large files can tax older devices. That is why AJN PDF enforces a 100 MB per-file ceiling, caps split preview thumbnails at 48 pages, and processes canvas compression one page at a time.',
          'Additionally, pure browser tools cannot run heavyweight desktop server suites for tasks like full font-subsetting optimization or optical character recognition without downloading massive language models. Knowing both the privacy benefits and the hardware limits of browser processing helps you choose the right tool for every document.',
        ],
      },
    ],
  },
  {
    slug: 'pdf-vs-jpg-which-format-should-you-use-and-when',
    title: 'PDF vs JPG: Which Format Should You Use and When',
    seoTitle: 'PDF vs JPG: Which Format to Use & When | AJN PDF',
    seoDescription:
      'Compare PDF and JPG formats for multi-page documents, printing, web uploads, text sharpness, and file size—and learn when to convert between them.',
    excerpt:
      'Both PDF and JPG open on virtually every device, yet picking the wrong format causes upload rejections or blurry printouts. Here is how to choose.',
    category: 'Formats',
    author: 'Anjan Kumar',
    publishedAt: 'November 25, 2026',
    publishedIso: '2026-11-25',
    modifiedAt: 'November 28, 2026',
    modifiedIso: '2026-11-28',
    readTime: '6 min read',
    relatedToolPath: '/pdf-to-jpg',
    relatedToolName: 'Open PDF to JPG',
    relatedSlugs: [
      'how-to-convert-jpg-to-pdf-for-free-step-by-step',
      'how-pdf-compression-works-images-fonts-and-why-file-sizes-differ',
    ],
    sections: [
      {
        heading: 'Why two universal file formats are not interchangeable',
        paragraphs: [
          'If you look at the files people email, upload, and archive every day, .pdf and .jpg (or .jpeg) dominate almost every workflow. Modern computers and smartphones open both extensions out of the box without extra software. Because both can display a page of text or a photograph on screen, people frequently treat them as interchangeable—until an online portal rejects an upload or a printed handout turns out fuzzy.',
          'The reason PDF and JPG behave so differently is that they were engineered to solve completely different problems. One is a multi-page document container built around physical paper geometry and vector typography, while the other is a single-frame lossy photographic image format.',
        ],
      },
      {
        heading: 'How a PDF file stores pages, text, and physical dimensions',
        paragraphs: [
          'Portable Document Format (PDF) was designed so a document looks identical whether you open it on Windows, macOS, Linux, Android, or iOS, or send it to an office laser printer. Every page inside a PDF has explicit physical coordinate dimensions measured in typographic points (where 72 points equal 1 inch; for instance, a standard US Letter page is 612 × 792 points and an A4 page is 595.28 × 841.89 points).',
          'When you export a resume, invoice, or report from a word processor into a PDF, the letters and table borders are stored as mathematical vector paths and font glyph references rather than a fixed grid of colored dots. If you zoom in to 300% or print the file on a high-resolution printer, the edges of every character stay sharp, and you can highlight, copy, or search words with your keyboard. At the same time, a PDF can also hold embedded raster images—which is why a scanned page or a photo converted to PDF lives comfortably inside a PDF container.',
          'Most importantly, a single PDF file can contain one page or hundreds of ordered pages in one self-contained unit.',
        ],
      },
      {
        heading: 'How a JPG file stores pixels and photographic compression',
        paragraphs: [
          'JPG (Joint Photographic Experts Group) is purely a raster bitmap format. A JPG file has no concept of pages, selectable font characters, or physical paper margins; it is simply a two-dimensional grid of pixels (for example, 1600 × 2200 pixels).',
          'JPG uses lossy frequency-domain compression tuned for human vision looking at continuous-tone photographs and subtle color gradients. In a natural camera photo of a landscape or portrait, JPG can reduce file size dramatically with almost no visible change. However, around sharp high-contrast edges—like black 10-point text on a white page—aggressive JPG compression produces faint mosquito-noise halos or 8×8 pixel blocks when you zoom in closely.',
          'On the other hand, because a JPG is a standard web image element, every browser `<img>` tag, chat messenger, social media feed, and slide presentation tool displays a JPG inline immediately without opening a separate PDF reader.',
        ],
      },
      {
        heading: 'Practical scenarios: when to choose PDF',
        paragraphs: [
          'Choose PDF whenever your content spans two or more pages that must stay together in a defined reading order. Sending a four-page rental application, a multi-receipt expense report, or a ten-page contract as loose JPG files makes it easy for pages to get viewed out of sequence or dropped during forwarding.',
          'Choose PDF whenever the document will be printed on standard A4 or US Letter paper, or when submitting formal documents such as resumes, academic assignments, invoices, and official forms where standard page geometry is expected.',
        ],
      },
      {
        heading: 'Practical scenarios: when to choose JPG',
        paragraphs: [
          'Choose JPG whenever you want a visual to appear directly inside a message stream, social media post, website article, or presentation slide. Platforms like Instagram, WhatsApp image previews, and many content management systems expect an image file (.jpg or .png) and will not render a .pdf inline.',
          'Choose JPG when an online form specifically requests an image upload—common for profile photos, single-page ID card slots, or receipt image fields in mobile expense apps that only accept image MIME types.',
        ],
      },
      {
        heading: 'How to convert cleanly in either direction in your browser',
        paragraphs: [
          'When you have camera photos or screenshots (.jpg, .png, or .webp) that need to be submitted or printed as a structured document, open JPG to PDF on AJN PDF. You can rotate any sideways shots 90 degrees, arrange the exact sequence, place them on A4 or US Letter pages with clean margins (or choose Fit to image size for digital viewing), and download one combined images.pdf file.',
          'When you have a PDF flyer, certificate, chart, or multi-page document and need standalone image files, open PDF to JPG on AJN PDF. Our tool renders each page using pdf.js in your browser and lets you choose Normal quality (2x scale, 85% JPEG) for lighter files or High quality (3x scale, 95% JPEG) for sharper lettering. You can download a single page as page-1.jpg or save all pages together inside pdf-images.zip.',
        ],
      },
    ],
  },
];
