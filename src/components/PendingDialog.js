import * as api from '../utils/api.js';

export class PendingDialog {
  constructor({ onExampleSelect }) {
    this.dialogEl = document.getElementById('pending-dialog');
    this.listEl = document.getElementById('pending-list');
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
      const data = await api.fetchPending();
      this.items = data.items || [];
    } catch {
      this.items = [];
    }
    this._render();
  }

  _render() {
    this.listEl.innerHTML = '';

    if (this.items.length === 0) {
      this.listEl.innerHTML = '<p class="dialog-empty">No hay items pendientes.</p>';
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
      removeBtn.title = 'Quitar de pendientes';
      removeBtn.addEventListener('click', async () => {
        await api.removePending(path);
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

  isItemPending(path) {
    return this.items.includes(path);
  }
}
