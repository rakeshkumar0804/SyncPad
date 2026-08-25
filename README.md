# SyncPad

A real-time collaborative code editor — like a lightweight CodePen meets Google Docs for code.

## Tech Stack

| Layer           | Technology                                  |
| --------------- | ------------------------------------------- |
| **Frontend**    | React + TypeScript + Vite                   |
| **Editor**      | Monaco Editor (`@monaco-editor/react`)      |
| **Real-time**   | Yjs + y-websocket + y-monaco (CRDT-based)   |
| **Backend**     | Node.js + Express + y-websocket             |
| **Styling**     | Tailwind CSS                                |

## Project Structure

```
syncpad/
├── client/                # React + Vite frontend
│   └── src/
│       ├── components/    # Reusable UI components
│       ├── hooks/         # Custom React hooks
│       ├── pages/         # Route-level page components
│       ├── types/         # Shared TypeScript types
│       └── utils/         # Utility functions
├── server/                # Node.js + Express backend
│   └── src/
│       ├── config/        # Server configuration
│       ├── routes/        # Express route handlers
│       └── types/         # Type declarations
└── package.json           # Root workspace config
```

## Getting Started

<!-- TODO: Add detailed setup instructions -->

## License

MIT
