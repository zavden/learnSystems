import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { oneDark } from '@codemirror/theme-one-dark';
import { syntaxHighlighting, defaultHighlightStyle, bracketMatching, indentUnit } from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap, autocompletion, completionKeymap } from '@codemirror/autocomplete';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { getLanguageExtension } from '../editor/languages.js';
import { getCompletionSource } from '../editor/completions.js';
import { isVimEnabled, getVimExtension, bindVimView } from '../editor/vimSupport.js';

function detectIndent(code) {
  if (!code) return 2;
  const lines = code.split('\n');
  const indents = [];
  for (const line of lines) {
    const match = line.match(/^( +)\S/);
    if (match) indents.push(match[1].length);
  }
  if (indents.length === 0) return 2;
  const counts = {};
  for (let i = 1; i < indents.length; i++) {
    const diff = Math.abs(indents[i] - indents[i - 1]);
    if (diff > 0 && diff <= 8) counts[diff] = (counts[diff] || 0) + 1;
  }
  for (const ind of indents) {
    if (ind <= 8) counts[ind] = (counts[ind] || 0) + 1;
  }
  let best = 2, bestCount = 0;
  for (const [size, count] of Object.entries(counts)) {
    if (count > bestCount) { best = Number(size); bestCount = count; }
  }
  return best;
}

export class Editor {
  constructor({ onRun, onSave, onVirtualFilesChange }) {
    this.tabsEl = document.getElementById('editor-tabs');
    this.panelsEl = document.getElementById('editor-panels');
    this.onRun = onRun;
    this.onSave = onSave;
    this.onVirtualFilesChange = onVirtualFilesChange;
    this._debounceFilesChange = null;
    this.vimActions = {};

    this.files = [];
    this._originalFiles = [];
    this.activeIndex = 0;
    this.views = new Map();
    this._vimCleanups = [];
    this._solutionFiles = [];
    this._solutionVisible = false;
    this._lockedSet = new Set();
    this._hiddenTabs = new Set();

    this._runKeymap = keymap.of([
      { key: 'Ctrl-Enter', run: () => { this.onRun?.(); return true; } },
      { key: 'Ctrl-s', run: () => { this.onSave?.(); return true; } },
    ]);
  }

  loadFiles(virtualFiles, lockedFiles = [], solutionFiles = []) {
    this.files = virtualFiles.map(f => ({ ...f }));
    this._originalFiles = virtualFiles.map(f => ({ ...f }));
    this._solutionFiles = solutionFiles;
    this._solutionVisible = false;
    this._hiddenTabs = new Set();
    this.activeIndex = 0;
    this.views.clear();
    this.tabsEl.innerHTML = '';
    this.panelsEl.innerHTML = '';

    this._lockedSet = new Set(
      typeof lockedFiles === 'string' ? lockedFiles.split(',').map(s => s.trim()) : lockedFiles
    );

    this._renderTabs(this._lockedSet);
    queueMicrotask(() => this.onVirtualFilesChange?.());
  }

  _renderTabs(lockedSet = new Set()) {
    const allFilesRaw = this._solutionVisible
      ? [...this.files, ...this._solutionFiles]
      : this.files;

    const visibleEntries = [];
    for (let i = 0; i < allFilesRaw.length; i++) {
      if (!this._hiddenTabs.has(allFilesRaw[i].path)) {
        visibleEntries.push({ file: allFilesRaw[i], originalIndex: i, isSolution: i >= this.files.length });
      }
    }

    this.tabsEl.innerHTML = '';
    this.panelsEl.innerHTML = '';
    this._vimCleanups.forEach(fn => fn());
    this._vimCleanups = [];
    this.views.clear();

    for (let vi = 0; vi < visibleEntries.length; vi++) {
      const { file, originalIndex: i, isSolution } = visibleEntries[vi];
      const isLocked = lockedSet.has(file.path);

      const tab = document.createElement('div');
      tab.className = 'editor-tab';
      if (isLocked) tab.classList.add('locked');
      if (isSolution) tab.classList.add('solution');
      tab.dataset.index = i;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = file.path;
      tab.appendChild(nameSpan);

      if (file.lang) {
        const langSpan = document.createElement('span');
        langSpan.className = 'tab-lang';
        langSpan.textContent = isSolution ? 'solucion' : file.lang;
        tab.appendChild(langSpan);
      }

      tab.addEventListener('click', () => this.setActiveTab(vi));
      tab.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this._showTabContextMenu(e, vi, file.path);
      });
      this.tabsEl.appendChild(tab);

