/**
 * Minimal YAML parser for vim-shortcuts.yaml.
 * Only supports simple key: value pairs and one level of nesting.
 */
export function parseSimpleYaml(source = '') {
  const root = {};
  let currentSection = null;

  for (const rawLine of source.split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const indent = line.match(/^ */)[0].length;
    const trimmed = line.trim();
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    const value = trimmed.slice(colonIdx + 1).trim();

    if (indent === 0) {
      if (!value) {
        root[key] = {};
        currentSection = root[key];
      } else {
        root[key] = value;
        currentSection = null;
      }
    } else if (currentSection && value) {
      currentSection[key] = value;
    }
  }

  return root;
}
