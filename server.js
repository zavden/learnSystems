import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { spawn, exec } from 'node:child_process';
import { promisify } from 'node:util';
import crypto from 'node:crypto';
import {
  setupDatabase, teardownDatabase, cleanupOrphanDatabases,
  checkDatabaseContainers, listTemplates, inspectDatabase, queryDatabase,
} from './src/utils/runner/databaseManager.js';
import { createBuildSystemRunners } from './src/utils/runner/buildSystemRunner.js';
import { createDockerRunner, getComposeInvoke } from './src/utils/runner/dockerRunner.js';
import { getContainerCli } from './src/utils/runner/databaseManager.js';

const execAsync = promisify(exec);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.LEARN_SYSTEMS_PORT || 3000;
const TMP_BASE = process.env.LEARN_SYSTEMS_TMP || '/tmp/learn-systems';
const MATERIAL_DIR = path.join(__dirname, 'material');
const DEFAULT_TIMEOUT = Number(process.env.LEARN_SYSTEMS_TIMEOUT) || 10000;

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const activeRuns = new Map();

// --- Health check ---

async function checkTool(name, cmd) {
  try {
    const { stdout } = await execAsync(cmd);
    return { name, ok: true, version: stdout.trim().split('\n')[0] };
  } catch {
    return { name, ok: false };
  }
}

async function checkToolchains() {
  const tools = [
    { name: 'go', cmd: 'go version' },
    { name: 'gcc', cmd: 'gcc --version' },
    { name: 'rustc', cmd: 'rustc --version' },
    { name: 'cargo', cmd: 'cargo --version' },
    { name: 'node', cmd: 'node --version' },
    { name: 'npm', cmd: 'npm --version' },
    { name: 'make', cmd: 'make --version' },
    { name: 'cmake', cmd: 'cmake --version' },
    { name: 'pkg-config', cmd: 'pkg-config --version' },
  ];
  const base = await Promise.all(tools.map(t => checkTool(t.name, t.cmd)));
  const cli = getContainerCli();
  if (cli) {
    const { stdout } = await execAsync(`${cli} --version`);
    base.push({ name: cli, ok: true, version: stdout.trim().split('\n')[0] });
  } else {
    base.push({ name: 'docker', ok: false });
  }
  return base;
}

/** Imagenes a precargar tras el listen (no bloquea el arranque). Lista en LEARN_SYSTEMS_DOCKER_PULL_IMAGES (comas o espacios). */
async function prePullDockerImagesOnStartup() {
  const cli = getContainerCli();
  if (!cli) return;
  const raw = process.env.LEARN_SYSTEMS_DOCKER_PULL_IMAGES;
  if (raw === undefined || raw === null || String(raw).trim() === '') return;
  const images = String(raw).split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
  for (const img of images) {
    if (!/^[a-zA-Z0-9._\-/:@]+$/.test(img)) {
      console.warn(`[learn-systems] Pre-pull omitido (caracteres no permitidos): ${img}`);
      continue;
    }
    try {
      console.log(`[learn-systems] Pre-pull: ${img}`);
      await execAsync(`${cli} pull ${img}`, { timeout: 600000, maxBuffer: 10 * 1024 * 1024 });
      console.log(`[learn-systems] Pre-pull ok: ${img}`);
    } catch (e) {
      console.warn(`[learn-systems] Pre-pull fallo (${img}): ${e.message}`);
    }
  }
}

app.get('/api/health', async (_req, res) => {
  const toolchains = await checkToolchains();
  const missing = toolchains.filter(t => !t.ok);
  const composeInv = getComposeInvoke();
  res.json({
    toolchains,
    ok: missing.length === 0,
    compose: composeInv
      ? { ok: true, exe: composeInv.exe, plugin: composeInv.prefix[0] === 'compose' }
      : { ok: false },
  });
});

// --- Material tree ---

