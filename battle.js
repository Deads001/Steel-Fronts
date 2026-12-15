'use strict';

let battleRAF = null;
let battleKeys = {};
let battleMouse = { x: 0, y: 0, cx: 0, cy: 0 };
let lastFrame = 0;

// ===== КОЛЛИЗИИ =====
function collidesWithWalls(x, y, w, h, walls) {
  for (const wall of walls) {
    if (x - w / 2 < wall.x + wall.w && x + w / 2 > wall.x &&
        y - h / 2 < wall.y + wall.h && y + h / 2 > wall.y) return true;
  }
  return false;
}

function collidesWithTanks(x, y, w, h, self, units) {
  for (const u of units) {
    if (u === self || u.hp <= 0) continue;
    if (x - w / 2 < u.x + u.w / 2 && x + w / 2 > u.x - u.w / 2 &&
        y - h / 2 < u.y + u.h / 2 && y + h / 2 > u.y - u.h / 2) return true;
  }
  return false;
}

// ===== ЗОНЫ ПОПАДАНИЯ =====
function getHitZone(bu, target) {
  const hitAng = Math.atan2(bu.vy, bu.vx);
  let relAng = hitAng - target.angle;
  while (relAng > Math.PI) relAng -= Math.PI * 2;
  while (relAng < -Math.PI) relAng += Math.PI * 2;
  const deg = Math.abs(relAng * 180 / Math.PI);
  if (deg < 30) return 'front';
  if (deg < 60) return 'cheek';
  if (deg < 130) return 'side';
  return 'rear';
}

function resolveHitZone(bu, target) {
  const base = getHitZone(bu, target);
  if (base === 'rear' && Math.random() < 0.4) return 'engine';
  if ((base === 'front' || base === 'cheek') && Math.random() < 0.15) return 'hatch';
  return base;
}

// ===== ГЕНЕРАЦИЯ КАРТЫ И ДЕКОРА =====
function generateBattleMap(w, h) {
  const walls = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const bw = rand(50, 140), bh = rand(50, 140);
    const x = rand(80, w - 80 - bw), y = rand(80, h - 80 - bh);
    if (Math.abs(x + bw / 2 - w / 2) < 160 && Math.abs(y + bh / 2 - h / 2) < 160) continue;
    walls.push({ x, y, w: bw, h: bh });
  }
  return walls;
}

function generateDecor(w, h) {
  const decor = [];
  for (let i = 0; i < 14; i++) decor.push({ type: 'bush', x: rand(80, w - 80), y: rand(80, h - 80), r: rand(28, 44) });
  for (let i = 0; i < 8; i++) decor.push({ type: 'tree', x: rand(80, w - 80), y: rand(80, h - 80), r: rand(34, 48) });
  for (let i = 0; i < 6; i++) decor.push({ type: 'rock', x: rand(80, w - 80), y: rand(80, h - 80), r: rand(20, 32) });
  return decor;
}

// ===== ЗАПУСК БОЯ =====
function startBattle() {
  const t = tankById(state.selectedTank);
  if (!t) return;
  const cv = document.getElementById('battleCanvas');
  cv.width = window.innerWidth;
  cv.height = window.innerHeight - 54;
  const eff = tankEffectiveStats(t);
  const mode = state.mode;
  const md = MODES.find(m => m.id === mode) || MODES[0];
  const points = [];
  if (mode === 'capture') {
    points.push({ x: cv.width * 0.22, y: cv.height * 0.5, owner: 'neutral', prog: 0, id: 'A' });
    points.push({ x: cv.width * 0.5, y: cv.height * 0.25, owner: 'neutral', prog: 0, id: 'B' });
    points.push({ x: cv.width * 0.78, y: cv.height * 0.5, owner: 'neutral', prog: 0, id: 'C' });
  } else if (mode === 'king') {
    points.push({ x: cv.width * 0.5, y: cv.height * 0.5, owner: 'neutral', prog: 0, id: 'K' });
  }
  state.battle = {
    active: true, paused: false, tank: t, mode: mode, modeData: md,
    player: {
      x: cv.width / 2, y: cv.height / 2, w: 46, h: 46,
      angle: 0, turretAngle: 0,
      hp: eff.hp, maxHp: eff.hp,
      cooldown: 0, reloadMax: 60 * eff.reloadSec,
      hitFlash: 0, ammo: t.ammo[0], ammoCount: eff.ammoCount || 20,
      team: 'blue', lastHitTime: 0, healProgress: 0,
      hasAPS: !!(t.hasAPS || (getMods(t.id).aps)),
      apsCooldown: 0, vx: 0, vy: 0,
      artilleryCooldown: 0,
      tankId: t.id,
    },
    enemies: [], allies: [], bullets: [], particles: [],
    walls: generateBattleMap(cv.width, cv.height),
    decor: generateDecor(cv.width, cv.height),
    artillery: [],
    points: points,
    score: { blue: 0, red: 0 },
    kills: 0, timeLeft: md.time,
    spawnTimer: 0, msg: null, msgTimer: 0,
    nukeTriggered: false, repairProgress: 0, onPoint: false,
    aimRadius: 180, wave: 0, waveTimer: 0, convoy: null,
    fixedTime: 0,
    crew: JSON.parse(JSON.stringify(getCrewForTank(t.id))),
  };
  Object.keys(state.battle.crew).forEach(k => {
    if (typeof state.battle.crew[k] === 'object' && k !== 'common') {
      state.battle.crew[k].hp = 100;
      state.battle.crew[k].dead = false;
    }
  });

  setScreen('battle');
  battleKeys = {};
  battleMouse = { x: cv.width / 2, y: cv.height / 2, cx: cv.width / 2, cy: cv.height / 2 };
  document.addEventListener('keydown', battleKeyDown);
  document.addEventListener('keyup', battleKeyUp);
  cv.addEventListener('mousemove', battleMouseMove);
  cv.addEventListener('mousedown', battleMouseDown);
  cv.addEventListener('mouseup', battleMouseUp);
  cv.addEventListener('contextmenu', e => e.preventDefault());

  const enemyCount = state.settings.enemyCount;
  const allyCount = state.settings.allyCount;
  if (mode === 'duel') spawnEnemy('veteran');
  else if (mode === 'ffa') for (let i = 0; i < Math.min(enemyCount, 8); i++) spawnFFAEnemy();
  else if (mode === 'assault') { state.battle.wave = 0; spawnWave(state.battle); }
  else for (let i = 0; i < enemyCount; i++) spawnEnemy();
  for (let i = 0; i < allyCount; i++) spawnAlly();

  if (mode === 'escort') {
    state.battle.convoy = {
      x: 100, y: cv.height / 2, w: 50, h: 30,
      hp: 300, maxHp: 300, speed: 0.8, progress: 0, targetX: cv.width - 100,
    };
  }

  state.battle.fixedTime = 0;
  lastFrame = performance.now();
  if (battleRAF) cancelAnimationFrame(battleRAF);
  battleLoop();
}

