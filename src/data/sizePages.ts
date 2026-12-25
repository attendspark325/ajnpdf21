/**
 * Size landing pages: each one is a working tool with the target size preset,
 * plus guidance specific to that size. One file drives routes, sitemap,
 * prerendering and on-page links.
 */
import type { ToolContentData } from './toolsData';

export interface SizePage {
  kind: 'compress' | 'resize';
  /** Target in KB (1 MB = 1024 KB). */
  kb: number;
  label: string;
  path: string;
  /** Only the most-searched sizes are indexed; the rest work the same but carry noindex. */
  indexable: boolean;
  content: ToolContentData;
}

interface SizeDetail {
  /** What this size is typically asked for, in plain words. */
  context: string;
  /** A worked example with real arithmetic. */
  example: string;
  /** What quality to expect at this size. */
  quality: string;
  tips: string[];
  faq: { question: string; answer: string };
}

/**
 * Size-specific guidance for the indexed pages. The figures are arithmetic
 * (budget per page), not measured results, and are worded as such.
 */
const COMPRESS_DETAILS: Record<number, SizeDetail> = {
  100: {
    context: 'A 100 KB cap usually means one document per upload: a single certificate, an ID proof or a one-page form. It is one of the tightest limits in common use.',
    example: 'Worked example: a two-page scanned certificate has about 50 KB per page at 100 KB. That is enough for clear black text, but not for a full-color photo of each page, so scanning in grayscale makes the biggest difference.',
    quality: 'Expect clean, readable text on one or two pages. Photos and color backgrounds will lose detail. If your PDF was created on a computer (not scanned), it is often already under 100 KB.',
    tips: ['Upload one page per file where the form allows it; 100 KB for one page looks much better than 100 KB for three.', 'Crop away the dark border around phone scans before compressing; it wastes most of the budget.'],
    faq: { question: 'Why is my one-page scan still over 100 KB?', answer: 'Color phone photos of a page are often 2–4 MB. The tool shrinks the image until it fits; if text gets too soft, scan again in grayscale or with better light and try again.' },
  },
  200: {
    context: 'A 200 KB limit fits short documents: a mark sheet with two or three pages, an ID proof with front and back, or a signed form.',
    example: 'Worked example: three scanned pages at 200 KB leave about 65 KB per page. Text stays readable; small print such as serial numbers is where you will notice the reduction first.',
    quality: 'Good for text scans up to about three pages. A computer-made PDF with a few photos usually fits while keeping its text selectable, because only the photos are shrunk.',
    tips: ['Put the front and back of an ID card on one page with Merge or Organize first; one page compresses better than two half-empty ones.', 'Check small numbers (roll numbers, dates) in the preview before you upload.'],
    faq: { question: 'Will my PDF still have selectable text at 200 KB?', answer: 'If the file was made on a computer and its size comes from photos, yes: the tool shrinks only the photos first. Scanned documents are images already, so nothing changes there.' },
  },
  500: {
    context: 'A 500 KB limit is common for applications that want several supporting documents in one file, such as KYC packs, admission documents or job applications.',
    example: 'Worked example: an eight-page application at 500 KB has about 60 KB per page, similar to the 200 KB limit for three pages. A twenty-page bundle gets only about 25 KB per page, which is tight for scans.',
    quality: 'Comfortable for up to about eight scanned pages. Longer bundles fit, but scanned pages will look soft; remove pages the form does not ask for.',
    tips: ['Order the pages the way the form lists the documents; reviewers look for them in that order.', 'If the bundle mixes photos and text pages, compress the photo-heavy pages more by splitting them out first.'],
    faq: { question: 'My bundle is 30 pages. Can it fit under 500 KB?', answer: 'Only at low quality if every page is a scan. Check whether the form allows several files, or keep only the pages it asks for.' },
  },
  1024: {
    context: 'A 1 MB limit is typical for email attachments sent through strict mail servers, HR onboarding uploads and many online forms.',
    example: 'Worked example: a 15-page report at 1 MB has about 68 KB per page. A computer-made report with charts and a few photos usually fits with text still selectable.',
    quality: 'Most documents fit with good quality. Scanned bundles of more than about 20 pages start to look soft at 1 MB.',
    tips: ['Try Best Quality on the main Compress PDF page first; for many reports it already gets under 1 MB without turning pages into images.', 'Large slide exports often contain huge photos; 1 MB is usually enough once they are shrunk.'],
    faq: { question: 'Is 1 MB here 1,000,000 bytes or 1,048,576 bytes?', answer: 'The target uses 1 MB = 1,024 KB = 1,048,576 bytes. If a site counts 1 MB as 1,000,000 bytes, set the target to 0.95 MB.' },
  },
};

