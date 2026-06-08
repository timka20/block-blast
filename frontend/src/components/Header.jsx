import { useState } from 'react';
import { Trophy, Coins, User, LogOut, Menu, X } from 'lucide-react';

export default function Header({ userData, coins, onLogout, onNavigate, currentPage }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="glass-strong sticky top-0 z-50 px-4 py-3">
      <div className="max-w-2xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/tetris/icon-192.png" alt="Block Blast" className="w-8 h-8 rounded-lg shadow-lg shadow-indigo-500/30" />
          <span className="font-bold text-lg hidden sm:block">Block Blast</span>
        </div>

        <div className="flex items-center gap-3">
          {userData && (
            <>
              <div className="flex items-center gap-1.5 text-amber-400 bg-amber-400/10 px-3 py-1.5 rounded-full text-sm font-medium backdrop-blur-sm border border-amber-400/10">
                <Coins size={14} />
                <span>{coins}</span>
              </div>
              <div className="flex items-center gap-1.5 text-indigo-300 bg-indigo-500/10 px-3 py-1.5 rounded-full text-sm font-medium backdrop-blur-sm border border-indigo-400/10">
                <Trophy size={14} />
                <span>{userData.high_score || 0}</span>
              </div>
            </>
          )}

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2 rounded-lg bg-dark-700 hover:bg-dark-600 transition-colors"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="max-w-2xl mx-auto mt-3 pb-1 animate-fade-in">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => { onNavigate('game'); setMenuOpen(false); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${currentPage === 'game' ? 'bg-indigo-600 text-white' : 'bg-dark-700 text-gray-300 hover:bg-dark-600'}`}
            >
              Игра
            </button>
            <button
              onClick={() => { onNavigate('quests'); setMenuOpen(false); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${currentPage === 'quests' ? 'bg-indigo-600 text-white' : 'bg-dark-700 text-gray-300 hover:bg-dark-600'}`}
            >
              Квесты
            </button>
            <button
              onClick={() => { onNavigate('leaderboard'); setMenuOpen(false); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${currentPage === 'leaderboard' ? 'bg-indigo-600 text-white' : 'bg-dark-700 text-gray-300 hover:bg-dark-600'}`}
            >
              Топ
            </button>
            <button
              onClick={() => { onNavigate('settings'); setMenuOpen(false); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${currentPage === 'settings' ? 'bg-indigo-600 text-white' : 'bg-dark-700 text-gray-300 hover:bg-dark-600'}`}
            >
              Настройки
            </button>
            <button
              onClick={() => { onLogout(); setMenuOpen(false); }}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all flex items-center gap-1"
            >
              <LogOut size={14} /> Выйти
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