// ===== СПАВН =====
function spawnEnemy(forcedLevel) {
  const b = state.battle; if (!b) return;
  const cv = document.getElementById('battleCanvas');
  const side = Math.random() < 0.5;
  const x = side ? rand(40, 100) : rand(cv.width - 100, cv.width - 40);
  const y = rand(100, cv.height - 100);
  const diff = state.settings.difficulty;
  const hpMult = 1 + diff * 0.05;
  const lvl = aiLevelById(forcedLevel || pickAILevel());
  const botReloadSec = 6.5 * lvl.reloadMult * (1 + diff * 0.01);
  b.enemies.push({
    x, y, w: 44, h: 44, angle: 0, turretAngle: 0,
    hp: 80 * hpMult, maxHp: 80 * hpMult,
    speed: 1.4, cooldown: 60 * botReloadSec, cooldownMax: 60 * botReloadSec,
    damage: 8 * (1 + diff * 0.04) * lvl.damageMult,
    aiTimer: 0, target: null, ammo: 'AP', isEnemy: true,
    aiLevel: lvl, aiState: 'patrol',
    tactic: 'flank', tacticTimer: 0, vx: 0, vy: 0,
    reloadTime: botReloadSec, visible: false, spotted: false, lastSeenTime: 0,
    tankId: 't64', tankNation: 'ussr',
    crew: { driver: { hp: 100, dead: false }, gunner: { hp: 100, dead: false }, loader: { hp: 100, dead: false }, commander: { hp: 100, dead: false } },
  });
}

function spawnFFAEnemy() {
  const b = state.battle; if (!b) return;
  const cv = document.getElementById('battleCanvas');
  const x = rand(60, cv.width - 60), y = rand(60, cv.height - 60);
  const lvl = aiLevelById(pickAILevel());
  const botReloadSec = 6.5 * lvl.reloadMult;
  b.enemies.push({
    x, y, w: 44, h: 44, angle: 0, turretAngle: 0,
    hp: 70, maxHp: 70, speed: 1.5,
    cooldown: 60 * botReloadSec, cooldownMax: 60 * botReloadSec,
    damage: 7 * lvl.damageMult,
    aiTimer: 0, target: null, ammo: 'AP', isEnemy: true, ffa: true,
    aiLevel: lvl, aiState: 'patrol',
    tactic: 'flank', tacticTimer: 0, vx: 0, vy: 0,
    reloadTime: botReloadSec, visible: false, spotted: false, lastSeenTime: 0,
    tankId: 't64', tankNation: 'ussr',
    crew: { driver: { hp: 100, dead: false }, gunner: { hp: 100, dead: false }, loader: { hp: 100, dead: false }, commander: { hp: 100, dead: false } },
  });
}

function spawnAlly() {
  const b = state.battle; if (!b) return;
  const cv = document.getElementById('battleCanvas');
  const x = rand(cv.width / 2 - 220, cv.width / 2 + 220);
  const y = rand(cv.height / 2 - 220, cv.height / 2 + 220);
  const lvl = aiLevelById('average');
  const botReloadSec = 6.5 * lvl.reloadMult;
  b.allies.push({
    x, y, w: 44, h: 44, angle: 0, turretAngle: 0,
    hp: 80, maxHp: 80, speed: 1.4,
    cooldown: 60 * botReloadSec, cooldownMax: 60 * botReloadSec,
    damage: 8, aiTimer: 0, target: null, ammo: 'AP',
    aiLevel: lvl, aiState: 'follow',
    tactic: 'support', tacticTimer: 0, vx: 0, vy: 0,
    reloadTime: botReloadSec,
  });
}

function spawnWave(b) {
  b.wave++;
  const n = Math.min(2 + b.wave, 8);
  for (let i = 0; i < n; i++) spawnEnemy();
  addKillFeed(`🌊 Волна ${b.wave}`);
  b.waveTimer = 600;
}

// ===== ВВОД =====
function battleKeyDown(e) {
  if (!state.battle || !state.battle.active || state.battle.paused) return;
  const k = e.key.toLowerCase();
  battleKeys[k] = true;
  if (k === ' ') e.preventDefault();
  if (k === state.settings.keybinds.switchAmmo) switchBattleAmmo();
  if (k === state.settings.keybinds.artillery) tryCallArtillery();
}
function battleKeyUp(e) { battleKeys[e.key.toLowerCase()] = false; }
function battleMouseMove(e) {
  const cv = document.getElementById('battleCanvas'); const r = cv.getBoundingClientRect();
  battleMouse.x = e.clientX - r.left; battleMouse.y = e.clientY - r.top;
}
function battleMouseDown(e) { if (e.button === 0) battleKeys['mouse0'] = true; }
function battleMouseUp(e) { if (e.button === 0) battleKeys['mouse0'] = false; }

function switchBattleAmmo() {
  const b = state.battle; if (!b) return;
  const idx = b.tank.ammo.indexOf(b.player.ammo);
  b.player.ammo = b.tank.ammo[(idx + 1) % b.tank.ammo.length];
  b.player.ammoCount = 20;
  document.getElementById('battleAmmo').textContent = AMMO[b.player.ammo].short;
  document.getElementById('battleAmmoCount').textContent = b.player.ammoCount;
}

