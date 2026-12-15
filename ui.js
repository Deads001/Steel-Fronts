'use strict';

// ===== СОХРАНЕНИЕ =====
const SAVE_KEY = 'steel_front_save_v6';

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      xp: state.xp, silver: state.silver,
      owned: state.owned, research: state.research,
      mods: state.mods, crew: state.crew,
      selectedTank: state.selectedTank,
      settings: state.settings, mode: state.mode,
      camos: state.camos,
    }));
  } catch (e) {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    state.xp = d.xp || 0;
    state.silver = d.silver || 0;
    state.owned = Object.assign({ t64: true, leopard1a5: true, m60a3: true, challenger1: true, type96: true }, d.owned || {});
    state.research = d.research || {};
    state.mods = d.mods || {};
    state.crew = d.crew || {};
    state.selectedTank = d.selectedTank || 't64';
    state.mode = d.mode || 'capture';
    state.camos = d.camos || {};
    if (d.settings) state.settings = Object.assign(state.settings, d.settings);
  } catch (e) {}
}

// ===== СОСТОЯНИЕ =====
const state = {
  screen: 'hangar',
  selectedTank: 't64',
  nationTab: 'ussr',
  researchNation: 'ussr',
  mode: 'capture',
  xp: 0, silver: 0,
  owned: { t64: true, leopard1a5: true, m60a3: true, challenger1: true, type96: true },
  research: {}, mods: {}, crew: {}, camos: {},
  settings: {
    difficulty: 16, enemyCount: 5, allyCount: 5,
    showEnemyHp: true, sound: true,
    keybinds: { forward: 'w', back: 's', left: 'a', right: 'd', shoot: ' ', switchAmmo: 'q', repair: 'r', artillery: 't' },
  },
  battle: null,
};

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const tankById = id => TANKS.find(t => t.id === id);
const nationById = id => NATIONS.find(n => n.id === id);
const aiLevelById = id => AI_LEVELS.find(a => a.id === id) || AI_LEVELS[1];

function keyLabel(c) {
  if (c === ' ') return 'SPACE';
  if (c === 'escape') return 'ESC';
  return c.toUpperCase();
}
function getMods(tankId) {
  if (!state.mods[tankId]) state.mods[tankId] = {};
  return state.mods[tankId];
}
function getCamo(unit) {
  const camoId = state.camos[unit.tankId || 't64'] || 'default';
  return CAMOS.find(c => c.id === camoId) || CAMOS[0];
}
function tankEffectiveStats(t) {
  const m = getMods(t.id);
  const baseReload = RELOAD_DATA[t.id] || 7.0;
  const playerReload = baseReload * 0.85 * (1 - (m.reload || 0) * 0.06);
  const eff = {
    hp: t.hp + (m.armor || 0) * 8,
    speed: t.speed * (1 + (m.engine || 0) * 0.08),
    rotSpeed: t.rot * (1 + (m.transmission || 0) * 0.06),
    armor: t.armor + (m.hull || 0) * 0.05,
    gunDmg: t.gunDmg * (1 + (m.gun || 0) * 0.06),
    reloadSec: playerReload,
    accuracy: 1 + (m.accuracy || 0) * 0.10,
    spread: 1 - (m.accuracy || 0) * 0.10,
    ammoCount: 20,
  };
  return applyCrewSkills(t, eff);
}

// ===== ПЕРЕКЛЮЧЕНИЕ ЭКРАНОВ =====
function setScreen(name) {
  state.screen = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(name === 'hangar' ? 'hangar' : name === 'research' ? 'researchTree' : 'battle');
  if (el) el.classList.add('active');
  const hud = document.getElementById('battleHud');
  if (hud) hud.style.display = name === 'battle' ? 'block' : 'none';
  if (name === 'hangar') renderHangar();
  if (name === 'research') renderResearchTree();
}

// ===== ЖЁСТКИЙ ВЫХОД В АНГАР =====
function hardToHangar() {
  document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
  const hud = document.getElementById('battleHud');
  if (hud) hud.style.display = 'none';
  ['nukeOverlay', 'artilleryWarning', 'spottedIndicator'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('on');
  });
  if (typeof state !== 'undefined') state.battle = null;
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const hangar = document.getElementById('hangar');
  if (hangar) hangar.classList.add('active');
  if (typeof renderHangar === 'function') renderHangar();
  if (typeof state !== 'undefined') state.screen = 'hangar';
}

