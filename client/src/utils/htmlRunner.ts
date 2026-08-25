import type { ExecutionResult, OutputLogItem } from '../types';

/**
 * Script injected into sandboxed iframe to capture console logs and send them to parent window.
 */
const IFRAME_LOGGER_SCRIPT = `
<script>
  (function() {
    function sendLog(level, args) {
      try {
        const formatted = Array.from(args).map(function(arg) {
          if (arg === null) return 'null';
          if (arg === undefined) return 'undefined';
          if (typeof arg === 'object') {
            try { return JSON.stringify(arg); } catch(e) { return String(arg); }
          }
          return String(arg);
        }).join(' ');

        window.parent.postMessage({
          type: 'syncpad-iframe-log',
          level: level,
          content: formatted
        }, '*');
      } catch(e) {}
    }

    const _log = console.log, _info = console.info, _warn = console.warn, _error = console.error;
    console.log = function() { sendLog('log', arguments); _log.apply(console, arguments); };
    console.info = function() { sendLog('info', arguments); _info.apply(console, arguments); };
    console.warn = function() { sendLog('warn', arguments); _warn.apply(console, arguments); };
    console.error = function() { sendLog('error', arguments); _error.apply(console, arguments); };

    window.onerror = function(msg, url, line) {
      sendLog('error', ['Error on line ' + line + ': ' + msg]);
      return false;
    };
  })();
</script>
`;

/**
 * Builds HTML document from HTML code for live preview.
 */
export function buildHtmlPreview(code: string): string {
  if (code.includes('<html') || code.includes('<!DOCTYPE') || code.includes('<head>')) {
    // Already full HTML document — inject logger script before </head> or </body>
    if (code.includes('</head>')) {
      return code.replace('</head>', `${IFRAME_LOGGER_SCRIPT}</head>`);
    }
    return code + IFRAME_LOGGER_SCRIPT;
  }

  // Wrap snippet into full HTML document
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      padding: 1rem;
      margin: 0;
      color: #1e293b;
      background-color: #ffffff;
    }
  </style>
  ${IFRAME_LOGGER_SCRIPT}
</head>
<body>
  ${code}
</body>
</html>`;
}

/**
 * Builds HTML preview for CSS code, rendering a sample preview layout styled with the CSS.
 */
export function buildCssPreview(cssCode: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      padding: 1.5rem;
      margin: 0;
      background-color: #0f172a;
      color: #f8fafc;
    }
    .preview-container {
      max-width: 600px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    /* User Styles */
    ${cssCode}
  </style>
  ${IFRAME_LOGGER_SCRIPT}
</head>
<body>
  <div class="preview-container">
    <h1>CSS Preview</h1>
    <p>This is a live preview of your custom styles applied to sample elements.</p>
    <button class="btn btn-primary">Primary Button</button>
    <div class="card">
      <h2>Card Heading</h2>
      <p>Card content styled with your custom CSS classes and element rules.</p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Executes HTML/CSS preview generation.
 */
export function runHtmlOrCss(code: string, isCss = false): ExecutionResult {
  const startTime = performance.now();
  const htmlContent = isCss ? buildCssPreview(code) : buildHtmlPreview(code);
  const logs: OutputLogItem[] = [
    {
      id: Math.random().toString(36).slice(2, 9),
      level: 'system',
      content: `Live preview generated (${isCss ? 'CSS' : 'HTML'}). Switched to Preview tab.`,
      timestamp: Date.now(),
    },
  ];

  return {
    status: 'success',
    logs,
    executionTimeMs: Math.round(performance.now() - startTime),
    htmlContent,
  };
}
