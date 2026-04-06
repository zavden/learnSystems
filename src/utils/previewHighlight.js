import hljs from 'highlight.js';

const EXT_TO_HLJS = {
  '.c': 'c',
  '.h': 'c',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.hpp': 'cpp',
  '.rs': 'rust',
  '.go': 'go',
  '.mod': 'go',
  '.sum': 'plaintext',
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'tsx',
  '.jsx': 'javascript',
  '.json': 'json',
  '.toml': 'toml',
  '.md': 'markdown',
  '.sql': 'sql',
  '.sh': 'bash',
  '.bash': 'bash',
  '.yml': 'yaml',
  '.yaml': 'yaml',
  '.css': 'css',
  '.html': 'xml',
  '.svg': 'xml',
  '.dockerfile': 'dockerfile',
};

const NAME_TO_HLJS = {
  'cargo.toml': 'toml',
  'go.mod': 'go',
  'go.sum': 'plaintext',
  'package.json': 'json',
  'package-lock.json': 'json',
  'tsconfig.json': 'json',
  dockerfile: 'dockerfile',
};

/** Maps fenced-block / @lang hints to highlight.js identifiers. */
const LANG_ALIASES = {
  js: 'javascript',
  ts: 'typescript',
  tsx: 'tsx',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  rs: 'rust',
  golang: 'go',
  shell: 'bash',
  sh: 'bash',
  yml: 'yaml',
  md: 'markdown',
  cpp: 'cpp',
  cc: 'cpp',
  h: 'c',
  c: 'c',
};

/**
 * @param {string} code
 * @param {{ path?: string, lang?: string }} [meta]
 * @returns {string} HTML (safe from hljs)
 */
export function highlightPreviewCode(code, meta = {}) {
  const { path = '', lang: rawLang = '' } = meta;

  const fromHint = normalizeLang(rawLang);
  const fromPath = pathToHljsLang(path);
  const candidate = fromHint || fromPath;

  try {
    if (candidate && hljs.getLanguage(candidate)) {
      return hljs.highlight(code, { language: candidate }).value;
    }
  } catch {
    /* fall through */
  }

  try {
    return hljs.highlightAuto(code).value;
  } catch {
    return escapeHtml(code);
  }
}

function normalizeLang(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const l = raw.trim().toLowerCase();
  if (!l) return null;
  const mapped = LANG_ALIASES[l] || l;
  return hljs.getLanguage(mapped) ? mapped : null;
}

function pathToHljsLang(filePath) {
  if (!filePath) return null;
  const lower = filePath.toLowerCase();
  const base = lower.split('/').pop() || lower;

  if (NAME_TO_HLJS[base] !== undefined) {
    const id = NAME_TO_HLJS[base];
    return hljs.getLanguage(id) ? id : null;
  }

  const ext = base.match(/(\.[^./]+)$/);
  if (!ext) {
    if (base === 'dockerfile') return 'dockerfile';
    return null;
  }

  const id = EXT_TO_HLJS[ext[1]];
  if (!id) return null;
  return hljs.getLanguage(id) ? id : null;
}

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
