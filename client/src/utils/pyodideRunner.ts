import type { ExecutionResult, OutputLogItem } from '../types';

const PYODIDE_WORKER_SCRIPT = `
const PYODIDE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
const PYODIDE_INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';

let pyodide = null;
let isReady = false;

function postLog(level, content) {
  self.postMessage({
    type: 'log',
    log: {
      id: Math.random().toString(36).slice(2, 9),
      level,
      content: String(content),
      timestamp: Date.now(),
    },
  });
}

async function getPyodide() {
  if (pyodide && isReady) return pyodide;

  postLog('system', '⚡ Initializing Python runtime (Pyodide WebAssembly)...');
  importScripts(PYODIDE_CDN);
  pyodide = await self.loadPyodide({
    indexURL: PYODIDE_INDEX,
  });

  // Redirect Python stdout and stderr to worker messages
  pyodide.setStdout({
    batched: (msg) => {
      if (msg) postLog('log', msg);
    },
  });

  pyodide.setStderr({
    batched: (msg) => {
      if (msg) postLog('error', msg);
    },
  });

  isReady = true;
  postLog('system', '✓ Python runtime ready.');
  return pyodide;
}

self.onmessage = async function(e) {
  const { code } = e.data;

  try {
    const py = await getPyodide();

    // Automatically load packages if imported (e.g. numpy, math, etc. supported by Pyodide)
    try {
      await py.loadPackagesFromImports(code);
    } catch (pkgErr) {
      // Non-critical: some custom or standard imports might not need external package fetch
    }

    const result = await py.runPythonAsync(code);
    if (result !== undefined && result !== null) {
      // If the last expression evaluates to something not printed, display it
      const resultStr = String(result);
      if (resultStr && resultStr !== 'None') {
        postLog('log', resultStr);
      }
    }

    self.postMessage({ type: 'done', success: true });
  } catch (err) {
    let message = 'Python Error';
    if (err && err.message) {
      message = err.message;
    } else {
      message = String(err);
    }

    // Clean up Pyodide traceback noise if present
    postLog('error', message);
    self.postMessage({ type: 'done', success: false, error: message });
  }
};
`;

let activeWorker: Worker | null = null;
let activeWorkerUrl: string | null = null;
let isWorkerReady = false;

function getOrCreateWorker(): { worker: Worker; workerUrl: string } {
  if (activeWorker && activeWorkerUrl) {
    return { worker: activeWorker, workerUrl: activeWorkerUrl };
  }

  const blob = new Blob([PYODIDE_WORKER_SCRIPT], { type: 'application/javascript' });
  activeWorkerUrl = URL.createObjectURL(blob);
  activeWorker = new Worker(activeWorkerUrl);
  return { worker: activeWorker, workerUrl: activeWorkerUrl };
}

function terminateWorker() {
  if (activeWorker) {
    activeWorker.terminate();
    activeWorker = null;
  }
  if (activeWorkerUrl) {
    URL.revokeObjectURL(activeWorkerUrl);
    activeWorkerUrl = null;
  }
  isWorkerReady = false;
}

/**
 * Executes Python code locally in the browser using Pyodide (WebAssembly).
 * Runs inside a Web Worker with stdout/stderr redirection and a 5-second timeout watchdog.
 */
export async function runPython(rawCode: string, timeoutMs = 5000): Promise<ExecutionResult> {
  const startTime = performance.now();
  const logs: OutputLogItem[] = [];

  const { worker } = getOrCreateWorker();

  return new Promise<ExecutionResult>((resolve) => {
    let isSettled = false;

    // Timeout watchdog for infinite loops (e.g. while True: pass)
    // Give extra time on first load for Pyodide WASM download
    const effectiveTimeout = isWorkerReady ? timeoutMs : timeoutMs + 10000;

    const timer = setTimeout(() => {
      if (isSettled) return;
      isSettled = true;
      terminateWorker(); // Kill worker thread running the infinite loop

      const executionTimeMs = Math.round(performance.now() - startTime);
      logs.push({
        id: Math.random().toString(36).slice(2, 9),
        level: 'error',
        content: `⚠️ Execution timed out (${Math.round(timeoutMs / 1000)}s limit exceeded). Possible infinite loop or slow operation.`,
        timestamp: Date.now(),
      });

      resolve({
        status: 'timeout',
        logs,
        executionTimeMs,
        error: 'Execution timed out',
      });
    }, effectiveTimeout);

    worker.onmessage = (e: MessageEvent) => {
      const { type, log, success, error } = e.data;

      if (type === 'log') {
        logs.push(log);
        if (log.content && log.content.includes('Python runtime ready')) {
          isWorkerReady = true;
        }
      } else if (type === 'done') {
        if (isSettled) return;
        isSettled = true;
        clearTimeout(timer);
        isWorkerReady = true;

        const executionTimeMs = Math.round(performance.now() - startTime);
        resolve({
          status: success ? 'success' : 'error',
          logs,
          executionTimeMs,
          error,
        });
      }
    };

    worker.onerror = (errEvent: ErrorEvent) => {
      if (isSettled) return;
      isSettled = true;
      clearTimeout(timer);
      terminateWorker();

      const executionTimeMs = Math.round(performance.now() - startTime);
      const message = errEvent.message || 'Worker initialization/execution failed';
      logs.push({
        id: Math.random().toString(36).slice(2, 9),
        level: 'error',
        content: `Runtime Error: ${message}`,
        timestamp: Date.now(),
      });

      resolve({
        status: 'error',
        logs,
        executionTimeMs,
        error: message,
      });
    };

    // Dispatch code to worker
    worker.postMessage({ code: rawCode });
  });
}