async function buildTree(dir, depth = 0) {
  const maxDepth = ['chapter', 'section', 'topic'];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const folders = entries
    .filter(e => e.isDirectory() && /^(ch|sec|top)\d+/.test(e.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  const nodes = [];
  for (const folder of folders) {
    const fullPath = path.join(dir, folder.name);
    const node = {
      name: folder.name,
      type: maxDepth[depth] || 'unknown',
      label: folder.name.replace(/^(ch|sec|top)\d+-/, '').replace(/-/g, ' '),
      path: path.relative(MATERIAL_DIR, fullPath),
    };
    if (depth < 2) {
      node.children = await buildTree(fullPath, depth + 1);
    } else {
      const examplesDir = path.join(fullPath, 'examples');
      try {
        const exFiles = (await fs.readdir(examplesDir)).filter(e => e.endsWith('.md')).sort();
        const examples = [];
        for (const name of exFiles) {
          const meta = { name };
          try {
            const raw = await fs.readFile(path.join(examplesDir, name), 'utf8');
            const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
            if (fmMatch) {
              for (const line of fmMatch[1].split('\n')) {
                const ci = line.indexOf(':');
                if (ci <= 0) continue;
                const k = line.slice(0, ci).trim();
                const v = line.slice(ci + 1).trim().replace(/^"|"$/g, '');
                if (k === 'language') meta.language = v;
                else if (k === 'example_stage') meta.stage = v;
                else if (k === 'exercise') meta.exercise = v === 'true';
              }
            }
          } catch { /* skip unreadable */ }
          examples.push(meta);
        }
        node.examples = examples;
      } catch {
        node.examples = [];
      }
      const hasMain = await fs.access(path.join(fullPath, 'main.md')).then(() => true).catch(() => false);
      node.hasTheory = hasMain;
    }
    nodes.push(node);
  }
  return nodes;
}

app.get('/api/tree', async (_req, res) => {
  try {
    const tree = await buildTree(MATERIAL_DIR);
    res.json(tree);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Theory ---

app.get('/api/theory', async (req, res) => {
  const topicPath = req.query.topic;
  if (!topicPath) return res.status(400).json({ error: 'Missing topic param' });
  const filePath = path.join(MATERIAL_DIR, topicPath, 'main.md');
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(MATERIAL_DIR))) {
    return res.status(403).json({ error: 'Path traversal detected' });
  }
  try {
    const content = await fs.readFile(filePath, 'utf8');
    res.json({ content });
  } catch {
    res.status(404).json({ error: 'Theory not found' });
  }
});

// --- Example ---

app.get('/api/example', async (req, res) => {
  const examplePath = req.query.path;
  if (!examplePath) return res.status(400).json({ error: 'Missing path param' });
  const filePath = path.join(MATERIAL_DIR, examplePath);
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(MATERIAL_DIR))) {
    return res.status(403).json({ error: 'Path traversal detected' });
  }
  try {
    const content = await fs.readFile(filePath, 'utf8');
    res.json({ content, path: examplePath });
  } catch {
    res.status(404).json({ error: 'Example not found' });
  }
});

// --- Run ---

function hashContent(content) {
  return crypto.createHash('sha256').update(JSON.stringify(content)).digest('hex');
}

function hashFiles(example) {
  const files = example.virtualFiles?.map(f => [f.path, f.code]) || [['-', example.code || '']];
  return hashContent(files);
}

async function ensureTmpDir(hash) {
  const dir = path.join(TMP_BASE, hash);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

async function writeVirtualFiles(dir, files) {
  for (const file of files) {
    const filePath = path.join(dir, file.path);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    try {
      const existing = await fs.readFile(filePath, 'utf8');
      if (existing === file.code) continue;
    } catch { /* file doesn't exist yet */ }
    await fs.writeFile(filePath, file.code, 'utf8');
  }
}

function spawnProcess(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    let settled = false;

    const proc = spawn(cmd, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    if (options.stdin) {
      proc.stdin.write(options.stdin);
    }
    proc.stdin.end();

    // Handle abort signal manually (not via spawn's signal option)
    let abortHandler;
    if (options.signal) {
      abortHandler = () => {
        if (!settled) {
          proc.kill('SIGTERM');
          setTimeout(() => { try { proc.kill('SIGKILL'); } catch {} }, 1000);
        }
      };
      if (options.signal.aborted) {
        abortHandler();
      } else {
        options.signal.addEventListener('abort', abortHandler, { once: true });
      }
    }

    const stdout = [];
    const stderr = [];

    proc.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      stdout.push(text);
      if (options.onStdout) options.onStdout(text);
    });

    proc.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      stderr.push(text);
      if (options.onStderr) options.onStderr(text);
    });

    const timeout = options.timeout || DEFAULT_TIMEOUT;
    const timer = setTimeout(() => {
      proc.kill('SIGTERM');
      setTimeout(() => { try { proc.kill('SIGKILL'); } catch {} }, 1000);
    }, timeout);

    proc.on('close', (code, signal) => {
      settled = true;
      clearTimeout(timer);
      if (abortHandler && options.signal) {
        options.signal.removeEventListener('abort', abortHandler);
      }
      resolve({ code: code ?? (signal ? 1 : 0), stdout: stdout.join(''), stderr: stderr.join('') });
    });

    proc.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        if (abortHandler && options.signal) {
          options.signal.removeEventListener('abort', abortHandler);
        }
        reject(err);
      }
    });
  });
}

