import React from 'react';

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Match **bold** or `code`
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-heading">
          {renderInlineCodeOnly(inner, `${keyPrefix}-bi-${idx}`)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="px-1.5 py-0.5 rounded bg-canvas border border-border-subtle font-mono text-[12px] text-heading"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function renderInlineCodeOnly(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    nodes.push(
      <code
        key={`${keyPrefix}-c-${idx++}`}
        className="px-1.5 py-0.5 rounded bg-canvas border border-border-subtle font-mono text-[12px] text-heading font-normal"
      >
        {token.slice(1, -1)}
      </code>
    );
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|');
  return cells.length > 0 && cells.every((c) => /^\s*:?-{3,}:?\s*$/.test(c));
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

export function MarkdownViewer({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${blockKey++}`} className="my-6 border-border-subtle" />);
      i++;
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3
          key={`h3-${blockKey++}`}
          className="mt-5 mb-2 text-sm font-semibold text-heading"
        >
          {renderInline(trimmed.slice(4), `h3-${blockKey}`)}
        </h3>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2
          key={`h2-${blockKey++}`}
          className="mt-6 mb-2.5 text-lg font-display font-semibold text-heading"
        >
          {renderInline(trimmed.slice(3), `h2-${blockKey}`)}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h1
          key={`h1-${blockKey++}`}
          className="mb-3 text-2xl font-display font-semibold text-heading tracking-tight"
        >
          {renderInline(trimmed.slice(2), `h1-${blockKey}`)}
        </h1>
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      const key = blockKey++;
      blocks.push(
        <blockquote
          key={`bq-${key}`}
          className="my-4 pl-4 pr-3 py-3 border-l-4 border-accent-teal bg-surface-subtle rounded-r-md text-sm text-body space-y-1.5"
        >
          {quoteLines.map((ql, idx) => (
            <p key={`bq-${key}-${idx}`} className="leading-relaxed">
              {renderInline(ql, `bq-${key}-${idx}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const header = parseTableRow(trimmed);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseTableRow(lines[i]));
        i++;
      }
      const key = blockKey++;
      blocks.push(
        <div
          key={`tbl-${key}`}
          className="my-4 overflow-x-auto border border-border-subtle rounded-md"
        >
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-surface-subtle border-b border-border-subtle text-muted">
              <tr>
                {header.map((cell, ci) => (
                  <th
                    key={`th-${key}-${ci}`}
                    className="px-3 py-2.5 font-semibold text-heading whitespace-nowrap"
                  >
                    {renderInline(cell, `th-${key}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle bg-surface">
              {bodyRows.map((row, ri) => (
                <tr key={`tr-${key}-${ri}`}>
                  {header.map((_, ci) => (
                    <td
                      key={`td-${key}-${ri}-${ci}`}
                      className="px-3 py-2.5 text-body align-top leading-relaxed"
                    >
                      {renderInline(row[ci] ?? '', `td-${key}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list (supports 2-space indented nested bullets)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: Array<{ text: string; children: string[] }> = [];
      while (i < lines.length) {
        const curRaw = lines[i];
        const curTrim = curRaw.trim();
        if (/^\s{2,}[-*]\s+/.test(curRaw) && items.length > 0) {
          items[items.length - 1].children.push(curTrim.replace(/^[-*]\s+/, ''));
          i++;
        } else if (/^[-*]\s+/.test(curTrim)) {
          items.push({ text: curTrim.replace(/^[-*]\s+/, ''), children: [] });
          i++;
        } else {
          break;
        }
      }
      const key = blockKey++;
      blocks.push(
        <ul
          key={`ul-${key}`}
          className="my-2.5 list-disc pl-5 space-y-1.5 text-sm text-body leading-relaxed"
        >
          {items.map((item, idx) => (
            <li key={`ul-${key}-${idx}`}>
              {renderInline(item.text, `ul-${key}-${idx}`)}
              {item.children.length > 0 && (
                <ul className="mt-1 list-circle pl-5 space-y-1 text-sm text-body">
                  {item.children.map((ch, cIdx) => (
                    <li key={`ulc-${key}-${idx}-${cIdx}`}>
                      {renderInline(ch, `ulc-${key}-${idx}-${cIdx}`)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (supports indented bullet sub-items)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: Array<{ text: string; children: string[] }> = [];
      while (i < lines.length) {
        const curRaw = lines[i];
        const curTrim = curRaw.trim();
        if (/^\s{2,}[-*]\s+/.test(curRaw) && items.length > 0) {
          items[items.length - 1].children.push(curTrim.replace(/^[-*]\s+/, ''));
          i++;
        } else if (/^\d+\.\s+/.test(curTrim)) {
          items.push({ text: curTrim.replace(/^\d+\.\s+/, ''), children: [] });
          i++;
        } else {
          break;
        }
      }
      const key = blockKey++;
      blocks.push(
        <ol
          key={`ol-${key}`}
          className="my-2.5 list-decimal pl-5 space-y-1.5 text-sm text-body leading-relaxed"
        >
          {items.map((item, idx) => (
            <li key={`ol-${key}-${idx}`}>
              {renderInline(item.text, `ol-${key}-${idx}`)}
              {item.children.length > 0 && (
                <ul className="mt-1 list-disc pl-5 space-y-1 text-sm text-body">
                  {item.children.map((ch, cIdx) => (
                    <li key={`olc-${key}-${idx}-${cIdx}`}>
                      {renderInline(ch, `olc-${key}-${idx}-${cIdx}`)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (join consecutive non-special lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s|---\s*$|>\s|\||[-*]\s|\d+\.\s)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    const key = blockKey++;
    blocks.push(
      <p key={`p-${key}`} className="my-2.5 text-sm text-body leading-relaxed">
        {renderInline(paraLines.join(' '), `p-${key}`)}
      </p>
    );
  }

  return <article className="max-w-none">{blocks}</article>;
}