// ===== ГЛАВНЫЙ ЦИКЛ =====
function battleLoop() {
  const b = state.battle;
  if (!b || !b.active) return;
  const now = performance.now();
  let dt = (now - lastFrame) / 16.67;
  lastFrame = now;
  dt = Math.min(dt, 2.0);
  if (!b.paused) {
    b.fixedTime += dt;
    while (b.fixedTime >= 1.0) {
      updateBattle(1.0);
      b.fixedTime -= 1.0;
    }
  }
  drawBattle();
  battleRAF = requestAnimationFrame(battleLoop);
}

function clampAim(b) {
  const p = b.player;
  const dx = battleMouse.x - p.x, dy = battleMouse.y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist > b.aimRadius) {
    const ang = Math.atan2(dy, dx);
    battleMouse.cx = p.x + Math.cos(ang) * b.aimRadius;
    battleMouse.cy = p.y + Math.sin(ang) * b.aimRadius;
  } else {
    battleMouse.cx = battleMouse.x;
    battleMouse.cy = battleMouse.y;
  }
}

// ===== ОБНОВЛЕНИЕ БОЯ =====
function updateBattle(dt) {
  const b = state.battle;
  if (!b || !b.active) return;
  const cv = document.getElementById('battleCanvas');
  const p = b.player;
  const kb = state.settings.keybinds;
  clampAim(b);

  b.timeLeft -= dt / 60;
  if (b.timeLeft <= 0) {
    b.timeLeft = 0;
    endBattle(evaluateModeResult(b));
    return;
  }
  const m = Math.floor(b.timeLeft / 60), s = Math.floor(b.timeLeft % 60);
  document.getElementById('battleTimer').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

  // Управление игроком
  p.turretAngle = Math.atan2(battleMouse.cy - p.y, battleMouse.cx - p.x);
  if (battleKeys[kb.left]) p.angle -= 0.05 * dt;
  if (battleKeys[kb.right]) p.angle += 0.05 * dt;
  const eff = tankEffectiveStats(b.tank);
  let move = 0;
  if (battleKeys[kb.forward]) move = eff.speed * dt;
  if (battleKeys[kb.back]) move = -eff.speed * 0.6 * dt;
  const oldX = p.x, oldY = p.y;
  if (move !== 0) {
    const nx = clamp(p.x + Math.cos(p.angle) * move, p.w / 2, cv.width - p.w / 2);
    const ny = clamp(p.y + Math.sin(p.angle) * move, p.h / 2, cv.height - p.h / 2);
    const others = [...b.enemies.filter(e => e.visible), ...b.allies];
    if (!collidesWithWalls(nx, p.y, p.w, p.h, b.walls) && !collidesWithTanks(nx, p.y, p.w, p.h, p, others)) p.x = nx;
    if (!collidesWithWalls(p.x, ny, p.w, p.h, b.walls) && !collidesWithTanks(p.x, ny, p.w, p.h, p, others)) p.y = ny;
  }
  p.vx = p.x - oldX; p.vy = p.y - oldY;

  // Стрельба
  if (p.cooldown > 0) p.cooldown -= dt;
  if (p.apsCooldown > 0) p.apsCooldown -= dt;
  if (p.artilleryCooldown > 0) p.artilleryCooldown -= dt;
  if ((battleKeys[kb.shoot] || battleKeys['mouse0']) && p.cooldown <= 0 && p.ammoCount > 0) {
    firePlayer(); p.cooldown = p.reloadMax; p.ammoCount--;
    document.getElementById('battleAmmoCount').textContent = p.ammoCount;
  }
  document.getElementById('reloadFill').style.width = (100 - clamp(p.cooldown / p.reloadMax * 100, 0, 100)) + '%';
  document.getElementById('reloadTime').textContent = (p.cooldown / 60).toFixed(1);

  // Точка
  b.onPoint = false;
  for (const pt of b.points) {
    if (Math.hypot(p.x - pt.x, p.y - pt.y) < 60 && pt.owner === 'blue') { b.onPoint = true; break; }
  }
  const now = performance.now();
  const inCombat = (now - p.lastHitTime) < 3000;
  if (b.onPoint && !inCombat && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + 0.25 * dt);
  }
  if (b.onPoint && !inCombat && p.ammoCount < 20) {
    if (Math.random() < 0.005 * dt) {
      p.ammoCount = Math.min(20, p.ammoCount + 1);
      document.getElementById('battleAmmoCount').textContent = p.ammoCount;
    }
  }

  // Спавн / волны
  if (b.mode === 'assault') {
    b.waveTimer -= dt;
    if (b.enemies.length === 0) spawnWave(b);
    else if (b.waveTimer <= 0) spawnWave(b);
  } else {
    b.spawnTimer -= dt;
    if (b.spawnTimer <= 0) {
      b.spawnTimer = 180;
      const maxEnemies = b.mode === 'duel' ? 1 : (b.mode === 'ffa' ? Math.min(state.settings.enemyCount, 8) : state.settings.enemyCount);
      if (b.enemies.length < maxEnemies) {
        if (b.mode === 'ffa') spawnFFAEnemy(); else spawnEnemy();
      }
      if (b.allies.length < state.settings.allyCount) spawnAlly();
    }
  }

  // Захват точек
  if (b.mode === 'capture' || b.mode === 'king') {
    for (const pt of b.points) {
      let blueOn = 0, redOn = 0;
      if (Math.hypot(p.x - pt.x, p.y - pt.y) < 60) blueOn++;
      for (const a of b.allies) if (Math.hypot(a.x - pt.x, a.y - pt.y) < 60) blueOn++;
      for (const e of b.enemies) if (Math.hypot(e.x - pt.x, e.y - pt.y) < 60) redOn++;
      if (blueOn > redOn) {
        if (pt.owner === 'blue') pt.prog = Math.min(100, pt.prog + 0.5 * dt);
        else if (pt.owner === 'red') { pt.prog -= 0.7 * dt; if (pt.prog <= 0) { pt.prog = 0; pt.owner = 'neutral'; } }
        else pt.prog = Math.min(100, pt.prog + 0.5 * dt);
        if (pt.prog >= 100 && pt.owner !== 'blue') { pt.owner = 'blue'; pt.prog = 100; }
      } else if (redOn > blueOn) {
        if (pt.owner === 'red') pt.prog = Math.min(100, pt.prog + 0.5 * dt);
        else if (pt.owner === 'blue') { pt.prog -= 0.7 * dt; if (pt.prog <= 0) { pt.prog = 0; pt.owner = 'neutral'; } }
        else pt.prog = Math.min(100, pt.prog + 0.5 * dt);
        if (pt.prog >= 100 && pt.owner !== 'red') { pt.owner = 'red'; pt.prog = 100; }
      } else {
        pt.prog = Math.max(0, pt.prog - 0.3 * dt);
      }
    }
  }

  // Эскорт
  if (b.mode === 'escort' && b.convoy) {
    const c = b.convoy;
    if (c.hp > 0) {
      c.x = Math.min(c.targetX, c.x + c.speed * dt);
      c.progress = (c.x - 100) / (c.targetX - 100) * 100;
      if (c.x >= c.targetX - 1) { endBattle('win'); return; }
    } else { endBattle('lose'); return; }
  }

  // Видимость
  if (typeof updateRecon === 'function') updateRecon(b, state);
  const playerSpotted = (typeof checkPlayerSpotted === 'function') ? checkPlayerSpotted(b) : false;
  const spotInd = document.getElementById('spottedIndicator');
  if (spotInd) spotInd.classList.toggle('on', playerSpotted);

  // ИИ врагов
  b.enemies.forEach(e => {
    let target = p;
    if (b.mode === 'ffa') {
      const allTargets = [p, ...b.enemies.filter(x => x !== e)];
      let best = null, bestD = Infinity;
      allTargets.forEach(tt => {
        const d = Math.hypot(tt.x - e.x, tt.y - e.y);
        if (d < bestD) { bestD = d; best = tt; }
      });
      target = best || p;
    } else if (b.mode === 'escort' && b.convoy && b.convoy.hp > 0) {
      target = Math.random() < 0.5 ? b.convoy : p;
    }
    if (typeof updateSmartAI === 'function') updateSmartAI(e, target, b, dt, 'enemy');
  });

  // ИИ союзников
  b.allies.forEach(a => {
    if (!a.target || a.target.hp <= 0) {
      a.target = b.enemies.reduce((best, en) => {
        const d = Math.hypot(en.x - a.x, en.y - a.y);
        return !best || d < best.d ? { en, d } : best;
      }, null)?.en || null;
    }
    if (typeof updateSmartAI === 'function') updateSmartAI(a, a.target, b, dt, 'ally');
  });

  // Артиллерия
  if (typeof updateArtillery === 'function') updateArtillery(b, dt);

  // Пули
  for (let i = b.bullets.length - 1; i >= 0; i--) {
    const bu = b.bullets[i];
    bu.x += bu.vx * dt; bu.y += bu.vy * dt; bu.life -= dt;
    if (bu.atgm) {
      const targets = bu.owner === 'player' || bu.owner === 'ally' ? b.enemies : [p, ...b.allies];
      let best = null, bestD = 600;
      targets.forEach(tt => {
        const d = Math.hypot(tt.x - bu.x, tt.y - bu.y);
        if (d < bestD) { bestD = d; best = tt; }
      });
      if (best) {
        const ang = Math.atan2(best.y - bu.y, best.x - bu.x);
        const curAng = Math.atan2(bu.vy, bu.vx);
        let diff = ang - curAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turn = clamp(diff, -0.05, 0.05) * dt;
        const sp = Math.hypot(bu.vx, bu.vy);
        const newAng = curAng + turn;
        bu.vx = Math.cos(newAng) * sp;
        bu.vy = Math.sin(newAng) * sp;
      }
    }
    if (bu.life <= 0 || bu.x < 0 || bu.x > cv.width || bu.y < 0 || bu.y > cv.height || collidesWithWalls(bu.x, bu.y, 8, 8, b.walls)) {
      if (bu.radius > 0) explode(bu.x, bu.y, bu.radius, bu.damage, bu.owner, b);
      b.bullets.splice(i, 1); continue;
    }
    if (bu.owner === 'player' || bu.owner === 'ally') {
      let hit = false;
      for (let j = b.enemies.length - 1; j >= 0; j--) {
        const e = b.enemies[j];
        if (Math.abs(bu.x - e.x) < e.w / 2 && Math.abs(bu.y - e.y) < e.h / 2) {
          const hitZone = resolveHitZone(bu, e);
          const zone = HIT_ZONES[hitZone] || HIT_ZONES.front;
          const crit = Math.random() < AMMO[bu.ammo].critChance * zone.critMult;
          damageTarget(e, bu.damage, bu.ammo, b, 'enemy', crit, hitZone);
          hit = true; break;
        }
      }
      if (hit && !bu.pierce) { b.bullets.splice(i, 1); continue; }
    } else if (bu.owner === 'enemy') {
      if (Math.abs(bu.x - p.x) < p.w / 2 && Math.abs(bu.y - p.y) < p.h / 2) {
        if (p.hasAPS && p.apsCooldown <= 0) {
          p.apsCooldown = 180;
          spawnParticles(bu.x, bu.y, 12, '#5b9bd5', 4, b);
          addKillFeed('🛡 КАЗ перехватил снаряд!');
          b.bullets.splice(i, 1); continue;
        }
        const hitZone = resolveHitZone(bu, p);
        const zone = HIT_ZONES[hitZone] || HIT_ZONES.front;
        const crit = Math.random() < 0.08 * zone.critMult;
        damagePlayer(bu.damage, b, crit, hitZone);
        b.bullets.splice(i, 1); continue;
      }
      for (let j = b.allies.length - 1; j >= 0; j--) {
        const a = b.allies[j];
        if (Math.abs(bu.x - a.x) < a.w / 2 && Math.abs(bu.y - a.y) < a.h / 2) {
          damageTarget(a, bu.damage, bu.ammo, b, 'ally', false, 'front');
          b.bullets.splice(i, 1); break;
        }
      }
      if (b.mode === 'escort' && b.convoy) {
        const c = b.convoy;
        if (Math.abs(bu.x - c.x) < c.w / 2 && Math.abs(bu.y - c.y) < c.h / 2) {
          c.hp -= bu.damage; b.bullets.splice(i, 1); continue;
        }
      }
    }
  }

  // Частицы
  for (let i = b.particles.length - 1; i >= 0; i--) {
    const pt = b.particles[i];
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.96; pt.vy *= 0.96; pt.life -= dt;
    if (pt.life <= 0) b.particles.splice(i, 1);
  }
  if (p.hitFlash > 0) p.hitFlash -= dt;

  document.getElementById('blueCount').textContent = b.allies.length + 1;
  document.getElementById('redCount').textContent = b.enemies.length;
  document.getElementById('battleKills').textContent = b.kills;
  document.getElementById('battleHpFill').style.width = (p.hp / p.maxHp * 100) + '%';
  document.getElementById('battleHpText').textContent = Math.max(0, Math.round(p.hp));
  updateObjectiveBar(b);
  if (typeof renderCrewPanel === 'function') renderCrewPanel(b);

  if (b.kills >= 100 && !b.nukeTriggered) {
    b.nukeTriggered = true;
    triggerNuke(b);
  }
}

