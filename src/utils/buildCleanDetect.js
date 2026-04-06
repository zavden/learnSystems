/**
 * Decide si mostrar el boton "clean" para Make/CMake.
 * - Make: el Makefile debe declarar un objetivo `clean:` (linea de regla).
 * - CMake: siempre (CMake genera el target `clean` tras configurar; si no hay build/, el servidor avisa).
 */
export function shouldShowCleanButton(language, virtualFiles) {
  if (language === 'cmake') return true;
  if (language === 'make') return makefileDeclaresCleanTarget(virtualFiles);
  return false;
}

function makefileBasename(p) {
  const seg = p.split('/').pop() || p;
  return seg;
}

function makefileDeclaresCleanTarget(virtualFiles) {
  if (!virtualFiles?.length) return false;
  const mf = virtualFiles.find((f) => {
    const base = makefileBasename(f.path);
    return /^makefile$/i.test(base) || /^GNUmakefile$/i.test(base);
  });
  if (!mf) return false;
  return /^\s*clean\s*:/m.test(mf.code);
}
