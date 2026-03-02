import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { URL } from 'node:url';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'db.json');

function loadDb() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = { users: [], rounds: [], guesses: [], donations: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveDb(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

function utcDateString(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function nextUtcMidnight() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
}

function secondsToNextRound() {
  return Math.floor((nextUtcMidnight().getTime() - Date.now()) / 1000);
}

function todayRound(db) {
  const date = utcDateString();
  let round = db.rounds.find((r) => r.round_date === date);
  if (!round) {
    round = {
      round_date: date,
      secret_number: Math.floor(Math.random() * 100) + 1,
      created_at: new Date().toISOString()
    };
    db.rounds.push(round);
    saveDb(db);
  }
  return round;
}

function getUser(db, platform, platformUserId) {
  let user = db.users.find((u) => u.platform === platform && u.platform_user_id === platformUserId);
  if (!user) {
    user = {
      id: crypto.randomUUID(),
      platform,
      platform_user_id: platformUserId,
      created_at: new Date().toISOString(),
      extended_stats_enabled: false,
      extended_until: null
    };
    db.users.push(user);
    saveDb(db);
  }
  return user;
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function parseBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) req.destroy();
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
  });
}

function auth(req, db, urlObj) {
  const platform = req.headers['x-platform'] || urlObj.searchParams.get('platform');
  const platformUserId = req.headers['x-platform-user-id'] || urlObj.searchParams.get('platformUserId');
  if (!platform || !platformUserId) return { error: 'Provide x-platform and x-platform-user-id headers.' };
  return { user: getUser(db, String(platform), String(platformUserId)) };
}

function serveStatic(req, res, pathname) {
  const file = pathname === '/' ? '/index.html' : pathname;
  const full = path.join(ROOT, 'public', file);
  if (!full.startsWith(path.join(ROOT, 'public')) || !fs.existsSync(full)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(full);
  const type = ext === '.html' ? 'text/html; charset=utf-8' : ext === '.js' ? 'application/javascript; charset=utf-8' : 'text/plain';
  res.writeHead(200, { 'Content-Type': type });
  res.end(fs.readFileSync(full));
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const { pathname } = urlObj;

  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, service: 'lucky-mvp' });
  }

  if (pathname.startsWith('/api/')) {
    const db = loadDb();
    const a = auth(req, db, urlObj);
    if (a.error) return sendJson(res, 400, { error: a.error });
    const { user } = a;

    if (pathname === '/api/game/today' && req.method === 'GET') {
      const round = todayRound(db);
      const guess = db.guesses.find((g) => g.user_id === user.id && g.round_date === round.round_date);
      return sendJson(res, 200, {
        roundDate: round.round_date,
        range: { min: 1, max: 100 },
        guessedToday: Boolean(guess),
        secondsToNextRound: secondsToNextRound(),
        nextRoundAtUtc: nextUtcMidnight().toISOString()
      });
    }

    if (pathname === '/api/game/guess' && req.method === 'POST') {
      const body = await parseBody(req);
      const guessNumber = Number(body.guessNumber);
      if (!Number.isInteger(guessNumber) || guessNumber < 1 || guessNumber > 100) {
        return sendJson(res, 400, { error: 'guessNumber must be an integer in range 1..100.' });
      }
      const round = todayRound(db);
      const existing = db.guesses.find((g) => g.user_id === user.id && g.round_date === round.round_date);
      if (existing) return sendJson(res, 409, { error: 'Guess for today already exists.', guess: existing });

      const distance = Math.abs(round.secret_number - guessNumber);
      const record = {
        id: crypto.randomUUID(),
        user_id: user.id,
        round_date: round.round_date,
        guess_number: guessNumber,
        distance,
        created_at: new Date().toISOString()
      };
      db.guesses.push(record);
      saveDb(db);
      return sendJson(res, 201, { message: 'Guess accepted.', roundDate: round.round_date, guessNumber, distance });
    }

    if (pathname === '/api/game/result' && req.method === 'GET') {
      const date = String(urlObj.searchParams.get('date') || utcDateString());
      const round = db.rounds.find((r) => r.round_date === date);
      if (!round) return sendJson(res, 404, { error: 'Round not found for date.' });
      const guess = db.guesses.find((g) => g.user_id === user.id && g.round_date === date);
      if (!guess) return sendJson(res, 404, { error: 'No guess from user for this date.' });

      return sendJson(res, 200, {
        roundDate: date,
        yourNumber: guess.guess_number,
        secretNumber: round.secret_number,
        distance: guess.distance,
        isExact: guess.distance === 0
      });
    }

    if (pathname === '/api/stats/basic' && req.method === 'GET') {
      const userGuesses = db.guesses.filter((g) => g.user_id === user.id);
      const totalAttempts = userGuesses.length;
      const wins = userGuesses.filter((g) => g.distance === 0).length;
      const bestDistance = userGuesses.length ? Math.min(...userGuesses.map((g) => g.distance)) : null;
      return sendJson(res, 200, { totalAttempts, wins, bestDistance });
    }

    if (pathname === '/api/stats/extended' && req.method === 'GET') {
      const enabled = user.extended_stats_enabled && (!user.extended_until || new Date(user.extended_until) > new Date());
      if (!enabled) return sendJson(res, 403, { error: 'Extended stats require donation.' });
      const userGuesses = db.guesses.filter((g) => g.user_id === user.id).sort((a, b) => a.round_date.localeCompare(b.round_date));
      const exact = userGuesses.filter((g) => g.distance === 0).length;
      const almost = userGuesses.filter((g) => g.distance > 0 && g.distance <= 3).length;
      const total = userGuesses.length || 1;
      return sendJson(res, 200, {
        totalDaysPlayed: userGuesses.length,
        exactHitRate: Number(((exact / total) * 100).toFixed(2)),
        almostHitRate: Number(((almost / total) * 100).toFixed(2)),
        history: userGuesses.map((g) => ({ date: g.round_date, guessNumber: g.guess_number, distance: g.distance }))
      });
    }

    if (pathname === '/api/donate' && req.method === 'POST') {
      const body = await parseBody(req);
      const amount = Number(body.amount || 0);
      const currency = String(body.currency || 'RUB');
      if (amount <= 0) return sendJson(res, 400, { error: 'amount must be > 0' });
      const donation = {
        id: crypto.randomUUID(),
        user_id: user.id,
        amount,
        currency,
        status: 'succeeded',
        created_at: new Date().toISOString()
      };
      user.extended_stats_enabled = true;
      const until = new Date();
      until.setUTCDate(until.getUTCDate() + 30);
      user.extended_until = until.toISOString();
      db.donations.push(donation);
      saveDb(db);
      return sendJson(res, 201, {
        message: 'Donation saved. Extended stats enabled for 30 days.',
        donation,
        extendedUntil: user.extended_until
      });
    }

    return sendJson(res, 404, { error: 'API route not found' });
  }

  return serveStatic(req, res, pathname);
});

const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => {
  console.log(`Lucky MVP server started on http://localhost:${PORT}`);
});
