// Small, dependency-free Markdown renderer for the mirrored articles in src/content/articles.
// Supports: ## to #### headings, paragraphs (single newline = <br>), > quotes, - and 1. lists,
// | tables |, **bold**, *italic*, [links](https://…) and backslash escapes. Everything else,
// HTML included, is escaped and shown as text.

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function findClosing(text, marker, from) {
  for (let i = from; i < text.length; i += 1) {
    if (text[i] === '\\') i += 1;
    else if (text.startsWith(marker, i)) {
      // A single * must not match half of a ** marker.
      if (marker === '*' && text[i + 1] === '*') i += 1;
      else return i;
    }
  }
  return -1;
}

function matchLink(text, start) {
  const labelEnd = findClosing(text, ']', start + 1);
  if (labelEnd === -1 || text[labelEnd + 1] !== '(') return null;
  // URLs may contain balanced parentheses.
  let depth = 0;
  for (let i = labelEnd + 1; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    else if (text[i] === ')' && (depth -= 1) === 0) {
      const url = text.slice(labelEnd + 2, i);
      return /^(https?:\/\/|mailto:)[^\s]+$/.test(url) ? { label: text.slice(start + 1, labelEnd), url, end: i + 1 } : null;
    }
  }
  return null;
}

function renderInline(text) {
  let html = '';
  let i = 0;
  while (i < text.length) {
    const char = text[i];
    if (char === '\\' && i + 1 < text.length) {
      html += escapeHtml(text[i + 1]);
      i += 2;
      continue;
    }
    if (char === '\n') {
      html += '<br />';
      i += 1;
      continue;
    }
    if (char === '[') {
      const link = matchLink(text, i);
      if (link) {
        html += `<a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${renderInline(link.label)}</a>`;
        i = link.end;
        continue;
      }
    }
    if (char === '*') {
      const marker = text[i + 1] === '*' ? '**' : '*';
      const end = findClosing(text, marker, i + marker.length);
      if (end > i + marker.length) {
        const tag = marker === '**' ? 'strong' : 'em';
        html += `<${tag}>${renderInline(text.slice(i + marker.length, end))}</${tag}>`;
        i = end + marker.length;
        continue;
      }
    }
    html += escapeHtml(char);
    i += 1;
  }
  return html;
}

function renderTable(lines) {
  const rows = lines
    .filter((line) => !/^\|[\s:|-]+\|$/.test(line))
    .map((line) => line.slice(1, -1).split(/(?<!\\)\|/).map((cell) => renderInline(cell.trim())));
  const [head, ...body] = rows;
  return `<div class="article-table"><table><thead><tr>${head.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${body
    .map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

export function renderMarkdown(source) {
  const blocks = source.replace(/\r\n?/g, '\n').trim().split(/\n{2,}/);
  return blocks
    .map((block, index) => {
      const lines = block.split('\n');
      const heading = /^(#{2,4}) (.+)$/.exec(block);
      if (heading) return `<h${heading[1].length}>${renderInline(heading[2])}</h${heading[1].length}>`;
      if (lines.every((line) => line.startsWith('> '))) {
        return `<blockquote><p>${renderInline(lines.map((line) => line.slice(2)).join('\n'))}</p></blockquote>`;
      }
      if (lines.every((line) => line.startsWith('- '))) {
        return `<ul>${lines.map((line) => `<li>${renderInline(line.slice(2))}</li>`).join('')}</ul>`;
      }
      if (lines.every((line) => /^\d+\. /.test(line))) {
        return `<ol>${lines.map((line) => `<li>${renderInline(line.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
      }
      if (lines.length > 1 && lines.every((line) => /^\|.*\|$/.test(line))) return renderTable(lines);
      // An opening paragraph that is bold throughout is the article's standfirst.
      if (index === 0 && block.startsWith('**') && findClosing(block, '**', 2) === block.length - 2) {
        return `<p class="article-standfirst">${renderInline(block.slice(2, -2))}</p>`;
      }
      return `<p>${renderInline(block)}</p>`;
    })
    .join('\n');
}