// ===== НАВИГАЦИЯ =====
document.querySelectorAll('.nav-btn[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    if (tab === 'hangar') setScreen('hangar');
    else if (tab === 'research') setScreen('research');
    else if (tab === 'settings') openSettings();
  });
});

// ===== НАЦИИ =====
function renderNationTabs(containerId, activeId, onSelect) {
  const c = $(containerId);
  if (!c) return;
  c.innerHTML = '';
  NATIONS.forEach(n => {
    const b = document.createElement('div');
    b.className = 'nation-tab' + (n.id === activeId ? ' active' : '');
    b.textContent = n.name;
    b.addEventListener('click', () => onSelect(n.id));
    c.appendChild(b);
  });
}

// ===== АНГАР =====
function renderHangar() {
  if (!$('tankList')) return;
  $('resXp').textContent = state.xp;
  $('resSilver').textContent = state.silver;
  $('resXp2').textContent = state.xp;
  $('resSilver2').textContent = state.silver;
  renderNationTabs('nationTabs', state.nationTab, (id) => { state.nationTab = id; renderHangar(); });

  const list = $('tankList');
  list.innerHTML = '';
  const tanks = TANKS.filter(t => t.nation === state.nationTab);
  ['medium', 'heavy', 'light'].forEach(br => {
    const bt = tanks.filter(t => t.branch === br).sort((a, c) => a.rank - c.rank || a.br - c.br);
    if (!bt.length) return;
    const lbl = document.createElement('div');
    lbl.className = 'branch-label';
    lbl.textContent = BRANCH_TYPES[br].icon + ' ' + BRANCH_TYPES[br].name;
    list.appendChild(lbl);
    bt.forEach(t => {
      const row = document.createElement('div');
      const owned = !!state.owned[t.id];
      const researching = !owned && (state.research[t.id] || 0) > 0;
      row.className = 'tank-row' + (t.id === state.selectedTank ? ' selected' : '') + (!owned ? ' locked' : '') + (researching ? ' researching' : '');
      const mini = document.createElement('canvas');
      mini.width = 52; mini.height = 40; mini.className = 'mini';
      const mctx = mini.getContext('2d');
      mctx.fillStyle = '#0a0c10'; mctx.fillRect(0, 0, 52, 40);
      drawMiniTank(mctx, t, 26, 20, 0.42);
      row.appendChild(mini);
      const info = document.createElement('div'); info.className = 'tinfo';
      info.innerHTML = `<div class="tname">${t.name}</div><div class="tbr">Ранг ${RANK_NAMES[t.rank]} · БР ${t.br.toFixed(1)}</div>`;
      row.appendChild(info);
      const st = document.createElement('div');
      if (owned) { st.className = 'status owned'; st.textContent = '✓'; }
      else if (researching) { st.className = 'status research'; st.textContent = Math.floor(state.research[t.id]) + '/' + t.costXp; }
      else { st.className = 'status locked'; st.textContent = '🔒'; }
      row.appendChild(st);
      row.addEventListener('click', () => { state.selectedTank = t.id; saveGame(); renderHangar(); });
      list.appendChild(row);
    });
  });

  const t = tankById(state.selectedTank);
  if (t) {
    $('hiName').textContent = t.name;
    $('hiSub').textContent = `${nationById(t.nation).name} · ${BRANCH_TYPES[t.branch].name} · Ранг ${RANK_NAMES[t.rank]} · БР ${t.br.toFixed(1)} · ${t.desc}`;
    renderHangarPreview(t);
    renderHangarRight(t);
  }
}

function renderHangarPreview(t) {
  const cv = $('hangarCanvas'); if (!cv) return;
  const c2d = cv.getContext('2d');
  c2d.fillStyle = '#0a0c10'; c2d.fillRect(0, 0, cv.width, cv.height);
  c2d.strokeStyle = 'rgba(255,255,255,0.04)';
  for (let x = 0; x < cv.width; x += 30) { c2d.beginPath(); c2d.moveTo(x, 0); c2d.lineTo(x, cv.height); c2d.stroke(); }
  for (let y = 0; y < cv.height; y += 30) { c2d.beginPath(); c2d.moveTo(0, y); c2d.lineTo(cv.width, y); c2d.stroke(); }
  const camo = CAMOS.find(c => c.id === (state.camos[t.id] || 'default'));
  drawTank(c2d, cv.width / 2, cv.height / 2, 0, -0.3, t.nation, t.v, 2.0, false, camo ? camo.color : null);
}

