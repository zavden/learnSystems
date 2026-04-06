import * as api from '../utils/api.js';

export class FavoritesDialog {
  constructor({ onExampleSelect }) {
    this.dialogEl = document.getElementById('favorites-dialog');
    this.listEl = document.getElementById('favorites-list');
    this.onExampleSelect = onExampleSelect;
    this.items = [];

    this.dialogEl.querySelector('.dialog-close').addEventListener('click', () => this.close());
    this.dialogEl.addEventListener('click', (e) => {
      if (e.target === this.dialogEl) this.close();
    });
  }

  async open() {
    await this.refresh();
    this.dialogEl.showModal();
  }

  close() {
    this.dialogEl.close();
  }

  async refresh() {
    try {
      const data = await api.fetchFavorites();
      this.items = data.items || [];
    } catch {
      this.items = [];
    }
    this._render();
  }

  _render() {
    this.listEl.innerHTML = '';

    if (this.items.length === 0) {
      this.listEl.innerHTML = '<p class="dialog-empty">No hay favoritos guardados.</p>';
      return;
    }

    for (const path of this.items) {
      const row = document.createElement('div');
      row.className = 'dialog-item';

      const label = document.createElement('span');
      label.className = 'dialog-item-label';
      label.textContent = this._formatPath(path);
      label.addEventListener('click', () => {
        this.onExampleSelect(path);
        this.close();
      });

      const removeBtn = document.createElement('button');
      removeBtn.className = 'dialog-item-remove';
      removeBtn.textContent = '\u2715';
      removeBtn.title = 'Quitar de favoritos';
      removeBtn.addEventListener('click', async () => {
        await api.removeFavorite(path);
        await this.refresh();
      });

      row.appendChild(label);
      row.appendChild(removeBtn);
      this.listEl.appendChild(row);
    }
  }

  _formatPath(p) {
    return p.replace(/^material\//, '')
      .replace(/\/examples\//, ' > ')
      .replace('.md', '')
      .replace(/\/(ch|sec|top)\d+-/g, '/')
      .replace(/-/g, ' ');
  }

  isItemFavorited(path) {
    return this.items.includes(path);
  }
}