// ===== УРОН =====
function damageTarget(target, rawDmg, ammoType, b, side, crit, hitZone) {
  const penMult = AMMO[ammoType] ? AMMO[ammoType].pen : 1;
  const zone = HIT_ZONES[hitZone] || HIT_ZONES.front;
  let dmg = rawDmg * penMult * zone.dmgMult * 0.9;
  if (crit) { dmg *= 2.5; addKillFeed('💥 КРИТ! ' + zone.name); }
  target.hp -= dmg;
  spawnParticles(target.x, target.y, crit ? 15 : 6, crit ? '#ffaa00' : '#f39c12', crit ? 5 : 3, b);
  if (zone.crewHit > 0 && Math.random() < zone.crewHit && target.crew) {
    const crewMember = ['driver', 'gunner', 'loader', 'commander'][Math.floor(Math.random() * 4)];
    if (target.crew[crewMember]) {
      target.crew[crewMember].hp = Math.max(0, (target.crew[crewMember].hp || 100) - 40);
      if (target.crew[crewMember].hp <= 0) {
        target.crew[crewMember].dead = true;
        if (typeof CREW_SPECS !== 'undefined') addKillFeed(`☠ ${CREW_SPECS[crewMember].name} выведен из строя!`);
      }
    }
  }
  if (target.hp <= 0) {
    if (side === 'enemy') {
      const idx = b.enemies.indexOf(target);
      if (idx !== -1) b.enemies.splice(idx, 1);
      b.score.blue++; b.kills++;
      addKillFeed(`Вы уничтожили врага (${b.kills})` + (crit ? ' [КРИТ]' : ''));
      if (state.settings.sound) playExplosionSound();
      spawnParticles(target.x, target.y, 20, '#e74c3c', 5, b);
      const xpGain = (60 + Math.round(b.tank.br * 12)) * (crit ? 2 : 1);
      const silverGain = (40 + Math.round(b.tank.br * 6)) * (crit ? 2 : 1);
      state.xp += xpGain; state.silver += silverGain;
      if (typeof addCrewXp === 'function') addCrewXp(b.tank.id, xpGain * 0.5);
    } else {
      const idx = b.allies.indexOf(target);
      if (idx !== -1) b.allies.splice(idx, 1);
      b.score.red++;
    }
  }
}