function renderHangarRight(t) {
  const r = $('hangarRight'); if (!r) return;
  const owned = !!state.owned[t.id];
  const m = getMods(t.id);
  const eff = tankEffectiveStats(t);
  const baseReload = RELOAD_DATA[t.id] || 7.0;
  let html = `<div class="stat-block">
    <h4>Характеристики</h4>
    <div class="stat-line"><span>Боевой рейтинг</span><span class="v">${t.br.toFixed(1)}</span></div>
    <div class="stat-line"><span>Прочность</span><span class="v">${Math.round(eff.hp)}</span></div>
    <div class="stat-line"><span>Скорость</span><span class="v">${eff.speed.toFixed(1)}</span></div>
    <div class="stat-line"><span>Броня</span><span class="v good">${Math.round(eff.armor * 100)}%</span></div>
    <div class="stat-line"><span>Урон орудия</span><span class="v">×${eff.gunDmg.toFixed(2)}</span></div>
    <div class="stat-line"><span>Перезарядка (база)</span><span class="v">${baseReload.toFixed(1)} с</span></div>
    <div class="stat-line"><span>Перезарядка (игрок)</span><span class="v good">${eff.reloadSec.toFixed(1)} с</span></div>
    <div class="stat-line"><span>Ремонт</span><span class="v">${getRepairTime(t.id).toFixed(1)} с</span></div>
    ${t.hasAPS || m.aps ? '<div class="stat-line"><span>КАЗ</span><span class="v good">Активна</span></div>' : ''}
  </div>
  <div class="stat-block"><h4>Снаряды</h4>`;
  t.ammo.forEach(a => {
    const am = AMMO[a];
    html += `<div class="ammo-item"><span class="an">${am.short} <span class="ap">(${am.name})</span></span><span class="ad">урон ×${am.dmg}, пробитие ×${am.pen}, крит ${Math.round(am.critChance * 100)}%</span></div>`;
  });
  html += `</div>`;

  html += `<div class="stat-block"><h4>Модификации (4 ветки)</h4>`;
  Object.keys(MOD_BRANCHES).forEach(bk => {
    const br = MOD_BRANCHES[bk];
    html += `<div style="font-size:10px;color:#6b7684;margin-top:6px">${br.icon} ${br.name}</div><div class="mod-grid">`;
    Object.keys(br.mods).forEach(mk => {
      const md = br.mods[mk];
      const lvl = m[mk] || 0;
      const maxed = lvl >= md.max;
      html += `<div class="mod-card ${maxed ? 'maxed' : ''}" data-mod="${mk}">
        <div class="mn">${md.name}</div>
        <div class="ml">Ур. ${lvl}/${md.max}</div>
        <div class="md">${md.desc}</div>
      </div>`;
    });
    html += `</div>`;
  });
  html += `</div>`;

  const crew = getCrewForTank(t.id);
  html += `<div class="stat-block"><h4>Экипаж</h4>`;
  Object.keys(CREW_SPECS).forEach(sk => {
    const spec = CREW_SPECS[sk];
    html += `<div style="font-size:10px;color:#6b7684;margin-top:4px">${spec.icon} ${spec.name}</div>`;
    Object.keys(spec.skills).forEach(skill => {
      const s = spec.skills[skill];
      const lvl = crew[sk][skill] || 0;
      html += `<div style="display:flex;justify-content:space-between;font-size:10px;padding:2px 6px">
        <span>${s.name}</span><span style="color:#e8b923">Ур. ${lvl}/${s.max}</span></div>`;
    });
  });
  html += `</div>`;

  html += `<div class="stat-block"><h4>Маскировка</h4><div class="mod-grid">`;
  CAMOS.forEach(c => {
    const cur = (state.camos[t.id] || 'default') === c.id;
    html += `<div class="mod-card ${cur ? 'maxed' : ''}" data-camo="${c.id}">
      <div class="mn">${c.name}</div>
      <div class="md">Видимость ×${c.visMult} · ${c.cost ? c.cost + '💰' : 'бесплатно'}</div>
    </div>`;
  });
  html += `</div></div>`;

  html += `<div class="stat-block"><h4>Режим боя (7 режимов)</h4><div class="mode-select">`;
  MODES.forEach(md => {
    html += `<button class="mode-btn ${state.mode === md.id ? 'active' : ''}" data-mode="${md.id}" title="${md.desc}">${md.name}</button>`;
  });
  html += `</div></div>`;

  html += `<button class="btn-battle" id="btnBattle" ${!owned ? 'disabled' : ''}>${owned ? '⚔ В БОЙ' : '🔒 НЕДОСТУПЕН'}</button>`;
  r.innerHTML = html;

  if (owned) {
    const btn = $('btnBattle');
    if (btn) btn.addEventListener('click', startBattle);
  } else {
    const canResearch = t.unlock && state.owned[t.unlock];
    if (canResearch) {
      const btn = document.createElement('button');
      btn.className = 'nav-btn primary';
      btn.style.width = 'calc(100% - 28px)';
      btn.style.margin = '0 14px 12px';
      btn.textContent = '🔬 Исследовать';
      btn.addEventListener('click', () => tryResearch(t.id));
      r.appendChild(btn);
    }
  }

  r.querySelectorAll('.mod-card[data-mod]').forEach(card => {
    card.addEventListener('click', () => {
      if (!owned) return;
      const k = card.dataset.mod;
      const m2 = getMods(t.id);
      const md = Object.values(MOD_BRANCHES).flatMap(b => Object.entries(b.mods)).find(([id]) => id === k)?.[1];
      if (!md) return;
      if ((m2[k] || 0) >= md.max) return;
      const cost = md.cost * ((m2[k] || 0) + 1);
      if (state.silver < cost) { showResearchModal('Недостаточно серебра', `Нужно ${cost} серебра. У вас ${state.silver}.`); return; }
      state.silver -= cost;
      m2[k] = (m2[k] || 0) + 1;
      saveGame();
      renderHangar();
    });
  });
  r.querySelectorAll('.mod-card[data-camo]').forEach(card => {
    card.addEventListener('click', () => {
      if (!owned) return;
      const cid = card.dataset.camo;
      const camo = CAMOS.find(c => c.id === cid);
      if (!camo) return;
      if (camo.cost > 0 && !state.camos['_owned_' + cid]) {
        if (state.silver < camo.cost) { showResearchModal('Недостаточно серебра', `Нужно ${camo.cost} серебра.`); return; }
        state.silver -= camo.cost;
        state.camos['_owned_' + cid] = true;
      }
      state.camos[t.id] = cid;
      saveGame();
      renderHangar();
    });
  });
  r.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => { state.mode = btn.dataset.mode; saveGame(); renderHangar(); });
  });
}

