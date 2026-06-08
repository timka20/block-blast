import { useEffect, useState, useCallback, useRef } from 'react';
import { user, gameStateApi, reviveApi, rerollApi } from '../api';
import { useSounds } from '../hooks/useSounds';
import { RotateCcw, Zap, Coins, Trash2, RefreshCw } from 'lucide-react';

const GRID_SIZE = 8;

const THEMES = [
  {
    name: 'Неон',
    colors: ['bg-indigo-500', 'bg-pink-500', 'bg-emerald-500', 'bg-amber-500', 'bg-sky-500', 'bg-rose-500', 'bg-violet-500'],
    border: 'border-white/20',
    bg: 'bg-dark-800',
  },
  {
    name: 'Пастель',
    colors: ['bg-pink-300', 'bg-sky-300', 'bg-emerald-300', 'bg-amber-300', 'bg-violet-300', 'bg-teal-300', 'bg-orange-300'],
    border: 'border-white/30',
    bg: 'bg-slate-800',
  },
  {
    name: 'Золото',
    colors: ['bg-yellow-400', 'bg-orange-400', 'bg-amber-500', 'bg-red-400', 'bg-stone-400', 'bg-lime-500', 'bg-emerald-600'],
    border: 'border-amber-300/30',
    bg: 'bg-stone-900',
  },
  {
    name: 'Кибер',
    colors: ['bg-cyan-400', 'bg-fuchsia-400', 'bg-lime-400', 'bg-red-400', 'bg-blue-400', 'bg-yellow-300', 'bg-orange-500'],
    border: 'border-cyan-300/20',
    bg: 'bg-gray-900',
  },
];

const CLEAR_MESSAGES = [
  'Отлично!', 'Хорошо!', 'Великолепно!', 'Потрясающе!', 'Феноменально!',
  'Невероятно!', 'Браво!', 'Супер!', 'Блестяще!', 'Грандиозно!',
];

const SHAPES = [
  [[1]],
  [[1,1]],
  [[1],[1]],
  [[1,1,1]],
  [[1],[1],[1]],
  [[1,1],[1,0]],
  [[1,1],[0,1]],
  [[1,0],[1,1]],
  [[0,1],[1,1]],
  [[1,1,1,1]],
  [[1],[1],[1],[1]],
  [[1,1],[1,1]],
  [[1,0],[1,0],[1,1]],
  [[0,1],[0,1],[1,1]],
  [[1,1,1],[1,0,0]],
  [[1,1,1],[0,0,1]],
  [[1,1,0],[0,1,1]],
  [[0,1,1],[1,1,0]],
  [[1,1,1],[0,1,0]],
  [[1,1,1,1,1]],
  [[1],[1],[1],[1],[1]],
  [[1,1,1],[1,0,0],[1,0,0]],
  [[1,1,1],[0,0,1],[0,0,1]],
  [[1,1,1],[0,1,0],[0,1,0]],
  [[0,1,0],[1,1,1],[0,1,0]],
];

function randomShape() {
  const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  return {
    matrix: shape.map(r => [...r]),
    colorIndex: Math.floor(Math.random() * THEMES[0].colors.length),
  };
}

function generatePieces() {
  return [randomShape(), randomShape(), randomShape()];
}

function createEmptyBoard() {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
}

function canPlace(board, shape, r, c) {
  for (let i = 0; i < shape.length; i++) {
    for (let j = 0; j < shape[i].length; j++) {
      if (shape[i][j]) {
        const nr = r + i;
        const nc = c + j;
        if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) return false;
        if (board[nr][nc]) return false;
      }
    }
  }
  return true;
}

function placeShape(board, shape, r, c, colorIdx) {
  const newBoard = board.map(row => [...row]);
  for (let i = 0; i < shape.length; i++) {
    for (let j = 0; j < shape[i].length; j++) {
      if (shape[i][j]) {
        newBoard[r + i][c + j] = colorIdx + 1;
      }
    }
  }
  return newBoard;
}

function checkLines(board) {
  const rows = new Set();
  const cols = new Set();
  for (let r = 0; r < GRID_SIZE; r++) {
    if (board[r].every(v => v !== 0)) rows.add(r);
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (board[r][c] === 0) { full = false; break; }
    }
    if (full) cols.add(c);
  }
  return { rows, cols };
}