function damagePlayer(dmg, b, crit, hitZone) {
  const eff = tankEffectiveStats(b.tank);
  let reduced = dmg * (1 - eff.armor);
  if (crit) reduced *= 2.5;
  b.player.hp -= reduced;
  b.player.hitFlash = 10;
  b.player.lastHitTime = performance.now();
  spawnParticles(b.player.x, b.player.y, crit ? 15 : 6, crit ? '#ffaa00' : '#ff6b6b', crit ? 5 : 3, b);
  if (state.settings.sound) playExplosionSound();
  if (b.player.hp <= 0) { b.player.hp = 0; endBattle('lose'); }
}

function firePlayer() {
  const b = state.battle; const p = b.player;
  const am = AMMO[p.ammo]; const a = p.turretAngle;
  const eff = tankEffectiveStats(b.tank);
  const dmg = am.dmg * eff.gunDmg * 14;
  b.bullets.push({
    x: p.x + Math.cos(a) * 34, y: p.y + Math.sin(a) * 34,
    vx: Math.cos(a) * am.speed, vy: Math.sin(a) * am.speed,
    life: 120, damage: dmg, owner: 'player', ammo: p.ammo,
    color: am.color, radius: am.radius, pierce: am.pierce, atgm: am.atgm,
  });
  if (state.settings.sound) playShotSound();
}

function explode(x, y, radius, damage, owner, b) {
  spawnParticles(x, y, 15, '#f39c12', 4, b);
  if (owner === 'player' || owner === 'ally') {
    for (let j = b.enemies.length - 1; j >= 0; j--) {
      const e = b.enemies[j]; const d = Math.hypot(e.x - x, e.y - y);
      if (d < radius) { const falloff = 1 - d / radius * 0.5; damageTarget(e, damage * falloff, 'HE', b, 'enemy', false, 'front'); }
    }
  } else {
    const p = b.player; const d = Math.hypot(p.x - x, p.y - y);
    if (d < radius) { const falloff = 1 - d / radius * 0.5; damagePlayer(damage * falloff, b, false, 'front'); }
  }
}