function tryResearch(tankId) {
  const t = tankById(tankId);
  if (!t || state.owned[tankId]) return;
  if (!t.unlock || !state.owned[t.unlock]) return;
  const current = state.research[tankId] || 0;
  const need = t.costXp - current;
  if (need <= 0) { state.owned[tankId] = true; delete state.research[tankId]; saveGame(); renderHangar(); return; }
  const invest = Math.min(state.xp, need);
  if (invest <= 0) { showResearchModal('Недостаточно опыта', `У вас ${state.xp} опыта, нужно ещё ${need}.`); return; }
  state.xp -= invest;
  state.research[tankId] = current + invest;
  if (state.research[tankId] >= t.costXp) {
    state.owned[tankId] = true; delete state.research[tankId]; saveGame(); renderHangar();
    showResearchModal('Танк исследован!', `Поздравляем! ${t.name} добавлен в ангар.`);
  } else {
    saveGame(); renderHangar();
    showResearchModal('Опыт вложен', `Вложено ${Math.floor(invest)} опыта. Осталось ${Math.ceil(t.costXp - state.research[tankId])}.`);
  }
}

function showResearchModal(title, body) {
  $('rmTitle').textContent = title;
  $('rmBody').innerHTML = `<div style="font-size:14px;line-height:1.5;color:#c8d0da">${body}</div>`;
  $('researchModal').classList.add('open');
}
document.getElementById('btnResearchOk')?.addEventListener('click', () => $('researchModal').classList.remove('open'));

