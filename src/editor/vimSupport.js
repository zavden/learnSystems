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

  import('./clipboardBridge.js').then(m => m.installClipboardBridge());
}

// Shortcut config loaded from vim-shortcuts.yaml
let _shortcutConfig = null;

const DEFAULT_CONFIG = {
  shift: { H: 'previousTab', L: 'nextTab' },
  leader: { h: 'clearSearchHighlight', r: 'saveAndRun', t: 'toggleConsole', S: 'hopWord' },
};

export async function loadShortcutConfig() {
  try {
    const res = await fetch('/api/vim-shortcuts');
    const { content } = await res.json();
    if (content) {
      const { parseSimpleYaml } = await import('./yamlParser.js');
      _shortcutConfig = parseSimpleYaml(content);
    }
  } catch { /* use defaults */ }
}

function getConfig() {
  return _shortcutConfig || DEFAULT_CONFIG;
}

function resolveShiftAction(key) {
  const cfg = getConfig();
  return cfg.shift?.[key] || null;
}

function resolveLeaderAction(key) {
  const cfg = getConfig();
  return cfg.leader?.[key] || null;
}

function dispatchAction(actionName, actions, cm, view) {
  switch (actionName) {
    case 'previousTab': actions.prevTab?.(); return true;
    case 'nextTab': actions.nextTab?.(); return true;
    case 'run': actions.run?.(); return true;
    case 'stop': actions.stop?.(); return true;
    case 'save': actions.save?.(); return true;
    case 'toggleConsole': actions.toggleConsole?.(); return true;
    case 'saveAndRun': actions.save?.(); actions.run?.(); return true;
    case 'clearSearchHighlight': Vim.handleEx(cm, 'noh'); return true;
    case 'hopWord': {
      import('./hopMode.js').then(m => m.activateHopWord(view));
      return true;
    }
    default: return false;
  }
}

/**
 * Bind vim-aware keydown listeners to a view's DOM.
 * Reads config from vim-shortcuts.yaml (shift and leader sections).
 * Returns a cleanup function.
 */
export function bindVimView(view, actions) {
  const cm = getCM(view);
  if (!cm) return () => {};

  const handleFocus = () => {
    import('./clipboardBridge.js').then(m => m.syncClipboardToVim());
  };
  view.dom.addEventListener('focus', handleFocus, true);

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

    // Ctrl+S: save (all modes)
    if (event.ctrlKey && !event.shiftKey && event.key === 's') {
      event.preventDefault();
      actions.save?.();
      return;
    }

    // Ctrl+Shift+H/L: move tab (hardcoded, not configurable)
    if (event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey) {
      if (event.key === 'H') { event.preventDefault(); event.stopPropagation(); actions.moveTabLeft?.(); return; }
      if (event.key === 'L') { event.preventDefault(); event.stopPropagation(); actions.moveTabRight?.(); return; }
    }

    // No leader/shift processing with modifier keys
    if (event.ctrlKey || event.metaKey || event.altKey) {
      clearLeader();
      return;
    }

    // Leader key: Space
    const isSpace = event.code === 'Space' || event.key === ' ';
    if (isSpace && !event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      leaderPending = true;
      leaderTimeout = setTimeout(clearLeader, 900);
      return;
    }

    if (leaderPending) {
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
      clearLeader();
      const action = resolveLeaderAction(event.key);
      if (action && dispatchAction(action, actions, cm, view)) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }

    // Shift+KEY: configurable via shift section
    if (event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const action = resolveShiftAction(event.key);
      if (action && dispatchAction(action, actions, cm, view)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  };

  view.dom.addEventListener('keydown', handleKeydown, true);

  return () => {
    clearLeader();
    view.dom.removeEventListener('keydown', handleKeydown, true);
    view.dom.removeEventListener('focus', handleFocus, true);
  };
}