async function runGo(example, options) {
  const hash = hashFiles(example);
  const dir = await ensureTmpDir(hash);

  if (example.virtualFiles && example.virtualFiles.length > 0) {
    await writeVirtualFiles(dir, example.virtualFiles);
  } else if (example.code) {
    await fs.writeFile(path.join(dir, 'main.go'), example.code, 'utf8');
  }

  const hasGoMod = example.virtualFiles?.some(f => f.path === 'go.mod');
  const env = { GOMODCACHE: path.join(TMP_BASE, '.gomod') };

  if (hasGoMod) {
    options.onPhase?.('dependencies');
    const tidy = await spawnProcess('go', ['mod', 'tidy'], {
      cwd: dir, env, signal: options.signal,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });
    if (tidy.code !== 0) return { phase: 'dependencies', code: tidy.code };
  }

  options.onPhase?.('run');
  const entry = example.entry || 'main.go';
  const args = hasGoMod ? ['run', './...'] : ['run', entry];
  const runArgs = example.args ? [...args, ...example.args.split(' ')] : args;

  const result = await spawnProcess('go', runArgs, {
    cwd: dir,
    env: { ...env, ...options.dbEnv },
    signal: options.signal,
    stdin: example.stdin,
    timeout: example.timeout_ms || DEFAULT_TIMEOUT,
    onStdout: options.onStdout,
    onStderr: options.onStderr,
  });

  return { phase: 'run', code: result.code };
}

async function runC(example, options) {
  const hash = hashFiles(example);
  const dir = await ensureTmpDir(hash);

  if (example.virtualFiles && example.virtualFiles.length > 0) {
    await writeVirtualFiles(dir, example.virtualFiles);
  } else if (example.code) {
    await fs.writeFile(path.join(dir, 'main.c'), example.code, 'utf8');
  }

  options.onPhase?.('compile');

  let buildCmd;
  if (example.build) {
    buildCmd = example.build;
  } else {
    const sources = example.virtualFiles
      ? example.virtualFiles.filter(f => f.lang === 'c').map(f => f.path).join(' ')
      : 'main.c';
    const libs = (example.libraries || '').split('|').filter(Boolean).map(l => `-l${l}`).join(' ');
    const flags = example.cflags || '-Wall -O2';
    buildCmd = `gcc ${flags} ${sources} -o program ${libs}`.trim();
  }

  const compile = await spawnProcess('sh', ['-c', buildCmd], {
    cwd: dir, signal: options.signal,
    onStdout: options.onStdout,
    onStderr: options.onStderr,
  });

  if (compile.code !== 0) return { phase: 'compile', code: compile.code };

  options.onPhase?.('run');
  const programPath = path.join(dir, 'program');
  const runArgs = example.args ? example.args.split(' ') : [];
  const result = await spawnProcess(programPath, runArgs, {
    cwd: dir, signal: options.signal,
    env: { ...options.dbEnv },
    stdin: example.stdin,
    timeout: example.timeout_ms || DEFAULT_TIMEOUT,
    onStdout: options.onStdout,
    onStderr: options.onStderr,
  });

  return { phase: 'run', code: result.code };
}

