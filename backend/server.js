import express from 'express';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 45455;

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'base.db');
const db = await open({
  filename: dbPath,
  driver: sqlite3.Database
});

await db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE,
    password_hash TEXT,
    display_name TEXT,
    coins INTEGER DEFAULT 0,
    high_score INTEGER DEFAULT 0,
    total_score INTEGER DEFAULT 0,
    games_played INTEGER DEFAULT 0,
    revives_used INTEGER DEFAULT 0,
    boards_cleared INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`);

try {
  await db.exec(`ALTER TABLE players ADD COLUMN display_name TEXT`);
} catch (e) {
}

await db.exec(`

  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_token TEXT NOT NULL,
    score INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS quests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT NOT NULL,
    target INTEGER NOT NULL,
    reward INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS player_quests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_token TEXT NOT NULL,
    quest_id INTEGER NOT NULL,
    progress INTEGER DEFAULT 0,
    completed INTEGER DEFAULT 0,
    claimed INTEGER DEFAULT 0,
    UNIQUE(player_token, quest_id)
  );

  CREATE TABLE IF NOT EXISTS game_states (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_token TEXT UNIQUE NOT NULL,
    board TEXT NOT NULL,
    pieces TEXT NOT NULL,
    score INTEGER DEFAULT 0,
    theme_index INTEGER DEFAULT 0,
    revived INTEGER DEFAULT 0,
    game_over INTEGER DEFAULT 0,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const questCount = await db.get(`SELECT COUNT(*) as count FROM quests`);
if (questCount.count === 0) {
  const quests = [
    { title: 'Первые шаги', description: 'Наберите 1000 очков за игру', type: 'high_score', target: 1000, reward: 10 },
    { title: 'Новичок', description: 'Наберите 2500 очков за игру', type: 'high_score', target: 2500, reward: 15 },
    { title: 'Уверенный игрок', description: 'Наберите 5000 очков за игру', type: 'high_score', target: 5000, reward: 25 },
    { title: 'Мастер блоков', description: 'Наберите 10000 очков за игру', type: 'high_score', target: 10000, reward: 50 },
    { title: 'Легенда', description: 'Наберите 25000 очков за игру', type: 'high_score', target: 25000, reward: 100 },
    { title: 'Бог блоков', description: 'Наберите 50000 очков за игру', type: 'high_score', target: 50000, reward: 200 },
    { title: 'Идеальная чистка', description: 'Полностью очистите поле 1 раз', type: 'clear', target: 1, reward: 20 },
    { title: 'Чистильщик', description: 'Полностью очистите поле 3 раза', type: 'clear', target: 3, reward: 40 },
    { title: 'Абсолют', description: 'Полностью очистите поле 5 раз', type: 'clear', target: 5, reward: 60 },
    { title: 'Перфекционист', description: 'Полностью очистите поле 10 раз', type: 'clear', target: 10, reward: 150 },
    { title: 'Второй шанс', description: 'Возродитесь 1 раз', type: 'revive', target: 1, reward: 15 },
    { title: 'Феникс', description: 'Возродитесь 3 раза', type: 'revive', target: 3, reward: 30 },
    { title: 'Бессмертный', description: 'Возродитесь 5 раз', type: 'revive', target: 5, reward: 60 },
    { title: 'Первая игра', description: 'Сыграйте 1 игру', type: 'games', target: 1, reward: 5 },
    { title: 'Опытный воин', description: 'Сыграйте 5 игр', type: 'games', target: 5, reward: 20 },
    { title: 'Ветеран', description: 'Сыграйте 10 игр', type: 'games', target: 10, reward: 40 },
    { title: 'Аддикт', description: 'Сыграйте 25 игр', type: 'games', target: 25, reward: 100 },
    { title: 'Завсегдатай', description: 'Сыграйте 50 игр', type: 'games', target: 50, reward: 250 },
    { title: 'Кошелёк', description: 'Заработайте 100 коинов всего', type: 'coins', target: 100, reward: 20 },
    { title: 'Богатей', description: 'Заработайте 200 коинов всего', type: 'coins', target: 200, reward: 50 },
    { title: 'Миллионер', description: 'Заработайте 500 коинов всего', type: 'coins', target: 500, reward: 100 },
    { title: 'Криптовалютчик', description: 'Заработайте 1000 коинов всего', type: 'coins', target: 1000, reward: 200 },
    { title: 'Магнат', description: 'Заработайте 5000 коинов всего', type: 'coins', target: 5000, reward: 1000 },
  ];
  for (const q of quests) {
    await db.run(
      `INSERT INTO quests (title, description, type, target, reward) VALUES (?, ?, ?, ?, ?)`,
      [q.title, q.description, q.type, q.target, q.reward]
    );
  }
}

async function initPlayerQuests(token) {
  const quests = await db.all(`SELECT id FROM quests`);
  for (const q of quests) {
    await db.run(
      `INSERT OR IGNORE INTO player_quests (player_token, quest_id, progress, completed, claimed) VALUES (?, ?, 0, 0, 0)`,
      [token, q.id]
    );
  }
}

async function getAuthPlayer(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7);
  const player = await db.get(`SELECT * FROM players WHERE token = ?`, [token]);
  return player || null;
}

