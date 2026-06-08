import { useState } from 'react';
import { auth } from '../api';
import { User, LogIn, UserPlus, Ghost } from 'lucide-react';

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState('menu');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGuest = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await auth.guest();
      localStorage.setItem('bb_token', data.token);
      onAuth();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await auth.login(username, password);
      localStorage.setItem('bb_token', data.token);
      onAuth();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await auth.register(username, password, displayName);
      localStorage.setItem('bb_token', data.token);
      onAuth();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'menu') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-4 animate-fade-in relative z-10">
        <div className="glass-strong rounded-3xl p-8 w-full max-w-sm text-center shadow-2xl neon-glow">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Block Blast
          </h1>
          <p className="text-gray-400 mb-8 text-sm">Собирайте блоки, очищайте линии, бейте рекорды</p>

          <button
            onClick={handleGuest}
            disabled={loading}
            className="w-full mb-3 py-3 rounded-xl bg-dark-700 hover:bg-dark-600 border border-white/10 transition-all flex items-center justify-center gap-2 font-medium"
          >
            <Ghost size={18} /> Играть как гость
          </button>

          <button
            onClick={() => setMode('login')}
            className="w-full mb-3 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 transition-all flex items-center justify-center gap-2 font-medium"
          >
            <LogIn size={18} /> Войти
          </button>

          <button
            onClick={() => setMode('register')}
            className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 transition-all flex items-center justify-center gap-2 font-medium"
          >
            <UserPlus size={18} /> Регистрация
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 animate-fade-in relative z-10">
      <div className="glass-strong rounded-3xl p-8 w-full max-w-sm shadow-2xl neon-glow">
        <h2 className="text-2xl font-bold mb-6 text-center">
          {mode === 'login' ? 'Вход' : 'Регистрация'}
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/30 text-red-300 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="space-y-4">
          {mode === 'register' && (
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
          )}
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
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 transition-all font-medium disabled:opacity-50"
          >
            {loading ? 'Загрузка...' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>
        </form>

        <button
          onClick={() => setMode('menu')}
          className="w-full mt-4 text-sm text-gray-400 hover:text-white transition-colors"
        >
          Назад
        </button>
      </div>
    </div>
  );
}