function spawnParticles(x, y, count, color, speedMax, b) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2; const s = rand(0.5, speedMax);
    b.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 30, maxLife: 30, color, size: rand(1.5, 3.5) });
  }
}

function addKillFeed(text) {
  const feed = document.getElementById('killFeed');
  if (!feed) return;
  const kf = document.createElement('div');
  kf.className = 'kf'; kf.textContent = text;
  feed.appendChild(kf);
  setTimeout(() => kf.remove(), 3000);
}

// ===== АРТИЛЛЕРИЯ =====
function callArtillery(b, targetX, targetY) {
  if ((b.player.artilleryCooldown || 0) > 0) { addKillFeed('⏳ Артиллерия перезаряжается'); return; }
  const mods = getMods(b.tank.id);
  if (!mods.artillery) { addKillFeed('❌ Артиллерия не исследована'); return; }
  b.artillery.push({ x: targetX, y: targetY, radius: 120, warningTime: 180, strikeTime: 60, shellsLeft: 8, shellTimer: 0 });
  b.player.artilleryCooldown = 60 * 30;
  addKillFeed('📡 Артиллерия вызвана!');
}
function tryCallArtillery() {
  const b = state.battle; if (!b || !b.active) return;
  callArtillery(b, battleMouse.cx, battleMouse.cy);
}
function updateArtillery(b, dt) {
  for (let i = b.artillery.length - 1; i >= 0; i--) {
    const art = b.artillery[i];
    if (art.warningTime > 0) {
      art.warningTime -= dt;
      const d = Math.hypot(b.player.x - art.x, b.player.y - art.y);
      if (d < art.radius) document.getElementById('artilleryWarning').classList.add('on');
    } else if (art.strikeTime > 0) {
      art.strikeTime -= dt;
      art.shellTimer -= dt;
      if (art.shellTimer <= 0 && art.shellsLeft > 0) {
        art.shellTimer = 8; art.shellsLeft--;
        const sx = art.x + rand(-art.radius, art.radius), sy = art.y + rand(-art.radius, art.radius);
        spawnParticles(sx, sy, 12, '#ffaa00', 5, b);
        for (const e of b.enemies) { if (Math.hypot(e.x - sx, e.y - sy) < 40) { e.hp -= 15; if (e.hp <= 0) { const idx = b.enemies.indexOf(e); if (idx !== -1) b.enemies.splice(idx, 1); b.kills++; b.score.blue++; } } }
        if (Math.hypot(b.player.x - sx, b.player.y - sy) < 40) damagePlayer(15, b, false, 'front');
        for (const a of b.allies) { if (Math.hypot(a.x - sx, a.y - sy) < 40) a.hp -= 15; }
      }
    } else {
      b.artillery.splice(i, 1);
      const d = Math.hypot(b.player.x - art.x, b.player.y - art.y);
      if (d < art.radius) document.getElementById('artilleryWarning').classList.remove('on');
    }
  }
}

// ===== РЕМОНТ =====
function tryRepair() {
  const b = state.battle; if (!b || !b.onPoint) return;
  const now = performance.now();
  if (now - b.player.lastHitTime < 3000) { addKillFeed('⚠ В БОЮ — ремонт недоступен'); return; }
  b.player.hp = b.player.maxHp;
  b.player.ammoCount = 20;
  document.getElementById('battleAmmoCount').textContent = 20;
  addKillFeed('🔧 Ремонт и БК пополнены!');
  if (state.settings.sound) playShotSound();
}

// ===== РЕЗУЛЬТАТ =====
function evaluateModeResult(b) {
  if (b.mode === 'capture' || b.mode === 'king') {
    const bluePts = b.points.filter(pt => pt.owner === 'blue').length;
    const redPts = b.points.filter(pt => pt.owner === 'red').length;
    if (bluePts > redPts) return 'win';
    if (redPts > bluePts) return 'lose';
    return 'draw';
  }
  if (b.mode === 'team' || b.mode === 'ffa') {
    return b.score.blue > b.score.red ? 'win' : b.score.blue < b.score.red ? 'lose' : 'draw';
  }
  if (b.mode === 'assault') return b.kills >= 10 ? 'win' : 'draw';
  if (b.mode === 'duel') return b.kills >= 1 ? 'win' : 'lose';
  if (b.mode === 'escort') return b.convoy && b.convoy.progress >= 100 ? 'win' : 'lose';
  return 'draw';
}

function updateObjectiveBar(b) {
  const bar = document.getElementById('objectiveBar');
  if (!bar) return;
  if (b.mode === 'capture' || b.mode === 'king') {
    bar.innerHTML = b.points.map(pt => {
      const fillCol = pt.owner === 'blue' ? '#5b9bd5' : pt.owner === 'red' ? '#e74c3c' : '#9aa4b0';
      return `<div class="obj ${pt.owner}">${pt.id}${pt.prog < 100 ? `<span class="prog"><i style="width:${pt.prog}%;background:${fillCol}"></i></span>` : ''}</div>`;
    }).join('');
  } else if (b.mode === 'team') {
    bar.innerHTML = `<div class="obj blue">🔵 ${b.score.blue}</div><div class="obj red">🔴 ${b.score.red}</div>`;
  } else if (b.mode === 'ffa') {
    bar.innerHTML = `<div class="obj neutral">💀 Убийств: ${b.kills}</div>`;
  } else if (b.mode === 'assault') {
    bar.innerHTML = `<div class="obj neutral">🌊 Волна ${b.wave}</div>`;
  } else if (b.mode === 'escort') {
    const c = b.convoy;
    bar.innerHTML = c ? `<div class="obj blue">🚚 Конвой: ${Math.round(c.progress)}% · HP ${Math.round(c.hp)}</div>` : '';
  } else if (b.mode === 'duel') {
    bar.innerHTML = `<div class="obj neutral">🥊 1 на 1 · Врагов: ${b.enemies.length}</div>`;
  }
}

