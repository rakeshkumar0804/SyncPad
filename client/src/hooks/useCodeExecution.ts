import { useState, useCallback, useEffect } from 'react';
import type { EditorLanguage, ExecutionStatus, OutputLogItem } from '../types';
import { runJavaScript } from '../utils/jsRunner';
import { runPython } from '../utils/pyodideRunner';
import { runHtmlOrCss } from '../utils/htmlRunner';

export interface UseCodeExecutionReturn {
  isRunning: boolean;
  status: ExecutionStatus;
  logs: OutputLogItem[];
  executionTimeMs: number | null;
  htmlPreview: string | null;
  activeTab: 'console' | 'preview';
  isPanelOpen: boolean;
  setActiveTab: (tab: 'console' | 'preview') => void;
  setIsPanelOpen: (open: boolean) => void;
  togglePanel: () => void;
  clearLogs: () => void;
  executeCode: (code: string, language: EditorLanguage) => Promise<void>;
}

/**
 * Custom hook to execute code locally per user and manage output/preview states.
 */
export function useCodeExecution(): UseCodeExecutionReturn {
  const [isRunning, setIsRunning] = useState(false);
  const [status, setStatus] = useState<ExecutionStatus>('idle');
  const [logs, setLogs] = useState<OutputLogItem[]>([]);
  const [executionTimeMs, setExecutionTimeMs] = useState<number | null>(null);
  const [htmlPreview, setHtmlPreview] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'console' | 'preview'>('console');
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  // Listen to console messages from sandboxed HTML iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'syncpad-iframe-log') {
        const { level, content } = event.data;
        setLogs((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).slice(2, 9),
            level: level || 'log',
            content: String(content),
            timestamp: Date.now(),
          },
        ]);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
    setStatus('idle');
    setExecutionTimeMs(null);
  }, []);

  const togglePanel = useCallback(() => {
    setIsPanelOpen((prev) => !prev);
  }, []);

  const executeCode = useCallback(
    async (code: string, language: EditorLanguage) => {
      const trimmed = code.trim();
      setIsPanelOpen(true);

      if (!trimmed) {
        setLogs((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).slice(2, 9),
            level: 'warn',
            content: '⚠️ Cannot run empty code. Please type some code in the editor.',
            timestamp: Date.now(),
          },
        ]);
        setStatus('error');
        return;
      }

      setIsRunning(true);
      setStatus('running');

      try {
        let result;

        if (language === 'javascript' || language === 'typescript') {
          setActiveTab('console');
          result = await runJavaScript(trimmed, language === 'typescript');
        } else if (language === 'python') {
          setActiveTab('console');
          result = await runPython(trimmed);
        } else if (language === 'html' || language === 'css') {
          setActiveTab('preview');
          result = runHtmlOrCss(trimmed, language === 'css');
          setHtmlPreview(result.htmlContent || null);
        } else {
          setActiveTab('console');
          result = await runJavaScript(trimmed);
        }

        setStatus(result.status);
        setLogs((prev) => [...prev, ...result.logs]);
        setExecutionTimeMs(result.executionTimeMs ?? null);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setStatus('error');
        setLogs((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).slice(2, 9),
            level: 'error',
            content: `Execution Failure: ${message}`,
            timestamp: Date.now(),
          },
        ]);
      } finally {
        setIsRunning(false);
      }
    },
    [],
  );

  return {
    isRunning,
    status,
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
  };
}
