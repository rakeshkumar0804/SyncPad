import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/Button';

function extractRoomId(input: string): string | null {
  try {
    const url = new URL(input);
    const match = url.pathname.match(/\/room\/(.+)/);
    return match?.[1] ?? null;
  } catch {
    // Not a URL — treat the entire input as a room ID
    return input;
  }
}

export function JoinRoom() {
  const [roomInput, setRoomInput] = useState('');
  const navigate = useNavigate();

  const handleJoin = () => {
    const trimmed = roomInput.trim();
    if (!trimmed) return;

    const roomId = extractRoomId(trimmed);
    if (roomId) {
      navigate(`/room/${roomId}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleJoin();
    }
  };

  return (
    <div className="space-y-3">
      <input
        type="text"
        value={roomInput}
        onChange={(e) => setRoomInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Enter room ID or paste link"
        className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-gray-100 placeholder-gray-500 outline-none transition-colors focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
      />
      <Button onClick={handleJoin} variant="secondary" fullWidth disabled={!roomInput.trim()}>
        Join Room
      </Button>
    </div>
  );
}