// ===== ЯДЕРКА =====
function triggerNuke(b) {
  const nuke = document.getElementById('nukeOverlay');
  if (nuke) nuke.classList.add('on');
  addKillFeed('☢ ЯДЕРНАЯ ЭСКАЛАЦИЯ!');
  [...b.enemies].forEach(e => {
    b.kills++; b.score.blue++;
    spawnParticles(e.x, e.y, 30, '#ff6600', 6, b);
    if (state.settings.sound) playExplosionSound();
  });
  b.enemies = [];
  [...b.allies].forEach(a => { spawnParticles(a.x, a.y, 20, '#5b9bd5', 5, b); });
  b.allies = [];
  const cv = document.getElementById('battleCanvas');
  for (let i = 0; i < 100; i++) spawnParticles(rand(0, cv.width), rand(0, cv.height), 3, '#ffaa00', 8, b);
  setTimeout(() => {
    if (nuke) nuke.classList.remove('on');
    if (b.active) endBattle('win');
  }, 2500);
}

// ===== ЖЁСТКИЙ ВЫХОД В АНГАР =====
function hardToHangar() {
  // Закрываем все модалки
  document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
  // Скрываем HUD боя
  const hud = document.getElementById('battleHud');
  if (hud) hud.style.display = 'none';
  // Убираем оверлеи
  const nuke = document.getElementById('nukeOverlay');
  if (nuke) nuke.classList.remove('on');
  const art = document.getElementById('artilleryWarning');
  if (art) art.classList.remove('on');
  const spot = document.getElementById('spottedIndicator');
  if (spot) spot.classList.remove('on');
  // Обнуляем бой
  state.battle = null;
  // Переключаем экран на ангар
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const hangar = document.getElementById('hangar');
  if (hangar) hangar.classList.add('active');
  // Обновляем ангар
  if (typeof renderHangar === 'function') renderHangar();
  state.screen = 'hangar';
}

// ===== ПАУЗА =====
function togglePause() {
  const b = state.battle; if (!b || !b.active) return;
  b.paused = !b.paused;
  const pm = document.getElementById('pauseModal');
  if (pm) pm.classList.toggle('open', b.paused);
}

// ===== КОНЕЦ БОЯ =====
function endBattle(result) {
  const b = state.battle; if (!b) return;
  b.active = false;
  const cv = document.getElementById('battleCanvas');
  document.removeEventListener('keydown', battleKeyDown);
  document.removeEventListener('keyup', battleKeyUp);
  cv.removeEventListener('mousemove', battleMouseMove);
  cv.removeEventListener('mousedown', battleMouseDown);
  cv.removeEventListener('mouseup', battleMouseUp);

  const win = result === 'win', draw = result === 'draw';
  const xpGain = win ? 200 : draw ? 100 : 50;
  const silverGain = win ? 150 : draw ? 80 : 40;
  state.xp += xpGain; state.silver += silverGain;
  saveGame();

  document.getElementById('resultTitle').textContent = win ? '🏆 Победа!' : draw ? '🤝 Ничья' : '💀 Поражение';
  document.getElementById('resKills').textContent = b.kills;
  document.getElementById('resXpGain').textContent = '+' + xpGain;
  document.getElementById('resSilverGain').textContent = '+' + silverGain;
  document.getElementById('resWin').textContent = win ? 'ДА' : draw ? 'НИЧЬЯ' : 'НЕТ';
  document.getElementById('resTip').textContent = win ? 'Отличный бой!' : draw ? 'Равный бой.' : 'Не сдавайтесь!';
  document.getElementById('resultModal').classList.add('open');
  document.getElementById('killFeed').innerHTML = '';
  const nuke = document.getElementById('nukeOverlay');
  if (nuke) nuke.classList.remove('on');
  // Не обнуляем state.battle здесь — обнулим при клике "В ангар"
}

