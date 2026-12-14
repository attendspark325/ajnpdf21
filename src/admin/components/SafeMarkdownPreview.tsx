import React from 'react';

interface SafeMarkdownPreviewProps {
  title: string;
  content: string;
  faq?: Array<{ question: string; answer: string }>;
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={keyCounter++} className="font-semibold text-[#1F2421]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={keyCounter++}
          className="px-1.5 py-0.5 rounded bg-[#F4F2EC] text-[#1F2421] text-xs font-mono"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        if (isSafeHref(href)) {
          nodes.push(
            <a
              key={keyCounter++}
              href={href}
              target={href.startsWith('/') ? undefined : '_blank'}
              rel={href.startsWith('/') ? undefined : 'noopener noreferrer'}
              className="text-[#2D6A4F] font-medium underline underline-offset-2"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(label);
        }
      }
    }
    lastIdx = match.index + token.length;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }
  return nodes;
}

/**
 * Renders Markdown safely using React elements only (zero dangerouslySetInnerHTML).
 */
export function SafeMarkdownPreview({ title, content, faq = [] }: SafeMarkdownPreviewProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let paraLines: string[] = [];
  let idx = 0;

  const flushPara = () => {
    const joined = paraLines.join(' ').trim();
    if (joined) {
      blocks.push(
        <p key={`p-${idx++}`} className="text-sm sm:text-[15px] leading-relaxed text-[#3A403D]">
          {renderInline(joined)}
        </p>
      );
    }
    paraLines = [];
  };

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${idx++}`} className="list-disc pl-5 space-y-1.5 text-sm text-[#3A403D]">
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
      continue;
    }
    if (/^###\s+/.test(line)) {
      flushPara();
      flushList();
      blocks.push(
        <h3 key={`h3-${idx++}`} className="text-base font-semibold text-[#1F2421] pt-2">
          {line.replace(/^###\s+/, '')}
        </h3>
      );
    } else if (/^##\s+/.test(line)) {
      flushPara();
      flushList();
      blocks.push(
        <h2 key={`h2-${idx++}`} className="text-xl font-bold text-[#1F2421] pt-3">
          {line.replace(/^##\s+/, '')}
        </h2>
      );
    } else if (/^#\s+/.test(line)) {
      flushPara();
      flushList();
      blocks.push(
        <p
          key={`h1warn-${idx++}`}
          className="text-sm font-medium text-[#9A4212] bg-[#FDF2EA] border border-[#D96B27]/30 rounded-lg px-3 py-2"
        >
          Note: Inline H1 ({line}) should be changed to ## (H2) so the article keeps one main H1.
        </p>
      );
    } else if (/^[-*+]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      flushPara();
      listItems.push(line.replace(/^([-*+]|\d+\.)\s+/, ''));
    } else {
      flushList();
      paraLines.push(line);
    }
  }
  flushPara();
  flushList();

  return (
    <article className="space-y-4">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2421]">
        {title || 'Untitled article'}
      </h1>
      <p className="text-xs text-[#5C635F]">By Anjan Kumar · Live Preview</p>
      <div className="pt-2 space-y-3.5">
        {blocks.length > 0 ? (
          blocks
        ) : (
          <p className="text-sm text-[#5C635F] italic">Start writing Markdown content to preview.</p>
        )}
      </div>

      {faq.length > 0 && (
        <div className="pt-5 mt-5 border-t border-[#E6E4DF] space-y-3">
          <h2 className="text-lg font-bold text-[#1F2421]">Frequently asked questions</h2>
          {faq.map((item, i) => (
            <div key={i} className="space-y-1">
              <h3 className="text-sm font-semibold text-[#1F2421]">{item.question}</h3>
              <p className="text-sm text-[#3A403D] leading-relaxed">{item.answer}</p>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
