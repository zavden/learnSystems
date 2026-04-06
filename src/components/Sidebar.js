import * as api from '../utils/api.js';

export class Sidebar {
  constructor({
    onTopicSelect,
    onExampleSelect,
    onPreviewExample,
    onCreateChapter,
    onCreateSection,
    onCreateTopic,
    onCreateExample,
    onCreateExercise,
    onCreateDatabaseExample,
  }) {
    this.treeEl = document.getElementById('nav-tree');
    this.onTopicSelect = onTopicSelect;
    this.onExampleSelect = onExampleSelect;
    this.onPreviewExample = onPreviewExample;
    this.onCreateChapter = onCreateChapter;
    this.onCreateSection = onCreateSection;
    this.onCreateTopic = onCreateTopic;
    this.onCreateExample = onCreateExample;
    this.onCreateExercise = onCreateExercise;
    this.onCreateDatabaseExample = onCreateDatabaseExample;
    this.activePath = null;
    /** Ruta del ejemplo abierto en el editor (`topic/.../examples/nombre.md`), o null. */
    this._activeExamplePath = null;
    this._tree = [];
    this._hiddenChapters = new Set();
    this._showHidden = false;
    this._allExpanded = false;

    this._loadHidden();

    document.getElementById('btn-toggle-all').addEventListener('click', () => {
      this._allExpanded = !this._allExpanded;
      this.treeEl.querySelectorAll('.tree-children').forEach(el => {
        el.classList.toggle('collapsed', !this._allExpanded);
      });
      this.treeEl.querySelectorAll('.arrow').forEach(el => {
        el.classList.toggle('open', this._allExpanded);
      });
    });
  }

  async _loadHidden() {
    try {
      const data = await api.fetchJSON('/hidden');
      this._hiddenChapters = new Set(data.items || []);
    } catch {
      this._hiddenChapters = new Set();
    }
  }

  render(tree) {
    this._saveExpandedState();
    this._tree = tree;
    this._renderTree();
    this._restoreExpandedState();
  }

  /** Marca qué fila de ejemplo corresponde al editor (y quita el resaltado de topic solo-teoría). */
  setActiveExample(examplePath) {
    this._activeExamplePath = examplePath || null;
    this._applyActiveExampleHighlight();
  }

  _applyActiveExampleHighlight() {
    this.treeEl.querySelectorAll('.tree-example-active').forEach((el) => {
      el.classList.remove('tree-example-active');
    });
    if (this._activeExamplePath) {
      this.treeEl.querySelectorAll('.tree-example').forEach((el) => {
        if (el.dataset.examplePath === this._activeExamplePath) {
          el.classList.add('tree-example-active');
        }
      });
      this.treeEl.querySelectorAll('.tree-topic.active').forEach((t) => {
        t.classList.remove('active');
      });
    }
  }

  _saveExpandedState() {
    this._expandedPaths = new Set();
    this.treeEl.querySelectorAll('.tree-children:not(.collapsed)').forEach(el => {
      const header = el.previousElementSibling;
      const path = header?.dataset?.path;
      const text = header?.textContent?.trim();
      if (path) this._expandedPaths.add(path);
      else if (text) this._expandedPaths.add('label:' + text);
    });
  }

  _restoreExpandedState() {
    if (!this._expandedPaths?.size) return;
    this.treeEl.querySelectorAll('.tree-children.collapsed').forEach(el => {
      const header = el.previousElementSibling;
      const path = header?.dataset?.path;
      const text = header?.textContent?.trim();
      const match = (path && this._expandedPaths.has(path)) ||
                    (text && this._expandedPaths.has('label:' + text));
      if (match) {
        el.classList.remove('collapsed');
        const arrow = header?.querySelector('.arrow');
        if (arrow) arrow.classList.add('open');
      }
    });
  }

