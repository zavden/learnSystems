/**
 * Convierte texto con secuencias ANSI SGR (colores, negrita, etc.) en un DocumentFragment
 * de spans con estilos inline. Si no hay ESC (\x1b), devuelve null para usar el camino rapido.
 */

const ESC = '\x1b';
const SGR_RE = /\x1b\[([0-9;]*)m/g;

// Colores 8/16 tipicos (aprox. terminal sobre fondo oscuro)
const FG = {
  30: '#000000',
  31: '#f14c4c',
  32: '#23d18b',
  33: '#f5f543',
  34: '#3b8eea',
  35: '#d670d6',
  36: '#29b8db',
  37: '#e5e5e5',
};
const BRIGHT = {
  90: '#666666',
  91: '#f14c4c',
  92: '#23d18b',
  93: '#f5f543',
  94: '#3b8eea',
  95: '#d670d6',
  96: '#29b8db',
  97: '#ffffff',
};
const BG = {
  40: '#000000',
  41: '#cd3131',
  42: '#0dbc79',
  43: '#e5e510',
  44: '#2472c8',
  45: '#bc3fbc',
  46: '#11a8cd',
  47: '#e5e5e5',
};

function resetStyle(s) {
  s.color = null;
  s.backgroundColor = null;
  s.fontWeight = null;
  s.fontStyle = null;
}

function applySgr(seq, style, numsBuf) {
  if (seq === '' || seq === undefined) {
    resetStyle(style);
    return;
  }
  const nums = seq.split(';').map((p) => parseInt(p, 10)).filter((n) => !Number.isNaN(n));
  if (nums.length === 0) {
    resetStyle(style);
    return;
  }
  for (let i = 0; i < nums.length; i++) {
    const c = nums[i];
    if (c === 0) resetStyle(style);
    else if (c === 1) style.fontWeight = 'bold';
    else if (c === 22) style.fontWeight = null;
    else if (c === 3) style.fontStyle = 'italic';
    else if (c === 23) style.fontStyle = null;
    else if (c === 39) style.color = null;
    else if (c === 49) style.backgroundColor = null;
    else if (c >= 30 && c <= 37) style.color = FG[c];
    else if (c >= 90 && c <= 97) style.color = BRIGHT[c];
    else if (c >= 40 && c <= 47) style.backgroundColor = BG[c];
    else if (c === 38 && nums[i + 1] === 5 && nums[i + 2] !== undefined) {
      style.color = xterm256ToCss(nums[i + 2]);
      i += 2;
    } else if (c === 38 && nums[i + 1] === 2 && nums[i + 4] !== undefined) {
      style.color = `rgb(${nums[i + 2]},${nums[i + 3]},${nums[i + 4]})`;
      i += 4;
    }
  }
}

/** 256 colores xterm (0-255) a rgb */
function xterm256ToCss(n) {
  if (n < 16) {
    const map = [
      '#000000', '#cd3131', '#0dbc79', '#e5e510', '#2472c8', '#bc3fbc', '#11a8cd', '#e5e5e5',
      '#666666', '#f14c4c', '#23d18b', '#f5f543', '#3b8eea', '#d670d6', '#29b8db', '#ffffff',
    ];
    return map[n] ?? '#e5e5e5';
  }
  if (n >= 16 && n <= 231) {
    const v = n - 16;
    const r = Math.floor(v / 36);
    const g = Math.floor((v % 36) / 6);
    const b = v % 6;
    const toRgb = (x) => (x === 0 ? 0 : 55 + x * 40);
    return `rgb(${toRgb(r)},${toRgb(g)},${toRgb(b)})`;
  }
  if (n >= 232 && n <= 255) {
    const g = 8 + (n - 232) * 10;
    return `rgb(${g},${g},${g})`;
  }
  return '#e5e5e5';
}

function appendChunk(fragment, text, style, baseClass) {
  if (!text) return;
  const span = document.createElement('span');
  span.className = baseClass || '';
  if (style.color) span.style.color = style.color;
  if (style.backgroundColor) span.style.backgroundColor = style.backgroundColor;
  if (style.fontWeight) span.style.fontWeight = style.fontWeight;
  if (style.fontStyle) span.style.fontStyle = style.fontStyle;
  span.textContent = text;
  fragment.appendChild(span);
}

/**
 * @param {string} text
 * @param {string} baseClass clase CSS base (p.ej. console-stdout)
 * @returns {DocumentFragment | null} null si no hay ANSI; en ese caso el caller usa textContent plano
 */
export function ansiStringToFragment(text, baseClass) {
  if (!text || !text.includes(ESC)) return null;

  const fragment = document.createDocumentFragment();
  const style = { color: null, backgroundColor: null, fontWeight: null, fontStyle: null };
  let lastIndex = 0;
  let m;
  const re = new RegExp(SGR_RE.source, 'g');
  while ((m = re.exec(text)) !== null) {
    const before = text.slice(lastIndex, m.index);
    if (before) appendChunk(fragment, before, style, baseClass);
    applySgr(m[1], style);
    lastIndex = m.index + m[0].length;
  }
  const rest = text.slice(lastIndex);
  if (rest) appendChunk(fragment, rest, style, baseClass);

  return fragment;
}