async function runRust(example, options) {
  const hash = hashFiles(example);
  const dir = await ensureTmpDir(hash);

  if (example.virtualFiles && example.virtualFiles.length > 0) {
    await writeVirtualFiles(dir, example.virtualFiles);
  } else if (example.code) {
    await fs.writeFile(path.join(dir, 'main.rs'), example.code, 'utf8');
  }

  const hasCargo = example.virtualFiles?.some(f => f.path === 'Cargo.toml');
  const cargoHome = path.join(TMP_BASE, '.cargo');

  if (hasCargo) {
    options.onPhase?.('compile');
    const buildArgs = ['build'];
    if (example.release) buildArgs.push('--release');

    const cargoTarget = path.join(TMP_BASE, '.cargo-target');
    const compile = await spawnProcess('cargo', buildArgs, {
      cwd: dir,
      env: { CARGO_TERM_COLOR: 'always', CARGO_HOME: cargoHome, CARGO_TARGET_DIR: cargoTarget },
      signal: options.signal,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });

    if (compile.code !== 0) return { phase: 'compile', code: compile.code };

    options.onPhase?.('run');
    const cargoToml = await fs.readFile(path.join(dir, 'Cargo.toml'), 'utf8');
    const nameMatch = cargoToml.match(/name\s*=\s*"([^"]+)"/);
    const binName = nameMatch ? nameMatch[1] : 'exercise';
    const profile = example.release ? 'release' : 'debug';
    const binary = path.join(cargoTarget, profile, binName);

    const result = await spawnProcess(binary, example.args ? example.args.split(' ') : [], {
      cwd: dir, signal: options.signal,
      env: { ...options.dbEnv },
      stdin: example.stdin,
      timeout: example.timeout_ms || DEFAULT_TIMEOUT,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });

    return { phase: 'run', code: result.code };
  } else {
    options.onPhase?.('compile');
    const src = path.join(dir, 'main.rs');
    const out = path.join(dir, 'program');
    const compile = await spawnProcess('rustc', [src, '-o', out], {
      cwd: dir, signal: options.signal,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });

    if (compile.code !== 0) return { phase: 'compile', code: compile.code };

    options.onPhase?.('run');
    const result = await spawnProcess(out, example.args ? example.args.split(' ') : [], {
      cwd: dir, signal: options.signal,
      env: { ...options.dbEnv },
      stdin: example.stdin,
      timeout: example.timeout_ms || DEFAULT_TIMEOUT,
      onStdout: options.onStdout,
      onStderr: options.onStderr,
    });

    return { phase: 'run', code: result.code };
  }
}

async function runNode(example, options) {
  const hash = hashFiles(example);
  const dir = await ensureTmpDir(hash);

  if (example.virtualFiles && example.virtualFiles.length > 0) {
    await writeVirtualFiles(dir, example.virtualFiles);
  } else if (example.code) {
    const ext = example.typescript ? '.ts' : '.js';
    await fs.writeFile(path.join(dir, `index${ext}`), example.code, 'utf8');
  }

  const hasPackageJson = example.virtualFiles?.some(f => f.path === 'package.json');
  const isTypeScript = example.typescript === true || example.entry?.endsWith('.ts');

  if (hasPackageJson) {
    const pkgFile = example.virtualFiles.find(f => f.path === 'package.json');
    const pkgHashFile = path.join(dir, '.pkg-installed');
    const currentPkgHash = pkgFile ? hashContent(pkgFile.code) : '';
    let cachedPkgHash = '';
    try { cachedPkgHash = await fs.readFile(pkgHashFile, 'utf8'); } catch {}

    const needsInstall = currentPkgHash !== cachedPkgHash;

    if (needsInstall) {
      options.onPhase?.('dependencies');
      const pm = example.package_manager || 'npm';
      const installCmd = pm === 'pnpm' ? 'pnpm' : 'npm';
      const installArgs = pm === 'pnpm' ? ['install'] : ['install', '--prefer-offline'];

      const install = await spawnProcess(installCmd, installArgs, {
        cwd: dir,
        env: {
          npm_config_cache: path.join(TMP_BASE, '.npm-cache'),
          npm_config_audit: 'false',
          npm_config_fund: 'false',
          npm_config_progress: 'false',
        },
        signal: options.signal,
        onStdout: options.onStdout,
        onStderr: options.onStderr,
      });

      if (install.code !== 0) return { phase: 'dependencies', code: install.code };
      await fs.writeFile(pkgHashFile, currentPkgHash, 'utf8');
    }
  }

  options.onPhase?.('run');
  let entry = example.entry;
  if (!entry) {
    const entryFile = example.virtualFiles?.find(f => f.role === 'entry');
    if (entryFile) {
      entry = entryFile.path;
    } else if (example.virtualFiles?.length === 1) {
      entry = example.virtualFiles[0].path;
    } else {
      entry = isTypeScript ? 'index.ts' : 'index.js';
    }
  }
  const runnerCmd = isTypeScript
    ? ['npx', ['--yes', 'tsx', entry]]
    : ['node', [entry]];

  const envVars = { ...options.dbEnv };
  if (example.env) {
    for (const pair of example.env.split('|')) {
      const [k, v] = pair.split('=');
      if (k) envVars[k] = v || '';
    }
  }

  const result = await spawnProcess(runnerCmd[0], runnerCmd[1], {
    cwd: dir,
    env: envVars,
    signal: options.signal,
    stdin: example.stdin,
    timeout: example.timeout_ms || DEFAULT_TIMEOUT,
    onStdout: options.onStdout,
    onStderr: options.onStderr,
  });

  return { phase: 'run', code: result.code };
}