async function updateQuestProgress(token, type, value) {
  const quests = await db.all(`SELECT * FROM quests WHERE type = ?`, [type]);
  for (const q of quests) {
    const pq = await db.get(`SELECT * FROM player_quests WHERE player_token = ? AND quest_id = ?`, [token, q.id]);
    if (!pq || pq.completed) continue;
    let newProgress = value;
    if (type === 'high_score') {
      newProgress = Math.max(pq.progress, value);
    } else if (type === 'coins') {
      newProgress = value;
    } else {
      newProgress = pq.progress + value;
    }
    const completed = newProgress >= q.target ? 1 : 0;
    await db.run(
      `UPDATE player_quests SET progress = ?, completed = ? WHERE player_token = ? AND quest_id = ?`,
      [newProgress, completed, token, q.id]
    );
  }
}

const router = express.Router();

router.post('/auth/guest', async (req, res) => {
  const token = uuidv4();
  await db.run(`INSERT INTO players (token) VALUES (?)`, [token]);
  await initPlayerQuests(token);
  res.json({ token });
});

router.post('/auth/register', async (req, res) => {
  const { username, password, display_name } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  const exists = await db.get(`SELECT id FROM players WHERE username = ?`, [username]);
  if (exists) return res.status(409).json({ error: 'Username already taken' });
  const hash = await bcrypt.hash(password, 10);
  const token = uuidv4();
  await db.run(
    `INSERT INTO players (token, username, password_hash, display_name) VALUES (?, ?, ?, ?)`,
    [token, username, hash, display_name || username]
  );
  await initPlayerQuests(token);
  const player = await db.get(`SELECT token, username, display_name, coins, high_score FROM players WHERE id = last_insert_rowid()`);
  res.json(player);
});

router.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  const player = await db.get(`SELECT * FROM players WHERE username = ?`, [username]);
  if (!player) return res.status(401).json({ error: 'Invalid credentials' });
  const valid = await bcrypt.compare(password, player.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
  res.json({ token: player.token, username: player.username, display_name: player.display_name, coins: player.coins, high_score: player.high_score });
});

router.get('/me', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  res.json({
    username: player.username,
    display_name: player.display_name,
    coins: player.coins,
    high_score: player.high_score,
    total_score: player.total_score,
    games_played: player.games_played,
    boards_cleared: player.boards_cleared,
    revives_used: player.revives_used,
  });
});

router.get('/game-state', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  const state = await db.get(`SELECT * FROM game_states WHERE player_token = ?`, [player.token]);
  if (!state) return res.json(null);
  res.json({
    board: JSON.parse(state.board),
    pieces: JSON.parse(state.pieces),
    score: state.score,
    theme_index: state.theme_index,
    revived: !!state.revived,
    game_over: !!state.game_over,
  });
});

router.post('/auth/link', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  if (player.username) return res.status(400).json({ error: 'Account already linked' });
  const { username, password, display_name } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  const exists = await db.get(`SELECT id FROM players WHERE username = ?`, [username]);
  if (exists) return res.status(409).json({ error: 'Username already taken' });
  const hash = await bcrypt.hash(password, 10);
  await db.run(
    `UPDATE players SET username = ?, password_hash = ?, display_name = ? WHERE token = ?`,
    [username, hash, display_name || username, player.token]
  );
  const updated = await db.get(`SELECT token, username, display_name, coins, high_score FROM players WHERE token = ?`, [player.token]);
  res.json(updated);
});

router.post('/profile', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  const { display_name } = req.body;
  if (display_name === undefined || display_name === null) return res.status(400).json({ error: 'display_name required' });
  await db.run(`UPDATE players SET display_name = ? WHERE token = ?`, [display_name, player.token]);
  res.json({ success: true, display_name });
});

