import { useEffect, useRef } from 'react';
import type { EditorLanguage, ExecutionStatus, OutputLogItem } from '../types';

interface OutputPanelProps {
  isOpen: boolean;
  isRunning: boolean;
  status: ExecutionStatus;
  logs: OutputLogItem[];
  executionTimeMs: number | null;
  htmlPreview: string | null;
  activeTab: 'console' | 'preview';
  language: EditorLanguage;
  onTabChange: (tab: 'console' | 'preview') => void;
  onClose: () => void;
  onClear: () => void;
}

export function OutputPanel({
  isOpen,
  isRunning,
  status,
  logs,
  executionTimeMs,
  htmlPreview,
  activeTab,
  language,
  onTabChange,
  onClose,
  onClear,
}: OutputPanelProps) {
  const consoleEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll console to bottom when new logs appear
  useEffect(() => {
    if (activeTab === 'console') {
      consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, activeTab]);

  if (!isOpen) return null;

  const showPreviewTab = language === 'html' || language === 'css' || htmlPreview !== null;

  return (
    <div className="flex h-64 w-full flex-col border-t border-gray-800 bg-gray-950 font-mono text-sm text-gray-200">
      {/* Top Toolbar */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-gray-800 bg-gray-900 px-4">
        <div className="flex items-center gap-3">
          {/* Tabs */}
          <div role="tablist" aria-label="Output panel views" className="flex items-center gap-3">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'console'}
            onClick={() => onTabChange('console')}
            className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
              activeTab === 'console'
                ? 'bg-gray-800 text-blue-400'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <span>Console</span>
            {logs.length > 0 && (
              <span className="rounded-full bg-gray-700 px-1.5 py-0.2 text-[10px] text-gray-300">
                {logs.length}
              </span>
            )}
          </button>

          {showPreviewTab && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preview'}
              onClick={() => onTabChange('preview')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'preview'
                  ? 'bg-gray-800 text-blue-400'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <span>Live Preview</span>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
            </button>
          )}

          </div>

          {/* Status Indicator */}
          <span role="status" aria-live="polite">
          {isRunning ? (
            <span className="flex items-center gap-1.5 text-xs text-yellow-400">
              <span className="h-2 w-2 animate-spin rounded-full border border-yellow-400 border-t-transparent" />
              Running…
            </span>
          ) : status === 'success' ? (
            <span className="flex items-center gap-1 text-xs text-green-400">
              <span>✓</span> Success
            </span>
          ) : status === 'error' ? (
            <span className="flex items-center gap-1 text-xs text-red-400">
              <span>✕</span> Error
            </span>
          ) : status === 'timeout' ? (
            <span className="flex items-center gap-1 text-xs text-amber-400">
              <span>⚠️</span> Timed Out
            </span>
          ) : null}
          </span>

          {/* Execution Time */}
          {executionTimeMs !== null && !isRunning && (
            <span className="text-xs text-gray-500">({executionTimeMs}ms)</span>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {activeTab === 'console' && logs.length > 0 && (
            <button
              onClick={onClear}
              title="Clear Console"
              className="rounded px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-gray-800 hover:text-gray-200"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close output panel"
            title="Close Panel"
            className="rounded px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-gray-800 hover:text-gray-200"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-auto">
        {activeTab === 'console' ? (
          logs.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-gray-600">
              Click &quot;Run&quot; or press <kbd className="mx-1 rounded bg-gray-800 px-1 py-0.5 text-gray-400">Ctrl+Enter</kbd> to execute code and view output here
            </div>
          ) : (
            <div className="divide-y divide-gray-900/50 p-2">
              {logs.map((log) => {
                let badgeClass = 'text-gray-300';
                let bgClass = 'hover:bg-gray-900/40';

                if (log.level === 'error') {
                  badgeClass = 'text-red-400 font-semibold';
                  bgClass = 'bg-red-950/20 hover:bg-red-950/30 text-red-300';
                } else if (log.level === 'warn') {
                  badgeClass = 'text-amber-400';
                  bgClass = 'bg-amber-950/20 hover:bg-amber-950/30 text-amber-300';
                } else if (log.level === 'info') {
                  badgeClass = 'text-blue-400';
                  bgClass = 'bg-blue-950/20 hover:bg-blue-950/30 text-blue-300';
                } else if (log.level === 'system') {
                  badgeClass = 'text-purple-400 italic';
                  bgClass = 'bg-purple-950/20 hover:bg-purple-950/30 text-purple-300';
                }

                return (
                  <div
                    key={log.id}
                    className={`flex items-start gap-3 px-3 py-1.5 font-mono text-xs ${bgClass}`}
                  >
                    <span className="w-16 shrink-0 select-none text-gray-600">
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                    <span className="shrink-0 select-none uppercase tracking-wider text-[10px] text-gray-500">
                      [{log.level}]
                    </span>
                    <pre
                      className={`flex-1 whitespace-pre-wrap break-words leading-relaxed ${badgeClass}`}
                    >
                      {log.content}
                    </pre>
                  </div>
                );
              })}
              <div ref={consoleEndRef} />
            </div>
          )
        ) : (
          <div className="h-full w-full bg-white">
            {htmlPreview ? (
              <iframe
                title="Live HTML Preview"
                srcDoc={htmlPreview}
                sandbox="allow-scripts allow-modals allow-forms"
                className="h-full w-full border-0"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gray-950 text-xs text-gray-600">
                Click &quot;Run&quot; to generate preview
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
