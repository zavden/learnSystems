/**
 * Parse compiler/runtime error output into structured diagnostics.
 * Each diagnostic: { file, line, col, message, severity }
 */

// gcc: main.c:5:10: error: expected ';' before '}' token
const GCC_RE = /^(.+?):(\d+):(\d+):\s*(error|warning|note):\s*(.+)$/;

// rustc: error[E0308]: mismatched types --> src/main.rs:5:12
const RUSTC_ARROW_RE = /^\s*-->\s*(.+?):(\d+):(\d+)/;
const RUSTC_ERROR_RE = /^(error|warning)(\[E\d+\])?:\s*(.+)/;

// go: ./main.go:5:10: undefined: foo
const GO_RE = /^\.?\/(.+?):(\d+):(\d+):\s*(.+)$/;

// node: /tmp/.../index.js:5
const NODE_RE = /^\s*at\s+.+\((.+?):(\d+):(\d+)\)/;
const NODE_SIMPLE_RE = /^(.+?):(\d+)$/;

export function parseDiagnostics(stderr, language) {
  const diagnostics = [];
  const lines = stderr.split('\n');

  switch (language) {
    case 'c':
      for (const line of lines) {
        const m = line.match(GCC_RE);
        if (m) {
          diagnostics.push({
            file: m[1], line: Number(m[2]), col: Number(m[3]),
            severity: m[4], message: m[5],
          });
        }
      }
      break;

    case 'rust': {
      let currentError = null;
      for (const line of lines) {
        const errMatch = line.match(RUSTC_ERROR_RE);
        if (errMatch) {
          currentError = { severity: errMatch[1], message: errMatch[3] };
        }
        const arrowMatch = line.match(RUSTC_ARROW_RE);
        if (arrowMatch && currentError) {
          diagnostics.push({
            file: arrowMatch[1], line: Number(arrowMatch[2]),
            col: Number(arrowMatch[3]),
            severity: currentError.severity,
            message: currentError.message,
          });
          currentError = null;
        }
      }
      break;
    }

    case 'go':
      for (const line of lines) {
        const m = line.match(GO_RE);
        if (m) {
          diagnostics.push({
            file: m[1], line: Number(m[2]), col: Number(m[3]),
            severity: 'error', message: m[4],
          });
        }
      }
      break;

    case 'node':
    case 'javascript':
    case 'typescript':
      for (const line of lines) {
        const m = line.match(NODE_RE);
        if (m) {
          diagnostics.push({
            file: m[1], line: Number(m[2]), col: Number(m[3]),
            severity: 'error', message: line.trim(),
          });
        }
      }
      break;
  }

  return diagnostics;
}

/**
 * Map diagnostics to file paths used in the editor.
 * Strips temp dir prefix, keeping only relative paths.
 */
export function mapToEditorFiles(diagnostics, files) {
  const fileSet = new Set(files.map(f => f.path));
  return diagnostics.filter(d => {
    const baseName = d.file.split('/').pop();
    if (fileSet.has(d.file)) return true;
    if (fileSet.has(baseName)) {
      d.file = baseName;
      return true;
    }
    return false;
  });
}
