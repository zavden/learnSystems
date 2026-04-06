import { cpp } from '@codemirror/lang-cpp';
import { rust } from '@codemirror/lang-rust';
import { javascript } from '@codemirror/lang-javascript';
import { StreamLanguage } from '@codemirror/language';
import { go } from '@codemirror/legacy-modes/mode/go';
import { dockerFile } from '@codemirror/legacy-modes/mode/dockerfile';
import { yaml } from '@codemirror/legacy-modes/mode/yaml';
import { sql } from '@codemirror/legacy-modes/mode/sql';
import { toml } from '@codemirror/legacy-modes/mode/toml';
import { shell } from '@codemirror/legacy-modes/mode/shell';

const LANGUAGE_MAP = {
  c: () => cpp(),
  cpp: () => cpp(),
  h: () => cpp(),
  rust: () => rust(),
  go: () => StreamLanguage.define(go),
  javascript: () => javascript(),
  js: () => javascript(),
  typescript: () => javascript({ typescript: true }),
  ts: () => javascript({ typescript: true }),
  jsx: () => javascript({ jsx: true }),
  tsx: () => javascript({ jsx: true, typescript: true }),
  json: () => javascript(),
  dockerfile: () => StreamLanguage.define(dockerFile),
  yaml: () => StreamLanguage.define(yaml),
  yml: () => StreamLanguage.define(yaml),
  sql: () => StreamLanguage.define(sql),
  toml: () => StreamLanguage.define(toml),
  mod: () => StreamLanguage.define(go),
  shell: () => StreamLanguage.define(shell),
  bash: () => StreamLanguage.define(shell),
  sh: () => StreamLanguage.define(shell),
  makefile: () => StreamLanguage.define(shell),
  make: () => StreamLanguage.define(shell),
  cmake: () => cpp(),
};

export function getLanguageExtension(lang) {
  if (!lang) return null;
  const factory = LANGUAGE_MAP[lang.toLowerCase()];
  return factory ? factory() : null;
}

export function getSupportedLanguages() {
  return Object.keys(LANGUAGE_MAP);
}