const RESIZE_DETAILS: Record<number, SizeDetail> = {
  20: {
    context: 'A 20 KB limit is mostly used for signature images and for very small photos on application forms.',
    example: 'Worked example: a signature cropped to about 400 × 150 pixels fits easily under 20 KB. A full phone photo of a signature (4000 × 3000 pixels) does not, so the tool shrinks the pixel size as well.',
    quality: 'Signatures stay crisp at this size if they are cropped tightly. A face photo at 20 KB looks noticeably soft; check whether the form asks for a larger photo limit.',
    tips: ['Crop the signature closely before resizing; white space around it costs size without adding detail.', 'Sign with a thick dark pen; thin, light strokes fade first when an image is made small.'],
    faq: { question: 'Should my signature be JPG or PNG at 20 KB?', answer: 'Most forms ask for JPG. This tool saves JPG (or WebP), which is far smaller than PNG for the same picture.' },
  },
  50: {
    context: 'A 50 KB limit is the classic size for passport-style photos on application forms, often together with a pixel size such as 200 × 230.',
    example: 'Worked example: a 200 × 230 pixel photo has 46,000 pixels, which fits under 50 KB at high JPEG quality. A full-size phone photo has about 12 million pixels, so it must be shrunk in pixel size too.',
    quality: 'Faces look clear when the photo is cropped to head and shoulders. If the form gives pixel dimensions, enter them so the size budget goes into the right number of pixels.',
    tips: ['Enter the exact width and height the form gives; without them the tool keeps the original proportions.', 'A plain light background compresses better and is what most photo rules ask for.'],
    faq: { question: 'The form needs 20–50 KB. Which target should I use?', answer: 'Use about 45 KB. That stays under the upper limit even on sites that count 1 KB as 1,000 bytes, and well above the minimum.' },
  },
  100: {
    context: 'A 100 KB limit is common for profile photos, ID card photos and pictures of small documents.',
    example: 'Worked example: at 100 KB a 1000 × 750 pixel photo keeps good detail. A photo of a full A4 document needs more pixels to keep small text readable, so it may look soft at this size.',
    quality: 'Good for photos of people and small cards. For photos of documents with small text, use Compress PDF or Scan to PDF instead, which are made for pages.',
    tips: ['For a document photo, crop to the page edges first; the background takes up a surprising share of the size.', 'If the result looks soft, set a smaller pixel width: fewer pixels at the same size look sharper.'],
    faq: { question: 'My photo is 3 MB. Will 100 KB look bad?', answer: 'For a face or a card it usually looks fine, because the pixel size is reduced too. For small printed text, check the result before you upload it.' },
  },
};


