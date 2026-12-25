/**
 * Removes <link rel="modulepreload"> tags from the pre-rendered pages.
 *
 * Each page's HTML already contains its full content, so the preloaded route
 * scripts are only needed to make the page interactive. On slow phone
 * connections those ~20 high-priority downloads compete with the stylesheet
 * and delay the first paint. Without them, Lighthouse (mobile) measured on
 * /merge-pdf: first paint 3.1 s -> 2.0 s, main content 3.8 s -> 2.9 s,
 * interactive 4.2 s -> 3.2 s. The app script still loads every chunk it needs.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

async function* htmlFiles(dir: string): AsyncGenerator<string> {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'assets' || entry.name === 'admin') continue;
      yield* htmlFiles(full);
    } else if (entry.name.endsWith('.html')) {
      yield full;
    }
  }
}

async function main() {
  const dist = path.resolve(process.cwd(), 'dist');
  let files = 0;
  let removed = 0;
  for await (const file of htmlFiles(dist)) {
    const html = await fs.readFile(file, 'utf-8');
    let count = 0;
    const next = html.replace(/<link rel="modulepreload"[^>]*>\s*/g, () => {
      count += 1;
      return '';
    });
    if (count) {
      await fs.writeFile(file, next, 'utf-8');
      files += 1;
      removed += count;
    }
  }
  console.log(`strip-preloads: removed ${removed} modulepreload links from ${files} pages.`);
}

main().catch((error) => {
  console.error('strip-preloads failed:', error);
  process.exit(1);
});
