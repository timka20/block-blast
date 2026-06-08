import { useEffect, useState } from 'react';
import { user } from '../api';
import { Trophy, Medal, Loader2, Coins } from 'lucide-react';

export default function Leaderboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    user.leaderboard().then(d => {
      setData(d);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-indigo-400" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 animate-fade-in">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Trophy className="text-amber-400" /> Топ игроков
      </h2>

      <div className="space-y-2">
        {data.map((p, i) => (
          <div
            key={i}
            className={`glass rounded-2xl px-4 py-3 flex items-center gap-3 ${i < 3 ? 'border-amber-400/20 shadow-lg shadow-amber-400/5' : ''}`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
              i === 0 ? 'bg-amber-500 text-dark-900' :
              i === 1 ? 'bg-gray-300 text-dark-900' :
              i === 2 ? 'bg-orange-400 text-dark-900' :
              'bg-dark-700 text-gray-400'
            }`}>
              {i < 3 ? <Medal size={16} /> : i + 1}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{p.display_name || p.username || 'Гость'}</div>
            </div>
            <div className="text-right mr-3">
              <div className="font-bold text-indigo-300">{p.high_score}</div>
              <div className="text-xs text-gray-500">рекорд</div>
            </div>
            <div className="text-right">
              <div className="font-bold text-amber-400 flex items-center justify-end gap-1">
                <Coins size={12} /> {p.coins || 0}
              </div>
              <div className="text-xs text-gray-500">коины</div>
            </div>
          </div>
        ))}
        {data.length === 0 && (
          <div className="text-center text-gray-500 py-10">Пока никто не играл. Будь первым!</div>
        )}
      </div>
    </div>
  );
}
