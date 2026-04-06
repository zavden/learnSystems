import { marked } from 'marked';
import hljs from 'highlight.js';

export class TheoryViewer {
  constructor({ onExerciseEmbedClick }) {
    this.panelEl = document.getElementById('theory-panel');
    this.contentEl = document.getElementById('theory-content');
    this.onExerciseEmbedClick = onExerciseEmbedClick;

    marked.setOptions({
      highlight: (code, lang) => {
        if (lang && hljs.getLanguage(lang)) {
          return hljs.highlight(code, { language: lang }).value;
        }
        return hljs.highlightAuto(code).value;
      },
    });
  }

  show() { this.panelEl.classList.remove('hidden'); }
  hide() { this.panelEl.classList.add('hidden'); }
  toggle() { this.panelEl.classList.toggle('hidden'); }
  get isVisible() { return !this.panelEl.classList.contains('hidden'); }

  render(markdownContent, topicPath) {
    let html = marked.parse(markdownContent);

    // Replace [[exercise:ex01.md]] embeds with clickable cards
    html = html.replace(
      /\[\[exercise:([\w.-]+\.md)(-?)\]\]/g,
      (_match, filename, minimized) => {
        const title = filename.replace('.md', '').replace(/^ex\d+-?/, '');
        if (minimized === '-') {
          return `<div class="exercise-embed exercise-embed-mini" data-exercise="${filename}">
            <span class="exercise-embed-title">\u2705 ${title}</span>
          </div>`;
        }
        return `<div class="exercise-embed" data-exercise="${filename}">
          <span class="exercise-embed-title">\u270F\uFE0F Ejercicio: ${title}</span>
        </div>`;
      }
    );

    this.contentEl.innerHTML = html;

    this.contentEl.querySelectorAll('.exercise-embed').forEach(el => {
      el.addEventListener('click', () => {
        const filename = el.dataset.exercise;
        const exPath = `${topicPath}/examples/${filename}`;
        this.onExerciseEmbedClick?.(exPath);
      });
    });
  }
}
