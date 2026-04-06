import {
  TEMPLATES,
  getTemplatesByCategory,
  getExerciseTemplatesList,
  buildExerciseMarkdown,
  buildDatabaseExampleMarkdown,
} from '../config/exampleTemplates.js';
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
      if (e.key !== 'Enter') return;
      if (e.target.tagName === 'TEXTAREA' && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      this._confirm();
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

  openExercise(topicPath) {
    this._mode = 'exercise';
    this._parentPath = topicPath;
    this.titleEl.textContent = 'Nuevo ejercicio';

    const exercises = getExerciseTemplatesList();
    let html = `
      <label class="create-field">
        <span>Nombre del archivo</span>
        <input type="text" id="create-name" placeholder="ej: factorial-recursivo" autofocus />
      </label>
      <label class="create-field">
        <span>Titulo del ejercicio</span>
        <input type="text" id="create-ex-title" placeholder="Se muestra en el panel lateral" />
      </label>
      <label class="create-field">
        <span>Instrucciones</span>
        <span class="create-field-hint">Un parrafo por paso, o lineas separadas; se unen con || en el frontmatter.</span>
        <textarea id="create-ex-instructions" rows="5" placeholder="Describe los pasos que debe seguir el alumno..."></textarea>
      </label>
      <label class="create-field">
        <span>Pistas (opcional)</span>
        <textarea id="create-ex-hints" rows="3" placeholder="Una pista por linea o parrafo"></textarea>
      </label>
      <label class="create-field">
        <span>Archivos bloqueados (opcional)</span>
        <input type="text" id="create-ex-locked" placeholder="main.go o varios separados por coma" />
      </label>
      <label class="create-field create-field-checkbox">
        <input type="checkbox" id="create-ex-embed" />
        <span>Anadir <code>[[exercise:...]]</code> al final de main.md del topic</span>
      </label>
      <div class="create-field">
        <span>Plantilla base</span>
        <div class="create-templates">
    `;

    for (const tpl of exercises) {
      html += `
        <label class="create-template-option">
          <input type="radio" name="template" value="${tpl.id}" />
          <span class="create-template-label">${tpl.label}</span>
          <span class="create-template-mode">${tpl.language}</span>
        </label>
      `;
    }

    html += `</div></div><div class="create-info">En: ${topicPath}</div>`;
    this.bodyEl.innerHTML = html;

    const firstRadio = this.bodyEl.querySelector('input[type="radio"]');
    if (firstRadio) firstRadio.checked = true;

    const nameInput = this.bodyEl.querySelector('#create-name');
    const titleInput = this.bodyEl.querySelector('#create-ex-title');
    nameInput?.addEventListener('input', () => {
      if (titleInput && !titleInput.dataset.touched) {
        titleInput.value = nameInput.value.replace(/[-_]+/g, ' ').trim();
      }
    });
    titleInput?.addEventListener('input', () => {
      titleInput.dataset.touched = '1';
    });

    this.dialogEl.showModal();
    nameInput?.focus();
  }

  openDatabaseExample(topicPath) {
    this._mode = 'database';
    this._parentPath = topicPath;
    this.titleEl.textContent = 'Nuevo ejemplo con base de datos';

    this.bodyEl.innerHTML = `
      <label class="create-field">
        <span>Nombre del ejemplo</span>
        <input type="text" id="create-name" placeholder="ej: consulta-empleados" autofocus />
      </label>
      <label class="create-field">
        <span>Descripcion corta</span>
        <input type="text" id="create-db-desc" placeholder="Aparece en galeria y frontmatter" />
      </label>
      <label class="create-field">
        <span>Motor</span>
        <select id="create-db-engine">
          <option value="postgres">PostgreSQL (puerto 5433)</option>
          <option value="mysql">MySQL (puerto 3307)</option>
        </select>
      </label>
      <label class="create-field">
        <span>Plantilla de datos (db-templates)</span>
        <select id="create-db-schema">
          <option value="employees">employees — departamentos y empleados</option>
          <option value="ecommerce">ecommerce — clientes, productos, pedidos</option>
          <option value="blog">blog — usuarios, posts, etiquetas</option>
        </select>
      </label>
      <div class="create-info">
        Requiere <code>docker compose up -d</code> en la raiz del proyecto. Genera Node.js multi-file con <code>pg</code> o <code>mysql2</code>.
      </div>
      <div class="create-info">En: ${topicPath}</div>
    `;

    const nameInput = this.bodyEl.querySelector('#create-name');
    const descInput = this.bodyEl.querySelector('#create-db-desc');
    nameInput?.addEventListener('input', () => {
      if (descInput && !descInput.dataset.touched) {
        descInput.value = nameInput.value.replace(/[-_]+/g, ' ').trim();
      }
    });
    descInput?.addEventListener('input', () => {
      descInput.dataset.touched = '1';
    });

    this.dialogEl.showModal();
    nameInput?.focus();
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
      } else if (this._mode === 'exercise') {
        const selectedRadio = this.bodyEl.querySelector('input[name="template"]:checked');
        if (!selectedRadio) return;

        const title = this.bodyEl.querySelector('#create-ex-title')?.value?.trim() || name;
        const instructions = this.bodyEl.querySelector('#create-ex-instructions')?.value || '';
        const hints = this.bodyEl.querySelector('#create-ex-hints')?.value || '';
        const lockedFiles = this.bodyEl.querySelector('#create-ex-locked')?.value || '';
        const appendTheoryEmbed = !!this.bodyEl.querySelector('#create-ex-embed')?.checked;

        const content = buildExerciseMarkdown(selectedRadio.value, {
          name,
          exerciseTitle: title,
          exerciseDescription: title,
          instructions,
          hints,
          lockedFiles,
        });

        await api.fetchJSON('/create', {
          method: 'POST',
          body: JSON.stringify({
            type: 'example',
            parentPath: this._parentPath,
            name,
            template: content,
            appendTheoryEmbed,
          }),
        });
      } else if (this._mode === 'database') {
        const desc =
          this.bodyEl.querySelector('#create-db-desc')?.value?.trim() || name;
        const database = this.bodyEl.querySelector('#create-db-engine')?.value || 'postgres';
        const dbSchema = this.bodyEl.querySelector('#create-db-schema')?.value || 'employees';

        const content = buildDatabaseExampleMarkdown({
          name,
          exampleDescription: desc,
          database,
          dbSchema,
        });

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
