import type { ExecutionResult, OutputLogItem } from '../types';

/**
 * Lightweight TypeScript type stripper for executing basic TS syntax in worker.
 */
function stripTypeScript(code: string): string {
  return code
    // Remove interface declarations
    .replace(/interface\s+[A-Za-z0-9_$]+\s*(\<[^\>]*\>)?\s*\{[\s\S]*?\}/g, '')
    // Remove type alias declarations
    .replace(/type\s+[A-Za-z0-9_$]+\s*(\<[^\>]*\>)?\s*=\s*[^;]+;/g, '')
    // Remove 'as Type' casts
    .replace(/\s+as\s+[A-Za-z0-9_$<>[\]|,&\s]+/g, '')
    // Remove parameter/variable type annotations like ': string', ': number[]'
    .replace(/:\s*([A-Za-z0-9_$]+(\[\])?|<[^>]+>)/g, '')
    // Remove return type annotations on functions ': void =>' or '): string {'
    .replace(/\)\s*:\s*[A-Za-z0-9_$<>\[\]\s|&]+\s*(=>|\{)/g, ') $1');
}

/**
 * Worker script code as string — runs in isolated Worker thread.
 */
const WORKER_SCRIPT = `
self.onmessage = async function(e) {
  const { code } = e.data;
  const logs = [];

  function safeSerialize(arg) {
    if (arg === null) return 'null';
    if (arg === undefined) return 'undefined';
    if (typeof arg === 'function') return arg.toString();
    if (typeof arg === 'symbol') return arg.toString();
    if (typeof arg === 'bigint') return arg.toString() + 'n';
    if (arg instanceof Error) return arg.stack || (arg.name + ': ' + arg.message);
    if (typeof arg === 'object') {
      try {
        const seen = new WeakSet();
        return JSON.stringify(arg, (key, value) => {
          if (typeof value === 'object' && value !== null) {
            if (seen.has(value)) return '[Circular]';
            seen.add(value);
          }
          if (typeof value === 'function') return '[Function]';
          if (typeof value === 'bigint') return value.toString() + 'n';
          return value;
        }, 2);
      } catch (err) {
        return String(arg);
      }
    }
    return String(arg);
  }

  function pushLog(level, args) {
    const formatted = Array.from(args).map(safeSerialize).join(' ');
    self.postMessage({
      type: 'log',
      log: {
        id: Math.random().toString(36).slice(2, 9),
        level,
        content: formatted,
        timestamp: Date.now()
      }
    });
  }

  // Override console methods inside worker
  const originalConsole = { ...console };
  console.log = (...args) => pushLog('log', args);
  console.info = (...args) => pushLog('info', args);
  console.warn = (...args) => pushLog('warn', args);
  console.error = (...args) => pushLog('error', args);

  try {
    // Wrap inside async IIFE so top-level await and async code work
    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    const fn = new AsyncFunction(code);
    const result = await fn();
    if (result !== undefined) {
      pushLog('log', [result]);
    }
    self.postMessage({ type: 'done', success: true });
  } catch (error) {
    const errMessage = error instanceof Error 
      ? (error.stack || error.name + ': ' + error.message)
      : String(error);
    pushLog('error', [errMessage]);
    self.postMessage({ type: 'done', success: false, error: errMessage });
  }
};
`;

/**
 * Executes JavaScript or TypeScript code safely inside an isolated Web Worker.
 * Automatically enforces a 5-second timeout to terminate infinite loops.
 */
export async function runJavaScript(
  rawCode: string,
  isTypeScript = false,
  timeoutMs = 5000,
): Promise<ExecutionResult> {
  const startTime = performance.now();
  const codeToRun = isTypeScript ? stripTypeScript(rawCode) : rawCode;

  const logs: OutputLogItem[] = [];
  const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
  const workerUrl = URL.createObjectURL(blob);
  const worker = new Worker(workerUrl);

  return new Promise<ExecutionResult>((resolve) => {
    let isSettled = false;

    const cleanup = () => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
    };

    // Watchdog timer for infinite loops (e.g. while(true){})
    const timer = setTimeout(() => {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      const executionTimeMs = Math.round(performance.now() - startTime);
      logs.push({
        id: Math.random().toString(36).slice(2, 9),
        level: 'error',
        content: `⚠️ Execution timed out (${Math.round(timeoutMs / 1000)}s limit exceeded). Possible infinite loop or unresolved promise.`,
        timestamp: Date.now(),
      });
      resolve({
        status: 'timeout',
        logs,
        executionTimeMs,
        error: 'Execution timed out',
      });
    }, timeoutMs);

    worker.onmessage = (e: MessageEvent) => {
      const { type, log, success, error } = e.data;

      if (type === 'log') {
        logs.push(log);
      } else if (type === 'done') {
        if (isSettled) return;
        isSettled = true;
        cleanup();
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
      cleanup();
      const executionTimeMs = Math.round(performance.now() - startTime);
      const message = errEvent.message || 'Unknown worker runtime error';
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

    // Send code to worker to begin execution
    worker.postMessage({ code: codeToRun });
  });
}
