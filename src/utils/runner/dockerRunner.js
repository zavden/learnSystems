/**
 * Runner para language: docker — build/run desde Dockerfile o docker compose.
 * Requiere docker o podman en PATH (mismo criterio que getContainerCli()).
 */
import path from 'node:path';
import fs from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { getContainerCli } from './databaseManager.js';

const DEFAULT_DOCKER_NETWORK = process.env.LEARN_SYSTEMS_DOCKER_NETWORK || 'learn-systems-net';
const DEFAULT_BUILD_TIMEOUT_MS = Number(process.env.LEARN_SYSTEMS_DOCKER_BUILD_TIMEOUT) || 180000;

/** Compose v2 (`docker compose`) o binario `docker-compose` v1. */
export function getComposeInvoke() {
  const engine = getContainerCli();
  if (!engine) return null;
  try {
    execSync(`${engine} compose version`, { stdio: 'ignore', timeout: 5000 });
    return { exe: engine, prefix: ['compose'] };
  } catch { /* no compose plugin */ }
  try {
    execSync('docker-compose version', { stdio: 'ignore', timeout: 5000 });
    return { exe: 'docker-compose', prefix: [] };
  } catch { /* not found */ }
  return null;
}

function wantsCompose(example) {
  if (example.docker_compose === true || example.docker_compose === 'true') return true;
  if (typeof example.docker_compose === 'string' && example.docker_compose.length > 0 && example.docker_compose !== 'false') {
    return true;
  }
  if (example.docker_compose_file) return true;
  return false;
}

function composeFilePath(example) {
  if (typeof example.docker_compose === 'string' && example.docker_compose !== 'false') {
    const s = example.docker_compose.trim();
    if (/\.(ya?ml)$/i.test(s)) {
      return s.replace(/^\/+/, '');
    }
  }
  return (example.docker_compose_file || 'docker-compose.yml').replace(/^\/+/, '');
}

