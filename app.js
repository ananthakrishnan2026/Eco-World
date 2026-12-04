(() => {
  'use strict';
  const STORAGE_KEY = 'planetpulse.v1';
  const challengeCatalog = [
    { id: 'reusables', icon: '♧', title: 'Carry a reusable', detail: 'Bring a bottle, cup, or bag along.', points: 20, badge: 'Everyday Hero' },
    { id: 'walk', icon: '↟', title: 'Choose a kinder trip', detail: 'Walk, cycle, or share a ride once.', points: 30, badge: 'Gentle Journey' },
    { id: 'lights', icon: '☼', title: 'Power down', detail: 'Switch off lights and devices you’re not using.', points: 25, badge: 'Bright Idea' }
  ];
  const demoPlayers = [
    { name: 'Mira Green', points: 180, initials: 'MG' },
    { name: 'Kai Rivers', points: 150, initials: 'KR' },
    { name: 'Ari Bloom', points: 120, initials: 'AB' },
    { name: 'You', points: 0, initials: 'P', local: true }
  ];
  const $ = (selector) => document.querySelector(selector);
  const safeRead = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (error) {
      console.warn('PlanetPulse could not read saved data; starting a fresh session.', error);
      return {};
    }
  };
  const normalize = (raw) => ({
    pledges: Array.isArray(raw.pledges) ? raw.pledges.filter(p => p && typeof p.name === 'string' && typeof p.action === 'string').slice(0, 100) : [],
    completed: Array.isArray(raw.completed) ? [...new Set(raw.completed.filter(id => challengeCatalog.some(c => c.id === id)))] : [],
    points: Number.isFinite(raw.points) && raw.points >= 0 ? Math.floor(raw.points) : 0,
  });
  let state = normalize(safeRead());
  const safeWrite = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (error) { console.warn('PlanetPulse could not save data in this browser.', error); }
  };
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const setText = (selector, value) => { const node = $(selector); if (node) node.textContent = value; };
  const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map(s => s[0] || '').join('').toUpperCase() || 'P';
  const renderChallenges = () => {
    $('#challenge-list').innerHTML = challengeCatalog.map(challenge => {
      const done = state.completed.includes(challenge.id);
      return `<article class="challenge-item"><span class="challenge-glyph" aria-hidden="true">${challenge.icon}</span><div class="challenge-copy"><strong>${challenge.title}</strong><small>${challenge.detail}</small></div><span class="reward">+${challenge.points} pts</span><button class="challenge-button" type="button" data-challenge="${challenge.id}" ${done ? 'disabled aria-label="Completed: ' + escapeHTML(challenge.title) + '"' : 'aria-label="Mark ' + escapeHTML(challenge.title) + ' complete"'}>${done ? '✓ Done' : 'Complete'}</button></article>`;
    }).join('');
    $('#badge-list').innerHTML = challengeCatalog.map(c => {
      const earned = state.completed.includes(c.id);
      return `<span class="badge ${earned ? 'earned' : ''}" title="${escapeHTML(c.badge)}"><i>${earned ? '✦' : '·'}</i>${escapeHTML(c.badge)}</span>`;
    }).join('');
    const count = state.completed.length;
    setText('#challenge-total', count); setText('#challenge-progress-label', `${count} / ${challengeCatalog.length}`);
    setText('#badge-count', `${count} earned`); setText('#challenge-nav-count', String(challengeCatalog.length - count).padStart(2, '0'));
    $('#challenge-dots').querySelectorAll('i').forEach((dot, i) => dot.classList.toggle('done', i < count));
  };
  const renderLeaderboard = () => {
    const entries = demoPlayers.map(p => p.local ? { ...p, name: state.pledges[0]?.name || 'You', points: state.points, initials: state.pledges[0] ? initials(state.pledges[0].name) : 'P' } : p).sort((a, b) => b.points - a.points);
    $('#leaderboard').innerHTML = entries.map((p, i) => `<div class="leader-row"><span class="rank ${i < 3 ? 'top' : ''}">${String(i + 1).padStart(2, '0')}</span><span class="leader-avatar" aria-hidden="true">${escapeHTML(p.initials)}</span><span class="leader-name">${escapeHTML(p.name)}${p.local ? '<small>this device</small>' : '<small>sample player</small>'}</span><span class="leader-points">${p.points}<small> pts</small></span></div>`).join('');
  };
  const renderPledges = () => {
    setText('#pledge-count', `${state.pledges.length} ${state.pledges.length === 1 ? 'pledge' : 'pledges'}`);
    $('#pledge-feed').innerHTML = state.pledges.length ? state.pledges.slice(0, 9).map(p => `<article class="pledge-card"><div class="pledge-card-head"><span class="leader-avatar" aria-hidden="true">${escapeHTML(initials(p.name))}</span><strong>${escapeHTML(p.name)}</strong><time>${escapeHTML(p.date || 'Just now')}</time></div><p>${escapeHTML(p.action)}</p></article>`).join('') : '<div class="empty-feed">Your pledge will be the first one here. 🌱</div>';
  };
  const render = () => {
    setText('#action-total', state.pledges.length);
    setText('#points-total', state.points);
    const level = Math.floor(state.points / 100) + 1;
    setText('#level-label', `Level ${level}`);
    $('#points-progress').style.width = `${state.points % 100}%`;
    if (state.pledges[0]) { setText('#avatar', initials(state.pledges[0].name)[0] || 'P'); }
    renderChallenges(); renderLeaderboard(); renderPledges();
  };
  $('#challenge-list').addEventListener('click', event => {
    const button = event.target.closest('[data-challenge]');
    if (!button) return;
    const challenge = challengeCatalog.find(c => c.id === button.dataset.challenge);
    if (!challenge || state.completed.includes(challenge.id)) return;
    state.completed.push(challenge.id); state.points += challenge.points; safeWrite(); render();
  });
  const textarea = $('#pledge-action');
  textarea.addEventListener('input', () => setText('#char-count', `${textarea.value.length} / 140`));
  $('#pledge-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const name = $('#pledge-name').value.trim().slice(0, 28);
    const action = textarea.value.trim().slice(0, 140);
    if (!name || !action) return;
    state.pledges.unshift({ name, action, date: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date()) });
    state.points += 10;
    safeWrite(); render(); form.reset(); setText('#char-count', '0 / 140');
    const message = $('#form-message'); message.textContent = 'Pledge added! Your action is saved on this device.'; message.classList.remove('error');
  });
  $('#reset-data').addEventListener('click', () => {
    if (!window.confirm('Clear your PlanetPulse pledges, points, and badges from this device?')) return;
    state = normalize({});
    try { localStorage.removeItem(STORAGE_KEY); } catch (error) { console.warn('PlanetPulse could not clear saved data.', error); }
    render(); setText('#form-message', 'Local data cleared.');
  });
  render();
})();
