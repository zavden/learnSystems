import { TEMPLATES, getTemplatesByCategory } from '../config/exampleTemplates.js';
import * as api from '../utils/api.js';

export class CreateDialog {
  constructor({ onCreated }) {
    this.dialogEl = document.getElementById('create-dialog');
    this.titleEl = document.getElementById('create-dialog-title');
    this.bodyEl = document.getElementById('create-dialog-body');
    this.confirmBtn = document.getElementById('create-dialog-confirm');
    this.cancelBtn = document.getElementById('create-dialog-cancel');
    this.onCreated = onCreated;

    this._mode = null;
    this._parentPath = null;

    this.cancelBtn.addEventListener('click', () => this.close());
    this.dialogEl.addEventListener('click', (e) => {
      if (e.target === this.dialogEl) this.close();
    });
    this.confirmBtn.addEventListener('click', () => this._confirm());
    this.dialogEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this._confirm();
      }
    });
  }

  openChapter() {
    this._mode = 'chapter';
    this._parentPath = null;
    this.titleEl.textContent = 'Nuevo capitulo';
    this.bodyEl.innerHTML = `
      <label class="create-field">
        <span>Nombre del capitulo</span>
        <input type="text" id="create-name" placeholder="ej: docker-basics" autofocus />
      </label>
    `;
    this.dialogEl.showModal();
    this.bodyEl.querySelector('#create-name')?.focus();
  }

  openSection(chapterPath) {
    this._mode = 'section';
    this._parentPath = chapterPath;
    this.titleEl.textContent = 'Nueva seccion';
    this.bodyEl.innerHTML = `
      <label class="create-field">
        <span>Nombre de la seccion</span>
        <input type="text" id="create-name" placeholder="ej: syntax" autofocus />
      </label>
      <div class="create-info">En: ${chapterPath}</div>
    `;
    this.dialogEl.showModal();
    this.bodyEl.querySelector('#create-name')?.focus();
  }

  openTopic(sectionPath) {
    this._mode = 'topic';
    this._parentPath = sectionPath;
    this.titleEl.textContent = 'Nuevo topic';
    this.bodyEl.innerHTML = `
      <label class="create-field">
        <span>Nombre del topic</span>
        <input type="text" id="create-name" placeholder="ej: hello-world" autofocus />
      </label>
      <div class="create-info">En: ${sectionPath}</div>
    `;
    this.dialogEl.showModal();
    this.bodyEl.querySelector('#create-name')?.focus();
  }

  openExample(topicPath) {
    this._mode = 'example';
    this._parentPath = topicPath;
    this.titleEl.textContent = 'Nuevo ejemplo';

    const categories = getTemplatesByCategory();
    let html = `
      <label class="create-field">
        <span>Nombre del ejemplo</span>
        <input type="text" id="create-name" placeholder="ej: structs basicos" autofocus />
      </label>
      <div class="create-field">
        <span>Template</span>
        <div class="create-templates">
    `;

    for (const [catName, items] of Object.entries(categories)) {
      if (items.length === 0) continue;
      html += `<div class="create-template-category">${catName}</div>`;
      for (const tpl of items) {
        html += `
          <label class="create-template-option">
            <input type="radio" name="template" value="${tpl.id}" />
            <span class="create-template-label">${tpl.label}</span>
            <span class="create-template-mode">${tpl.mode}</span>
          </label>
        `;
      }
    }

    html += '</div></div>';
    this.bodyEl.innerHTML = html;

    const firstRadio = this.bodyEl.querySelector('input[type="radio"]');
    if (firstRadio) firstRadio.checked = true;

    this.dialogEl.showModal();
    this.bodyEl.querySelector('#create-name')?.focus();
  }

  close() {
    this.dialogEl.close();
    this._mode = null;
    this._parentPath = null;
  }

  async _confirm() {
    const nameInput = this.bodyEl.querySelector('#create-name');
    const name = nameInput?.value?.trim();
    if (!name) {
      nameInput?.focus();
      return;
    }

    try {
      if (this._mode === 'example') {
        const selectedRadio = this.bodyEl.querySelector('input[name="template"]:checked');
        if (!selectedRadio) return;
        const tpl = TEMPLATES[selectedRadio.value];
        if (!tpl) return;

        const content = tpl.generate(name);
        await api.fetchJSON('/create', {
          method: 'POST',
          body: JSON.stringify({
            type: 'example',
            parentPath: this._parentPath,
            name,
            template: content,
          }),
        });
      } else {
        await api.fetchJSON('/create', {
          method: 'POST',
          body: JSON.stringify({
            type: this._mode,
            parentPath: this._parentPath,
            name,
          }),
        });
      }

      this.close();
      this.onCreated?.();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }
}
