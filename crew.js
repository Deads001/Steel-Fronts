'use strict';

// Прогресс экипажа сохраняется отдельно для каждого танка
function getCrewForTank(tankId) {
  if (!state.crew[tankId]) {
    state.crew[tankId] = {
      commander: { spotting: 0, radio: 0, leadership: 0, xp: 0 },
      driver:    { driving: 0, braking: 0, repair: 0, xp: 0 },
      gunner:    { aiming: 0, rangefind: 0, quality: 0, xp: 0 },
      loader:    { speed: 0, quality: 0, stamina: 0, xp: 0 },
      common:    { survivability: 0, experience: 0 },
    };
  }
  return state.crew[tankId];
}

// Опыт экипажа за бой
function addCrewXp(tankId, amount) {
  const c = getCrewForTank(tankId);
  const expBonus = 1 + (c.common.experience || 0) * 0.10;
  const gain = Math.floor(amount * expBonus);
  c.commander.xp += gain;
  c.driver.xp += gain;
  c.gunner.xp += gain;
  c.loader.xp += gain;
  saveGame();
  return gain;
}

// Время ремонта зависит от навыка "Ремонт" механика-водителя
function getRepairTime(tankId) {
  const c = getCrewForTank(tankId);
  const baseRepair = 8.0; // секунд
  const driverRepair = c.driver.repair || 0;
  const mods = getMods(tankId);
  const modRepair = mods.repair || 0;
  return baseRepair * (1 - driverRepair * 0.10) * (1 - modRepair * 0.15);
}

// Применение навыков экипажа к характеристикам танка
function applyCrewSkills(tank, eff) {
  const c = getCrewForTank(tank.id);
  // Водитель
  eff.speed *= 1 + (c.driver.driving || 0) * 0.05;
  eff.rotSpeed *= 1 + (c.driver.braking || 0) * 0.06;
  // Наводчик
  eff.accuracy = 1 + (c.gunner.aiming || 0) * 0.06;
  eff.aimRange = 1 + (c.gunner.rangefind || 0) * 0.10;
  eff.spread = 1 - (c.gunner.quality || 0) * 0.08;
  // Заряжающий
  eff.reloadSec *= 1 - (c.loader.speed || 0) * 0.06;
  eff.gunDmg *= 1 + (c.loader.quality || 0) * 0.05;
  eff.ammoCount = 20 + (c.loader.stamina || 0) * 2;
  // Общие
  eff.hp *= 1 + (c.common.survivability || 0) * 0.08;
  return eff;
}

// Отрисовка панели экипажа в бою
function renderCrewPanel(battle) {
  const panel = document.getElementById('crewPanel');
  if (!panel) return;
  const crew = battle.crew;
  let html = '';
  const specs = [
    { key: 'driver', name: 'Вод.', icon: '🔧' },
    { key: 'gunner', name: 'Нав.', icon: '🎯' },
    { key: 'loader', name: 'Зар.', icon: '💥' },
    { key: 'commander', name: 'Ком.', icon: '🎖' },
  ];
  for (const s of specs) {
    const c = crew[s.key];
    const dead = c.dead;
    const hp = c.hp || 100;
    html += `<div class="crew-slot ${dead ? 'dead' : ''}">
      <div class="cn">${s.icon} ${s.name}</div>
      <div class="ch"><i style="width:${hp}%"></i></div>
    </div>`;
  }
  panel.innerHTML = html;
}

console.log('crew.js loaded');