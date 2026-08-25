import { useState, useCallback, useRef, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import Editor, { type Monaco } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { useYjsSync } from '../hooks/useYjsSync';
import { useCodeExecution } from '../hooks/useCodeExecution';
import { LanguageSelector } from '../components/LanguageSelector';
import { UserPresence } from '../components/UserPresence';
import { OutputPanel } from '../components/OutputPanel';
import { BOILERPLATES } from '../utils/boilerplates';
import type { EditorLanguage, ConnectionStatus } from '../types';

const STATUS_CONFIG: Record<ConnectionStatus, { dotColor: string; label: string; pulse: boolean }> =
  {
    connecting: { dotColor: 'bg-yellow-500', label: 'Connecting…', pulse: true },
    connected: { dotColor: 'bg-green-500', label: 'Connected', pulse: true },
    disconnected: { dotColor: 'bg-red-500', label: 'Disconnected', pulse: false },
  };

export function Room() {
  const { roomId } = useParams<{ roomId: string }>();
  const [language, setLanguage] = useState<EditorLanguage>('javascript');
  const [isEditorMounted, setIsEditorMounted] = useState(false);

  const monacoRef = useRef<Monaco | null>(null);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const languageRef = useRef<EditorLanguage>(language);
  languageRef.current = language;

  const {
    connectionStatus,
    connectedUsers,
    localUser,
    bindEditor,
    setDocumentContent,
    isContentSafeToReplace,
  } = useYjsSync(roomId ?? 'default');

  const {
    isRunning,
    status: executionStatus,
    logs,
    executionTimeMs,
    htmlPreview,
    activeTab,
    isPanelOpen,
    setActiveTab,
    setIsPanelOpen,
    togglePanel,
    clearLogs,
    executeCode,
  } = useCodeExecution();

  // Diagnostic timeout to detect any stalled loading state
  useEffect(() => {
    if (isEditorMounted) return;

    const timeout = setTimeout(() => {
      if (!isEditorMounted) {
        console.warn(
          '[SyncPad] Monaco editor took longer than 4s to mount. Check network or bundle logs.',
        );
      }
    }, 4000);

    return () => clearTimeout(timeout);
  }, [isEditorMounted]);

  const handleRun = useCallback(() => {
    const code = editorRef.current?.getValue() ?? '';
    executeCode(code, languageRef.current);
  }, [executeCode]);

  // Handle language change with robust boilerplate replacement
  const handleLanguageChange = useCallback(
    (newLang: EditorLanguage) => {
      setLanguage(newLang);
      languageRef.current = newLang;

      // Only insert starter boilerplate if editor is empty or still untouched boilerplate
      if (isContentSafeToReplace()) {
        const starterCode = BOILERPLATES[newLang];
        setDocumentContent(starterCode);
      }
    },
    [isContentSafeToReplace, setDocumentContent],
  );

  const handleEditorMount = useCallback(
    (editorInstance: editor.IStandaloneCodeEditor, monacoInstance: Monaco) => {
      editorRef.current = editorInstance;
      monacoRef.current = monacoInstance;
      setIsEditorMounted(true);

      // Add Ctrl+Enter / Cmd+Enter shortcut to run code with current language
      editorInstance.addAction({
        id: 'syncpad-run-code',
        label: 'Run Code',
        keybindings: [monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.Enter],
        run: () => {
          const currentCode = editorInstance.getValue();
          executeCode(currentCode, languageRef.current);
        },
      });

      // Force layout recalculation once mounted inside flex parent
      requestAnimationFrame(() => {
        editorInstance.layout();
      });

      bindEditor(editorInstance);
    },
    [bindEditor, executeCode],
  );

  // Resize Monaco layout whenever the output panel opens/closes
  useEffect(() => {
    if (editorRef.current) {
      requestAnimationFrame(() => {
        editorRef.current?.layout();
      });
    }
  }, [isPanelOpen]);

  // Change Monaco's language mode without recreating the model
  useEffect(() => {
    const model = editorRef.current?.getModel();
    const monaco = monacoRef.current;
    if (model && monaco) {
      monaco.editor.setModelLanguage(model, language);
    }
  }, [language]);

  const status = STATUS_CONFIG[connectionStatus];

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-gray-950">
      {/* Header toolbar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-800 bg-gray-900 px-4 py-2">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="text-lg font-semibold text-white transition-colors hover:text-blue-400"
          >
            Sync<span className="text-blue-500">Pad</span>
          </Link>
          <span className="rounded-full bg-gray-800 px-3 py-1 font-mono text-sm text-gray-300">
            {roomId}
          </span>
          <LanguageSelector value={language} onChange={handleLanguageChange} />

          {/* Run Button */}
          <button
            onClick={handleRun}
            disabled={isRunning}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            title="Execute code (Ctrl + Enter)"
          >
            {isRunning ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Running…</span>
              </>
            ) : (
              <>
                <svg
                  className="h-3.5 w-3.5 fill-current"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
                <span>Run</span>
              </>
            )}
          </button>

          {/* Toggle Output Panel */}
          <button
            onClick={togglePanel}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isPanelOpen
                ? 'border-gray-600 bg-gray-800 text-blue-400'
                : 'border-gray-700 bg-gray-800/50 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
            }`}
            title="Toggle Output Panel"
          >
            Output {logs.length > 0 && `(${logs.length})`}
          </button>
        </div>

        <div className="flex items-center gap-4">
          <UserPresence users={connectedUsers} localUser={localUser} />
          <span className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${status.dotColor} ${status.pulse ? 'animate-pulse' : ''}`}
            />
            <span className="text-sm text-gray-400">{status.label}</span>
          </span>
        </div>
      </header>

      {/* Main workspace (Editor + Output panel) */}
      <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
        {/* Monaco Editor Container */}
        <main className="relative flex-1 min-h-0 w-full overflow-hidden bg-[#1e1e1e]">
          <Editor
            height="100%"
            width="100%"
            defaultLanguage="javascript"
            theme="vs-dark"
            onMount={handleEditorMount}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              lineNumbers: 'on',
              roundedSelection: false,
              scrollBeyondLastLine: false,
              padding: { top: 16 },
              automaticLayout: true,
              cursorBlinking: 'smooth',
              cursorSmoothCaretAnimation: 'on',
              smoothScrolling: true,
              tabSize: 2,
            }}
            loading={
              <div className="flex h-full w-full items-center justify-center bg-[#1e1e1e]">
                <div className="flex flex-col items-center gap-3">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                  <span className="text-sm font-medium text-gray-400">Loading editor…</span>
                </div>
              </div>
            }
          />
        </main>

        {/* Output Panel at the bottom */}
        <OutputPanel
          isOpen={isPanelOpen}
          isRunning={isRunning}
          status={executionStatus}
          logs={logs}
          executionTimeMs={executionTimeMs}
          htmlPreview={htmlPreview}
          activeTab={activeTab}
          language={language}
          onTabChange={setActiveTab}
          onClose={() => setIsPanelOpen(false)}
          onClear={clearLogs}
        />
      </div>
    </div>
  );
}
