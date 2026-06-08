const API_BASE = '/tetris-api';

function getToken() {
  return localStorage.getItem('bb_token');
}

async function api(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const auth = {
  guest: () => api('/auth/guest', { method: 'POST' }),
  register: (username, password, display_name) => api('/auth/register', { method: 'POST', body: JSON.stringify({ username, password, display_name }) }),
  login: (username, password) => api('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  link: (username, password, display_name) => api('/auth/link', { method: 'POST', body: JSON.stringify({ username, password, display_name }) }),
};

export const user = {
  me: () => api('/me'),
  leaderboard: () => api('/leaderboard'),
};

export const profile = {
  update: (display_name) => api('/profile', { method: 'POST', body: JSON.stringify({ display_name }) }),
};

export const gameStateApi = {
  load: () => api('/game-state'),
  save: (state) => api('/game-state', { method: 'POST', body: JSON.stringify(state) }),
  reset: () => api('/game-state', { method: 'DELETE' }),
};

export const questsApi = {
  list: () => api('/quests'),
  claim: (questId) => api('/quests/claim', { method: 'POST', body: JSON.stringify({ questId }) }),
};

export const reviveApi = {
  use: () => api('/revive', { method: 'POST' }),
};

export const rerollApi = {
  use: () => api('/reroll', { method: 'POST' }),
};