      const panel = document.createElement('div');
      panel.className = 'editor-panel';
      panel.style.display = 'none';
      panel.style.height = '100%';
      this.panelsEl.appendChild(panel);

      const readOnly = isLocked || isSolution;
      const langExt = getLanguageExtension(file.lang);

      const tabSize = detectIndent(file.code);
      const extensions = [
        EditorState.allowMultipleSelections.of(true),
        EditorState.tabSize.of(tabSize),
        indentUnit.of(' '.repeat(tabSize)),
        drawSelection(),
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        bracketMatching(),
        closeBrackets(),
        highlightSelectionMatches(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        oneDark,
        keymap.of([
          ...closeBracketsKeymap,
          ...completionKeymap,
          ...defaultKeymap,
          ...historyKeymap,
          ...searchKeymap,
          indentWithTab,
        ]),
        this._runKeymap,
        autocompletion(getCompletionSource(file.lang)
          ? { override: [getCompletionSource(file.lang)] }
          : {}
        ),
      ];

      if (!isSolution) {
        const origIdx = i;
        extensions.push(EditorView.updateListener.of(update => {
          if (update.docChanged) {
            this.files[origIdx].code = update.state.doc.toString();
            clearTimeout(this._debounceFilesChange);
            this._debounceFilesChange = setTimeout(() => {
              this._debounceFilesChange = null;
              this.onVirtualFilesChange?.();
            }, 250);
          }
        }));
      }

      if (langExt) extensions.push(langExt);
      if (readOnly) extensions.push(EditorState.readOnly.of(true));
      if (isVimEnabled()) extensions.push(getVimExtension());

      const state = EditorState.create({
        doc: file.code,
        extensions,
      });

      const view = new EditorView({ state, parent: panel });
      this.views.set(vi, view);

      if (isVimEnabled()) {
        const cleanup = bindVimView(view, this.vimActions);
        this._vimCleanups.push(cleanup);
      }
    }

