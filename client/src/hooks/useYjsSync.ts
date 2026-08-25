import { useEffect, useRef, useState, useCallback } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from 'y-monaco';
import type { editor } from 'monaco-editor';
import type { ConnectionStatus, AwarenessUser, ConnectedUser } from '../types';
import { getRandomColor, generateGuestName } from '../utils/awareness';
import { BOILERPLATES, isContentEmptyOrBoilerplate } from '../utils/boilerplates';

/**
 * Resolves the WebSocket URL from environment variables or defaults to localhost.
 * Automatically converts https:// -> wss:// and http:// -> ws:// if needed.
 */
function getWebSocketUrl(): string {
  const envUrl = import.meta.env.VITE_WEBSOCKET_URL;
  if (!envUrl) return 'ws://localhost:1234';

  if (envUrl.startsWith('https://')) {
    return envUrl.replace('https://', 'wss://');
  }
  if (envUrl.startsWith('http://')) {
    return envUrl.replace('http://', 'ws://');
  }
  return envUrl;
}

const WS_SERVER_URL = getWebSocketUrl();

interface UseYjsSyncReturn {
  /** Current WebSocket connection status */
  connectionStatus: ConnectionStatus;
  /** List of other users currently in the room */
  connectedUsers: ConnectedUser[];
  /** This client's user info (name + color) */
  localUser: AwarenessUser | null;
  /** Call this from Monaco's onMount to bind the editor to Yjs */
  bindEditor: (editorInstance: editor.IStandaloneCodeEditor) => void;
  /** Sets content in the Yjs document, broadcasting to all peers */
  setDocumentContent: (newContent: string) => void;
  /** Reads current live editor / Yjs document string */
  getDocumentContent: () => string;
  /** Returns true if the editor content is safe to replace (empty or untouched boilerplate) */
  isContentSafeToReplace: () => boolean;
}

/**
 * Custom hook that manages the entire Yjs lifecycle for a collaborative room:
 * - Creates a Y.Doc and WebsocketProvider connecting to WS_SERVER_URL
 * - Sets up awareness with a random color + guest name
 * - Tracks connection status and connected users
 * - Connects Monaco editor seamlessly whenever either Monaco or Yjs is ready (no race conditions)
 * - Broadcasts document changes across peers with 100% clean replacement
 * - Cleans up everything on unmount
 */
export function useYjsSync(roomId: string): UseYjsSyncReturn {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [connectedUsers, setConnectedUsers] = useState<ConnectedUser[]>([]);
  const [localUser, setLocalUser] = useState<AwarenessUser | null>(null);

  const docRef = useRef<Y.Doc | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);
  const bindingRef = useRef<MonacoBinding | null>(null);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

  const tryBind = useCallback(() => {
    const doc = docRef.current;
    const provider = providerRef.current;
    const editorInstance = editorRef.current;

    if (!doc || !provider || !editorInstance) return;

    // Destroy existing binding if any
    if (bindingRef.current) {
      bindingRef.current.destroy();
      bindingRef.current = null;
    }

    const yText = doc.getText('monaco');
    const model = editorInstance.getModel();
    if (!model) return;

    // Enforce LF line endings to avoid Windows CRLF length mismatch
    model.setEOL(0);

    try {
      bindingRef.current = new MonacoBinding(
        yText,
        model,
        new Set([editorInstance]),
        provider.awareness,
      );
    } catch (err) {
      console.error('[SyncPad] Failed to create MonacoBinding:', err);
    }
  }, []);

  /**
   * Replaces the entire content of the Yjs document with clean deletion.
   */
  const setDocumentContent = useCallback((newContent: string) => {
    const doc = docRef.current;
    if (!doc) return;

    const yText = doc.getText('monaco');
    const cleanContent = newContent.replace(/\r\n/g, '\n');

    doc.transact(() => {
      const currentLength = yText.length;
      if (currentLength > 0) {
        yText.delete(0, currentLength);
      }
      yText.insert(0, cleanContent);
    });

    if (editorRef.current) {
      const model = editorRef.current.getModel();
      if (model) {
        model.setEOL(0);
      }
    }
  }, []);

  const getDocumentContent = useCallback((): string => {
    if (editorRef.current) {
      const val = editorRef.current.getValue();
      if (typeof val === 'string') return val;
    }
    const doc = docRef.current;
    if (!doc) return '';
    return doc.getText('monaco').toString();
  }, []);

  /**
   * Checks whether the current document content is empty or matches any of the
   * standard starter templates (meaning the user has not written custom code yet).
   */
  const isContentSafeToReplace = useCallback((): boolean => {
    const text = getDocumentContent();
    return isContentEmptyOrBoilerplate(text);
  }, [getDocumentContent]);

  useEffect(() => {
    const doc = new Y.Doc();
    const provider = new WebsocketProvider(WS_SERVER_URL, roomId, doc);

    docRef.current = doc;
    providerRef.current = provider;

    // Assign this client a random color and guest name
    const { color, colorLight } = getRandomColor();
    const name = generateGuestName();
    const user: AwarenessUser = { name, color, colorLight };
    provider.awareness.setLocalStateField('user', user);
    setLocalUser(user);

    // Track WebSocket connection status
    const handleStatus = ({ status }: { status: string }) => {
      setConnectionStatus(status as ConnectionStatus);
    };
    provider.on('status', handleStatus);

    // On initial sync, if doc is completely empty, insert default JavaScript boilerplate
    const handleSync = (isSynced: boolean) => {
      if (isSynced) {
        const yText = doc.getText('monaco');
        if (yText.length === 0) {
          doc.transact(() => {
            yText.insert(0, BOILERPLATES.javascript);
          });
        }
      }
    };
    provider.on('sync', handleSync);

    // Track remote users via awareness protocol
    const updateUsers = () => {
      const users: ConnectedUser[] = [];
      provider.awareness.getStates().forEach((state, clientId) => {
        if (clientId === provider.awareness.clientID) return;
        const remoteUser = state.user as AwarenessUser | undefined;
        if (remoteUser) {
          users.push({ ...remoteUser, clientId });
        }
      });
      setConnectedUsers(users);
    };
    provider.awareness.on('change', updateUsers);
    updateUsers();

    // If editor was mounted before Yjs initialization, bind now
    tryBind();

    return () => {
      // Clean up in reverse order
      bindingRef.current?.destroy();
      bindingRef.current = null;

      provider.awareness.off('change', updateUsers);
      provider.off('status', handleStatus);
      provider.off('sync', handleSync);
      provider.destroy();
      doc.destroy();

      docRef.current = null;
      providerRef.current = null;
    };
  }, [roomId, tryBind]);

  /**
   * Binds a mounted Monaco editor instance to the Yjs document.
   */
  const bindEditor = useCallback(
    (editorInstance: editor.IStandaloneCodeEditor) => {
      editorRef.current = editorInstance;
      tryBind();
    },
    [tryBind],
  );

  return {
    connectionStatus,
    connectedUsers,
    localUser,
    bindEditor,
    setDocumentContent,
    getDocumentContent,
    isContentSafeToReplace,
  };
}
