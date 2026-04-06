import { ansiStringToFragment } from '../utils/ansiToFragment.js';

const POSITION_KEY = 'learn-systems:console-position';

export class Console {
  constructor() {
    this.contentAreaEl = document.getElementById('content-area');
    this.containerEl = document.getElementById('console-container');
    this.headerEl = document.getElementById('console-header');
    this.outputEl = document.getElementById('console-output');
    this.statusEl = document.getElementById('console-status');
    this.clearBtn = document.getElementById('btn-console-clear');
    this.copyBtn = document.getElementById('btn-console-copy');
    this.positionBtn = document.getElementById('btn-console-position');
    this.cleanBuildBtn = document.getElementById('btn-console-clean-build');
    this.dbPanel = document.getElementById('db-inspector-panel');
    this._autoScroll = true;
    this._maximized = false;
    this._savedSize = null;
    this._dragging = false;
    this._activeTab = 'console';

    this._position = this._loadPosition();
    this._applyPosition();
    this._initTabs();

    this.clearBtn.addEventListener('click', () => this.clear());
    this.copyBtn.addEventListener('click', () => this.copyToClipboard());
    this.positionBtn.addEventListener('click', () => this.togglePosition());
    this.outputEl.addEventListener('scroll', () => {
      const { scrollTop, scrollHeight, clientHeight } = this.outputEl;
      this._autoScroll = scrollHeight - scrollTop - clientHeight < 30;
    });

    this._initResize();
  }

  _initTabs() {
    const tabConsole = document.getElementById('console-tab-console');
    const tabDb = document.getElementById('console-tab-db');
    if (!tabConsole || !tabDb) return;

    tabConsole.addEventListener('click', () => this.setActiveTab('console'));
    tabDb.addEventListener('click', () => this.setActiveTab('db'));
  }

  setActiveTab(tab) {
    this._activeTab = tab;
    const tabConsole = document.getElementById('console-tab-console');
    const tabDb = document.getElementById('console-tab-db');
    if (!tabConsole || !tabDb) return;

    tabConsole.classList.toggle('active', tab === 'console');
    tabDb.classList.toggle('active', tab === 'db');

    this.outputEl.classList.toggle('hidden', tab !== 'console');
    if (this.dbPanel) this.dbPanel.classList.toggle('hidden', tab !== 'db');
  }

  /** Muestra el boton Clean tmp solo para ejemplos make (con target clean) o cmake. */
  setCleanBuildVisible(show) {
    if (this.cleanBuildBtn) this.cleanBuildBtn.classList.toggle('hidden', !show);
  }

  showDbTab(visible) {
    const tabDb = document.getElementById('console-tab-db');
    if (tabDb) tabDb.classList.toggle('hidden', !visible);
    if (!visible && this._activeTab === 'db') this.setActiveTab('console');
  }

  get activeTab() { return this._activeTab; }

  _loadPosition() {
    try { return localStorage.getItem(POSITION_KEY) || 'right'; } catch { return 'right'; }
  }

  _savePosition() {
    try { localStorage.setItem(POSITION_KEY, this._position); } catch {}
  }

  _applyPosition() {
    if (this._position === 'right') {
      this.contentAreaEl.classList.add('console-right');
      this.containerEl.style.height = '';
      this.containerEl.style.width = '';
      this.positionBtn.textContent = '\u2195';
      this.positionBtn.title = 'Consola abajo';
    } else {
      this.contentAreaEl.classList.remove('console-right');
      this.containerEl.style.height = '';
      this.containerEl.style.width = '';
      this.positionBtn.textContent = '\u2194';
      this.positionBtn.title = 'Consola a la derecha';
    }
    this._maximized = false;
    this.containerEl.classList.remove('console-maximized');
  }

  togglePosition() {
    this._position = this._position === 'right' ? 'bottom' : 'right';
    this._savePosition();
    this._applyPosition();
  }

  get isRight() { return this._position === 'right'; }

  _initResize() {
    let startPos, startSize;

    const onMouseMove = (e) => {
      if (!this._dragging) return;
      if (this.isRight) {
        const delta = startPos - e.clientX;
        const newWidth = Math.max(200, Math.min(window.innerWidth * 0.85, startSize + delta));
        this.containerEl.style.width = newWidth + 'px';
      } else {
        const delta = startPos - e.clientY;
        const newHeight = Math.max(80, Math.min(window.innerHeight * 0.85, startSize + delta));
        this.containerEl.style.height = newHeight + 'px';
      }
    };

    const onMouseUp = () => {
      this._dragging = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    this.headerEl.addEventListener('mousedown', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      this._dragging = true;
      this._maximized = false;
      this.containerEl.classList.remove('console-maximized');

      if (this.isRight) {
        startPos = e.clientX;
        startSize = this.containerEl.offsetWidth;
        document.body.style.cursor = 'ew-resize';
      } else {
        startPos = e.clientY;
        startSize = this.containerEl.offsetHeight;
        document.body.style.cursor = 'ns-resize';
      }

      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
      e.preventDefault();
    });
  }

  toggleMaximize() {
    if (this._maximized) {
      if (this.isRight) {
        this.containerEl.style.width = this._savedSize || '';
      } else {
        this.containerEl.style.height = this._savedSize || '';
      }
      this.containerEl.classList.remove('console-maximized');
      this._maximized = false;
    } else {
      this._savedSize = this.isRight
        ? (this.containerEl.style.width || null)
        : (this.containerEl.style.height || null);
      this.containerEl.classList.add('console-maximized');
      this._maximized = true;
    }
    return this._maximized;
  }

  get isMaximized() { return this._maximized; }

  clear() {
    this.outputEl.innerHTML = '';
    this.statusEl.textContent = '';
    this.statusEl.className = '';
  }

  setRunning(running) {
    if (running) {
      this.statusEl.textContent = 'Ejecutando...';
      this.statusEl.className = 'running';
    } else {
      this.statusEl.className = '';
    }
  }

  setPhase(phase) {
    const labels = {
      compile: 'Compilando...',
      dependencies: 'Instalando dependencias...',
      database: 'Preparando base de datos...',
      run: 'Ejecutando...',
      build: 'Construyendo imagen...',
    };
    this.statusEl.textContent = labels[phase] || phase;
  }

  _append(text, className) {
    const frag = ansiStringToFragment(text, className);
    if (frag) {
      this.outputEl.appendChild(frag);
    } else {
      const span = document.createElement('span');
      span.className = className;
      span.textContent = text;
      this.outputEl.appendChild(span);
    }
    if (this._autoScroll) {
      this.outputEl.scrollTop = this.outputEl.scrollHeight;
    }
  }

  appendStdout(text) { this._append(text, 'console-stdout'); }
  appendStderr(text) { this._append(text, 'console-stderr'); }
  appendSystem(text) { this._append(text + '\n', 'console-system'); }
  appendError(text) { this._append('Error: ' + text + '\n', 'console-error'); }

  async copyToClipboard() {
    const text = this.outputEl.textContent;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      const original = this.copyBtn.textContent;
      this.copyBtn.textContent = 'Copiado!';
      setTimeout(() => { this.copyBtn.textContent = original; }, 1500);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(this.outputEl);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand('copy');
      sel.removeAllRanges();
    }
  }
}
