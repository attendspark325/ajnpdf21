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
  content: ToolContentData;
}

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
  return {
    id: 'compress',
    seoTitle: `Compress PDF to ${size} Online Free – Exact Size | AJN PDF`,
    seoDescription: `Reduce a PDF to under ${size} in your browser. The target is preset, the best quality that fits is found automatically, and nothing is uploaded.`,
    h1: `Compress PDF to ${size}`,
    subtitle: `Shrink any PDF to ${size} or less with the best quality that fits — set up and ready to go.`,
    whatIsHeading: `When you need a PDF under ${size}`,
    whatIsParagraphs: [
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
      'Remove pages the form does not need with Organize PDF before compressing; fewer pages means better quality per page.',
      'Scan text documents in black and white rather than color; they compress far smaller and stay sharp.',
      'If the result is too blurry, split the document and upload the parts separately if the form allows it.',
    ],
    limitationsHeading: 'Limitations',
    limitations: [
      'Compression works by converting pages to optimized images, so text in the compressed PDF is not selectable.',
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
  return {
    id: 'resize-image',
    seoTitle: `Resize Image to ${size} Online Free – Photo & Signature | AJN PDF`,
    seoDescription: `Reduce a photo or signature to under ${size} for online forms. Target preset, optional exact pixel size, best quality kept. Private, in your browser.`,
    h1: `Resize Image to ${size}`,
    subtitle: `Get a photo or signature under ${size} in one step, at the best quality that fits.`,
    whatIsHeading: `When you need an image under ${size}`,
    whatIsParagraphs: [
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
      'Crop the photo first so your face or signature fills the frame; the file size then goes into the detail that matters.',
      'Use a plain, light background for passport-style photos.',
      'For signatures, sign with a dark pen on white paper and photograph it in good light.',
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
    content: compressContent(kb),
  })),
  ...RESIZE_SIZES.map((kb) => ({
    kind: 'resize' as const,
    kb,
    label: fmt(kb),
    path: `/resize-image-to-${slug(kb)}`,
    content: resizeContent(kb),
  })),
];

export function sizePagesOf(kind: SizePage['kind']): SizePage[] {
  return SIZE_PAGES.filter((p) => p.kind === kind);
}
