const API_BASE = '/api';

export async function fetchJSON(url, options = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

export function fetchTree() {
  return fetchJSON('/tree');
}

export function fetchTheory(topicPath) {
  return fetchJSON(`/theory?topic=${encodeURIComponent(topicPath)}`);
}

export function fetchExample(examplePath) {
  return fetchJSON(`/example?path=${encodeURIComponent(examplePath)}`);
}

export function fetchHealth() {
  return fetchJSON('/health');
}

export function fetchFavorites() { return fetchJSON('/favorites'); }
export function addFavorite(p) { return fetchJSON('/favorites', { method: 'POST', body: JSON.stringify({ path: p }) }); }
export function removeFavorite(p) { return fetchJSON('/favorites', { method: 'DELETE', body: JSON.stringify({ path: p }) }); }

export function fetchPending() { return fetchJSON('/pending'); }
export function addPending(p) { return fetchJSON('/pending', { method: 'POST', body: JSON.stringify({ path: p }) }); }
export function removePending(p) { return fetchJSON('/pending', { method: 'DELETE', body: JSON.stringify({ path: p }) }); }

/** Ejecuta make clean / cmake --build … --target clean en el tmp del ejemplo. */
export async function runClean(example) {
  const res = await fetch(`${API_BASE}/clean`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(example),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

function parseSSEBlock(block) {
  let type = 'message';
  let dataStr = '';
  for (const line of block.split('\n')) {
    if (line.startsWith('event: ')) type = line.slice(7);
    else if (line.startsWith('data: ')) dataStr += line.slice(6);
  }
  try {
    return { type, data: JSON.parse(dataStr) };
  } catch {
    return { type, data: dataStr };
  }
}

/**
 * Run an example with SSE streaming.
 * @param {object} example - Parsed example to send to the server
 * @param {object} callbacks - { onStdout, onStderr, onPhase, onDone, onError, onStart }
 * @returns {Promise<void>}
 */
export function runExample(example, callbacks) {
  return new Promise((resolve, reject) => {
    const abortController = new AbortController();

    if (callbacks.getAbortController) {
      callbacks.getAbortController(abortController);
    }

    function processBlock(block) {
      if (!block.trim()) return;
      const event = parseSSEBlock(block);
      switch (event.type) {
        case 'start':
          callbacks.onStart?.(event.data);
          break;
        case 'stdout':
          callbacks.onStdout?.(event.data.text);
          break;
        case 'stderr':
          callbacks.onStderr?.(event.data.text);
          break;
        case 'phase':
          callbacks.onPhase?.(event.data.phase);
          break;
        case 'done':
          callbacks.onDone?.(event.data.code, event.data.dbInfo);
          break;
        case 'error':
          callbacks.onError?.(event.data.message);
          break;
      }
    }

    fetch(`${API_BASE}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(example),
      signal: abortController.signal,
    }).then(response => {
      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      function pump() {
        return reader.read().then(({ done, value }) => {
          if (done) {
            // Process remaining buffer before resolving
            if (buffer.trim()) {
              const remaining = buffer.split('\n\n');
              for (const block of remaining) {
                processBlock(block);
              }
            }
            resolve();
            return;
          }
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop();
          for (const block of blocks) {
            processBlock(block);
          }
          return pump();
        });
      }
      return pump();
    }).catch(err => {
      if (err.name === 'AbortError') {
        callbacks.onDone?.(-1);
        resolve();
      } else {
        callbacks.onError?.(err.message);
        reject(err);
      }
    });
  });
}
