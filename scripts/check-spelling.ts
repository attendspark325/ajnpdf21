import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spellCheckDocument } from 'cspell-lib';

async function collectSourceFiles(dir: string, exts: string[]): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectSourceFiles(full, exts)));
    } else if (entry.isFile() && exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results.sort();
}

async function runSpellingAndContentSafetyCheck() {
  const configPath = path.resolve(process.cwd(), 'cspell.json');
  const rawConfig = JSON.parse(await fs.readFile(configPath, 'utf-8')) as {
    words?: string[];
  };
  const customWords = rawConfig.words ?? [];

  const files = [
    ...(await collectSourceFiles(path.resolve(process.cwd(), 'src/data'), ['.ts'])),
    ...(await collectSourceFiles(path.resolve(process.cwd(), 'src/pages'), ['.tsx'])),
  ];

  const brandRegex = /\b(Adobe|iLovePDF|Smallpdf)\b/i;
  const externalImgRegex = /<img[^>]+src=["']https?:\/\//i;
  const spellingIssues: string[] = [];
  const safetyIssues: string[] = [];

  for (const file of files) {
    const rel = path.relative(process.cwd(), file);
    const content = await fs.readFile(file, 'utf-8');

    const result = await spellCheckDocument(
      {
        uri: pathToFileURL(file).href,
        text: content,
        languageId: file.endsWith('.tsx') ? 'typescriptreact' : 'typescript',
        locale: 'en',
      },
      {
        generateSuggestions: false,
        noConfigSearch: true,
      },
      {
        words: customWords,
      }
    );

    for (const issue of result.issues) {
      spellingIssues.push(`[${rel}] Unknown word: "${issue.text}"`);
    }

    const brandMatch = content.match(brandRegex);
    if (brandMatch) {
      safetyIssues.push(`[${rel}] Found copyrighted brand reference "${brandMatch[0]}"`);
    }
    if (externalImgRegex.test(content)) {
      safetyIssues.push(`[${rel}] Found external <img src="http..."> URL`);
    }
  }

  if (spellingIssues.length > 0) {
    console.error(`CSpell: Files checked: ${files.length}, Issues found: ${spellingIssues.length}`);
    for (const issue of spellingIssues) {
      console.error(`  - ${issue}`);
    }
    process.exit(1);
  }

  if (safetyIssues.length > 0) {
    console.error('Content safety check failed:');
    for (const issue of safetyIssues) {
      console.error(`  - ${issue}`);
    }
    process.exit(1);
  }

  console.log(
    `CSpell: Files checked: ${files.length}, Issues found: 0 in 0 files (0 copyrighted brand mentions, 0 external images).`
  );
}

runSpellingAndContentSafetyCheck().catch((err) => {
  console.error('check-spelling failed:', err);
  process.exit(1);
});
