import { useNavigate } from 'react-router-dom';
import { generateRoomId } from '../utils/roomId';
import { Button } from './ui/Button';

export function CreateRoom() {
  const navigate = useNavigate();

  const handleCreate = () => {
    const roomId = generateRoomId();
    navigate(`/room/${roomId}`);
  };

  return (
    <Button onClick={handleCreate} variant="primary" fullWidth>
      Create Room
    </Button>
  );
}