export function createDockerRunner({
  hashFiles,
  ensureTmpDir,
  writeVirtualFiles,
  spawnProcess,
  DEFAULT_TIMEOUT,
}) {
  async function ensureDockerNetwork(cli, options) {
    const net = DEFAULT_DOCKER_NETWORK;
    const inspect = await spawnProcess(cli, ['network', 'inspect', net], {
      timeout: 8000,
      onStdout: () => {},
      onStderr: () => {},
    });
    if (inspect.code === 0) return;

    options.onStderr?.(`Creando red Docker: ${net}\n`);
    const created = await spawnProcess(cli, ['network', 'create', net], {
      timeout: 20000,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });
    if (created.code !== 0) {
      throw new Error(`No se pudo crear la red ${net}. Comprueba permisos de ${cli}.`);
    }
  }

  async function runDockerfileFlow(example, options, cli, hash, dir, dockerfilePath) {
    const tagSuffix = hash.slice(0, 24).replace(/[^a-z0-9]/gi, 'x');
    const imageTag = `learn-systems/ex:${tagSuffix}`;
    const buildTimeout = Number(example.docker_build_timeout_ms) || DEFAULT_BUILD_TIMEOUT_MS;

    options.onPhase?.('build');
    const build = await spawnProcess(cli, ['build', '-t', imageTag, '-f', dockerfilePath, '.'], {
      cwd: dir,
      env: process.env,
      signal: options.signal,
      timeout: buildTimeout,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });

    if (build.code !== 0) {
      return { phase: 'build', code: build.code };
    }

    const containerName = `ls-ex-${tagSuffix.slice(0, 20)}`;
    const runArgs = [
      'run',
      '--rm',
      '--name', containerName,
      `--network=${DEFAULT_DOCKER_NETWORK}`,
    ];
    if (example.stdin) {
      runArgs.push('-i');
    }
    runArgs.push(imageTag);
    if (example.args) {
      runArgs.push(...example.args.split(/\s+/).filter(Boolean));
    }
    const runTimeout = example.timeout_ms || DEFAULT_TIMEOUT;

    options.onPhase?.('run');
    let runCode = 1;
    try {
      const run = await spawnProcess(cli, runArgs, {
        cwd: dir,
        env: { ...process.env, ...options.dbEnv },
        signal: options.signal,
        stdin: example.stdin,
        timeout: runTimeout,
        onStdout: options.onStdout,
        onStderr: options.onStderr,
      });
      runCode = run.code;
    } finally {
      if (!example.docker_keep) {
        await spawnProcess(cli, ['rmi', '-f', imageTag], {
          cwd: dir,
          timeout: 60000,
          onStdout: () => {},
          onStderr: () => {},
        }).catch(() => {});
      }
    }
    return { phase: 'run', code: runCode };
  }

  async function runComposeFlow(example, options, cli, hash, dir) {
    const inv = getComposeInvoke();
    if (!inv) {
      throw new Error(
        'docker compose no esta disponible. Instala Docker Compose v2 (`docker compose`) o docker-compose v1.'
      );
    }

    const composeFile = composeFilePath(example);
    const composeFull = path.join(dir, composeFile);
    try {
      await fs.access(composeFull);
    } catch {
      throw new Error(`No se encuentra ${composeFile} en el contexto del ejemplo`);
    }

    const projectName = `ls${hash.slice(0, 18).replace(/[^a-z0-9]/gi, 'x')}`;
    const service = (example.docker_compose_service || 'app').trim();
    const buildTimeout = Number(example.docker_build_timeout_ms) || DEFAULT_BUILD_TIMEOUT_MS;
    const runTimeout = example.timeout_ms || DEFAULT_TIMEOUT;

    const base = [...inv.prefix, '-f', composeFile, '-p', projectName];

    options.onPhase?.('build');
    const build = await spawnProcess(inv.exe, [...base, 'build'], {
      cwd: dir,
      env: process.env,
      signal: options.signal,
      timeout: buildTimeout,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });

    if (build.code !== 0) {
      return { phase: 'build', code: build.code };
    }

    const runArgs = [...base, 'run', '--rm'];
    if (!example.stdin) {
      runArgs.push('-T');
    }
    runArgs.push(service);
    if (example.args) {
      runArgs.push(...example.args.split(/\s+/).filter(Boolean));
    }

    options.onPhase?.('run');
    let runCode = 1;
    try {
      const run = await spawnProcess(inv.exe, runArgs, {
        cwd: dir,
        env: { ...process.env, ...options.dbEnv },
        signal: options.signal,
        stdin: example.stdin,
        timeout: runTimeout,
        onStdout: options.onStdout,
        onStderr: options.onStderr,
      });
      runCode = run.code;
    } finally {
      if (!example.docker_keep) {
        await spawnProcess(inv.exe, [...base, 'down', '--rmi', 'local'], {
          cwd: dir,
          timeout: 120000,
          onStdout: () => {},
          onStderr: () => {},
        }).catch(() => {});
      }
    }

    return { phase: 'run', code: runCode };
  }

  async function runDocker(example, options) {
    const cli = getContainerCli();
    if (!cli) {
      throw new Error('No se encuentra docker ni podman en el PATH (instala Docker o Podman).');
    }

    if (!example.virtualFiles?.length) {
      throw new Error('Docker: se requieren archivos virtuales (Dockerfile, contexto)');
    }

    await ensureDockerNetwork(cli, options);

    const hash = hashFiles(example);
    const dir = await ensureTmpDir(hash);
    await writeVirtualFiles(dir, example.virtualFiles);

    if (wantsCompose(example)) {
      return runComposeFlow(example, options, cli, hash, dir);
    }

    const dockerfilePath = (example.docker_file || 'Dockerfile').replace(/^\/+/, '');
    const dockerfileFull = path.join(dir, dockerfilePath);
    try {
      await fs.access(dockerfileFull);
    } catch {
      throw new Error(`No se encuentra ${dockerfilePath} en el contexto del ejemplo`);
    }

    return runDockerfileFlow(example, options, cli, hash, dir, dockerfilePath);
  }

  return { runDocker };
}
