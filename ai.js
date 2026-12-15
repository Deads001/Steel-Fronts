'use strict';

// Обновление ИИ для юнита
function updateSmartAI(unit, target, b, dt, side) {
  if (!target) return;
  const cv = document.getElementById('battleCanvas');
  const lvl = unit.aiLevel || aiLevelById('average');
  const dx = target.x - unit.x, dy = target.y - unit.y;
  const dist = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  unit.turretAngle = ang;

  // Выбор тактики
  unit.tacticTimer -= dt;
  if (unit.tacticTimer <= 0) {
    unit.tacticTimer = 180 + rand(0, 120);
    if (unit.hp < unit.maxHp * 0.35 && lvl.tacticSkill > 0.4) unit.tactic = 'retreat';
    else if (dist > 350 && lvl.tacticSkill > 0.3) unit.tactic = 'flank';
    else unit.tactic = Math.random() < lvl.tacticSkill ? 'flank' : 'direct';
  }

  let desiredAngle = ang;
  let move = 0;
  if (unit.tactic === 'retreat') {
    desiredAngle = ang + Math.PI;
    move = unit.speed * 1.2 * dt;
  } else if (unit.tactic === 'flank') {
    const sideSign = (unit.x + unit.y) % 2 < 1 ? 1 : -1;
    desiredAngle = ang + sideSign * 0.6;
    move = unit.speed * dt;
  } else {
    if (dist > 220 + 30) move = unit.speed * dt;
    else if (dist < 220 - 30) move = -unit.speed * 0.5 * dt;
  }

  // Чайник иногда застревает
  if (lvl.id === 'noob' && Math.random() < 0.01) {
    desiredAngle += rand(-1, 1);
  }
  // Киберспортсмены используют обходы и хитрости
  if (lvl.esports) {
    if (dist < 150) {
      desiredAngle = ang + Math.PI * 0.7;
      move = unit.speed * 1.3 * dt;
    }
    if (unit.hp < unit.maxHp * 0.3) {
      desiredAngle = ang + Math.PI;
      move = unit.speed * 1.5 * dt;
    }
  }

  let finalAngle = desiredAngle;
  if (move > 0) {
    const nx = unit.x + Math.cos(finalAngle) * move;
    const ny = unit.y + Math.sin(finalAngle) * move;
    if (collidesWithWalls(nx, ny, unit.w, unit.h, b.walls)) {
      for (let off = 0.5; off < Math.PI; off += 0.5) {
        for (const sgn of [1, -1]) {
          const a2 = desiredAngle + sgn * off;
          const nx2 = unit.x + Math.cos(a2) * move;
          const ny2 = unit.y + Math.sin(a2) * move;
          if (!collidesWithWalls(nx2, ny2, unit.w, unit.h, b.walls)) {
            finalAngle = a2; break;
          }
        }
      }
    }
  }
  unit.angle = finalAngle;

  // Движение с коллизией танков (исправлено)
  const oldX = unit.x, oldY = unit.y;
  if (move !== 0) {
    const nx = clamp(unit.x + Math.cos(finalAngle) * move, unit.w / 2, cv.width - unit.w / 2);
    const ny = clamp(unit.y + Math.sin(finalAngle) * move, unit.h / 2, cv.height - unit.h / 2);
    // Коллизия со стенами
    let canX = !collidesWithWalls(nx, unit.y, unit.w, unit.h, b.walls);
    let canY = !collidesWithWalls(unit.x, ny, unit.w, unit.h, b.walls);
    // Коллизия с другими танками
    const otherUnits = side === 'enemy' ? [b.player, ...b.allies, ...b.enemies.filter(e => e !== unit)] : [b.player, ...b.enemies, ...b.allies.filter(a => a !== unit)];
    for (const o of otherUnits) {
      if (o === unit || o.hp <= 0) continue;
      if (Math.abs(nx - o.x) < (unit.w + o.w) / 2 && Math.abs(unit.y - o.y) < (unit.h + o.h) / 2) canX = false;
      if (Math.abs(unit.x - o.x) < (unit.w + o.w) / 2 && Math.abs(ny - o.y) < (unit.h + o.h) / 2) canY = false;
    }
    if (canX) unit.x = nx;
    if (canY) unit.y = ny;
  }
  unit.vx = unit.x - oldX; unit.vy = unit.y - oldY;

  // Стрельба
  unit.cooldown -= dt;
  if (unit.cooldown <= 0 && dist < 520) {
    const leadTime = (dist / 6) * lvl.leadSkill;
    const tx = target.x + (target.vx || 0) * leadTime;
    const ty = target.y + (target.vy || 0) * leadTime;
    const errorAngle = (1 - lvl.accuracy) * 0.4;
    const aimAng = Math.atan2(ty - unit.y, tx - unit.x) + rand(-errorAngle, errorAngle);
    const sp = 6 * dt;
    b.bullets.push({
      x: unit.x + Math.cos(aimAng) * 30, y: unit.y + Math.sin(aimAng) * 30,
      vx: Math.cos(aimAng) * sp, vy: Math.sin(aimAng) * sp, life: 100,
      damage: unit.damage, owner: side === 'enemy' ? 'enemy' : 'ally',
      ammo: unit.ammo, color: side === 'enemy' ? '#ff6b6b' : '#5b9bd5',
      radius: 0, pierce: false, atgm: false,
    });
    unit.cooldown = unit.cooldownMax;
    if (side === 'enemy' && state.settings.sound) playShotSound();
  }
}

// Выбор уровня ИИ в зависимости от сложности
function pickAILevel() {
  const d = state.settings.difficulty;
  const r = Math.random() * 100;
  if (d < 8) return r < 70 ? 'noob' : 'average';
  if (d < 16) return r < 40 ? 'noob' : r < 75 ? 'average' : 'veteran';
  if (d < 24) return r < 20 ? 'noob' : r < 50 ? 'average' : r < 80 ? 'veteran' : r < 92 ? 'sniper' : 'aggressor';
  // Высокая сложность: киберспортсмены
  return r < 20 ? 'veteran' : r < 45 ? 'sniper' : r < 60 ? 'aggressor' : r < 75 ? 'cyber_pro' : r < 85 ? 'cyber_sniper' : r < 92 ? 'cyber_rusher' : r < 97 ? 'cyber_tactician' : 'cyber_legend';
}

console.log('ai.js loaded');