function clearLines(board, rows, cols) {
  const newBoard = board.map(row => [...row]);
  for (const r of rows) {
    for (let c = 0; c < GRID_SIZE; c++) newBoard[r][c] = 0;
  }
  for (const c of cols) {
    for (let r = 0; r < GRID_SIZE; r++) newBoard[r][c] = 0;
  }
  return newBoard;
}

function isBoardEmpty(board) {
  return board.every(row => row.every(v => v === 0));
}

function hasAnyValidMove(board, pieces) {
  for (const piece of pieces) {
    if (!piece) continue;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (canPlace(board, piece.matrix, r, c)) return true;
      }
    }
  }
  return false;
}

export default function Game({ userData, onUserUpdate }) {
  const [board, setBoard] = useState(createEmptyBoard);
  const [pieces, setPieces] = useState(generatePieces);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(userData?.high_score || 0);
  const [themeIndex, setThemeIndex] = useState(0);
  const [clearMessage, setClearMessage] = useState(null);
  const [gameOver, setGameOver] = useState(false);
  const [revived, setRevived] = useState(false);
  const [coins, setCoins] = useState(userData?.coins || 0);
  const [shake, setShake] = useState(false);
  const [clearAnim, setClearAnim] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [ghost, setGhost] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });

  const { playPlace, playClear, playFullClear, playGameOver } = useSounds();

  const boardElRef = useRef(null);
  const dragState = useRef({ active: false, pieceIndex: null, piece: null, offsetR: 0, offsetC: 0 });
  const stateRef = useRef({ board, pieces, score, themeIndex, revived, gameOver });

  useEffect(() => {
    stateRef.current = { board, pieces, score, themeIndex, revived, gameOver };
  }, [board, pieces, score, themeIndex, revived, gameOver]);

  const theme = THEMES[themeIndex % THEMES.length];

  useEffect(() => {
    setHighScore(userData?.high_score || 0);
    setCoins(userData?.coins || 0);
  }, [userData]);

  useEffect(() => {
    let mounted = true;
    gameStateApi.load().then(saved => {
      if (!mounted) return;
      if (saved && !saved.game_over) {
        setBoard(saved.board || createEmptyBoard());
        setPieces(saved.pieces || generatePieces());
        setScore(saved.score || 0);
        setThemeIndex(saved.theme_index || 0);
        setRevived(saved.revived || false);
        setGameOver(false);
      } else {
        setBoard(createEmptyBoard());
        setPieces(generatePieces());
        setScore(0);
        setThemeIndex(0);
        setRevived(false);
        setGameOver(false);
      }
      setLoading(false);
    }).catch(() => setLoading(false));
    return () => { mounted = false; };
  }, []);

  const saveState = useCallback(async (nextBoard, nextPieces, nextScore, nextTheme, nextRevived, nextGameOver, clearedBoard) => {
    try {
      await gameStateApi.save({
        board: nextBoard,
        pieces: nextPieces,
        score: nextScore,
        theme_index: nextTheme,
        revived: nextRevived,
        game_over: nextGameOver,
        clearedBoard: !!clearedBoard,
      });
      const me = await user.me().catch(() => null);
      if (me) {
        setHighScore(me.high_score);
        setCoins(me.coins);
        onUserUpdate?.();
      }
    } catch (e) {
      console.error('Save state failed', e);
    }
  }, [onUserUpdate]);

  const doPlace = useCallback(async (pieceIdx, r, c) => {
    const { board, pieces, score, themeIndex, revived } = stateRef.current;
    if (stateRef.current.gameOver) return false;
    const piece = pieces[pieceIdx];
    if (!piece) return false;

    if (!canPlace(board, piece.matrix, r, c)) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return false;
    }

    const newBoard = placeShape(board, piece.matrix, r, c, piece.colorIndex);
    const cellCount = piece.matrix.flat().filter(v => v).length;
    let newScore = score + cellCount * 10;
    let clearedBoard = false;

    const { rows, cols } = checkLines(newBoard);
    let finalBoard = newBoard;
    if (rows.size > 0 || cols.size > 0) {
      const lineCount = rows.size + cols.size;
      newScore += lineCount * 100 * lineCount;
      finalBoard = clearLines(newBoard, rows, cols);
      if (isBoardEmpty(finalBoard)) {
        newScore += 1000;
        clearedBoard = true;
        setClearAnim(true);
        setTimeout(() => setClearAnim(false), 800);
        const msg = CLEAR_MESSAGES[Math.floor(Math.random() * CLEAR_MESSAGES.length)];
        setClearMessage(msg);
        setTimeout(() => setClearMessage(null), 1500);
      }
    }

    const newPieces = [...pieces];
    newPieces[pieceIdx] = null;

    let nextGameOver = false;
    let nextPieces = newPieces;
    if (newPieces.every(p => p === null)) {
      nextPieces = generatePieces();
    } else if (!hasAnyValidMove(finalBoard, newPieces)) {
      nextGameOver = true;
      setToast('Нет мест куда вставить!');
      setTimeout(() => setToast(null), 2000);
    }

    const nextTheme = clearedBoard ? themeIndex + 1 : themeIndex;

    setBoard(finalBoard);
    setPieces(nextPieces);
    setScore(newScore);
    setGameOver(nextGameOver);
    if (clearedBoard) setThemeIndex(nextTheme);

    if (clearedBoard) playFullClear();
    else if (rows.size > 0 || cols.size > 0) playClear();
    else playPlace();

    if (nextGameOver) playGameOver();

    await saveState(finalBoard, nextPieces, newScore, nextTheme, revived, nextGameOver, clearedBoard);
    return true;
  }, [saveState, playPlace, playClear, playFullClear, playGameOver]);

  const handleRevive = async () => {
    if (coins < 50) return;
    try {
      const res = await reviveApi.use();
      setCoins(res.coins);
      onUserUpdate?.();
      const newPieces = generatePieces();
      const { board, score, themeIndex } = stateRef.current;
      let nextGameOver = false;
      if (!hasAnyValidMove(board, newPieces)) {
        nextGameOver = true;
        setGameOver(true);
        setToast('Нет мест куда вставить!');
        setTimeout(() => setToast(null), 2000);
      } else {
        setGameOver(false);
      }
      setPieces(newPieces);
      setRevived(true);
      await saveState(board, newPieces, score, themeIndex, true, nextGameOver, false);
    } catch (e) {
      alert(e.message);
    }
  };

  const handleReroll = async () => {
    if (coins < 50) return;
    try {
      const res = await rerollApi.use();
      setCoins(res.coins);
      onUserUpdate?.();
      const newPieces = generatePieces();
      const { board, score, themeIndex, revived } = stateRef.current;
      let nextGameOver = false;
      if (!hasAnyValidMove(board, newPieces)) {
        nextGameOver = true;
        setGameOver(true);
        setToast('Нет мест куда вставить!');
        setTimeout(() => setToast(null), 2000);
      } else {
        setGameOver(false);
      }
      setPieces(newPieces);
      await saveState(board, newPieces, score, themeIndex, revived, nextGameOver, false);
    } catch (e) {
      alert(e.message);
    }
  };

  const handleRestart = async () => {
    const empty = createEmptyBoard();
    const fresh = generatePieces();
    setBoard(empty);
    setPieces(fresh);
    setScore(0);
    setGameOver(false);
    setRevived(false);
    setThemeIndex(0);
    await gameStateApi.reset().catch(() => {});
    await saveState(empty, fresh, 0, 0, false, false, false);
  };

  const updateGhost = useCallback((clientX, clientY) => {
    const ds = dragState.current;
    if (!ds.active || !boardElRef.current) { setGhost(null); return; }
    const rect = boardElRef.current.getBoundingClientRect();
    const cellSize = rect.width / GRID_SIZE;
    const gridC = Math.round((clientX - rect.left) / cellSize) - ds.offsetC;
    const gridR = Math.round((clientY - rect.top) / cellSize) - ds.offsetR;
    setGhost({ r: gridR, c: gridC, piece: ds.piece });
  }, []);

  const onPointerMove = useCallback((e) => {
    const ds = dragState.current;
    if (!ds.active) return;
    if (e.cancelable) e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setDragPos({ x: clientX, y: clientY });
    updateGhost(clientX, clientY);
  }, [updateGhost]);

  const endDrag = useCallback((clientX, clientY) => {
    const ds = dragState.current;
    if (!ds.active) return;

    ds.active = false;
    setDragging(false);
    setGhost(null);

    if (boardElRef.current) {
      const rect = boardElRef.current.getBoundingClientRect();
      const cellSize = rect.width / GRID_SIZE;
      const c = Math.round((clientX - rect.left) / cellSize) - ds.offsetC;
      const r = Math.round((clientY - rect.top) / cellSize) - ds.offsetR;
      doPlace(ds.pieceIndex, r, c);
    }
  }, [doPlace]);

  const onPointerUp = useCallback((e) => {
    const clientX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
    const clientY = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
    endDrag(clientX, clientY);
  }, [endDrag]);

  useEffect(() => {
    if (!dragging) return;
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    window.addEventListener('touchmove', onPointerMove, { passive: false });
    window.addEventListener('touchend', onPointerUp);
    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
    };
  }, [dragging, onPointerMove, onPointerUp]);

  const startDrag = (pieceIdx, clientX, clientY) => {
    const piece = stateRef.current.pieces[pieceIdx];
    if (!piece || stateRef.current.gameOver) return;

    const el = document.getElementById(`piece-${pieceIdx}`);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cols = piece.matrix[0].length;
    const rows = piece.matrix.length;
    const cellW = rect.width / cols;
    const cellH = rect.height / rows;
    const offsetC = Math.floor((clientX - rect.left) / cellW);
    const offsetR = Math.floor((clientY - rect.top) / cellH);

    dragState.current = {
      active: true,
      pieceIndex: pieceIdx,
      piece,
      offsetR: Math.max(0, Math.min(rows - 1, offsetR)),
      offsetC: Math.max(0, Math.min(cols - 1, offsetC)),
    };
    setDragging(true);
    setDragPos({ x: clientX, y: clientY });
    updateGhost(clientX, clientY);
  };

  const renderGhost = () => {
    if (!ghost) return null;
    const { r, c, piece } = ghost;
    const valid = canPlace(stateRef.current.board, piece.matrix, r, c);
    const cells = [];
    for (let i = 0; i < piece.matrix.length; i++) {
      for (let j = 0; j < piece.matrix[i].length; j++) {
        if (piece.matrix[i][j]) {
          cells.push({ r: r + i, c: c + j });
        }
      }
    }
    return cells.map(({ r, c }, idx) => (
      <div
        key={idx}
        className={`absolute pointer-events-none ${valid ? 'opacity-60' : 'opacity-30'}`}
        style={{
          top: `${(r / GRID_SIZE) * 100}%`,
          left: `${(c / GRID_SIZE) * 100}%`,
          width: `${100 / GRID_SIZE}%`,
          height: `${100 / GRID_SIZE}%`,
          padding: '2px',
        }}
      >
        <div className={`w-full h-full rounded-md ${valid ? 'bg-white' : 'bg-red-500'} shadow-lg`} />
      </div>
    ));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const cellSizeClass = 'w-10 h-10 sm:w-12 sm:h-12';

  return (
    <div className="flex flex-col items-center px-2 py-4 animate-fade-in max-w-2xl mx-auto select-none h-full overflow-hidden">
      <div className="w-full flex items-center justify-between mb-4 glass-strong rounded-2xl px-4 py-3 neon-glow">
        <div>
          <div className="text-xs text-gray-400">Счёт</div>
          <div className="text-2xl font-bold text-white">{score.toLocaleString()}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-400">Рекорд</div>
          <div className="text-xl font-bold text-indigo-300">{highScore.toLocaleString()}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-400">Тема</div>
          <div className="text-sm font-medium text-purple-300">{theme.name}</div>
        </div>
      </div>

      {clearMessage && (
        <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none animate-pop">
          <div className="glass-strong px-8 py-4 rounded-3xl border border-amber-400/30 shadow-2xl shadow-amber-400/20">
            <div className="text-3xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-500 text-center">
              {clearMessage}
            </div>
            <div className="text-center text-amber-200/70 text-sm mt-1">Поле очищено!</div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none animate-pop">
          <div className="glass-strong px-8 py-4 rounded-3xl border border-red-500/30 shadow-2xl shadow-red-500/20">
            <div className="text-2xl sm:text-4xl font-black text-red-400 text-center">
              {toast}
            </div>
          </div>
        </div>
      )}

      <div
        ref={boardElRef}
        className={`relative grid grid-cols-8 gap-1 p-2 rounded-xl border-2 transition-all duration-300 ${theme.border} ${theme.bg} ${shake ? 'animate-shake' : ''} ${clearAnim ? 'scale-105' : 'scale-100'}`}
        style={{ touchAction: 'none' }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => (
            <div
              key={`${r}-${c}`}
              className={`${cellSizeClass} rounded-md border border-white/5 transition-colors duration-200 ${
                cell ? `${theme.colors[(cell - 1) % theme.colors.length]} shadow-inner` : 'bg-dark-900/50'
              }`}
            />
          ))
        )}
        {renderGhost()}
      </div>

      {dragging && (
        <div
          className="fixed z-50 pointer-events-none opacity-90"
          style={{
            left: dragPos.x - (dragState.current.offsetC * 40 + 20),
            top: dragPos.y - (dragState.current.offsetR * 40 + 20),
          }}
        >
          <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${dragState.current.piece.matrix[0].length}, 40px)` }}>
            {dragState.current.piece.matrix.map((row, ri) =>
              row.map((cell, ci) => (
                <div
                  key={`${ri}-${ci}`}
                  className={`w-10 h-10 rounded-sm ${cell ? theme.colors[dragState.current.piece.colorIndex % theme.colors.length] : 'bg-transparent'} shadow-xl border border-white/10`}
                />
              ))
            )}
          </div>
        </div>
      )}

      <div className="mt-6 flex items-end justify-center gap-4 sm:gap-8 min-h-[120px]" style={{ touchAction: 'none' }}>
        {pieces.map((piece, idx) => {
          if (!piece) return <div key={idx} className="w-24 h-24" />;
          return (
            <div
              id={`piece-${idx}`}
              key={idx}
              onMouseDown={(e) => startDrag(idx, e.clientX, e.clientY)}
              onTouchStart={(e) => {
                if (e.cancelable) e.preventDefault();
                const touch = e.touches[0];
                startDrag(idx, touch.clientX, touch.clientY);
              }}
              className="p-3 rounded-xl transition-all cursor-grab active:cursor-grabbing hover:scale-105 bg-dark-800 border border-white/10 shadow-lg"
              style={{ touchAction: 'none' }}
            >
              <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${piece.matrix[0].length}, min-content)` }}>
                {piece.matrix.map((row, ri) =>
                  row.map((cell, ci) => (
                    <div
                      key={`${ri}-${ci}`}
                      className={`w-7 h-7 sm:w-9 sm:h-9 rounded-sm ${cell ? theme.colors[piece.colorIndex % theme.colors.length] : 'bg-transparent'}`}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 text-xs text-gray-500 text-center">
        Перетащите блок на сетку, чтобы разместить
      </div>

      {gameOver && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 flex items-center justify-center px-4 animate-fade-in">
          <div className="glass-strong rounded-3xl p-6 w-full max-w-sm text-center border border-red-500/20 neon-glow">
            <h2 className="text-3xl font-black mb-2 text-red-400">Игра окончена</h2>
            <p className="text-gray-300 mb-4">Вы набрали <span className="font-bold text-white">{score.toLocaleString()}</span> очков</p>
            <p className="text-sm text-gray-400 mb-6">{score >= highScore ? 'Новый рекорд!' : `Рекорд: ${highScore.toLocaleString()}`}</p>

            <div className="flex flex-col gap-3">
              <button
                onClick={handleRevive}
                disabled={coins < 50}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 transition-all font-bold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Zap size={18} /> Возродиться за 50 <Coins size={16} />
              </button>
              <button
                onClick={handleRestart}
                className="w-full py-3 rounded-xl bg-dark-700 hover:bg-dark-600 border border-white/10 transition-all font-medium flex items-center justify-center gap-2"
              >
                <RotateCcw size={18} /> Новая игра
              </button>
            </div>
          </div>
        </div>
      )}

      {!gameOver && (
        <div className="mt-4 flex gap-3 flex-wrap justify-center">
          <button
            onClick={handleRestart}
            className="px-4 py-2 rounded-lg bg-dark-800 hover:bg-dark-700 border border-white/10 text-sm flex items-center gap-2 transition-colors"
          >
            <Trash2 size={16} /> Сбросить
          </button>
          <button
            onClick={handleReroll}
            disabled={coins < 50}
            className="px-4 py-2 rounded-lg bg-dark-800 hover:bg-dark-700 border border-white/10 text-sm flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RefreshCw size={16} /> Перегенерировать (50 <Coins size={14} />)
          </button>
        </div>
      )}
    </div>
  );
}
