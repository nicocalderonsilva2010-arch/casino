(() => {
  const dialog = document.getElementById('balance-dialog');
  const form = dialog.querySelector('.balance-modal');
  const amountInput = document.getElementById('balance-amount');
  const error = document.getElementById('balance-error');
  const storageKey = 'purobr.demoBalance';
  const rankingKey = 'nexus.demoRanking';
  const seedRanking = [
    { name: 'Outts', wagered: 42000000, delta: 3000000 },
    { name: 'Spirloz', wagered: 26100000, delta: -19800000 },
    { name: 'NoteCruek', wagered: 14300000, delta: 10600000 },
    { name: 'elmanxy', wagered: 2700000, delta: -288400 },
    { name: 'josenm11gamer', wagered: 2650000, delta: -25900 },
    { name: 'Mrjuan234', wagered: 2580000, delta: 24500 }
  ];
  let saved = NaN;
  try { saved = Number(localStorage.getItem(storageKey)); } catch (_) { /* storage may be disabled in private mode */ }
  let balance = Number.isFinite(saved) && saved >= 0 ? saved : 6.89;

  const money = value => '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const persistBalance = () => {
    try { localStorage.setItem(storageKey, String(balance)); } catch (_) { /* balance remains available for this session */ }
    renderBalance();
  };
  const renderBalance = () => document.querySelectorAll('[data-balance-display]').forEach(node => node.textContent = money(balance));
  renderBalance();
  window.updateCasinoBalanceDisplay = renderBalance;
  window.getCasinoBalance = () => balance;
  window.placeCasinoWager = amount => {
    if (!Number.isFinite(amount) || amount <= 0 || amount > balance) return false;
    balance = Math.round((balance - amount) * 100) / 100;
    persistBalance();
    window.recordCasinoWager?.(amount);
    return true;
  };
  window.creditCasinoPayout = amount => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    balance = Math.round((balance + amount) * 100) / 100;
    persistBalance();
  };

  const compact = value => value >= 1e6 ? `${(value / 1e6).toFixed(value % 1e6 ? 1 : 0).replace(/\.0$/, '')}M` : value >= 1e3 ? `${(value / 1e3).toFixed(value % 1e3 ? 1 : 0).replace(/\.0$/, '')}K` : String(Math.round(value));
  let ranking = seedRanking;
  try {
    const stored = JSON.parse(localStorage.getItem(rankingKey));
    if (Array.isArray(stored) && stored.length) ranking = stored;
  } catch (_) { /* use the example ranking */ }
  ranking = ranking.filter(player => player && typeof player.name === 'string' && Number.isFinite(player.wagered) && Number.isFinite(player.delta));
  ranking.forEach(player => { player.active = player.name === 'elmanxy' || Math.random() < 0.65; });
  const keepDemoPlayersOnline = () => {
    const simulatedPlayers = ranking.filter(player => player.name !== 'elmanxy');
    let activePlayers = simulatedPlayers.filter(player => player.active);
    while (activePlayers.length < Math.min(2, simulatedPlayers.length)) {
      const idlePlayers = simulatedPlayers.filter(player => !player.active);
      if (!idlePlayers.length) break;
      const player = idlePlayers[Math.floor(Math.random() * idlePlayers.length)];
      player.active = true;
      activePlayers.push(player);
    }
    while (activePlayers.length > Math.min(4, simulatedPlayers.length)) {
      const index = Math.floor(Math.random() * activePlayers.length);
      activePlayers[index].active = false;
      activePlayers.splice(index, 1);
    }
  };
  keepDemoPlayersOnline();
  const renderRanking = () => {
    const list = document.getElementById('ranking-list');
    if (!list) return;
    ranking = ranking.filter(player => player && typeof player.name === 'string' && Number.isFinite(player.wagered) && Number.isFinite(player.delta)).sort((a, b) => b.wagered - a.wagered);
    list.replaceChildren(...ranking.map((player, index) => {
      const row = document.createElement('li');
      if (player.name === 'elmanxy') row.classList.add('me');
      row.classList.add(player.active ? 'is-active' : 'is-idle');
      const position = document.createElement('span');
      position.className = `pos${index === 0 ? ' gold' : ''}`;
      position.textContent = `#${index + 1}`;
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = player.name;
      name.setAttribute('aria-label', `${player.name}, ${player.active ? 'activo' : 'inactivo'}`);
      const amount = document.createElement('span');
      amount.className = 'amt';
      amount.append(document.createTextNode(compact(player.wagered)));
      const delta = document.createElement('em');
      delta.className = player.delta >= 0 ? 'up' : 'down';
      delta.textContent = `${player.delta >= 0 ? '+' : '-'}${compact(Math.abs(player.delta))}`;
      amount.append(delta);
      row.append(position, name, amount);
      return row;
    }));
    const place = ranking.findIndex(player => player.name === 'elmanxy');
    const rank = document.getElementById('player-rank');
    const wagered = document.getElementById('player-wagered');
    const activeCount = document.getElementById('active-players');
    if (activeCount) activeCount.textContent = String(ranking.filter(player => player.active).length);
    if (rank) rank.textContent = place < 0 ? '—' : `#${place + 1}`;
    if (wagered) wagered.textContent = compact(ranking[place]?.wagered || 0);
  };
  renderRanking();
  window.setInterval(() => {
    if (document.hidden || ranking.length < 2) return;
    ranking.forEach(player => {
      if (player.name !== 'elmanxy' && Math.random() < 0.28) player.active = !player.active;
    });
    keepDemoPlayersOnline();
    const activePlayers = ranking.filter(player => player.name !== 'elmanxy' && player.active);
    if (activePlayers.length) {
      const player = activePlayers[Math.floor(Math.random() * activePlayers.length)];
      const activity = 150000 + Math.floor(Math.random() * 2850000);
      player.wagered += activity;
      player.delta += activity;
    }
    renderRanking();
  }, 3500);
  window.recordCasinoWager = amount => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    let player = ranking.find(item => item.name === 'elmanxy');
    if (!player) { player = { name: 'elmanxy', wagered: 0, delta: 0 }; ranking.push(player); }
    player.wagered += amount;
    player.delta += amount;
    try { localStorage.setItem(rankingKey, JSON.stringify(ranking)); } catch (_) { /* ranking stays updated for this session */ }
    renderRanking();
  };

  const formatAmountEntry = raw => {
    const normalized = raw.replace(/[^\d,.]/g, '');
    const comma = normalized.lastIndexOf(',');
    const hasDecimal = comma >= 0;
    const integerRaw = (hasDecimal ? normalized.slice(0, comma) : normalized).replace(/\D/g, '');
    const decimalRaw = hasDecimal ? normalized.slice(comma + 1).replace(/\D/g, '').slice(0, 2) : '';
    const integer = integerRaw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return integer + (hasDecimal ? ',' + decimalRaw : '');
  };
  const parseAmountEntry = value => Number(value.replace(/\./g, '').replace(',', '.'));
  amountInput.addEventListener('input', () => {
    const caret = amountInput.selectionStart ?? amountInput.value.length;
    const digitsBeforeCaret = amountInput.value.slice(0, caret).replace(/\D/g, '').length;
    amountInput.value = formatAmountEntry(amountInput.value);
    let nextCaret = 0, digitsSeen = 0;
    while (nextCaret < amountInput.value.length && digitsSeen < digitsBeforeCaret) {
      if (/\d/.test(amountInput.value[nextCaret])) digitsSeen++;
      nextCaret++;
    }
    amountInput.setSelectionRange(nextCaret, nextCaret);
  });

  document.addEventListener('click', event => {
    if (!event.target.closest('[data-balance-open]')) return;
    error.textContent = '';
    amountInput.value = '';
    if (!dialog.open) dialog.showModal();
    window.setTimeout(() => amountInput.focus(), 0);
  });
  dialog.querySelector('[data-balance-close]').addEventListener('click', () => dialog.close());
  dialog.querySelectorAll('[data-amount-preset]').forEach(button => button.addEventListener('click', () => {
    amountInput.value = formatAmountEntry(button.dataset.amountPreset);
    amountInput.focus();
  }));

  form.addEventListener('submit', event => {
    event.preventDefault();
    const amount = parseAmountEntry(amountInput.value);
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(balance + amount)) {
      error.textContent = 'Escribe una cantidad válida mayor que cero.';
      amountInput.focus();
      return;
    }
    balance = Math.round((balance + amount) * 100) / 100;
    persistBalance();
    dialog.close();
  });

  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
