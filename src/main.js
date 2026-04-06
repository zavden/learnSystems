import './styles/01-base.css';
import './styles/02-layout.css';
import './styles/03-editor.css';
import './styles/04-console.css';
import './styles/05-sidebar.css';
import './styles/06-gallery.css';
import './styles/07-theory.css';
import './styles/08-exercise.css';
import './styles/09-dialogs.css';
import './styles/10-database.css';

import { Editor } from './components/Editor.js';
import { Console } from './components/Console.js';
import { Sidebar } from './components/Sidebar.js';
import { Gallery } from './components/Gallery.js';
import { TheoryViewer } from './components/TheoryViewer.js';
import { ExercisePanel } from './components/ExercisePanel.js';
import { FavoritesDialog } from './components/FavoritesDialog.js';
import { PendingDialog } from './components/PendingDialog.js';
import { CreateDialog } from './components/CreateDialog.js';
import { DatabaseInspector } from './components/DatabaseInspector.js';
import { parseExample, parseFrontmatter } from './utils/markdown.js';
import { parseDiagnostics, mapToEditorFiles } from './editor/diagnostics.js';
import { loadVimPreference, setVimEnabled, isVimEnabled, registerVimExCommands, loadShortcutConfig } from './editor/vimSupport.js';
import * as api from './utils/api.js';
import { shouldShowCleanButton } from './utils/buildCleanDetect.js';
import { highlightPreviewCode } from './utils/previewHighlight.js';
import 'highlight.js/styles/github-dark.css';

const STORAGE_KEY_PREFIX = 'learn-systems:';

/** Firma estable del arbol virtual en disco (para invalidar localStorage si el .md cambia). */
function hashExampleFilesSnapshot(files) {
  if (!files?.length) return '';
  const pairs = [...files]
    .map((f) => [f.path, f.code])
    .sort((a, b) => a[0].localeCompare(b[0]));
  return JSON.stringify(pairs);
}

class App {
  constructor() {
    this.currentTopicPath = null;
    this.currentExamplePath = null;
    this.currentParsed = null;
    this._originalParsed = null;
    this._runAbortController = null;
    this._favPaths = new Set();
    this._pendPaths = new Set();

    this.console = new Console();

    this.editor = new Editor({
      onRun: () => this._runCurrentExample(),
      onSave: () => this._handleSave(),
      onVirtualFilesChange: () => this._updateCleanBuildButton(),
    });
    this.editor.onHiddenTabsChange = () => this._updateHiddenTabsButton();

    this.createDialog = new CreateDialog({
      onCreated: () => this._loadTree(),
    });

    this.sidebar = new Sidebar({
      onTopicSelect: (path, topic) => this._loadTopic(path, topic),
      onExampleSelect: (path) => this._loadExample(path),
      onPreviewExample: (path) => this._previewExample(path),
      onCreateChapter: () => this.createDialog.openChapter(),
      onCreateSection: (chPath) => this.createDialog.openSection(chPath),
      onCreateTopic: (secPath) => this.createDialog.openTopic(secPath),
      onCreateExample: (topPath) => this.createDialog.openExample(topPath),
      onCreateExercise: (topPath) => this.createDialog.openExercise(topPath),
      onCreateDatabaseExample: (topPath) => this.createDialog.openDatabaseExample(topPath),
    });

    this.gallery = new Gallery({
      onExampleSelect: (path) => this._loadExample(path),
    });

    this.theory = new TheoryViewer({
      onExerciseEmbedClick: (path) => this._loadExample(path),
    });

    this.exercisePanel = new ExercisePanel({
      onOpenExample: (action) => {
        if (action === 'reset') this._resetExercise();
      },
      onShowSolution: (fm, show) => this._handleSolution(fm, show),
    });

    this.favoritesDialog = new FavoritesDialog({
      onExampleSelect: (path) => this._loadExample(path),
    });

    this.pendingDialog = new PendingDialog({
      onExampleSelect: (path) => this._loadExample(path),
    });

    this.dbInspector = new DatabaseInspector();

    this._initButtons();
    this._initPreviewDialog();
    this._bootstrap();
  }

