import * as api from '../utils/api.js';

export class Sidebar {
  constructor({ onTopicSelect }) {
    this.treeEl = document.getElementById('nav-tree');
    this.onTopicSelect = onTopicSelect;
    this.activePath = null;
    this._tree = [];
    this._hiddenChapters = new Set();
    this._showHidden = false;

    this._loadHidden();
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
    this._tree = tree;
    this._renderTree();
  }

  _renderTree() {
    this.treeEl.innerHTML = '';
    for (const chapter of this._tree) {
      const isHidden = this._hiddenChapters.has(chapter.name);
      if (isHidden && !this._showHidden) continue;

      const el = this._renderChapter(chapter, isHidden);
      this.treeEl.appendChild(el);
    }

    if (this._hiddenChapters.size > 0) {
      const toggleBtn = document.createElement('div');
      toggleBtn.className = 'tree-toggle-hidden';
      toggleBtn.textContent = this._showHidden
        ? `Ocultar ${this._hiddenChapters.size} capitulo(s)`
        : `Mostrar ${this._hiddenChapters.size} capitulo(s) oculto(s)`;
      toggleBtn.addEventListener('click', () => {
        this._showHidden = !this._showHidden;
        this._renderTree();
      });
      this.treeEl.appendChild(toggleBtn);
    }
  }

  _renderChapter(chapter, isHidden) {
    const div = document.createElement('div');
    if (isHidden) div.classList.add('tree-hidden');

    const header = document.createElement('div');
    header.className = 'tree-chapter';

    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.textContent = '\u25B6';
    header.appendChild(arrow);

    const label = document.createElement('span');
    label.textContent = this._formatLabel(chapter.label);
    header.appendChild(label);

    const childrenDiv = document.createElement('div');
    childrenDiv.className = 'tree-children collapsed';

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
      this._toggleHidden(chapter.name);
    });

    div.appendChild(header);
    div.appendChild(childrenDiv);
    return div;
  }

  _renderSection(section) {
    const div = document.createElement('div');

    const header = document.createElement('div');
    header.className = 'tree-section';
    header.textContent = this._formatLabel(section.label);

    const childrenDiv = document.createElement('div');
    childrenDiv.className = 'tree-children collapsed';

    if (section.children) {
      for (const topic of section.children) {
        childrenDiv.appendChild(this._renderTopic(topic));
      }
    }

    header.addEventListener('click', () => {
      childrenDiv.classList.toggle('collapsed');
    });

    div.appendChild(header);
    div.appendChild(childrenDiv);
    return div;
  }

  _renderTopic(topic) {
    const div = document.createElement('div');
    div.className = 'tree-topic';
    div.textContent = this._formatLabel(topic.label);
    div.dataset.path = topic.path;

    div.addEventListener('click', () => {
      if (this.activePath) {
        const prev = this.treeEl.querySelector('.tree-topic.active');
        if (prev) prev.classList.remove('active');
      }
      div.classList.add('active');
      this.activePath = topic.path;
      this.onTopicSelect(topic.path, topic);
    });

    return div;
  }

  async _toggleHidden(chapterName) {
    if (this._hiddenChapters.has(chapterName)) {
      this._hiddenChapters.delete(chapterName);
      await api.fetchJSON('/hidden', {
        method: 'DELETE',
        body: JSON.stringify({ path: chapterName }),
      });
    } else {
      this._hiddenChapters.add(chapterName);
      await api.fetchJSON('/hidden', {
        method: 'POST',
        body: JSON.stringify({ path: chapterName }),
      });
    }
    this._renderTree();
  }

  _formatLabel(label) {
    if (!label) return '';
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
}
