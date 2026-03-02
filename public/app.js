function headers() {
  const platform = document.getElementById('platform').value;
  const platformUserId = document.getElementById('platformUserId').value.trim();
  return {
    'Content-Type': 'application/json',
    'x-platform': platform,
    'x-platform-user-id': platformUserId
  };
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      ...headers(),
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

function setText(id, text, className = '') {
  const el = document.getElementById(id);
  el.textContent = text;
  el.className = className;
}

document.getElementById('loadToday').addEventListener('click', async () => {
  try {
    const data = await api('/api/game/today');
    setText(
      'todayStatus',
      `Раунд: ${data.roundDate} | Уже отправляли: ${data.guessedToday ? 'да' : 'нет'} | До следующего: ${data.secondsToNextRound} сек`,
      'ok'
    );
  } catch (e) {
    setText('todayStatus', e.message, 'err');
  }
});

document.getElementById('sendGuess').addEventListener('click', async () => {
  try {
    const guessNumber = Number(document.getElementById('guessInput').value);
    const data = await api('/api/game/guess', {
      method: 'POST',
      body: JSON.stringify({ guessNumber })
    });
    setText('guessMsg', `Принято. Ваше число: ${data.guessNumber}, расстояние: ${data.distance}`, 'ok');
  } catch (e) {
    setText('guessMsg', e.message, 'err');
  }
});

document.getElementById('loadBasic').addEventListener('click', async () => {
  try {
    const data = await api('/api/stats/basic');
    document.getElementById('basicOut').textContent = JSON.stringify(data, null, 2);
  } catch (e) {
    document.getElementById('basicOut').textContent = e.message;
  }
});

document.getElementById('donateBtn').addEventListener('click', async () => {
  try {
    const amount = Number(document.getElementById('donateAmount').value);
    const data = await api('/api/donate', {
      method: 'POST',
      body: JSON.stringify({ amount, currency: 'RUB' })
    });
    setText('donateMsg', `Донат сохранен. Расширенная статистика до ${data.extendedUntil}`, 'ok');
  } catch (e) {
    setText('donateMsg', e.message, 'err');
  }
});

document.getElementById('loadExtended').addEventListener('click', async () => {
  try {
    const data = await api('/api/stats/extended');
    document.getElementById('extendedOut').textContent = JSON.stringify(data, null, 2);
  } catch (e) {
    document.getElementById('extendedOut').textContent = e.message;
  }
});
