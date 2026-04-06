export class ExercisePanel {
  constructor({ onOpenExample, onShowSolution }) {
    this.el = null;
    this.onOpenExample = onOpenExample;
    this.onShowSolution = onShowSolution;
    this._currentFrontmatter = null;
    this._hintsRevealed = 0;
    this._solutionVisible = false;
    this._create();
  }

  _create() {
    this.el = document.createElement('div');
    this.el.id = 'exercise-panel';
    this.el.className = 'hidden';
    this.el.innerHTML = `
      <div class="exercise-header">
        <span class="exercise-badge">Ejercicio</span>
        <h3 class="exercise-title"></h3>
      </div>
      <div class="exercise-instructions">
        <h4>Instrucciones</h4>
        <ol class="exercise-steps"></ol>
      </div>
      <div class="exercise-hints-section hidden">
        <div class="exercise-hints-header">
          <h4>Pistas</h4>
          <button class="btn-reveal-hint">Revelar pista</button>
        </div>
        <ul class="exercise-hints-list"></ul>
      </div>
      <div class="exercise-actions">
        <button class="btn-show-solution hidden">Mostrar solucion</button>
        <button class="btn-reset-exercise">Resetear ejercicio</button>
      </div>
    `;

    const toolbar = document.getElementById('toolbar');
    toolbar.parentNode.insertBefore(this.el, toolbar.nextSibling);

    this.el.querySelector('.btn-reveal-hint').addEventListener('click', () => this._revealNextHint());
    this.el.querySelector('.btn-show-solution').addEventListener('click', () => this._toggleSolution());
    this.el.querySelector('.btn-reset-exercise').addEventListener('click', () => this._resetExercise());
  }

  show(frontmatter) {
    if (!frontmatter?.exercise) {
      this.hide();
      return;
    }

    this._currentFrontmatter = frontmatter;
    this._hintsRevealed = 0;
    this._solutionVisible = false;
    this.el.classList.remove('hidden');

    this.el.querySelector('.exercise-title').textContent = frontmatter.exercise_title || 'Ejercicio';

    const stepsEl = this.el.querySelector('.exercise-steps');
    stepsEl.innerHTML = '';
    const instructions = (frontmatter.exercise_instructions || '').split('||').map(s => s.trim()).filter(Boolean);
    for (const step of instructions) {
      const li = document.createElement('li');
      li.textContent = step;
      stepsEl.appendChild(li);
    }

    const hintsSection = this.el.querySelector('.exercise-hints-section');
    const hintsList = this.el.querySelector('.exercise-hints-list');
    const hints = (frontmatter.exercise_hints || '').split('||').map(s => s.trim()).filter(Boolean);
    hintsList.innerHTML = '';

    if (hints.length > 0) {
      hintsSection.classList.remove('hidden');
      for (const hint of hints) {
        const li = document.createElement('li');
        li.textContent = hint;
        li.className = 'hint-hidden';
        hintsList.appendChild(li);
      }
      this.el.querySelector('.btn-reveal-hint').textContent = `Revelar pista (${hints.length} disponibles)`;
    } else {
      hintsSection.classList.add('hidden');
    }

    const solutionBtn = this.el.querySelector('.btn-show-solution');
    if (frontmatter.exercise_solution_example || frontmatter.exercise_solution_files) {
      solutionBtn.classList.remove('hidden');
      solutionBtn.textContent = 'Mostrar solucion';
    } else {
      solutionBtn.classList.add('hidden');
    }
  }

  hide() {
    this.el.classList.add('hidden');
    this._currentFrontmatter = null;
  }

  get isVisible() {
    return !this.el.classList.contains('hidden');
  }

  _revealNextHint() {
    const items = this.el.querySelectorAll('.exercise-hints-list li.hint-hidden');
    if (items.length === 0) return;

    items[0].classList.remove('hint-hidden');
    items[0].classList.add('hint-revealed');
    this._hintsRevealed++;

    const remaining = items.length - 1;
    const btn = this.el.querySelector('.btn-reveal-hint');
    if (remaining === 0) {
      btn.textContent = 'Todas las pistas reveladas';
      btn.disabled = true;
    } else {
      btn.textContent = `Revelar pista (${remaining} restantes)`;
    }
  }

  _toggleSolution() {
    this._solutionVisible = !this._solutionVisible;
    const btn = this.el.querySelector('.btn-show-solution');

    if (this._solutionVisible) {
      btn.textContent = 'Ocultar solucion';
      this.onShowSolution?.(this._currentFrontmatter, true);
    } else {
      btn.textContent = 'Mostrar solucion';
      this.onShowSolution?.(this._currentFrontmatter, false);
    }
  }

  _resetExercise() {
    if (confirm('Resetear el ejercicio al estado original?')) {
      this._hintsRevealed = 0;
      this._solutionVisible = false;

      this.el.querySelectorAll('.hint-revealed').forEach(el => {
        el.classList.remove('hint-revealed');
        el.classList.add('hint-hidden');
      });

      const btn = this.el.querySelector('.btn-reveal-hint');
      btn.disabled = false;
      const hints = (this._currentFrontmatter?.exercise_hints || '').split('||').filter(s => s.trim());
      btn.textContent = `Revelar pista (${hints.length} disponibles)`;

      this.onOpenExample?.('reset');
    }
  }
}