  _renderTree() {
    this.treeEl.innerHTML = '';
    for (const chapter of this._tree) {
      const isHidden = this._hiddenChapters.has(chapter.name);
      if (isHidden && !this._showHidden) continue;
      this.treeEl.appendChild(this._renderChapter(chapter, isHidden));
    }

    if (this._hiddenChapters.size > 0) {
      const hiddenBtn = document.createElement('div');
      hiddenBtn.className = 'tree-toggle-hidden';
      hiddenBtn.textContent = this._showHidden
        ? `Ocultar ${this._hiddenChapters.size} capitulo(s)`
        : `Mostrar ${this._hiddenChapters.size} oculto(s)`;
      hiddenBtn.addEventListener('click', () => {
        this._showHidden = !this._showHidden;
        this._renderTree();
      });
      this.treeEl.appendChild(hiddenBtn);
    }
  }

  _renderChapter(chapter, isHidden) {
    const div = document.createElement('div');
    if (isHidden) div.classList.add('tree-hidden');

    const header = document.createElement('div');
    header.className = 'tree-chapter';

    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    if (this._allExpanded) arrow.classList.add('open');
    arrow.textContent = '\u25B6';
    header.appendChild(arrow);

    const label = document.createElement('span');
    label.textContent = this._formatLabel(chapter.label);
    header.appendChild(label);

    const childrenDiv = document.createElement('div');
    childrenDiv.className = 'tree-children' + (this._allExpanded ? '' : ' collapsed');

    if (chapter.children) {
      for (const section of chapter.children) {
        childrenDiv.appendChild(this._renderSection(section));
      }
    }

    header.addEventListener('click', () => {
      childrenDiv.classList.toggle('collapsed');
      arrow.classList.toggle('open');
    });

    header.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this._showContextMenu(e, [
        { label: 'Expandir todo', action: () => this._expandRecursive(div) },
        { label: 'Colapsar todo', action: () => this._collapseRecursive(div) },
        { label: 'Nueva seccion', action: () => this.onCreateSection?.(chapter.path) },
        { label: 'Ocultar capitulo', action: () => this._toggleHidden(chapter.name) },
      ]);
    });

    div.appendChild(header);
    div.appendChild(childrenDiv);
    return div;
  }

  _renderSection(section) {
    const div = document.createElement('div');

    const header = document.createElement('div');
    header.className = 'tree-section';

    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    if (this._allExpanded) arrow.classList.add('open');
    arrow.textContent = '\u25B6';
    header.appendChild(arrow);

    const label = document.createElement('span');
    label.textContent = this._formatLabel(section.label);
    header.appendChild(label);

    const childrenDiv = document.createElement('div');
    childrenDiv.className = 'tree-children' + (this._allExpanded ? '' : ' collapsed');

    if (section.children) {
      for (const topic of section.children) {
        childrenDiv.appendChild(this._renderTopic(topic));
      }
    }

    header.addEventListener('click', () => {
      childrenDiv.classList.toggle('collapsed');
      arrow.classList.toggle('open');
    });

    header.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this._showContextMenu(e, [
        { label: 'Expandir todo', action: () => this._expandRecursive(div) },
        { label: 'Colapsar todo', action: () => this._collapseRecursive(div) },
        { label: 'Nuevo topic', action: () => this.onCreateTopic?.(section.path) },
      ]);
    });

    div.appendChild(header);
    div.appendChild(childrenDiv);
    return div;
  }

  _renderTopic(topic) {
    const wrapper = document.createElement('div');

    const header = document.createElement('div');
    header.className = 'tree-topic';
    header.dataset.path = topic.path;

    if (topic.examples?.length > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'arrow';
      if (this._allExpanded) arrow.classList.add('open');
      arrow.textContent = '\u25B6';
      header.appendChild(arrow);

      const label = document.createElement('span');
      label.textContent = this._formatLabel(topic.label);
      header.appendChild(label);

      const count = document.createElement('span');
      count.className = 'tree-example-count';
      count.textContent = topic.examples.length;
      header.appendChild(count);

      const childrenDiv = document.createElement('div');
      childrenDiv.className = 'tree-children' + (this._allExpanded ? '' : ' collapsed');

      for (const ex of topic.examples) {
        const exEl = document.createElement('div');
        exEl.className = 'tree-example';
        if (ex.exercise) exEl.classList.add('tree-example-exercise');

        const icon = document.createElement('span');
        icon.className = 'tree-example-icon';
        icon.textContent = this._langIcon(ex.language);
        exEl.appendChild(icon);

        const name = document.createElement('span');
        const displayName = ex.name.replace('.md', '').replace(/^ex\d+-?/, '') || ex.name;
        name.textContent = displayName;
        exEl.appendChild(name);

        const exPath = `${topic.path}/examples/${ex.name}`;
        exEl.dataset.examplePath = exPath;
        if (this._activeExamplePath === exPath) {
          exEl.classList.add('tree-example-active');
        }

        exEl.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onExampleSelect?.(exPath);
        });
        exEl.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this._showContextMenu(e, [
            { label: 'Abrir en editor', action: () => this.onExampleSelect?.(exPath) },
            { label: 'Preview', action: () => this.onPreviewExample?.(exPath) },
          ]);
        });
        childrenDiv.appendChild(exEl);
      }

      const toggleTopicExpand = () => {
        childrenDiv.classList.toggle('collapsed');
        arrow.classList.toggle('open');
      };

      arrow.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTopicExpand();
      });

      header.addEventListener('click', () => {
        toggleTopicExpand();
      });

      wrapper.appendChild(header);
      wrapper.appendChild(childrenDiv);
    } else {
      const label = document.createElement('span');
      label.textContent = this._formatLabel(topic.label);
      header.appendChild(label);

      header.addEventListener('click', () => {
        if (this.activePath) {
          const prev = this.treeEl.querySelector('.tree-topic.active');
          if (prev) prev.classList.remove('active');
        }
        header.classList.add('active');
        this.activePath = topic.path;
        this.onTopicSelect(topic.path, topic);
      });

      wrapper.appendChild(header);
    }

    header.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this._showContextMenu(e, [
        { label: 'Nuevo ejemplo', action: () => this.onCreateExample?.(topic.path) },
        { label: 'Nuevo ejercicio', action: () => this.onCreateExercise?.(topic.path) },
        { label: 'Nuevo ejemplo (base de datos)', action: () => this.onCreateDatabaseExample?.(topic.path) },
      ]);
    });

    return wrapper;
  }

  async _toggleHidden(chapterName) {
    if (this._hiddenChapters.has(chapterName)) {
      this._hiddenChapters.delete(chapterName);
      await api.fetchJSON('/hidden', { method: 'DELETE', body: JSON.stringify({ path: chapterName }) });
    } else {
      this._hiddenChapters.add(chapterName);
      await api.fetchJSON('/hidden', { method: 'POST', body: JSON.stringify({ path: chapterName }) });
    }
    this._renderTree();
  }

  _expandRecursive(el) {
    el.querySelectorAll('.tree-children').forEach(c => c.classList.remove('collapsed'));
    el.querySelectorAll('.arrow').forEach(a => a.classList.add('open'));
  }

  _collapseRecursive(el) {
    el.querySelectorAll('.tree-children').forEach(c => c.classList.add('collapsed'));
    el.querySelectorAll('.arrow').forEach(a => a.classList.remove('open'));
  }

  _showContextMenu(e, items) {
    const old = document.querySelector('.sidebar-context-menu');
    if (old) old.remove();

    const menu = document.createElement('div');
    menu.className = 'sidebar-context-menu';
    menu.style.left = e.clientX + 'px';
    menu.style.top = e.clientY + 'px';

    for (const item of items) {
      const el = document.createElement('div');
      el.className = 'sidebar-context-item';
      el.textContent = item.label;
      el.addEventListener('click', () => { menu.remove(); item.action(); });
      menu.appendChild(el);
    }

    document.body.appendChild(menu);
    const dismiss = (ev) => {
      if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('mousedown', dismiss); }
    };
    setTimeout(() => document.addEventListener('mousedown', dismiss), 0);
  }

  _langIcon(lang) {
    const icons = {
      go: 'Go', c: 'C', rust: 'Rs',
      node: 'JS', javascript: 'JS', typescript: 'TS',
      docker: 'Dk', sql: 'DB',
      make: 'Mk', cmake: 'CM',
    };
    return icons[lang] || '\u25CB';
  }

  _formatLabel(label) {
    if (!label) return '';
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
}
