import { CreateRoom } from '../components/CreateRoom';
import { JoinRoom } from '../components/JoinRoom';

export function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-md space-y-8 rounded-2xl border border-gray-800 bg-gray-900 p-8 shadow-2xl">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white">
            Sync<span className="text-blue-500">Pad</span>
          </h1>
          <p className="mt-2 text-gray-400">Real-time collaborative code editor</p>
        </div>

        <div className="space-y-6">
          <CreateRoom />

          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-gray-700" />
            <span className="text-sm text-gray-500">or</span>
            <div className="h-px flex-1 bg-gray-700" />
          </div>

          <JoinRoom />
        </div>
      </div>
    </div>
  );
}
