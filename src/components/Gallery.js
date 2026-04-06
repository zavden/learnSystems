import { parseExample } from '../utils/markdown.js';

export class Gallery {
  constructor({ onExampleSelect }) {
    this.panelEl = document.getElementById('gallery-panel');
    this.contentEl = document.getElementById('gallery-content');
    this.onExampleSelect = onExampleSelect;
    this.examples = [];
  }

  show() { this.panelEl.classList.remove('hidden'); }
  hide() { this.panelEl.classList.add('hidden'); }
  toggle() { this.panelEl.classList.toggle('hidden'); }
  get isVisible() { return !this.panelEl.classList.contains('hidden'); }

  render(examples, topicPath) {
    this.examples = examples;
    this.contentEl.innerHTML = '';

    if (examples.length === 0) {
      this.contentEl.innerHTML = '<p style="color:var(--text-muted)">No hay ejemplos en este topic.</p>';
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'gallery-grid';

    for (const ex of examples) {
      const card = document.createElement('div');
      card.className = 'gallery-card';

      const title = document.createElement('div');
      title.className = 'gallery-card-title';
      title.textContent = ex.name.replace('.md', '').replace(/^ex\d+-?/, '') || ex.name;
      card.appendChild(title);

      if (ex.frontmatter?.example_description) {
        const desc = document.createElement('div');
        desc.className = 'gallery-card-description';
        desc.textContent = ex.frontmatter.example_description;
        card.appendChild(desc);
      }

      const meta = document.createElement('div');
      meta.className = 'gallery-card-meta';

      if (ex.frontmatter?.language) {
        const lang = document.createElement('span');
        lang.className = 'badge badge-language';
        lang.textContent = ex.frontmatter.language;
        meta.appendChild(lang);
      }

      if (ex.frontmatter?.example_stage) {
        const stage = document.createElement('span');
        stage.className = `badge badge-${ex.frontmatter.example_stage}`;
        stage.textContent = ex.frontmatter.example_stage;
        meta.appendChild(stage);
      }

      card.appendChild(meta);

      const exPath = `${topicPath}/examples/${ex.name}`;
      card.addEventListener('click', () => {
        this.onExampleSelect(exPath, ex);
      });

      grid.appendChild(card);
    }

    this.contentEl.appendChild(grid);
  }
}
