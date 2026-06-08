import { useState, useEffect, useCallback } from 'react';
import Auth from './components/Auth';
import Header from './components/Header';
import Game from './components/Game';
import Quests from './components/Quests';
import Leaderboard from './components/Leaderboard';
import Settings from './components/Settings';
import { user } from './api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('bb_token'));
  const [userData, setUserData] = useState(null);
  const [page, setPage] = useState('game');
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    if (!token) {
      setUserData(null);
      setLoading(false);
      return;
    }
    try {
      const data = await user.me();
      setUserData(data);
    } catch (e) {
      console.error(e);
      localStorage.removeItem('bb_token');
      setToken(null);
      setUserData(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleAuth = () => {
    setToken(localStorage.getItem('bb_token'));
  };

  const handleLogout = () => {
    localStorage.removeItem('bb_token');
    setToken(null);
    setUserData(null);
    setPage('game');
  };

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const data = await user.me();
      setUserData(data);
    } catch (e) {
      console.error(e);
    }
  }, [token]);

  if (loading && token) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-dark-900">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!token) {
    return <Auth onAuth={handleAuth} />;
  }

  return (
    <div className="h-screen flex flex-col relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-indigo-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-purple-600/10 rounded-full blur-[120px]" />
        <div className="absolute top-[40%] left-[60%] w-[30vw] h-[30vw] bg-pink-600/5 rounded-full blur-[100px]" />
      </div>
      <div className="relative z-10 flex flex-col h-full">
        <div className="flex-shrink-0">
          <Header
            userData={userData}
            coins={userData?.coins || 0}
            onLogout={handleLogout}
            onNavigate={setPage}
            currentPage={page}
          />
        </div>
        <main className={`flex-1 ${page === 'game' ? 'overflow-hidden' : 'overflow-y-auto pb-8'}`}>
          {page === 'game' && <Game userData={userData} onUserUpdate={refreshUser} />}
          {page === 'quests' && <Quests onUserUpdate={refreshUser} />}
          {page === 'leaderboard' && <Leaderboard />}
          {page === 'settings' && <Settings userData={userData} onUpdate={fetchUser} />}
        </main>
      </div>
    </div>
  );
}