    const idx = Math.min(this.activeIndex, visibleEntries.length - 1);
    this.setActiveTab(idx >= 0 ? idx : 0);
  }

  reloadWithCurrentSettings() {
    this._renderTabs(this._lockedSet);
    queueMicrotask(() => this.onVirtualFilesChange?.());
  }

  showSolution(solutionFiles) {
    this._solutionFiles = solutionFiles || [];
    this._solutionVisible = true;
    this._renderTabs();
    queueMicrotask(() => this.onVirtualFilesChange?.());
  }

  hideSolution() {
    this._solutionVisible = false;
    this._renderTabs();
    queueMicrotask(() => this.onVirtualFilesChange?.());
  }

  resetToOriginal() {
    this.files = this._originalFiles.map(f => ({ ...f }));
    this._solutionVisible = false;
    this._renderTabs();
    queueMicrotask(() => this.onVirtualFilesChange?.());
  }

  setActiveTab(index) {
    this.activeIndex = index;
    const tabs = this.tabsEl.querySelectorAll('.editor-tab');
    const panels = this.panelsEl.querySelectorAll('.editor-panel');

    tabs.forEach((t, i) => t.classList.toggle('active', i === index));
    panels.forEach((p, i) => {
      p.style.display = i === index ? 'block' : 'none';
    });

    const view = this.views.get(index);
    if (view) view.focus();
  }

  moveTab(direction) {
    if (this.files.length < 2) return;
    const i = this.activeIndex;
    const len = this.files.length;
    const j = direction === 'left'
      ? (i - 1 + len) % len
      : (i + 1) % len;

    [this.files[i], this.files[j]] = [this.files[j], this.files[i]];
    [this._originalFiles[i], this._originalFiles[j]] = [this._originalFiles[j], this._originalFiles[i]];
    this.activeIndex = j;
    this._renderTabs(this._lockedSet);
  }

  getCurrentExample() {
    return {
      files: this.files,
      code: this.files.length === 1 ? this.files[0].code : undefined,
    };
  }

  getFiles() {
    return this.files.map(f => ({ ...f }));
  }

  addFile(filePath, lang, code = '') {
    const exists = this.files.some(f => f.path === filePath);
    if (exists) return false;

    this.files.push({ path: filePath, lang, role: '', code });
    this._originalFiles.push({ path: filePath, lang, role: '', code });
    this.activeIndex = this.files.length - 1;
    this._renderTabs(this._lockedSet);
    queueMicrotask(() => this.onVirtualFilesChange?.());
    return true;
  }

  removeFile(filePath) {
    const idx = this.files.findIndex(f => f.path === filePath);
    if (idx === -1) return false;
    this.files.splice(idx, 1);
    this._originalFiles.splice(idx, 1);
    if (this.activeIndex >= this.files.length) this.activeIndex = Math.max(0, this.files.length - 1);
    this._renderTabs(this._lockedSet);
    queueMicrotask(() => this.onVirtualFilesChange?.());
    return true;
  }

  renameFile(oldPath, newPath) {
    const file = this.files.find(f => f.path === oldPath);
    const orig = this._originalFiles.find(f => f.path === oldPath);
    if (!file) return false;
    file.path = newPath;
    if (orig) orig.path = newPath;
    this._renderTabs(this._lockedSet);
    queueMicrotask(() => this.onVirtualFilesChange?.());
    return true;
  }

  _showTabContextMenu(e, index, filePath) {
    this._removeContextMenu();

    const menu = document.createElement('div');
    menu.className = 'tab-context-menu';
    menu.style.left = e.clientX + 'px';
    menu.style.top = e.clientY + 'px';

    const items = [
      { label: 'Renombrar', action: () => this._promptRename(filePath) },
      { label: 'Eliminar archivo', action: () => this._promptDelete(filePath) },
      { label: 'Ocultar tab', action: () => this.hideTab(filePath) },
    ];

    for (const item of items) {
      const el = document.createElement('div');
      el.className = 'tab-context-item';
      el.textContent = item.label;
      el.addEventListener('click', () => {
        this._removeContextMenu();
        item.action();
      });
      menu.appendChild(el);
    }

    document.body.appendChild(menu);

    const dismiss = (ev) => {
      if (!menu.contains(ev.target)) {
        this._removeContextMenu();
        document.removeEventListener('mousedown', dismiss);
      }
    };
    setTimeout(() => document.addEventListener('mousedown', dismiss), 0);
  }

  _promptRename(filePath) {
    const newPath = prompt('Nueva ruta:', filePath);
    if (newPath && newPath !== filePath) {
      this.renameFile(filePath, newPath);
    }
  }

  _promptDelete(filePath) {
    if (this.files.length <= 1) {
      alert('No puedes eliminar el unico archivo.');
      return;
    }
    if (confirm(`Eliminar ${filePath}?`)) {
      this.removeFile(filePath);
    }
  }

  _removeContextMenu() {
    const old = document.querySelector('.tab-context-menu');
    if (old) old.remove();
  }

  hideTab(filePath) {
    this._hiddenTabs.add(filePath);
    this.activeIndex = 0;
    this._renderTabs(this._lockedSet);
    this.onHiddenTabsChange?.();
  }

  showTab(filePath) {
    this._hiddenTabs.delete(filePath);
    this._renderTabs(this._lockedSet);
  }

  showAllTabs() {
    this._hiddenTabs.clear();
    this._renderTabs(this._lockedSet);
  }

  getHiddenTabs() {
    return [...this._hiddenTabs];
  }
}