// ===== ДЕРЕВО ИССЛЕДОВАНИЙ =====
function renderResearchTree() {
  if (!$('researchCanvas')) return;
  $('resXp2').textContent = state.xp;
  $('resSilver2').textContent = state.silver;
  renderNationTabs('researchNationTabs', state.researchNation, (id) => { state.researchNation = id; renderResearchTree(); });
  const cv = $('researchCanvas'); const c2d = cv.getContext('2d');
  c2d.fillStyle = '#0a0c10'; c2d.fillRect(0, 0, cv.width, cv.height);
  const tanks = TANKS.filter(t => t.nation === state.researchNation);
  const branches = ['medium', 'heavy', 'light'];
  const laneH = cv.height / branches.length;
  branches.forEach((br, bi) => {
    const y = bi * laneH + laneH / 2;
    const bt = tanks.filter(t => t.branch === br).sort((a, c) => a.rank - c.rank || a.br - c.br);
    c2d.strokeStyle = 'rgba(255,255,255,0.06)'; c2d.lineWidth = 2;
    c2d.beginPath(); c2d.moveTo(60, y); c2d.lineTo(cv.width - 60, y); c2d.stroke();
    c2d.fillStyle = '#e8b923'; c2d.font = 'bold 13px Segoe UI'; c2d.textAlign = 'left';
    c2d.fillText(BRANCH_TYPES[br].icon + ' ' + BRANCH_TYPES[br].name, 14, y - laneH / 2 + 20);
    bt.forEach((t, ti) => {
      const x = 120 + ti * 190;
      const owned = !!state.owned[t.id];
      const researching = !owned && (state.research[t.id] || 0) > 0;
      const canResearch = !owned && t.unlock && state.owned[t.unlock];
      if (ti > 0) {
        c2d.strokeStyle = owned ? '#43a047' : '#2f3742'; c2d.lineWidth = 2;
        c2d.beginPath(); c2d.moveTo(x - 72, y); c2d.lineTo(x - 50, y); c2d.stroke();
      }
      const w = 96, h = 82;
      c2d.fillStyle = owned ? '#1f2a1a' : researching ? '#1f2418' : '#161a21';
      c2d.strokeStyle = owned ? '#43a047' : researching ? '#8a7a1a' : canResearch ? '#3f4a58' : '#2a3038';
      c2d.lineWidth = 2;
      c2d.beginPath(); c2d.roundRect(x - w / 2, y - h / 2, w, h, 6); c2d.fill(); c2d.stroke();
      drawMiniTank(c2d, t, x, y - 14, 0.36);
      c2d.fillStyle = owned ? '#d8dde3' : '#8a94a0'; c2d.font = 'bold 9px Segoe UI'; c2d.textAlign = 'center';
      c2d.fillText(t.name.length > 12 ? t.name.slice(0, 11) + '…' : t.name, x, y + 22);
      c2d.font = '8px Segoe UI'; c2d.fillStyle = '#e8b923';
      c2d.fillText('Ранг ' + RANK_NAMES[t.rank] + ' · БР ' + t.br.toFixed(1), x, y + 33);
      if (!owned) {
        const prog = state.research[t.id] || 0;
        c2d.fillStyle = '#2a3038'; c2d.fillRect(x - w / 2 + 5, y + h / 2 - 7, w - 10, 3);
        c2d.fillStyle = '#e8b923'; c2d.fillRect(x - w / 2 + 5, y + h / 2 - 7, (w - 10) * clamp(prog / t.costXp, 0, 1), 3);
      }
    });
  });
  cv.onclick = (e) => {
    const rect = cv.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (cv.width / rect.width);
    const my = (e.clientY - rect.top) * (cv.height / rect.height);
    branches.forEach((br, bi) => {
      const y = bi * laneH + laneH / 2;
      const bt = tanks.filter(t => t.branch === br).sort((a, c) => a.rank - c.rank || a.br - c.br);
      bt.forEach((t, ti) => {
        const x = 120 + ti * 190;
        if (Math.abs(mx - x) < 50 && Math.abs(my - y) < 42) {
          state.selectedTank = t.id; state.nationTab = t.nation; saveGame(); setScreen('hangar');
        }
      });
    });
  };
}