const fmt = (kb: number) => (kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`);
const slug = (kb: number) => (kb >= 1024 ? `${kb / 1024}mb` : `${kb}kb`);

function pageEstimate(kb: number): string {
  // Rough rule of thumb from typical results: a readable scanned text page
  // lands around 40–90 KB after compression; plain digital pages far less.
  const lo = Math.max(1, Math.floor(kb / 90));
  const hi = Math.max(1, Math.floor(kb / 40));
  const scanned = lo === hi ? `about ${lo} scanned page${lo === 1 ? '' : 's'}` : `roughly ${lo}–${hi} scanned pages`;
  return `${scanned}, or many more pages of plain digital text`;
}

function compressUseCase(kb: number): string {
  if (kb <= 50) return 'very strict upload boxes, such as single-page certificates, caste or income certificates and declarations on government and recruitment portals';
  if (kb <= 100) return 'certificate and ID-proof uploads on exam, scholarship and government service portals, many of which cap each document at 100 KB';
  if (kb <= 200) return 'mark sheets, ID proofs and two- or three-page documents on application portals with a 200 KB limit';
  if (kb <= 300) return 'multi-page certificates and supporting documents on portals that allow up to 300 KB per file';
  if (kb <= 500) return 'job applications, KYC forms and visa or admission documents with several scanned pages';
  if (kb <= 1024) return 'email attachments, HR onboarding packs and online forms that limit uploads to 1 MB';
  return 'large reports, portfolios and scanned bundles on websites with a 2 MB upload limit';
}

function imageUseCase(kb: number): string {
  if (kb <= 10) return 'signature uploads, which many exam and recruitment forms limit to about 10–20 KB';
  if (kb <= 20) return 'signature and small photo uploads on exam, job and scholarship application forms';
  if (kb <= 50) return 'passport-size photo uploads on application forms, which commonly accept 20–50 KB';
  if (kb <= 100) return 'profile photos, ID card photos and small document images for online forms';
  return 'clear document photos and higher-quality images for portals with a 200 KB limit';
}

function compressContent(kb: number): ToolContentData {
  const size = fmt(kb);
  const detail = COMPRESS_DETAILS[kb];
  return {
    id: 'compress',
    seoTitle: `Compress PDF to ${size} Online Free – Exact Size | AJN PDF`,
    seoDescription: `Reduce a PDF to under ${size} in your browser. The target is preset, the best quality that fits is found automatically, and nothing is uploaded.`,
    h1: `Compress PDF to ${size}`,
    subtitle: `Shrink any PDF to ${size} or less with the best quality that fits — set up and ready to go.`,
    whatIsHeading: `When you need a PDF under ${size}`,
    whatIsParagraphs: detail ? [
      `This page is preset to a ${size} target. ${detail.context}`,
      detail.example,
      detail.quality,
    ] : [
      `Upload forms often reject a document that is even a few kilobytes over the limit. This page is preset to a ${size} target: open your PDF, press Compress, and the tool tests quality levels on your own device until the file fits under ${size} with the sharpest pages possible.`,
      `A ${size} limit is typical for ${compressUseCase(kb)}. As a rule of thumb, ${size} holds ${pageEstimate(kb)}. Photos and color scans take far more space than black text, so a document full of photos needs a stronger reduction to fit.`,
      `Your file never leaves your browser. That matters for exactly the kind of documents people compress to a fixed size: identity proofs, certificates, bank statements and signed forms.`,
    ],
    howToHeading: `How to compress a PDF to ${size}`,
    steps: [
      { title: 'Open your PDF', description: 'Drop the file into the box above or tap Select PDF file.' },
      { title: `Check the ${size} target`, description: `The target is already set to ${size}. Change it if your form allows a different size.` },
      { title: 'Compress', description: 'Tap Compress PDF. The tool finds the highest quality that fits under your target, page by page.' },
      { title: 'Check and download', description: 'The result screen shows the final size. Download it, or preview it first to confirm the pages are readable.' },
    ],
    whyUseHeading: 'Why use this page',
    whyUseParagraphs: [
      `Generic compressors offer "low, medium, high" and leave you guessing whether the result will fit. Here the target is the starting point, so you get a file under ${size} in one try in most cases.`,
      'Everything runs in your browser, with no upload, sign-up or watermark, and it works the same on a phone as on a computer.',
    ],
    tipsHeading: `Tips for getting under ${size}`,
    tips: [
      `Set the target slightly below the limit, for example ${fmt(Math.max(10, Math.round(kb * 0.95)))} for a ${size} limit, because some portals count kilobytes differently.`,
      ...(detail?.tips ?? [
        'Remove pages the form does not need with Organize PDF before compressing; fewer pages means better quality per page.',
        'Scan text documents in black and white rather than color; they compress far smaller and stay sharp.',
        'If the result is too blurry, split the document and upload the parts separately if the form allows it.',
      ]),
    ],
    limitationsHeading: 'Limitations',
    limitations: [
      'The tool first shrinks only the images, which keeps text selectable. If that cannot reach the target, pages are turned into images and their text is no longer selectable; the result screen says which happened.',
      `Very long documents may not fit under ${size} at readable quality; the result screen tells you when the target could not be reached.`,
      'Password-protected PDFs must be unlocked first with Unlock PDF.',
    ],
    problemsHeading: 'Common problems and fixes',
    problems: [
      { problem: `The result is still above ${size}.`, fix: 'Remove unnecessary pages, or lower the target a little and compress again from the original file.' },
      { problem: 'The pages look blurry.', fix: `${size} is a tight budget for this many pages. Reduce the page count or use a scan with better lighting and contrast.` },
      { problem: 'The portal still says the file is too large.', fix: 'Some sites count 1 KB as 1,000 bytes. Set the target 3–5% lower and try again.' },
    ],
    faqs: [
      ...(detail ? [detail.faq] : []),
      { question: `Can every PDF be compressed to ${size}?`, answer: `Most short documents can. Long, photo-heavy files may need pages removed to fit under ${size} while staying readable.` },
      { question: 'Is my PDF uploaded?', answer: 'No. Compression happens entirely in your browser on your own device.' },
      { question: 'Will the text still be readable?', answer: 'The tool always picks the highest quality that fits, and you can preview the result before downloading.' },
      { question: 'Can I choose a different size?', answer: 'Yes. Change the number in the target box, or use one of the other size pages linked below.' },
      { question: 'Is it free?', answer: 'Yes, with no sign-up and no watermark.' },
    ],
  };
}

function resizeContent(kb: number): ToolContentData {
  const size = fmt(kb);
  const detail = RESIZE_DETAILS[kb];
  return {
    id: 'resize-image',
    seoTitle: `Resize Image to ${size} Online Free | AJN PDF`,
    seoDescription: `Reduce a photo or signature to under ${size} for online forms. Target preset, optional exact pixel size, best quality kept. Private, in your browser.`,
    h1: `Resize Image to ${size}`,
    subtitle: `Get a photo or signature under ${size} in one step, at the best quality that fits.`,
    whatIsHeading: `When you need an image under ${size}`,
    whatIsParagraphs: detail ? [
      `This page is preset to ${size}. ${detail.context}`,
      detail.example,
      detail.quality,
    ] : [
      `Online applications are strict about image size. This page is preset to ${size}: choose your photo or signature and the tool finds the highest JPEG quality that keeps the file under ${size}, shrinking the pixel size only if it has to.`,
      `A ${size} limit is common for ${imageUseCase(kb)}. A phone photo is usually 2–5 MB, so it needs a big reduction; doing it with a quality slider is trial and error, while a fixed target gets it right in one go.`,
      'Everything happens in your browser. Your photo and signature are never uploaded, which matters for images that will be used on identity and application documents.',
    ],
    howToHeading: `How to resize an image to ${size}`,
    steps: [
      { title: 'Choose your image', description: 'Drop a JPG, PNG, WebP or iPhone HEIC photo into the box above, or tap Select image.' },
      { title: `Keep the ${size} target`, description: `The target is preset to ${size}. Adjust it if your form states a different limit.` },
      { title: 'Add pixel dimensions if required', description: 'If the form asks for a width and height in pixels, enter them; otherwise leave them empty.' },
      { title: 'Resize and download', description: 'Tap Resize, check the exact size shown on the result screen, and download the image.' },
    ],
    whyUseHeading: 'Why use this page',
    whyUseParagraphs: [
      `You do not need to know about quality settings or compression. Set the limit once — here it is already ${size} — and the tool does the searching for you, usually in under a second.`,
      'No account, no upload and no watermark, and it works on any phone browser.',
    ],
    tipsHeading: 'Tips for accepted uploads',
    tips: [
      `Aim slightly below the limit, for example ${fmt(Math.max(2, Math.round(kb * 0.95)))} for ${size}, to allow for sites that count kilobytes as 1,000 bytes.`,
      ...(detail?.tips ?? [
        'Crop the photo first so your face or signature fills the frame; the file size then goes into the detail that matters.',
        'Use a plain, light background for passport-style photos.',
        'For signatures, sign with a dark pen on white paper and photograph it in good light.',
      ]),
    ],
    limitationsHeading: 'Limitations',
    limitations: [
      'Output is JPEG or WebP; forms that require PNG may have different size rules.',
      `A very large pixel size cannot always fit under ${size} without visible blur; the result shows the closest size achieved.`,
      'Some forms also have a minimum size; check both limits on the form.',
    ],
    problemsHeading: 'Common problems and fixes',
    problems: [
      { problem: 'The form still rejects the image.', fix: 'Check whether the form also requires exact pixel dimensions or a minimum size, then resize again with those values.' },
      { problem: 'The photo looks soft.', fix: 'Set a smaller width in pixels; fewer pixels at the same file size look sharper.' },
      { problem: 'My image is already smaller than the target.', fix: 'It is re-saved at the best quality that fits, which is safe to upload.' },
    ],
    faqs: [
      ...(detail ? [detail.faq] : []),
      { question: `Can I get exactly ${size}?`, answer: `The tool gets as close as possible below ${size}, normally within a few hundred bytes.` },
      { question: 'Are my photos uploaded?', answer: 'No. Resizing happens on your device inside the browser.' },
      { question: 'Does it work with iPhone photos?', answer: 'Yes. HEIC photos are converted to JPG automatically first.' },
      { question: 'Can I set the width and height?', answer: 'Yes. Enter the pixel size your form asks for and the size limit is met at those dimensions.' },
      { question: 'Is it free?', answer: 'Yes, with no sign-up and no watermark.' },
    ],
  };
}

const COMPRESS_SIZES = [50, 100, 200, 300, 500, 1024, 2048];
const RESIZE_SIZES = [10, 20, 50, 100, 200];

export const SIZE_PAGES: SizePage[] = [
  ...COMPRESS_SIZES.map((kb) => ({
    kind: 'compress' as const,
    kb,
    label: fmt(kb),
    path: `/compress-pdf-to-${slug(kb)}`,
    indexable: kb in COMPRESS_DETAILS,
    content: compressContent(kb),
  })),
  ...RESIZE_SIZES.map((kb) => ({
    kind: 'resize' as const,
    kb,
    label: fmt(kb),
    path: `/resize-image-to-${slug(kb)}`,
    indexable: kb in RESIZE_DETAILS,
    content: resizeContent(kb),
  })),
];

export function sizePagesOf(kind: SizePage['kind']): SizePage[] {
  return SIZE_PAGES.filter((p) => p.kind === kind);
}