router.post('/game-state', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  const { board, pieces, score, theme_index, revived, game_over, clearedBoard } = req.body;
  const s = Number(score) || 0;

  if (s > player.high_score) {
    await db.run(`UPDATE players SET high_score = ? WHERE token = ?`, [s, player.token]);
    await db.run(`INSERT INTO scores (player_token, score) VALUES (?, ?)`, [player.token, s]);
    await updateQuestProgress(player.token, 'high_score', s);
  }

  const prevState = await db.get(`SELECT game_over FROM game_states WHERE player_token = ?`, [player.token]);
  const wasOver = prevState ? !!prevState.game_over : false;
  if (game_over && !wasOver) {
    await db.run(`UPDATE players SET total_score = total_score + ?, games_played = games_played + 1 WHERE token = ?`, [s, player.token]);
    await updateQuestProgress(player.token, 'games', 1);
  }

  if (clearedBoard) {
    await db.run(`UPDATE players SET boards_cleared = boards_cleared + 1 WHERE token = ?`, [player.token]);
    await updateQuestProgress(player.token, 'clear', 1);
  }
  if (revived) {
    await db.run(`UPDATE players SET revives_used = revives_used + 1 WHERE token = ?`, [player.token]);
    await updateQuestProgress(player.token, 'revive', 1);
  }

  await db.run(
    `INSERT INTO game_states (player_token, board, pieces, score, theme_index, revived, game_over)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(player_token) DO UPDATE SET
       board=excluded.board,
       pieces=excluded.pieces,
       score=excluded.score,
       theme_index=excluded.theme_index,
       revived=excluded.revived,
       game_over=excluded.game_over,
       updated_at=CURRENT_TIMESTAMP`,
    [player.token, JSON.stringify(board), JSON.stringify(pieces), s, theme_index || 0, revived ? 1 : 0, game_over ? 1 : 0]
  );

  res.json({ success: true });
});

router.delete('/game-state', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  await db.run(`DELETE FROM game_states WHERE player_token = ?`, [player.token]);
  res.json({ success: true });
});

router.get('/leaderboard', async (req, res) => {
  const rows = await db.all(
    `SELECT username, display_name, high_score, total_score, coins FROM players ORDER BY high_score DESC LIMIT 20`
  );
  res.json(rows.map(r => ({
    username: r.username || 'Гость',
    display_name: r.display_name,
    high_score: r.high_score,
    total_score: r.total_score,
    coins: r.coins
  })));
});

router.get('/quests', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  await initPlayerQuests(player.token);
  const rows = await db.all(
    `SELECT q.*, pq.progress, pq.completed, pq.claimed
     FROM quests q
     JOIN player_quests pq ON q.id = pq.quest_id
     WHERE pq.player_token = ?
     ORDER BY q.id`,
    [player.token]
  );
  res.json(rows);
});

router.post('/quests/claim', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  const { questId } = req.body;
  const pq = await db.get(
    `SELECT pq.*, q.reward FROM player_quests pq JOIN quests q ON pq.quest_id = q.id WHERE pq.player_token = ? AND pq.quest_id = ?`,
    [player.token, questId]
  );
  if (!pq) return res.status(404).json({ error: 'Quest not found' });
  if (!pq.completed) return res.status(400).json({ error: 'Quest not completed' });
  if (pq.claimed) return res.status(400).json({ error: 'Reward already claimed' });

  await db.run(`UPDATE players SET coins = coins + ? WHERE token = ?`, [pq.reward, player.token]);
  await db.run(`UPDATE player_quests SET claimed = 1 WHERE player_token = ? AND quest_id = ?`, [player.token, questId]);

  const updatedPlayer = await db.get(`SELECT coins FROM players WHERE token = ?`, [player.token]);
  await updateQuestProgress(player.token, 'coins', updatedPlayer.coins);

  res.json({ success: true, reward: pq.reward, coins: updatedPlayer.coins });
});

router.post('/revive', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  const COST = 50;
  if (player.coins < COST) return res.status(400).json({ error: 'Not enough coins' });

  await db.run(`UPDATE players SET coins = coins - ? WHERE token = ?`, [COST, player.token]);
  const updated = await db.get(`SELECT coins FROM players WHERE token = ?`, [player.token]);
  res.json({ success: true, coins: updated.coins });
});

router.post('/reroll', async (req, res) => {
  const player = await getAuthPlayer(req);
  if (!player) return res.status(401).json({ error: 'Unauthorized' });
  const COST = 50;
  if (player.coins < COST) return res.status(400).json({ error: 'Not enough coins' });

  await db.run(`UPDATE players SET coins = coins - ? WHERE token = ?`, [COST, player.token]);
  const updated = await db.get(`SELECT coins FROM players WHERE token = ?`, [player.token]);
  res.json({ success: true, coins: updated.coins });
});

app.use('/tetris-api', router);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Block Blast API running on port ${PORT}`);
});
