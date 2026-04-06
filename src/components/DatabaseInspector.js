import * as api from '../utils/api.js';

export class DatabaseInspector {
  constructor() {
    this.panelEl = document.getElementById('db-inspector-panel');
    this._engine = null;
    this._dbName = null;
    this._tables = [];

    this._buildUI();
  }

  _getQueryInputMaxHeight() {
    const consoleEl = document.getElementById('console-container');
    const queryEl = this.panelEl.querySelector('.db-inspector-query');
    if (!queryEl) return 400;

    const MIN_RESULTS = 72;
    const barChrome = 52;
    const fromQuery = queryEl.clientHeight - MIN_RESULTS - barChrome;

    if (consoleEl) {
      const fromConsole = Math.max(0, consoleEl.clientHeight - 140);
      return Math.max(100, Math.min(fromQuery, fromConsole));
    }

    return Math.max(100, fromQuery);
  }

  _resizeQueryInput() {
    const input = this.panelEl.querySelector('#db-query-input');
    if (!input) return;

    const maxH = this._getQueryInputMaxHeight();
    input.style.maxHeight = `${maxH}px`;
    input.style.height = 'auto';
    const next = Math.min(input.scrollHeight, maxH);
    input.style.height = `${next}px`;
  }

  _buildUI() {
    this.panelEl.innerHTML = `
      <div class="db-inspector-empty" id="db-empty">
        <span>Ejecuta un ejemplo con <code>database:</code> en el frontmatter para inspeccionar la DB.</span>
      </div>
      <div class="db-inspector-content hidden" id="db-content">
        <div class="db-inspector-sidebar" id="db-table-list"></div>
        <div class="db-inspector-main">
          <div class="db-inspector-schema hidden" id="db-schema"></div>
          <div class="db-inspector-query">
            <div class="db-query-bar">
              <div class="db-query-input-wrap">
                <textarea id="db-query-input" rows="1" placeholder="SELECT * FROM ..."></textarea>
              </div>
              <div class="db-query-bar-actions">
                <button type="button" id="db-query-run" class="db-query-btn">Ejecutar</button>
              </div>
            </div>
            <div class="db-query-results" id="db-query-results"></div>
          </div>
        </div>
      </div>
    `;

    const queryInput = this.panelEl.querySelector('#db-query-input');
    const querySection = this.panelEl.querySelector('.db-inspector-query');

    this.panelEl.querySelector('#db-query-run').addEventListener('click', () => this._runQuery());
    queryInput.addEventListener('input', () => this._resizeQueryInput());
    queryInput.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        this._runQuery();
      }
    });

    window.addEventListener('resize', () => this._resizeQueryInput());

    if (typeof ResizeObserver !== 'undefined' && querySection) {
      this._queryResizeObserver = new ResizeObserver(() => this._resizeQueryInput());
      this._queryResizeObserver.observe(querySection);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      this._panelVisibilityObserver = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              requestAnimationFrame(() => this._resizeQueryInput());
            }
          }
        },
        { threshold: 0 }
      );
      this._panelVisibilityObserver.observe(this.panelEl);
    }
  }

  async setDatabase(engine, dbName) {
    this._engine = engine;
    this._dbName = dbName;

    const emptyEl = this.panelEl.querySelector('#db-empty');
    const contentEl = this.panelEl.querySelector('#db-content');

    if (!engine || !dbName) {
      emptyEl.classList.remove('hidden');
      contentEl.classList.add('hidden');
      this._tables = [];
      return;
    }

    emptyEl.classList.add('hidden');
    contentEl.classList.remove('hidden');
    requestAnimationFrame(() => {
      this._resizeQueryInput();
      requestAnimationFrame(() => this._resizeQueryInput());
    });

    try {
      const { tables } = await api.fetchJSON('/db/inspect', {
        method: 'POST',
        body: JSON.stringify({ engine, dbName }),
      });
      this._tables = tables || [];
      this._renderTableList();
    } catch (err) {
      this._tables = [];
      this._renderTableList();
      this._showError(`Error al inspeccionar: ${err.message}`);
    }
  }

  clear() {
    this._engine = null;
    this._dbName = null;
    this._tables = [];
    const emptyEl = this.panelEl.querySelector('#db-empty');
    const contentEl = this.panelEl.querySelector('#db-content');
    if (emptyEl) emptyEl.classList.remove('hidden');
    if (contentEl) contentEl.classList.add('hidden');
  }

  _renderTableList() {
    const listEl = this.panelEl.querySelector('#db-table-list');
    listEl.innerHTML = '';

    if (this._tables.length === 0) {
      listEl.innerHTML = '<span class="db-no-tables">Sin tablas</span>';
      return;
    }

    for (const t of this._tables) {
      const item = document.createElement('div');
      item.className = 'db-table-item';
      item.textContent = t.table;
      item.addEventListener('click', () => {
        listEl.querySelectorAll('.db-table-item').forEach(el => el.classList.remove('active'));
        item.classList.add('active');
        this._showSchema(t);
      });
      listEl.appendChild(item);
    }
  }

  _showSchema(tableInfo) {
    const schemaEl = this.panelEl.querySelector('#db-schema');
    schemaEl.classList.remove('hidden');
    schemaEl.innerHTML = '';

    const title = document.createElement('div');
    title.className = 'db-schema-title';
    title.textContent = tableInfo.table;
    schemaEl.appendChild(title);

    const table = document.createElement('table');
    table.className = 'db-schema-table';
    table.innerHTML = `
      <thead><tr><th>Columna</th><th>Tipo</th><th>Nullable</th><th>Default</th></tr></thead>
      <tbody></tbody>
    `;
    const tbody = table.querySelector('tbody');
    for (const col of tableInfo.columns) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${col.column_name}</td>
        <td>${col.data_type}</td>
        <td>${col.is_nullable}</td>
        <td>${col.column_default ?? ''}</td>
      `;
      tbody.appendChild(tr);
    }
    schemaEl.appendChild(table);
  }

  async _runQuery() {
    if (!this._engine || !this._dbName) return;

    const input = this.panelEl.querySelector('#db-query-input');
    const sql = input.value.trim();
    if (!sql) return;

    const resultsEl = this.panelEl.querySelector('#db-query-results');
    resultsEl.innerHTML = '<span class="db-query-loading">Ejecutando...</span>';

    try {
      const result = await api.fetchJSON('/db/query', {
        method: 'POST',
        body: JSON.stringify({ engine: this._engine, dbName: this._dbName, sql }),
      });
      this._renderQueryResults(result);
    } catch (err) {
      resultsEl.innerHTML = `<span class="db-query-error">${err.message}</span>`;
    }
  }

  _renderQueryResults(result) {
    const resultsEl = this.panelEl.querySelector('#db-query-results');
    resultsEl.innerHTML = '';

    if (!result.rows || result.rows.length === 0) {
      resultsEl.innerHTML = '<span class="db-query-empty">Sin resultados</span>';
      return;
    }

    const table = document.createElement('table');
    table.className = 'db-results-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const col of result.columns) {
      const th = document.createElement('th');
      th.textContent = col;
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (const row of result.rows) {
      const tr = document.createElement('tr');
      for (const col of result.columns) {
        const td = document.createElement('td');
        const val = row[col];
        td.textContent = val === null ? 'NULL' : String(val);
        if (val === null) td.classList.add('db-null');
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);

    const count = document.createElement('div');
    count.className = 'db-results-count';
    count.textContent = `${result.rows.length} fila${result.rows.length !== 1 ? 's' : ''}`;

    resultsEl.appendChild(table);
    resultsEl.appendChild(count);
  }

  _showError(msg) {
    const resultsEl = this.panelEl.querySelector('#db-query-results');
    if (resultsEl) resultsEl.innerHTML = `<span class="db-query-error">${msg}</span>`;
  }
}
