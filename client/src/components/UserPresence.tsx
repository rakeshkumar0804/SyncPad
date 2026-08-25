import type { AwarenessUser, ConnectedUser } from '../types';
import { getTextContrastColor } from '../utils/awareness';

interface UserPresenceProps {
  users: ConnectedUser[];
  localUser: AwarenessUser | null;
}

/** Maximum number of avatar circles to show before collapsing into "+N" */
const MAX_VISIBLE_AVATARS = 4;

export function UserPresence({ users, localUser }: UserPresenceProps) {
  const totalCount = users.length + (localUser ? 1 : 0);

  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2">
        {localUser && (
          <div
            className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-gray-900 text-xs font-bold shadow-sm transition-transform hover:z-10 hover:scale-110"
            style={{
              backgroundColor: localUser.color,
              color: getTextContrastColor(localUser.color),
            }}
            title={`${localUser.name} (you)`}
          >
            {localUser.name.charAt(6)}
          </div>
        )}
        {users.slice(0, MAX_VISIBLE_AVATARS).map((user) => (
          <div
            key={user.clientId}
            className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-gray-900 text-xs font-bold shadow-sm transition-transform hover:z-10 hover:scale-110"
            style={{
              backgroundColor: user.color,
              color: getTextContrastColor(user.color),
            }}
            title={user.name}
          >
            {user.name.charAt(6)}
          </div>
        ))}
        {users.length > MAX_VISIBLE_AVATARS && (
          <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-gray-900 bg-gray-700 text-xs font-medium text-gray-200">
            +{users.length - MAX_VISIBLE_AVATARS}
          </div>
        )}
      </div>
      <span className="text-sm font-medium text-gray-400">
        {totalCount} {totalCount === 1 ? 'user' : 'users'}
      </span>
    </div>
  );
}
