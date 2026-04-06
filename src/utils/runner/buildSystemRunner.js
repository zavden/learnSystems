/**
 * Runners para ejemplos con language: make | cmake (Fase 15).
 * Requiere make, cmake y opcionalmente pkg-config en el PATH del servidor.
 */
import path from 'node:path';
import fs from 'node:fs/promises';
import { promisify } from 'node:util';
import { exec } from 'node:child_process';

const execAsync = promisify(exec);

export function createBuildSystemRunners({ hashFiles, ensureTmpDir, writeVirtualFiles, spawnProcess, DEFAULT_TIMEOUT }) {
  async function applyPkgConfig(example, baseEnv, onStderr) {
    const raw = example.pkg_config?.trim();
    if (!raw) return baseEnv;
    const pkgs = raw.split(/[\s,]+/).filter(Boolean).join(' ');
    if (!pkgs) return baseEnv;
    try {
      const { stdout: cflags } = await execAsync(`pkg-config --cflags ${pkgs}`, { env: process.env });
      const { stdout: libs } = await execAsync(`pkg-config --libs ${pkgs}`, { env: process.env });
      return {
        ...baseEnv,
        CFLAGS: `${baseEnv.CFLAGS || ''} ${cflags.trim()}`.trim(),
        LDFLAGS: `${baseEnv.LDFLAGS || ''} ${libs.trim()}`.trim(),
        LDLIBS: `${baseEnv.LDLIBS || ''} ${libs.trim()}`.trim(),
      };
    } catch (err) {
      onStderr?.(`pkg-config: ${err.message}\n`);
      return baseEnv;
    }
  }

  async function runMake(example, options) {
    const hash = hashFiles(example);
    const dir = await ensureTmpDir(hash);

    if (!example.virtualFiles?.length) {
      throw new Error('Make: se requieren archivos virtuales (Makefile, fuentes)');
    }
    await writeVirtualFiles(dir, example.virtualFiles);

    let env = { ...process.env, ...options.dbEnv };
    env = await applyPkgConfig(example, env, options.onStderr);

    options.onPhase?.('compile');
    const flagStr = example.make_flags != null ? String(example.make_flags) : '-j4';
    const makeArgs = flagStr.split(/\s+/).filter(Boolean);
    const target = example.make_target?.trim();
    if (target) makeArgs.push(target);

    const make = await spawnProcess('make', makeArgs, {
      cwd: dir,
      env,
      signal: options.signal,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });

    if (make.code !== 0) return { phase: 'compile', code: make.code };

    options.onPhase?.('run');
    const entry = (example.entry || 'hello').trim();
    const runPath = path.isAbsolute(entry) ? entry : path.join(dir, entry.replace(/^\.\//, ''));

    const result = await spawnProcess(runPath, example.args ? example.args.split(/\s+/) : [], {
      cwd: dir,
      env: { ...process.env, ...options.dbEnv },
      signal: options.signal,
      stdin: example.stdin,
      timeout: example.timeout_ms || DEFAULT_TIMEOUT,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });

    return { phase: 'run', code: result.code };
  }

  async function runCmake(example, options) {
    const hash = hashFiles(example);
    const dir = await ensureTmpDir(hash);

    if (!example.virtualFiles?.length) {
      throw new Error('CMake: se requieren archivos virtuales (CMakeLists.txt, fuentes)');
    }
    await writeVirtualFiles(dir, example.virtualFiles);

    let env = { ...process.env, ...options.dbEnv };
    env = await applyPkgConfig(example, env, options.onStderr);

    const buildDir = (example.cmake_build_dir || 'build').replace(/^\/+/, '');

    options.onPhase?.('configure');
    const cmakeConfigure = ['-S', '.', '-B', buildDir];
    if (example.cmake_generator?.trim()) {
      cmakeConfigure.push('-G', example.cmake_generator.trim());
    }
    if (example.cmake_args?.trim()) {
      cmakeConfigure.push(...example.cmake_args.trim().split(/\s+/).filter(Boolean));
    }

    const conf = await spawnProcess('cmake', cmakeConfigure, {
      cwd: dir,
      env,
      signal: options.signal,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });
    if (conf.code !== 0) return { phase: 'configure', code: conf.code };

    options.onPhase?.('compile');
    const buildArgs = ['--build', buildDir, '--parallel'];
    const build = await spawnProcess('cmake', buildArgs, {
      cwd: dir,
      env,
      signal: options.signal,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });
    if (build.code !== 0) return { phase: 'compile', code: build.code };

    options.onPhase?.('run');
    const entry = (example.entry || path.join(buildDir, 'hello')).trim();
    const runPath = path.isAbsolute(entry) ? entry : path.join(dir, entry.replace(/^\.\//, ''));

    try {
      await fs.access(runPath);
    } catch {
      options.onStderr?.(
        `No se encuentra el ejecutable en "${entry}". Ajusta 'entry' en el frontmatter al binario generado (ej. build/hello).\n`
      );
      return { phase: 'run', code: 127 };
    }

    const result = await spawnProcess(runPath, example.args ? example.args.split(/\s+/) : [], {
      cwd: dir,
      env: { ...process.env, ...options.dbEnv },
      signal: options.signal,
      stdin: example.stdin,
      timeout: example.timeout_ms || DEFAULT_TIMEOUT,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });

    return { phase: 'run', code: result.code };
  }

  /**
   * Ejecuta `make clean` en el mismo tmp que un run (mismo hash).
   * Requiere objetivo `clean` en el Makefile (el cliente solo muestra el boton si lo detecta).
   */
  async function cleanMake(example, options) {
    const hash = hashFiles(example);
    const dir = await ensureTmpDir(hash);
    if (!example.virtualFiles?.length) {
      throw new Error('Make: se requieren archivos virtuales (Makefile, fuentes)');
    }
    await writeVirtualFiles(dir, example.virtualFiles);

    let env = { ...process.env, ...options.dbEnv };
    env = await applyPkgConfig(example, env, options.onStderr);

    const result = await spawnProcess('make', ['clean'], {
      cwd: dir,
      env,
      signal: options.signal,
      timeout: options.timeout ?? DEFAULT_TIMEOUT,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });
    return { code: result.code };
  }

  /**
   * `cmake --build <dir> --target clean` en el tmp del ejemplo (mismo hash que un run).
   */
  async function cleanCmake(example, options) {
    const hash = hashFiles(example);
    const dir = await ensureTmpDir(hash);
    if (!example.virtualFiles?.length) {
      throw new Error('CMake: se requieren archivos virtuales (CMakeLists.txt, fuentes)');
    }
    await writeVirtualFiles(dir, example.virtualFiles);

    let env = { ...process.env, ...options.dbEnv };
    env = await applyPkgConfig(example, env, options.onStderr);

    const buildDir = (example.cmake_build_dir || 'build').replace(/^\/+/, '');
    const buildPath = path.join(dir, buildDir);
    try {
      await fs.access(buildPath);
    } catch {
      options.onStderr?.(
        `No existe "${buildDir}/". Ejecuta el ejemplo al menos una vez para generar el directorio de build.\n`
      );
      return { code: 1 };
    }

    const result = await spawnProcess('cmake', ['--build', buildDir, '--target', 'clean'], {
      cwd: dir,
      env,
      signal: options.signal,
      timeout: options.timeout ?? DEFAULT_TIMEOUT,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });
    return { code: result.code };
  }

  return { runMake, runCmake, cleanMake, cleanCmake };
}
