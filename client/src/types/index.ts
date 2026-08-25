/** Unique identifier for a collaborative editing room */
export type RoomId = string;

/** WebSocket connection status */
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

/** A remote user's awareness state */
export interface AwarenessUser {
  name: string;
  color: string;
  colorLight: string;
}

/** A connected user with their client ID */
export interface ConnectedUser extends AwarenessUser {
  clientId: number;
}

/** Supported editor languages */
export type EditorLanguage = 'javascript' | 'typescript' | 'python' | 'html' | 'css';

/** Language option for the dropdown */
export interface LanguageOption {
  value: EditorLanguage;
  label: string;
}

/** Code execution status */
export type ExecutionStatus = 'idle' | 'running' | 'success' | 'error' | 'timeout';

/** Log levels for the output panel */
export type OutputLogLevel = 'log' | 'info' | 'warn' | 'error' | 'system';

/** A single log item in the output console */
export interface OutputLogItem {
  id: string;
  level: OutputLogLevel;
  content: string;
  timestamp: number;
}

/** Result of executing code */
export interface ExecutionResult {
  status: ExecutionStatus;
  logs: OutputLogItem[];
  executionTimeMs?: number;
  error?: string;
  htmlContent?: string;
}
