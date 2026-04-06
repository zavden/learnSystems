import { vim, Vim, getCM } from '@replit/codemirror-vim';
import { ViewPlugin } from '@codemirror/view';

const STORAGE_KEY = 'learn-systems:vim-enabled';
let _enabled = false;
let _indicatorEl = null;

function getIndicator() {
  if (!_indicatorEl) {
    _indicatorEl = document.getElementById('vim-mode-indicator');
  }
  return _indicatorEl;
}

function setIndicator(mode, subMode) {
  const el = getIndicator();
  if (!el) return;

  el.className = '';

  if (!_enabled) {
    el.classList.add('hidden');
    return;
  }

  const m = (mode || 'normal').toLowerCase();
  let label, cls;

  if (m === 'insert') {
    label = 'INSERT'; cls = 'vim-insert';
  } else if (m === 'visual') {
    const suffix = subMode === 'blockwise' ? ' BLOCK' : subMode === 'linewise' ? ' LINE' : '';
    label = 'VISUAL' + suffix; cls = 'vim-visual';
  } else if (m === 'replace') {
    label = 'REPLACE'; cls = 'vim-replace';
  } else {
    label = 'NORMAL'; cls = 'vim-normal';
  }

  el.textContent = label;
  el.classList.add(cls);
}

const vimModeWatcher = ViewPlugin.define((view) => {
  let cm = null;
  let handler = null;

  function attach() {
    try { cm = getCM(view); } catch { return; }
    if (!cm) return;

    handler = (e) => setIndicator(e.mode, e.subMode);
    cm.on('vim-mode-change', handler);
    setIndicator('normal');
  }

  attach();

  return {
    update() { if (!cm) attach(); },
    destroy() {
      if (cm && handler) {
        try { cm.off('vim-mode-change', handler); } catch {}
      }
      cm = null;
      handler = null;
    },
  };
});

// --- Public API ---

export function isVimEnabled() { return _enabled; }

export function loadVimPreference() {
  try { _enabled = localStorage.getItem(STORAGE_KEY) === 'true'; } catch { _enabled = false; }
  const el = getIndicator();
  if (el) el.classList.toggle('hidden', !_enabled);
  return _enabled;
}

export function setVimEnabled(enabled) {
  _enabled = enabled;
  try { localStorage.setItem(STORAGE_KEY, String(enabled)); } catch {}
  if (enabled) {
    setIndicator('normal');
  } else {
    const el = getIndicator();
    if (el) { el.className = 'hidden'; }
  }
}

export function getVimExtension() {
  return [vim(), vimModeWatcher];
}

let _exCommandsRegistered = false;

export function registerVimExCommands(actions) {
  if (_exCommandsRegistered) return;
  _exCommandsRegistered = true;

  try {
    Vim.defineEx('write', 'w', () => actions.save?.());
    Vim.defineEx('run', '', () => actions.run?.());
    Vim.defineEx('stop', '', () => actions.stop?.());
    Vim.defineEx('next', '', () => actions.nextTab?.());
    Vim.defineEx('prev', '', () => actions.prevTab?.());

    Vim.map('gt', ':next<CR>', 'normal');
    Vim.map('gT', ':prev<CR>', 'normal');
  } catch {}
}

/**
 * Bind vim-aware keydown listeners to a view's DOM.
 * Uses capture-phase DOM listeners (like learnWeb) instead of Vim.map(),
 * because Vim.map interferes with vim's native H/L/Space commands.
 *
 * Returns a cleanup function.
 */
export function bindVimView(view, actions) {
  const cm = getCM(view);
  if (!cm) return () => {};

  let leaderPending = false;
  let leaderTimeout = null;

  function clearLeader() {
    leaderPending = false;
    if (leaderTimeout) {
      clearTimeout(leaderTimeout);
      leaderTimeout = null;
    }
  }

  function isInsertMode() {
    return cm.state?.vim?.insertMode === true;
  }

  const handleKeydown = (event) => {
    if (isInsertMode()) {
      // Ctrl+S works in insert mode too
      if (event.ctrlKey && event.key === 's') {
        event.preventDefault();
        actions.save?.();
      }
      clearLeader();
      return;
    }

    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      clearLeader();
      return;
    }

    // --- Ctrl+S: save ---
    if (event.ctrlKey && !event.shiftKey && event.key === 's') {
      event.preventDefault();
      actions.save?.();
      return;
    }

    // --- Ctrl+Shift+H/L: move tab ---
    if (event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey) {
      if (event.key === 'H') {
        event.preventDefault();
        event.stopPropagation();
        actions.moveTabLeft?.();
        return;
      }
      if (event.key === 'L') {
        event.preventDefault();
        event.stopPropagation();
        actions.moveTabRight?.();
        return;
      }
    }

    // --- Leader key handling (Space) ---
    if (event.ctrlKey || event.metaKey || event.altKey) {
      clearLeader();
      return;
    }

    const isSpace = event.code === 'Space' || event.key === ' ';
    if (isSpace && !event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      leaderPending = true;
      leaderTimeout = setTimeout(clearLeader, 900);
      return;
    }

    if (leaderPending) {
      clearLeader();
      event.preventDefault();
      event.stopPropagation();

      switch (event.key) {
        case 'h':
          Vim.handleEx(cm, 'noh');
          return;
        case 'r':
          actions.run?.();
          return;
        case 'R':
          actions.stop?.();
          return;
        case 't':
          actions.toggleConsole?.();
          return;
      }
      return;
    }

    // --- Shift+H / Shift+L: tab navigation (only Shift, no other modifiers) ---
    if (event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (event.key === 'H') {
        event.preventDefault();
        event.stopPropagation();
        actions.prevTab?.();
        return;
      }
      if (event.key === 'L') {
        event.preventDefault();
        event.stopPropagation();
        actions.nextTab?.();
        return;
      }
    }
  };

  view.dom.addEventListener('keydown', handleKeydown, true);

  return () => {
    clearLeader();
    view.dom.removeEventListener('keydown', handleKeydown, true);
  };
}