  _initPreviewDialog() {
    const dialog = document.getElementById('preview-dialog');
    const closeBtn = document.getElementById('preview-dialog-close');
    closeBtn.addEventListener('click', () => dialog.close());

    document.addEventListener('pointerdown', (e) => {
      if (!dialog.open) return;
      if (dialog.contains(e.target)) return;
      dialog.close();
    });

    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== 'Escape' || !dialog.open) return;
        e.preventDefault();
        dialog.close();
      },
      true
    );
  }

  _initButtons() {
    document.getElementById('btn-run').addEventListener('click', () => this._runCurrentExample());

    document.getElementById('btn-stop').addEventListener('click', () => {
      if (this._runAbortController) {
        this._runAbortController.abort();
        this._runAbortController = null;
      }
    });

    document.getElementById('btn-gallery').addEventListener('click', async () => {
      if (!this.gallery.isVisible && this.currentTopicPath) {
        const tree = await api.fetchTree();
        const topic = this._findTopicInTree(tree, this.currentTopicPath);
        if (topic) {
          await this._loadTopic(this.currentTopicPath, topic);
          return;
        }
      }
      this.gallery.toggle();
      if (this.gallery.isVisible) this.theory.hide();
    });

    document.getElementById('btn-theory').addEventListener('click', () => {
      this.theory.toggle();
      if (this.theory.isVisible) this.gallery.hide();
    });

    document.getElementById('btn-favorites').addEventListener('click', () => this.favoritesDialog.open());
    document.getElementById('btn-pending').addEventListener('click', () => this.pendingDialog.open());

    document.getElementById('btn-toggle-fav').addEventListener('click', () => this._toggleFavorite());
    document.getElementById('btn-toggle-pend').addEventListener('click', () => this._togglePending());
    this._initFileDialog();
    document.getElementById('btn-hidden-tabs').addEventListener('click', (e) => this._showHiddenTabsMenu(e));
    document.getElementById('btn-create').addEventListener('click', () => this.createDialog.openChapter());

    const btnCleanBuild = document.getElementById('btn-console-clean-build');
    if (btnCleanBuild) btnCleanBuild.addEventListener('click', () => this._runCleanBuild());

    const vimBtn = document.getElementById('btn-vim-toggle');
    vimBtn.addEventListener('click', () => {
      const enabled = !isVimEnabled();
      setVimEnabled(enabled);
      vimBtn.classList.toggle('vim-active', enabled);
      this.editor.reloadWithCurrentSettings();
    });
  }

  async _bootstrap() {
    loadVimPreference();
    await loadShortcutConfig();
    const vimBtn = document.getElementById('btn-vim-toggle');
    vimBtn.classList.toggle('vim-active', isVimEnabled());

    const vimActions = {
      run: () => this._runCurrentExample(),
      stop: () => this._runAbortController?.abort(),
      save: () => this._handleSave(),
      toggleConsole: () => this.console.toggleMaximize(),
      moveTabLeft: () => this.editor.moveTab('left'),
      moveTabRight: () => this.editor.moveTab('right'),
      nextTab: () => {
        const len = this.editor.files.length + (this.editor._solutionVisible ? this.editor._solutionFiles.length : 0);
        if (len === 0) return;
        const next = (this.editor.activeIndex + 1) % len;
        this.editor.setActiveTab(next);
      },
      prevTab: () => {
        const len = this.editor.files.length + (this.editor._solutionVisible ? this.editor._solutionFiles.length : 0);
        if (len === 0) return;
        const prev = (this.editor.activeIndex - 1 + len) % len;
        this.editor.setActiveTab(prev);
      },
    };

    registerVimExCommands(vimActions);
    this.editor.vimActions = vimActions;

    await this._checkHealth();
    await this._loadTree();
    await this._loadFavAndPend();
    this._showPendingOnStartup();
  }

  async _checkHealth() {
    try {
      const health = await api.fetchHealth();
      if (!health.ok) {
        const banner = document.getElementById('health-banner');
        const missing = health.toolchains.filter(t => !t.ok).map(t => t.name);
        banner.textContent = `Toolchains faltantes: ${missing.join(', ')}. Algunos lenguajes no funcionaran.`;
        banner.classList.remove('hidden');
        banner.style.cssText = 'background:var(--yellow);color:var(--bg-primary);padding:6px 16px;font-size:12px;font-weight:500;text-align:center;';
      }
    } catch { /* Server not running yet */ }
  }

  async _loadTree() {
    try {
      const tree = await api.fetchTree();
      this.sidebar.render(tree);
      this.sidebar.setActiveExample(this.currentExamplePath);
    } catch { /* material/ may not exist yet */ }
  }

  async _loadFavAndPend() {
    try {
      const [favData, pendData] = await Promise.all([
        api.fetchFavorites(),
        api.fetchPending(),
      ]);
      this._favPaths = new Set(favData.items || []);
      this._pendPaths = new Set(pendData.items || []);
      this.favoritesDialog.items = favData.items || [];
      this.pendingDialog.items = pendData.items || [];
    } catch { /* ignore */ }
  }

  _showPendingOnStartup() {
    if (this._pendPaths.size > 0 && !this.currentTopicPath) {
      this.pendingDialog.open();
    }
  }

  _updateFavPendButtons() {
    const favBtn = document.getElementById('btn-toggle-fav');
    const pendBtn = document.getElementById('btn-toggle-pend');
    const isFav = this.currentExamplePath && this._favPaths.has(this.currentExamplePath);
    const isPend = this.currentExamplePath && this._pendPaths.has(this.currentExamplePath);

    favBtn.textContent = isFav ? '\u2605' : '\u2606';
    favBtn.classList.toggle('fav-active', isFav);
    pendBtn.classList.toggle('pend-active', isPend);
  }

  async _toggleFavorite() {
    if (!this.currentExamplePath) return;
    const path = this.currentExamplePath;

    if (this._favPaths.has(path)) {
      this._favPaths.delete(path);
      await api.removeFavorite(path);
    } else {
      this._favPaths.add(path);
      await api.addFavorite(path);
    }
    this._updateFavPendButtons();
  }

  async _togglePending() {
    if (!this.currentExamplePath) return;
    const path = this.currentExamplePath;

    if (this._pendPaths.has(path)) {
      this._pendPaths.delete(path);
      await api.removePending(path);
    } else {
      this._pendPaths.add(path);
      await api.addPending(path);
    }
    this._updateFavPendButtons();
  }

  _initFileDialog() {
    const dialog = document.getElementById('file-dialog');
    const pathInput = document.getElementById('file-dialog-path');
    const langSelect = document.getElementById('file-dialog-lang');
    const confirmBtn = document.getElementById('file-dialog-confirm');
    const cancelBtn = document.getElementById('file-dialog-cancel');

    const langMap = {
      '.c': 'c', '.h': 'h', '.rs': 'rust', '.go': 'go',
      '.js': 'javascript', '.mjs': 'javascript', '.ts': 'typescript',
      '.json': 'json', '.toml': 'toml', '.mod': 'mod', '.txt': 'txt',
    };

    pathInput.addEventListener('input', () => {
      const ext = pathInput.value.match(/\.\w+$/)?.[0] || '';
      const detected = langMap[ext];
      if (detected) langSelect.value = detected;
    });

    const open = () => {
      if (!this.currentParsed) return;
      pathInput.value = '';
      const lang = this.currentParsed.frontmatter?.language;
      if (lang === 'c') langSelect.value = 'c';
      else if (lang === 'rust') langSelect.value = 'rust';
      else if (lang === 'go') langSelect.value = 'go';
      else if (lang === 'node' || lang === 'javascript') langSelect.value = 'javascript';
      else if (lang === 'typescript') langSelect.value = 'typescript';
      dialog.showModal();
      pathInput.focus();
    };

    const create = () => {
      const filePath = pathInput.value.trim();
      if (!filePath) { pathInput.focus(); return; }
      const lang = langSelect.value;
      const ok = this.editor.addFile(filePath, lang);
      if (!ok) {
        this._showToast(`El archivo ${filePath} ya existe`, 'warn');
        return;
      }
      dialog.close();
      this._showToast(`Archivo ${filePath} creado`, 'ok');
    };

    document.getElementById('btn-add-file').addEventListener('click', open);
    confirmBtn.addEventListener('click', create);
    cancelBtn.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); create(); }
    });
  }

  async _previewExample(examplePath) {
    try {
      const { content } = await api.fetchExample(examplePath);
      const parsed = parseExample(content);

      const dialog = document.getElementById('preview-dialog');
      const titleEl = document.getElementById('preview-dialog-title');
      const tabsEl = document.getElementById('preview-dialog-tabs');
      const contentEl = document.getElementById('preview-dialog-content');

      const fileName = examplePath.split('/').pop();
      titleEl.textContent = fileName;
      tabsEl.innerHTML = '';
      contentEl.textContent = '';

      const files = parsed.virtualFiles || [];
      const renderPreviewBody = (code, meta) => {
        const inner = highlightPreviewCode(code, meta);
        contentEl.innerHTML = `<code class="hljs">${inner}</code>`;
      };

      if (files.length === 0) {
        renderPreviewBody(content, { path: fileName });
      } else {
        const showFile = (idx) => {
          tabsEl.querySelectorAll('.preview-tab').forEach((t, i) => t.classList.toggle('active', i === idx));
          const f = files[idx];
          renderPreviewBody(f.code, { path: f.path, lang: f.lang });
        };

        files.forEach((f, i) => {
          const tab = document.createElement('div');
          tab.className = 'preview-tab' + (i === 0 ? ' active' : '');
          tab.textContent = f.path;
          tab.addEventListener('click', () => showFile(i));
          tabsEl.appendChild(tab);
        });

        showFile(0);
      }

      if (dialog.open) dialog.close();
      dialog.showModal();
    } catch (err) {
      this._showToast('Error al cargar preview: ' + err.message, 'error');
    }
  }

  _updateBreadcrumb(examplePath) {
    const parts = examplePath.split('/');
    const display = parts
      .map(s => s.replace(/^(ch|sec|top)\d+-/, '').replace(/-/g, ' '))
      .filter(s => s !== 'examples')
      .join(' > ');
    document.getElementById('current-topic-label').textContent = display;
  }

  _updateHiddenTabsButton() {
    const btn = document.getElementById('btn-hidden-tabs');
    const hidden = this.editor.getHiddenTabs();
    btn.classList.toggle('hidden', hidden.length === 0);
    if (hidden.length > 0) {
      btn.textContent = `\u2261 ${hidden.length}`;
    }
  }

  _showHiddenTabsMenu(e) {
    const old = document.querySelector('.hidden-tabs-dropdown');
    if (old) { old.remove(); return; }

    const hidden = this.editor.getHiddenTabs();
    if (hidden.length === 0) return;

    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();

    const menu = document.createElement('div');
    menu.className = 'hidden-tabs-dropdown';
    menu.style.position = 'fixed';
    menu.style.top = rect.bottom + 4 + 'px';
    menu.style.right = (window.innerWidth - rect.right) + 'px';

    for (const filePath of hidden) {
      const item = document.createElement('div');
      item.className = 'hidden-tabs-dropdown-item';

      const label = document.createElement('span');
      label.className = 'tab-show-label';
      label.textContent = filePath;
      item.appendChild(label);

      item.addEventListener('click', () => {
        this.editor.showTab(filePath);
        this._updateHiddenTabsButton();
        menu.remove();
      });
      menu.appendChild(item);
    }

    const sep = document.createElement('div');
    sep.className = 'hidden-tabs-dropdown-sep';
    menu.appendChild(sep);

    const showAll = document.createElement('div');
    showAll.className = 'hidden-tabs-dropdown-all';
    showAll.textContent = 'Mostrar todos';
    showAll.addEventListener('click', () => {
      this.editor.showAllTabs();
      this._updateHiddenTabsButton();
      menu.remove();
    });
    menu.appendChild(showAll);

    document.body.appendChild(menu);

    const dismiss = (ev) => {
      if (!menu.contains(ev.target) && ev.target !== btn) {
        menu.remove();
        document.removeEventListener('mousedown', dismiss);
      }
    };
    setTimeout(() => document.addEventListener('mousedown', dismiss), 0);
  }

  _findTopicInTree(tree, topicPath) {
    for (const ch of tree || []) {
      for (const sec of ch.children || []) {
        for (const top of sec.children || []) {
          if (top.path === topicPath) return top;
        }
      }
    }
    return null;
  }

  _updateCleanBuildButton() {
    const fm = this.currentParsed?.frontmatter;
    const lang = fm?.language;
    if (!fm || (lang !== 'make' && lang !== 'cmake')) {
      this.console.setCleanBuildVisible(false);
      return;
    }
    const files = this.editor.getFiles();
    this.console.setCleanBuildVisible(shouldShowCleanButton(lang, files));
  }

  async _runCleanBuild() {
    if (!this.currentParsed) return;
    const fm = this.currentParsed.frontmatter;
    const lang = fm.language;
    if (lang !== 'make' && lang !== 'cmake') return;
    const files = this.editor.getFiles();
    if (!shouldShowCleanButton(lang, files)) return;

    const payload = {
      language: lang,
      virtualFiles: files,
      timeout_ms: fm.timeout_ms,
      make_target: fm.make_target,
      make_flags: fm.make_flags,
      cmake_build_dir: fm.cmake_build_dir,
      cmake_generator: fm.cmake_generator,
      cmake_args: fm.cmake_args,
      pkg_config: fm.pkg_config,
    };

    this.console.appendSystem('\n--- clean (tmp del ejemplo) ---\n');
    try {
      const { code, stdout, stderr } = await api.runClean(payload);
      if (stdout) this.console.appendStdout(stdout);
      if (stderr) this.console.appendStderr(stderr);
      this.console.appendSystem(`Clean terminado con codigo ${code}\n`);
    } catch (err) {
      this.console.appendError(err.message);
    }
  }

  async _loadTopic(topicPath, topic) {
    this.currentTopicPath = topicPath;
    this.sidebar.setActiveExample(null);
    this._saveSession();

    document.getElementById('current-topic-label').textContent =
      topicPath.split('/').map(s => s.replace(/^(ch|sec|top)\d+-/, '').replace(/-/g, ' ')).join(' > ');

    try {
      const { content } = await api.fetchTheory(topicPath);
      this.theory.render(content, topicPath);
    } catch {
      this.theory.render('*No hay teoria disponible para este topic.*', topicPath);
    }

    if (topic?.examples?.length > 0) {
      const exampleList = [];
      for (const ex of topic.examples) {
        const name = typeof ex === 'string' ? ex : ex.name;
        try {
          const { content } = await api.fetchExample(`${topicPath}/examples/${name}`);
          const { frontmatter } = parseFrontmatter(content);
          exampleList.push({ name, frontmatter, rawContent: content });
        } catch {
          exampleList.push({ name, frontmatter: {} });
        }
      }
      this.gallery.render(exampleList, topicPath);
    } else {
      this.gallery.render([], topicPath);
    }

    this.gallery.show();
    this.theory.hide();
    this.exercisePanel.hide();
  }

  async _loadExample(examplePath) {
    const previewDialog = document.getElementById('preview-dialog');
    if (previewDialog?.open) previewDialog.close();

    try {
      const { content } = await api.fetchExample(examplePath);
      const parsed = parseExample(content);
      this.currentExamplePath = examplePath;
      const topicFromExample = examplePath.includes('/examples/')
        ? examplePath.split('/examples/')[0]
        : null;
      if (topicFromExample) this.currentTopicPath = topicFromExample;

      this.sidebar.setActiveExample(examplePath);

      this.currentParsed = parsed;
      this._originalParsed = parseExample(content);

      if (parsed.error) {
        this.console.clear();
        this.console.appendError(parsed.error);
        this.console.setCleanBuildVisible(false);
        return;
      }

      const diskSnapshot = hashExampleFilesSnapshot(parsed.virtualFiles);
      this._snapshotHashAtLoad = diskSnapshot;

      let filesToLoad = parsed.virtualFiles;
      const savedState = this._loadExerciseState(examplePath);
      if (savedState && !Array.isArray(savedState) && savedState.files && savedState.snapshotHash === diskSnapshot) {
        filesToLoad = savedState.files;
      } else if (savedState) {
        // Formato antiguo (array) o copia basada en una version anterior del .md en disco.
        this._clearExerciseState(examplePath);
      }

      const lockedFiles = parsed.frontmatter.exercise_locked_files || [];
      this.editor.loadFiles(filesToLoad, lockedFiles);

      if (parsed.frontmatter.exercise) {
        this.exercisePanel.show(parsed.frontmatter);
      } else {
        this.exercisePanel.hide();
      }

      this.gallery.hide();
      this.theory.hide();
      this._updateFavPendButtons();
      this._updateBreadcrumb(examplePath);
      this._saveSession();
      this._updateCleanBuildButton();
    } catch (err) {
      this.console.clear();
      this.console.appendError(`No se pudo cargar el ejemplo: ${err.message}`);
      this.console.setCleanBuildVisible(false);
    }
  }

  async _handleSolution(frontmatter, show) {
    if (!show) {
      this.editor.hideSolution();
      return;
    }

    if (frontmatter.exercise_solution_example && this.currentTopicPath) {
      const topicPath = this.currentExamplePath.split('/examples/')[0];
      const solPath = `${topicPath}/examples/${frontmatter.exercise_solution_example}`;
      try {
        const { content } = await api.fetchExample(solPath);
        const solParsed = parseExample(content);
        if (solParsed.virtualFiles?.length > 0) {
          this.editor.showSolution(solParsed.virtualFiles);
        }
      } catch {
        this.console.appendError('No se pudo cargar la solucion');
      }
    } else if (frontmatter.exercise_solution_files) {
      const solutionPaths = frontmatter.exercise_solution_files.split(',').map(s => s.trim());
      const solutionFiles = this._originalParsed.virtualFiles
        .filter(f => solutionPaths.includes(f.path));
      if (solutionFiles.length > 0) {
        this.editor.showSolution(solutionFiles);
      }
    }
  }

  _resetExercise() {
    if (!this._originalParsed) return;
    this.editor.resetToOriginal();
    this._clearExerciseState(this.currentExamplePath);
  }

  _handleSave() {
    if (!this.currentExamplePath) {
      this._showToast('No hay ejemplo abierto', 'warn');
      return;
    }
    this._saveExerciseState();
    this._showToast('Guardado', 'ok');
  }

  _showToast(message, type = 'ok') {
    const existing = document.getElementById('toast-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'toast-notification';
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('toast-visible'));
    setTimeout(() => {
      toast.classList.remove('toast-visible');
      setTimeout(() => toast.remove(), 300);
    }, 1500);
  }

  _saveExerciseState() {
    if (!this.currentExamplePath) return;
    const files = this.editor.getFiles();
    const key = STORAGE_KEY_PREFIX + 'exercise:' + this.currentExamplePath;
    const payload = {
      snapshotHash: this._snapshotHashAtLoad ?? '',
      files,
    };
    try { localStorage.setItem(key, JSON.stringify(payload)); } catch { /* quota */ }
  }

  _loadExerciseState(examplePath) {
    const key = STORAGE_KEY_PREFIX + 'exercise:' + examplePath;
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  _clearExerciseState(examplePath) {
    if (!examplePath) return;
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'exercise:' + examplePath);
  }

  _saveSession() {
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'session', JSON.stringify({
        topicPath: this.currentTopicPath,
        examplePath: this.currentExamplePath,
      }));
    } catch { /* ignore */ }
  }

  async _runCurrentExample() {
    if (!this.currentParsed) return;

    this._saveExerciseState();
    this.console.clear();
    this.console.setRunning(true);

    const btnRun = document.getElementById('btn-run');
    const btnStop = document.getElementById('btn-stop');
    btnRun.disabled = true;
    btnStop.disabled = false;

    const currentFiles = this.editor.getFiles();
    const language = this.currentParsed.frontmatter.language;
    const fm = this.currentParsed.frontmatter;
    const payload = {
      language,
      virtualFiles: currentFiles,
      code: currentFiles.length === 1 ? currentFiles[0].code : undefined,
      entry: fm.entry,
      args: fm.args,
      stdin: fm.stdin,
      timeout_ms: fm.timeout_ms,
      build: fm.build,
      cflags: fm.cflags,
      libraries: fm.libraries,
      release: fm.release,
      typescript: fm.typescript,
      package_manager: fm.package_manager,
      env: fm.env,
      database: fm.database,
      db_schema: fm.db_schema,
      db_seed: fm.db_seed,
      db_persistent: fm.db_persistent,
      db_init_sql: fm.db_init_sql,
      make_target: fm.make_target,
      make_flags: fm.make_flags,
      cmake_build_dir: fm.cmake_build_dir,
      cmake_generator: fm.cmake_generator,
      cmake_args: fm.cmake_args,
      pkg_config: fm.pkg_config,
      docker_file: fm.docker_file,
      docker_compose: fm.docker_compose,
      docker_compose_file: fm.docker_compose_file,
      docker_compose_service: fm.docker_compose_service,
      docker_keep: fm.docker_keep,
      docker_build_timeout_ms: fm.docker_build_timeout_ms,
    };

    const hasDb = !!fm.database;
    this.console.showDbTab(hasDb);
    if (!hasDb) this.dbInspector.clear();

    let stderrBuffer = '';

    try {
      await api.runExample(payload, {
        getAbortController: (ctrl) => { this._runAbortController = ctrl; },
        onStdout: (text) => this.console.appendStdout(text),
        onStderr: (text) => {
          stderrBuffer += text;
          this.console.appendStderr(text);
        },
        onPhase: (phase) => this.console.setPhase(phase),
        onDone: (code, dbInfo) => {
          this.console.appendSystem(`Proceso terminado con codigo ${code}`);
          this.console.setRunning(false);
          btnRun.disabled = false;
          btnStop.disabled = true;

          if (code !== 0 && stderrBuffer) {
            const diags = parseDiagnostics(stderrBuffer, language);
            const mapped = mapToEditorFiles(diags, currentFiles);
            if (mapped.length > 0) {
              this.console.appendSystem(`${mapped.length} error(es) detectado(s) en el codigo`);
            }
          }

          if (dbInfo) {
            this.dbInspector.setDatabase(dbInfo.engine, dbInfo.dbName);
          }
        },
        onError: (msg) => {
          this.console.appendError(msg);
          this.console.setRunning(false);
          btnRun.disabled = false;
          btnStop.disabled = true;
        },
      });
    } catch (err) {
      this.console.appendError(err.message);
      this.console.setRunning(false);
      btnRun.disabled = false;
      btnStop.disabled = true;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => new App());
