import { useEffect, useState } from 'react';
import { questsApi } from '../api';
import { Award, Check, Loader2, Lock } from 'lucide-react';

export default function Quests({ onUserUpdate }) {
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(null);
  const [message, setMessage] = useState('');

  const fetchQuests = async () => {
    try {
      const data = await questsApi.list();
      setQuests(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuests();
  }, []);

  const handleClaim = async (questId) => {
    setClaiming(questId);
    setMessage('');
    try {
      const res = await questsApi.claim(questId);
      setMessage(`Получено ${res.reward} коинов!`);
      await fetchQuests();
      onUserUpdate?.();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setClaiming(null);
    }
  };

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
        <Award className="text-amber-400" /> Квесты
      </h2>

      {message && (
        <div className="mb-4 p-3 rounded-lg bg-green-500/20 border border-green-500/30 text-green-300 text-sm text-center animate-pop">
          {message}
        </div>
      )}

      <div className="space-y-3">
        {quests.map((q) => {
          const percent = Math.min(100, Math.round((q.progress / q.target) * 100));
          const isDone = q.completed && !q.claimed;
          const isClaimed = q.claimed;

          return (
            <div
              key={q.id}
              className={`glass rounded-2xl p-4 transition-all ${isDone ? 'border-amber-400/30 shadow-lg shadow-amber-400/10' : ''}`}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-base">{q.title}</h3>
                  <p className="text-gray-400 text-sm">{q.description}</p>
                </div>
                <div className="flex items-center gap-1 text-amber-400 font-bold text-sm bg-amber-400/10 px-2 py-1 rounded-lg">
                  <Award size={14} /> +{q.reward}
                </div>
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>{q.progress} / {q.target}</span>
                  <span>{percent}%</span>
                </div>
                <div className="h-2 bg-dark-900 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${isClaimed ? 'bg-green-500' : isDone ? 'bg-amber-400' : 'bg-indigo-500'}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 flex justify-end">
                {isClaimed ? (
                  <span className="flex items-center gap-1 text-green-400 text-sm font-medium">
                    <Check size={16} /> Получено
                  </span>
                ) : isDone ? (
                  <button
                    onClick={() => handleClaim(q.id)}
                    disabled={claiming === q.id}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-dark-900 font-bold text-sm transition-all disabled:opacity-50"
                  >
                    {claiming === q.id ? <Loader2 size={16} className="animate-spin" /> : 'Забрать награду'}
                  </button>
                ) : (
                  <span className="flex items-center gap-1 text-gray-500 text-sm">
                    <Lock size={14} /> В процессе
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
