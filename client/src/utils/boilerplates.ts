import type { EditorLanguage } from '../types';

export const BOILERPLATES: Record<EditorLanguage, string> = {
  javascript: `// Welcome to SyncPad 🚀
function greet(name) {
  return \`Hello, \${name}!\`;
}
console.log(greet("World"));
`,

  typescript: `// Welcome to SyncPad 🚀
function greet(name: string): string {
  return \`Hello, \${name}!\`;
}
console.log(greet("World"));
`,

  python: `# Welcome to SyncPad 🚀
def greet(name):
    return f"Hello, {name}!"

print(greet("World"))
`,

  html: `<!-- Welcome to SyncPad 🚀 -->
<h1>Hello, World!</h1>
<p>Edit this HTML and hit Run to see a live preview.</p>
`,

  css: `/* Welcome to SyncPad 🚀 */
body {
  font-family: sans-serif;
  background: #0f172a;
  color: #e2e8f0;
}
`,
};

/**
 * Normalizes all line endings (CRLF -> LF) and trims whitespace
 * to ensure robust comparison regardless of platform or editor EOL settings.
 */
export function normalizeCode(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
}

/**
 * Checks if the current editor code is completely empty or matches any
 * of the standard boilerplates (meaning the user has not written custom code yet).
 */
export function isContentEmptyOrBoilerplate(currentContent: string): boolean {
  const normalizedCurrent = normalizeCode(currentContent);
  if (normalizedCurrent === '') return true;

  const allBoilerplates = Object.values(BOILERPLATES).map((code) => normalizeCode(code));
  return allBoilerplates.includes(normalizedCurrent);
}
