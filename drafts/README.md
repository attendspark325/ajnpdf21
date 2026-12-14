# Unpublished Blog Drafts — AJN PDF

All six new articles are stored as **unpublished drafts** with empty/null publication dates (`publishedAt: ''`, `publishedIso: null`) and are **excluded** from:

- `src/data/blogPosts.ts` (`BLOG_POSTS`)
- `src/App.tsx` and `vite.config.ts` (`PRERENDER_ROUTES`)
- `public/sitemap.xml` and `/sitemap`
- `/blog` and homepage blog listings

## Draft Inventory

| # | Slug | Title | Author | Status | Source File |
|---|---|---|---|---|---|
| 1 | `how-to-convert-pdf-pages-to-jpg-for-whatsapp-sharing-and-status` | How to Convert PDF Pages to JPG for WhatsApp Sharing and Status | Anjan Kumar | `draft` (unpublished) | `src/data/blogDraftsPart1.ts` |
| 2 | `how-to-reduce-pdf-file-size-for-indian-government-exam-form-uploads` | How to Reduce PDF File Size for Indian Government Exam Form Uploads | Anjan Kumar | `draft` (unpublished) | `src/data/blogDraftsPart1.ts` |
| 3 | `how-to-scan-a-signature-page-and-merge-it-into-a-contract` | How to Scan a Signature Page and Merge It Into a Contract | Anjan Kumar | `draft` (unpublished) | `src/data/blogDraftsPart1.ts` |
| 4 | `pdf-vs-image-which-format-should-you-use-for-resume-uploads` | PDF vs Image: Which Format Should You Use for Resume Uploads? | Anjan Kumar | `draft` (unpublished) | `src/data/blogDraftsPart2.ts` |
| 5 | `why-client-side-pdf-tools-can-offer-better-file-privacy` | Why Client-Side PDF Tools Can Offer Better File Privacy | Anjan Kumar | `draft` (unpublished) | `src/data/blogDraftsPart2.ts` |
| 6 | `troubleshooting-pdf-merge-problems-and-password-protected-files` | Troubleshooting PDF Merge Problems and Password-Protected Files | Anjan Kumar | `draft` (unpublished) | `src/data/blogDraftsPart2.ts` |

## How to Publish a Draft Manually

1. Review the draft content and FAQs in `src/data/blogDraftsPart1.ts` or `src/data/blogDraftsPart2.ts`.
2. Move the reviewed article object into `src/data/blogPostsPart2.ts` (matching the `BlogPost` interface) and remove it from its draft file.
3. Set `publishedAt` / `publishedIso` and `modifiedAt` / `modifiedIso` to the **real calendar date** you publish it (never backdate or set future dates).
4. Add its `https://www.ajnpdf.com/blog/<slug>` entry to `public/sitemap.xml` and update `SITE_CONFIG.lastUpdated` / `SITE_CONFIG.lastUpdatedIso` in `src/config/site.ts`.
5. Run `npm run lint` and `npm run build` (which runs spell-check, SSG prerendering, `check-sitemap`, `verify-prerender`, and `check-links`).