// ===== ОТРИСОВКА =====
function drawBattle() {
  const b = state.battle; if (!b) return;
  const cv = document.getElementById('battleCanvas');
  const c2d = cv.getContext('2d');
  c2d.fillStyle = '#1a1f16'; c2d.fillRect(0, 0, cv.width, cv.height);
  c2d.strokeStyle = 'rgba(255,255,255,0.03)'; c2d.lineWidth = 1;
  for (let x = 0; x < cv.width; x += 60) { c2d.beginPath(); c2d.moveTo(x, 0); c2d.lineTo(x, cv.height); c2d.stroke(); }
  for (let y = 0; y < cv.height; y += 60) { c2d.beginPath(); c2d.moveTo(0, y); c2d.lineTo(cv.width, y); c2d.stroke(); }

  // Точки
  for (const pt of b.points) {
    const col = pt.owner === 'blue' ? '#5b9bd5' : pt.owner === 'red' ? '#e74c3c' : '#6b7684';
    c2d.strokeStyle = col; c2d.lineWidth = 3;
    c2d.beginPath(); c2d.arc(pt.x, pt.y, 60, 0, Math.PI * 2); c2d.stroke();
    c2d.fillStyle = col + '22'; c2d.beginPath(); c2d.arc(pt.x, pt.y, 60, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = col; c2d.font = 'bold 22px Segoe UI'; c2d.textAlign = 'center';
    c2d.fillText(pt.id, pt.x, pt.y + 8);
  }

  // Конвой
  if (b.mode === 'escort' && b.convoy) {
    const c = b.convoy;
    c2d.fillStyle = '#5b9bd5'; c2d.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
    c2d.strokeStyle = '#fff'; c2d.lineWidth = 2; c2d.strokeRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
    c2d.fillStyle = '#000'; c2d.fillRect(c.x - c.w / 2, c.y - c.h / 2 - 8, c.w, 5);
    c2d.fillStyle = '#43a047'; c2d.fillRect(c.x - c.w / 2, c.y - c.h / 2 - 8, c.w * (c.hp / c.maxHp), 5);
  }

  // Декор
  if (b.decor) for (const d of b.decor) drawDecor(c2d, d);

  // Стены
  for (const w of b.walls) {
    c2d.fillStyle = '#3a3a3a'; c2d.fillRect(w.x, w.y, w.w, w.h);
    c2d.strokeStyle = '#555'; c2d.lineWidth = 2; c2d.strokeRect(w.x, w.y, w.w, w.h);
  }

  // Артиллерия
  if (b.artillery) for (const art of b.artillery) drawArtillery(c2d, art);

  // Союзники
  for (const a of b.allies) {
    drawTank(c2d, a.x, a.y, a.angle, a.turretAngle, 'usa', { bw: 48, bh: 28, tr: 13, bl: 40, tw: 7, tshape: 'round', hull: 'slope', extras: ['sight'] }, 1, false);
    c2d.fillStyle = '#5b9bd5'; c2d.beginPath(); c2d.arc(a.x, a.y - 32, 3, 0, Math.PI * 2); c2d.fill();
    if (state.settings.showEnemyHp) {
      c2d.fillStyle = '#000'; c2d.fillRect(a.x - 20, a.y - 42, 40, 4);
      c2d.fillStyle = '#5b9bd5'; c2d.fillRect(a.x - 20, a.y - 42, 40 * (a.hp / a.maxHp), 4);
    }
  }

  // Враги
  for (const e of b.enemies) {
    const hidden = !e.visible;
    if (hidden) continue;
    const tankDef = tankById(e.tankId || 't64');
    drawTank(c2d, e.x, e.y, e.angle, e.turretAngle, 'ussr', tankDef ? tankDef.v : { bw: 48, bh: 28, tr: 13, bl: 40, tw: 7, tshape: 'round', hull: 'slope', extras: ['era'] }, 1, true);
    c2d.fillStyle = e.ffa ? '#e8b923' : (e.aiLevel ? e.aiLevel.color : '#e74c3c');
    c2d.beginPath(); c2d.arc(e.x, e.y - 32, 3, 0, Math.PI * 2); c2d.fill();
    if (state.settings.showEnemyHp) {
      c2d.fillStyle = '#000'; c2d.fillRect(e.x - 20, e.y - 42, 40, 4);
      c2d.fillStyle = '#e74c3c'; c2d.fillRect(e.x - 20, e.y - 42, 40 * (e.hp / e.maxHp), 4);
      if (e.aiLevel) { c2d.fillStyle = e.aiLevel.color; c2d.font = 'bold 8px Segoe UI'; c2d.textAlign = 'center'; c2d.fillText(e.aiLevel.name, e.x, e.y - 46); }
    }
    if (e.spotted) { c2d.fillStyle = '#e8b923'; c2d.font = 'bold 12px Segoe UI'; c2d.textAlign = 'center'; c2d.fillText('👁', e.x + 20, e.y - 32); }
  }

  // Игрок
  const p = b.player;
  const camo = (typeof getCamo === 'function') ? getCamo(p) : null;
  drawTank(c2d, p.x, p.y, p.angle, p.turretAngle, b.tank.nation, b.tank.v, 1, false, camo ? camo.color : null);
  if (p.hitFlash > 0 && Math.floor(p.hitFlash / 2) % 2 === 0) {
    c2d.fillStyle = 'rgba(255,255,255,0.5)';
    c2d.beginPath(); c2d.arc(p.x, p.y, 25, 0, Math.PI * 2); c2d.fill();
  }
  c2d.strokeStyle = 'rgba(232,185,35,0.15)'; c2d.lineWidth = 1.5; c2d.setLineDash([5, 5]);
  c2d.beginPath(); c2d.arc(p.x, p.y, b.aimRadius, 0, Math.PI * 2); c2d.stroke();
  c2d.setLineDash([]);

  const now = performance.now();
  const inCombat = (now - p.lastHitTime) < 3000;
  if (b.onPoint && !inCombat && p.hp < p.maxHp) {
    c2d.strokeStyle = '#43a047'; c2d.lineWidth = 2;
    c2d.beginPath(); c2d.arc(p.x, p.y, 32, 0, Math.PI * 2); c2d.stroke();
    c2d.fillStyle = '#43a047'; c2d.font = 'bold 10px Segoe UI'; c2d.textAlign = 'center';
    c2d.fillText('🔧 РЕМОНТ', p.x, p.y - 38);
  } else if (b.onPoint && inCombat) {
    c2d.fillStyle = '#e74c3c'; c2d.font = 'bold 10px Segoe UI'; c2d.textAlign = 'center';
    c2d.fillText('⚠ В БОЮ — РЕМОНТ НЕДОСТУПЕН', p.x, p.y - 38);
  }

  // Прицел
  c2d.strokeStyle = 'rgba(255,255,255,0.5)'; c2d.lineWidth = 1.2;
  c2d.beginPath(); c2d.arc(battleMouse.cx, battleMouse.cy, 10, 0, Math.PI * 2);
  c2d.moveTo(battleMouse.cx - 16, battleMouse.cy); c2d.lineTo(battleMouse.cx - 4, battleMouse.cy);
  c2d.moveTo(battleMouse.cx + 4, battleMouse.cy); c2d.lineTo(battleMouse.cx + 16, battleMouse.cy);
  c2d.moveTo(battleMouse.cx, battleMouse.cy - 16); c2d.lineTo(battleMouse.cx, battleMouse.cy - 4);
  c2d.moveTo(battleMouse.cx, battleMouse.cy + 4); c2d.lineTo(battleMouse.cx, battleMouse.cy + 16);
  c2d.stroke();

  // Пули
  for (const bu of b.bullets) drawBullet(c2d, bu);

  // Частицы
  for (const pt of b.particles) {
    const alpha = pt.life / pt.maxLife; c2d.globalAlpha = alpha; c2d.fillStyle = pt.color;
    c2d.beginPath(); c2d.arc(pt.x, pt.y, pt.size * (0.5 + alpha * 0.5), 0, Math.PI * 2); c2d.fill();
  }
  c2d.globalAlpha = 1;
}

console.log('battle.js loaded (full, v7, lvl fixed)');