if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    this.beginPath(); this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r);
    this.closePath(); return this;
  };
}

// ===== НАСТРОЙКИ =====
function openSettings() {
  $('setDiff').value = state.settings.difficulty;
  $('valDiff').textContent = state.settings.difficulty;
  $('setEnemyCount').value = state.settings.enemyCount;
  $('valEnemyCount').textContent = state.settings.enemyCount;
  $('setAllyCount').value = state.settings.allyCount;
  $('valAllyCount').textContent = state.settings.allyCount;
  $('setShowHp').checked = state.settings.showEnemyHp;
  $('setSound').checked = state.settings.sound;
  document.querySelectorAll('.keybind-btn').forEach(b => {
    b.textContent = keyLabel(state.settings.keybinds[b.dataset.bind]);
  });
  $('settingsModal').classList.add('open');
}

document.getElementById('btnSettingsClose')?.addEventListener('click', () => $('settingsModal').classList.remove('open'));
document.getElementById('btnPauseSettings')?.addEventListener('click', () => { $('pauseModal').classList.remove('open'); openSettings(); });
$('setDiff')?.addEventListener('input', e => { state.settings.difficulty = parseInt(e.target.value); $('valDiff').textContent = e.target.value; saveGame(); });
$('setEnemyCount')?.addEventListener('input', e => { state.settings.enemyCount = parseInt(e.target.value); $('valEnemyCount').textContent = e.target.value; saveGame(); });
$('setAllyCount')?.addEventListener('input', e => { state.settings.allyCount = parseInt(e.target.value); $('valAllyCount').textContent = e.target.value; saveGame(); });
$('setShowHp')?.addEventListener('change', e => { state.settings.showEnemyHp = e.target.checked; saveGame(); });
$('setSound')?.addEventListener('change', e => { state.settings.sound = e.target.checked; saveGame(); });

let listeningBind = null;
document.querySelectorAll('.keybind-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (listeningBind) { const prev = document.querySelector(`[data-bind="${listeningBind}"]`); if (prev) prev.classList.remove('listening'); }
    listeningBind = btn.dataset.bind; btn.textContent = '...'; btn.classList.add('listening');
  });
});

document.addEventListener('keydown', e => {
  if (listeningBind) {
    e.preventDefault();
    const k = e.key.toLowerCase();
    if (k !== 'escape') { state.settings.keybinds[listeningBind] = k; saveGame(); }
    const btn = document.querySelector(`[data-bind="${listeningBind}"]`);
    if (btn) { btn.textContent = keyLabel(state.settings.keybinds[listeningBind]); btn.classList.remove('listening'); }
    listeningBind = null; return;
  }
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (state.battle && state.battle.active) togglePause();
    else if ($('settingsModal').classList.contains('open')) $('settingsModal').classList.remove('open');
  }
  if (state.battle && state.battle.active && !state.battle.paused) {
    if (k === state.settings.keybinds.repair) tryRepair();
    if (k === state.settings.keybinds.artillery) tryCallArtillery();
  }
});

// ===== ЖЁСТКИЕ ОБРАБОТЧИКИ ВЫХОДА =====
document.getElementById('btnResultOk')?.addEventListener('click', () => {
  hardToHangar();
});
document.getElementById('btnSurrender')?.addEventListener('click', () => {
  document.getElementById('pauseModal')?.classList.remove('open');
  if (state.battle) {
    state.battle.paused = false;
    if (typeof endBattle === 'function') endBattle('lose');
  }
});
document.getElementById('btnResume')?.addEventListener('click', () => {
  document.getElementById('pauseModal')?.classList.remove('open');
  if (state.battle) state.battle.paused = false;
});
document.getElementById('btnToMenu')?.addEventListener('click', () => {
  hardToHangar();
});
document.getElementById('btnPauseToMenu')?.addEventListener('click', () => {
  hardToHangar();
});

// ===== ЗАПУСК =====
loadGame();
renderHangar();
console.log('%cSteel Front ui.js loaded (v8 — жёсткий выход в ангар)', 'color:#e8b923;font-weight:bold');