const { runMake, runCmake, cleanMake, cleanCmake } = createBuildSystemRunners({
  hashFiles,
  ensureTmpDir,
  writeVirtualFiles,
  spawnProcess,
  DEFAULT_TIMEOUT,
});

const { runDocker } = createDockerRunner({
  hashFiles,
  ensureTmpDir,
  writeVirtualFiles,
  spawnProcess,
  DEFAULT_TIMEOUT,
});

function pickRunner(language) {
  switch (language) {
    case 'go': return runGo;
    case 'c': return runC;
    case 'rust': return runRust;
    case 'make': return runMake;
    case 'cmake': return runCmake;
    case 'docker': return runDocker;
    case 'node':
    case 'javascript':
    case 'typescript':
      return runNode;
    default:
      throw new Error(`Unsupported language: ${language}`);
  }
}

app.post('/api/run', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const send = (event, data) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }
  };

  const controller = new AbortController();
  const runId = crypto.randomUUID();
  activeRuns.set(runId, controller);

  // Use res.on('close') — NOT req.on('close').
  // req 'close' fires when the request body is consumed (immediately for POST),
  // but res 'close' fires when the client actually disconnects or res.end() is called.
  res.on('close', () => {
    if (!res.writableFinished) {
      controller.abort();
    }
    activeRuns.delete(runId);
  });

  send('start', { runId });

  const hash = hashFiles(req.body);
  let dbEnv = null;

  try {
    if (req.body.database) {
      send('phase', { phase: 'database' });
      // Quitar DBs learn_* anteriores para no acumular; la nueva se crea en setupDatabase.
      await cleanupOrphanDatabases();
      dbEnv = await setupDatabase(req.body, hash);
    }

    const runner = pickRunner(req.body.language);
    const result = await runner(req.body, {
      signal: controller.signal,
      dbEnv: dbEnv || {},
      onStdout: (text) => send('stdout', { text }),
      onStderr: (text) => send('stderr', { text }),
      onPhase: (phase) => send('phase', { phase }),
    });
    send('done', {
      code: result.code ?? 0,
      dbInfo: dbEnv ? { engine: req.body.database, dbName: dbEnv.DB_NAME } : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      send('done', { code: -1, message: 'Cancelled' });
    } else {
      console.error('[learn-systems] Run error:', err.message);
      send('error', { message: err.message });
    }
    // Si el run fallo despues de crear la DB, la eliminamos (no dejar huerfanos).
    // Si el run tuvo exito, NO hacemos teardown: el DatabaseInspector necesita la DB viva.
    if (dbEnv && !req.body.db_persistent) {
      teardownDatabase(req.body, hash).catch(() => {});
    }
  } finally {
    activeRuns.delete(runId);
    if (!res.writableEnded) res.end();
  }
});

app.post('/api/stop', (req, res) => {
  const { runId } = req.body;
  const controller = activeRuns.get(runId);
  if (controller) {
    controller.abort();
    activeRuns.delete(runId);
    res.json({ ok: true });
  } else {
    res.status(404).json({ error: 'Run not found' });
  }
});

