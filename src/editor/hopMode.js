const HOP_KEYS = 'etovxqpdygfblzhckisuran';

export function activateHopWord(view) {
  const targets = findWordStarts(view);
  if (targets.length === 0) return;

  const labels = generateLabels(targets.length);
  const overlay = createOverlay(view, targets, labels);

  let typed = '';
  let active = true;

  function cleanup() {
    if (!active) return;
    active = false;
    overlay.remove();
    document.removeEventListener('keydown', onKey, true);
  }

  function onKey(e) {
    if (!active) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cleanup();
      return;
    }

    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) {
      cleanup();
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    typed += e.key.toLowerCase();

    const exactMatch = labels.findIndex(l => l === typed);
    if (exactMatch !== -1) {
      cleanup();
      view.dispatch({ selection: { anchor: targets[exactMatch] } });
      view.focus();
      return;
    }

    const partials = labels.filter(l => l.startsWith(typed) && l.length > typed.length);
    if (partials.length > 0) {
      updateOverlay(overlay, labels, typed);
      return;
    }

    cleanup();
  }

  document.addEventListener('keydown', onKey, true);
}

function findWordStarts(view) {
  const { from, to } = view.viewport;
  const text = view.state.doc.sliceString(from, to);
  const positions = [];

  let inWord = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const isWordChar = /[\w]/.test(ch);
    if (isWordChar && !inWord) {
      positions.push(from + i);
    }
    inWord = isWordChar;
  }

  return positions;
}

/**
 * Generate labels with NO ambiguity: single-char labels use keys that are
 * NOT used as prefixes of any 2-char label.
 *
 * With K keys and N targets:
 * - If N <= K: all single-char
 * - Otherwise: split keys into S single-char keys and P prefix keys (S + P = K)
 *   Total capacity = S + P * K >= N
 *   P = ceil((N - K) / (K - 1)), S = K - P
 */
function generateLabels(count) {
  const keys = HOP_KEYS;
  const K = keys.length;

  if (count <= K) {
    return Array.from({ length: count }, (_, i) => keys[i]);
  }

  const numPrefix = Math.ceil((count - K) / (K - 1));
  const numSingle = K - numPrefix;

  const labels = [];

  for (let i = 0; i < numSingle; i++) {
    labels.push(keys[i]);
  }

  for (let p = numSingle; p < K && labels.length < count; p++) {
    for (let j = 0; j < K && labels.length < count; j++) {
      labels.push(keys[p] + keys[j]);
    }
  }

  return labels.slice(0, count);
}

function createOverlay(view, targets, labels) {
  const container = document.createElement('div');
  container.className = 'hop-overlay';

  const scrollerEl = view.scrollDOM;

  for (let i = 0; i < targets.length; i++) {
    const coords = view.coordsAtPos(targets[i]);
    if (!coords) continue;

    const scrollRect = scrollerEl.getBoundingClientRect();

    const hint = document.createElement('span');
    hint.className = 'hop-hint';
    hint.dataset.label = labels[i];
    hint.dataset.index = i;

    for (const ch of labels[i]) {
      const charSpan = document.createElement('span');
      charSpan.textContent = ch;
      charSpan.className = 'hop-char';
      hint.appendChild(charSpan);
    }

    hint.style.left = (coords.left - scrollRect.left + scrollerEl.scrollLeft) + 'px';
    hint.style.top = (coords.top - scrollRect.top + scrollerEl.scrollTop) + 'px';
    container.appendChild(hint);
  }

  scrollerEl.style.position = 'relative';
  scrollerEl.appendChild(container);
  return container;
}

function updateOverlay(container, labels, typed) {
  const hints = container.querySelectorAll('.hop-hint');
  hints.forEach(hint => {
    const label = hint.dataset.label;
    if (label.startsWith(typed)) {
      hint.classList.remove('hop-dimmed');
      hint.classList.add('hop-active');
      const chars = hint.querySelectorAll('.hop-char');
      chars.forEach((ch, ci) => {
        if (ci < typed.length) {
          ch.style.display = 'none';
        } else {
          ch.classList.add('hop-remaining');
        }
      });
    } else {
      hint.classList.add('hop-dimmed');
    }
  });
}
