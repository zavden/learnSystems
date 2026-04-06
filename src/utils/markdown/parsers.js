import { parseFrontmatter, extractFencedBlocks } from './core.js';
import {
  LANGUAGE_BLOCK_HEADERS,
  LANGUAGE_FILE_EXTENSIONS,
  VIRTUAL_FILE_REGEX,
  VIRTUAL_LANG_REGEX,
  VIRTUAL_ROLE_REGEX,
} from './constants.js';

/**
 * Parse a legacy single-file example (using `# Language` block headers).
 * Returns the code from the first fenced block after the matching header.
 */
function parseLegacy(frontmatter, body) {
  const lang = frontmatter.language;
  const headers = LANGUAGE_BLOCK_HEADERS[lang];
  if (!headers) return null;

  const blocks = extractFencedBlocks(body);
  if (blocks.length === 0) return null;

  const ext = LANGUAGE_FILE_EXTENSIONS[lang] || '.txt';
  const defaultName = lang === 'docker' ? 'Dockerfile' : `main${ext}`;

  return {
    frontmatter,
    virtualFiles: [{
      path: defaultName,
      lang: blocks[0].lang || lang,
      role: 'entry',
      code: blocks[0].code,
    }],
  };
}

/**
 * Parse a multi-file example (using `## @file` virtual file markers).
 */
function parseMultiFile(frontmatter, body) {
  const files = [];
  const lines = body.split('\n');
  let i = 0;

  while (i < lines.length) {
    const fileMatch = lines[i].match(VIRTUAL_FILE_REGEX);
    if (fileMatch) {
      const filePath = fileMatch[1].trim();
      let lang = '';
      let role = '';
      i++;

      const langMatch = lines[i]?.match(VIRTUAL_LANG_REGEX);
      if (langMatch) {
        lang = langMatch[1].trim();
        i++;
      }

      const roleMatch = lines[i]?.match(VIRTUAL_ROLE_REGEX);
      if (roleMatch) {
        role = roleMatch[1].trim();
        i++;
      }

      // Skip blank lines before fenced block
      while (i < lines.length && lines[i].trim() === '') i++;

      const openMatch = lines[i]?.match(/^```(\w*)/);
      if (openMatch) {
        const blockLang = openMatch[1] || lang;
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].match(/^```\s*$/)) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // skip closing ```

        files.push({
          path: filePath,
          lang: blockLang || lang,
          role: role || '',
          code: codeLines.join('\n'),
        });
      }
    } else {
      i++;
    }
  }

  return { frontmatter, virtualFiles: files };
}

/**
 * Main entry point: parse an example .md file content into a structured object.
 */
export function parseExample(content) {
  const { frontmatter, body } = parseFrontmatter(content);

  if (!frontmatter.language) {
    return { frontmatter, virtualFiles: [], error: 'Missing language in frontmatter' };
  }

  if (frontmatter.mode === 'multi-file') {
    return parseMultiFile(frontmatter, body);
  }

  const legacy = parseLegacy(frontmatter, body);
  if (legacy) return legacy;

  // Fallback: try multi-file even without mode explicitly set
  const multi = parseMultiFile(frontmatter, body);
  if (multi.virtualFiles.length > 0) return multi;

  return { frontmatter, virtualFiles: [], error: 'No code blocks found' };
}