/** Limpieza de artefactos en el tmp del ejemplo (make clean / cmake --build … --target clean). */
app.post('/api/clean', async (req, res) => {
  const lang = req.body.language;
  if (lang !== 'make' && lang !== 'cmake') {
    return res.status(400).json({ error: 'Solo language make o cmake' });
  }
  const timeout = Number(req.body.timeout_ms) || Math.max(DEFAULT_TIMEOUT, 60000);
  const stdout = [];
  const stderr = [];
  const collect = {
    onStdout: (t) => { stdout.push(t); },
    onStderr: (t) => { stderr.push(t); },
    timeout,
  };
  try {
    const result = lang === 'make'
      ? await cleanMake(req.body, collect)
      : await cleanCmake(req.body, collect);
    res.json({ code: result.code, stdout: stdout.join(''), stderr: stderr.join('') });
  } catch (err) {
    console.error('[learn-systems] Clean error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// --- Create content ---

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function getNextPrefix(parentDir, prefix) {
  try {
    const entries = await fs.readdir(parentDir, { withFileTypes: true });
    const nums = entries
      .filter(e => e.isDirectory() && e.name.startsWith(prefix))
      .map(e => parseInt(e.name.match(new RegExp(`^${prefix}(\\d+)`))?.[1] || '0', 10))
      .filter(n => !isNaN(n));
    const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
    return String(next).padStart(2, '0');
  } catch {
    return '01';
  }
}

app.post('/api/create', async (req, res) => {
  const { type, parentPath, name, template, appendTheoryEmbed } = req.body;
  if (!type || !name) return res.status(400).json({ error: 'Missing type or name' });

  try {
    const slug = slugify(name);
    let targetDir;

    if (type === 'chapter') {
      const num = await getNextPrefix(MATERIAL_DIR, 'ch');
      const folderName = `ch${num}-${slug}`;
      targetDir = path.join(MATERIAL_DIR, folderName);
      await fs.mkdir(targetDir, { recursive: true });

    } else if (type === 'section') {
      if (!parentPath) return res.status(400).json({ error: 'Missing parentPath for section' });
      const chapterDir = path.join(MATERIAL_DIR, parentPath);
      const num = await getNextPrefix(chapterDir, 'sec');
      const folderName = `sec${num}-${slug}`;
      targetDir = path.join(chapterDir, folderName);
      await fs.mkdir(targetDir, { recursive: true });

    } else if (type === 'topic') {
      if (!parentPath) return res.status(400).json({ error: 'Missing parentPath for topic' });
      const sectionDir = path.join(MATERIAL_DIR, parentPath);
      const num = await getNextPrefix(sectionDir, 'top');
      const folderName = `top${num}-${slug}`;
      targetDir = path.join(sectionDir, folderName);
      await fs.mkdir(path.join(targetDir, 'examples'), { recursive: true });

      const theoryContent = `---\ntopic_title: "${name}"\ntopic_description: ""\n---\n\n# ${name}\n\nContenido pendiente.\n`;
      await fs.writeFile(path.join(targetDir, 'main.md'), theoryContent, 'utf8');

    } else if (type === 'example') {
      if (!parentPath || !template) return res.status(400).json({ error: 'Missing parentPath or template' });
      const examplesDir = path.join(MATERIAL_DIR, parentPath, 'examples');
      await fs.mkdir(examplesDir, { recursive: true });
      const num = await getNextPrefix(examplesDir, 'ex');
      const fileName = `ex${num}-${slug}.md`;
      const filePath = path.join(examplesDir, fileName);
      await fs.writeFile(filePath, template, 'utf8');

      if (appendTheoryEmbed) {
        const mainPath = path.join(MATERIAL_DIR, parentPath, 'main.md');
        try {
          let mainContent = await fs.readFile(mainPath, 'utf8');
          const embed = `[[exercise:${fileName}]]`;
          if (!mainContent.includes(embed)) {
            mainContent = mainContent.replace(/\s*$/, '') + '\n\n' + embed + '\n';
            await fs.writeFile(mainPath, mainContent, 'utf8');
          }
        } catch {
          /* main.md ausente: no se inserta embed */
        }
      }

      return res.json({ ok: true, path: path.relative(MATERIAL_DIR, filePath) });

    } else {
      return res.status(400).json({ error: `Unknown type: ${type}` });
    }

    res.json({ ok: true, path: path.relative(MATERIAL_DIR, targetDir) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Vim shortcuts ---

app.get('/api/vim-shortcuts', async (_req, res) => {
  const filePath = path.join(__dirname, 'vim-shortcuts.yaml');
  try {
    const content = await fs.readFile(filePath, 'utf8');
    res.json({ content });
  } catch {
    res.json({ content: '' });
  }
});

// --- Favorites / Pending / Hidden ---

async function loadDotfile(filename) {
  const filePath = path.join(__dirname, filename);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { items: [] };
  }
}

async function saveDotfile(filename, data) {
  const filePath = path.join(__dirname, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function dotfileEndpoints(route, filename) {
  app.get(`/api/${route}`, async (_req, res) => {
    const data = await loadDotfile(filename);
    res.json(data);
  });

  app.post(`/api/${route}`, async (req, res) => {
    const { path: itemPath } = req.body;
    if (!itemPath) return res.status(400).json({ error: 'Missing path' });
    const data = await loadDotfile(filename);
    if (!data.items.includes(itemPath)) {
      data.items.push(itemPath);
      await saveDotfile(filename, data);
    }
    res.json(data);
  });

  app.delete(`/api/${route}`, async (req, res) => {
    const { path: itemPath } = req.body;
    if (!itemPath) return res.status(400).json({ error: 'Missing path' });
    const data = await loadDotfile(filename);
    data.items = data.items.filter(p => p !== itemPath);
    await saveDotfile(filename, data);
    res.json(data);
  });
}

dotfileEndpoints('favorites', '.favorites');
dotfileEndpoints('pending', '.pending');
dotfileEndpoints('hidden', '.hiddens');

// --- Database endpoints ---

app.get('/api/db/health', async (_req, res) => {
  const status = await checkDatabaseContainers();
  res.json(status);
});

app.get('/api/db/templates', async (_req, res) => {
  const templates = await listTemplates();
  res.json(templates);
});

app.post('/api/db/inspect', async (req, res) => {
  const { engine, dbName } = req.body;
  if (!engine || !dbName) return res.status(400).json({ error: 'Missing engine or dbName' });
  try {
    const tables = await inspectDatabase(engine, dbName);
    res.json({ tables });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/db/query', async (req, res) => {
  const { engine, dbName, sql } = req.body;
  if (!engine || !dbName || !sql) return res.status(400).json({ error: 'Missing engine, dbName, or sql' });
  try {
    const result = await queryDatabase(engine, dbName, sql);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- Assets ---

app.get('/api/assets/:topic(*)', async (req, res) => {
  const assetPath = path.join(MATERIAL_DIR, req.params.topic);
  const resolved = path.resolve(assetPath);
  if (!resolved.startsWith(path.resolve(MATERIAL_DIR))) {
    return res.status(403).json({ error: 'Path traversal detected' });
  }
  res.sendFile(resolved);
});

// --- Startup ---

async function startup() {
  await fs.mkdir(TMP_BASE, { recursive: true });

  const health = await checkToolchains();
  const present = health.filter(t => t.ok);
  const missing = health.filter(t => !t.ok);

  console.log('[learn-systems] Toolchains disponibles:');
  present.forEach(t => console.log(`  ✓ ${t.name}: ${t.version}`));
  if (missing.length > 0) {
    console.warn('[learn-systems] Toolchains faltantes:');
    missing.forEach(t => console.warn(`  ✗ ${t.name}`));
    console.warn('Instala con: sudo dnf install gcc rust cargo golang  (Fedora)');
    console.warn('             sudo apt install build-essential rustc cargo golang-go  (Debian)');
  }

  const dbStatus = await checkDatabaseContainers();
  if (dbStatus.engine) {
    console.log(`[learn-systems] Container engine: ${dbStatus.engine}`);
    console.log(`  ${dbStatus.postgres ? '✓' : '✗'} PostgreSQL (127.0.0.1:5433)`);
    console.log(`  ${dbStatus.mysql ? '✓' : '✗'} MySQL (127.0.0.1:3307)`);
    if (dbStatus.postgres || dbStatus.mysql) {
      cleanupOrphanDatabases().then(() => {
        console.log('[learn-systems] Limpieza de DBs huerfanas completada');
      }).catch(() => {});
    }
  } else {
    console.log('[learn-systems] Sin docker/podman — ejemplos con DB no funcionaran');
  }

  app.listen(PORT, '127.0.0.1', () => {
    console.log(`[learn-systems] Server en http://127.0.0.1:${PORT}`);
    setImmediate(() => {
      prePullDockerImagesOnStartup().catch(() => {});
    });
  });
}

startup();
