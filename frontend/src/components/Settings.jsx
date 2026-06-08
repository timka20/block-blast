import { useState, useEffect } from 'react';
import { auth, profile } from '../api';
import { User, Save, Link2, Loader2, Check } from 'lucide-react';

export default function Settings({ userData, onUpdate }) {
  const [displayName, setDisplayName] = useState(userData?.display_name || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const isGuest = !userData?.username;

  useEffect(() => {
    setDisplayName(userData?.display_name || '');
  }, [userData]);

  const handleSaveName = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await profile.update(displayName);
      setMessage('Имя обновлено!');
      onUpdate?.();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 animate-fade-in">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <User className="text-indigo-400" /> Настройки профиля
      </h2>

      {message && (
        <div className={`mb-4 p-3 rounded-lg text-sm text-center border ${message.includes('обновлено') || message.includes('привязан') ? 'bg-green-500/20 border-green-500/30 text-green-300' : 'bg-red-500/20 border-red-500/30 text-red-300'} animate-pop`}>
          {message}
        </div>
      )}

      <div className="glass rounded-2xl p-5 mb-4">
        <div className="text-sm text-gray-400 mb-1">Тип аккаунта</div>
        <div className="font-semibold text-white flex items-center gap-2">
          {isGuest ? (
            <span className="text-amber-400">Гостевая сессия</span>
          ) : (
            <span className="text-emerald-400">Зарегистрированный аккаунт</span>
          )}
        </div>
        {!isGuest && (
          <div className="mt-2 text-sm text-gray-500">Логин: <span className="text-gray-300">{userData.username}</span></div>
        )}
      </div>

      <form onSubmit={handleSaveName} className="glass rounded-2xl p-5 mb-4">
        <label className="block text-sm font-medium mb-2">Отображаемое имя</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="flex-1 px-4 py-2 rounded-lg bg-dark-900 border border-white/10 focus:border-indigo-500 focus:outline-none transition-colors"
            placeholder="Ваше имя в игре"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 transition-all font-medium flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Сохранить
          </button>
        </div>
      </form>

      {isGuest && (
        <div className="glass rounded-2xl p-5 border border-amber-500/20">
          <h3 className="font-semibold mb-2 flex items-center gap-2 text-amber-400">
            <Link2 size={18} /> Привязать аккаунт
          </h3>
          <p className="text-sm text-gray-400 mb-4">
            Создайте логин и пароль, чтобы не потерять прогресс. Все очки, коины и квесты сохранятся.
          </p>
          <LinkAccountForm onSuccess={onUpdate} setMessage={setMessage} />
        </div>
      )}
    </div>
  );
}

function LinkAccountForm({ onSuccess, setMessage }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await auth.link(username, password, displayName);
      setMessage('Аккаунт успешно привязан!');
      onSuccess?.();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="block text-xs text-gray-400 mb-1">Имя пользователя</label>
        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="w-full px-4 py-2 rounded-lg bg-dark-900 border border-white/10 focus:border-indigo-500 focus:outline-none transition-colors"
          placeholder="Как вас называть?"
        />
      </div>
      <div>
        <label className="block text-xs text-gray-400 mb-1">Логин</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full px-4 py-2 rounded-lg bg-dark-900 border border-white/10 focus:border-indigo-500 focus:outline-none transition-colors"
          required
        />
      </div>
      <div>
        <label className="block text-xs text-gray-400 mb-1">Пароль</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-2 rounded-lg bg-dark-900 border border-white/10 focus:border-indigo-500 focus:outline-none transition-colors"
          required
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 transition-all font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {loading ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Привязать аккаунт
      </button>
    </form>
  );
}
