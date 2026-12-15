'use strict';

// Система видимости: танк виден, если враг в радиусе обзора И не скрыт маскировкой/декором
// Базовый радиус обзора — 400 px. Меняется от навыков командира, модификаций, маскировки.

const VISION = {
  baseRadius: 400,
  bushReduce: 0.35,     // куст снижает видимость на 35%
  treeReduce: 0.5,      // дерево снижает на 50%
  camoNetReduce: 0.25,  // масксеть снижает на 25% в кустах
  reconBonus: 0.15,     // разведка +15%
  spottedTimeout: 3,    // секунд после потери видимости
};

// Расчёт радиуса обзора для танка
function getVisionRadius(unit, state) {
  let r = VISION.baseRadius;
  const crew = getCrewForTank(state.selectedTank);
  if (crew) {
    r *= 1 + (crew.commander.spotting || 0) * 0.08;
    r *= 1 + (crew.commander.leadership || 0) * 0.05;
  }
  const mods = getMods(state.selectedTank);
  if (mods.recon) r *= 1 + VISION.reconBonus * mods.recon;
  if (mods.camoNet) r *= 1 - VISION.camoNetReduce * mods.camoNet;
  return r;
}

// Проверка: виден ли юнит (враг) с точки зрения игрока
function isVisibleTo(observer, target, state, decor) {
  const visionR = getVisionRadius(observer, state);
  const dist = Math.hypot(target.x - observer.x, target.y - observer.y);
  if (dist > visionR) return false;

  // Маскировка цели
  let visMult = 1.0;
  const targetCamo = getCamo(target);
  if (targetCamo) visMult *= targetCamo.visMult;
  const targetMods = getMods(target.tankId || 't64');
  if (targetMods.camo) visMult *= 1 - 0.2 * targetMods.camo;

  // Декор: кусты, деревья
  for (const d of decor) {
    const dd = Math.hypot(target.x - d.x, target.y - d.y);
    if (dd < d.r) {
      if (d.type === 'bush') visMult *= 1 - VISION.bushReduce;
      else if (d.type === 'tree') visMult *= 1 - VISION.treeReduce;
    }
  }

  // Эффективный радиус с учётом маскировки
  const effectiveR = visionR * visMult;
  return dist <= effectiveR;
}

// Обновление разведданных: если союзник видит врага — враг "помечен" для всех
function updateRecon(battle, state) {
  const { enemies, allies, player } = battle;
  const observer = player;
  const decor = battle.decor || [];
  for (const e of enemies) {
    let visible = isVisibleTo(observer, e, state, decor);
    // Союзники тоже дают разведданные
    if (!visible) {
      for (const a of allies) {
        if (a.hp <= 0) continue;
        if (isVisibleTo(a, e, state, decor)) {
          visible = true;
          if (!e.spottedByAlly) {
            e.spottedByAlly = true;
            addKillFeed(`👁 Союзник обнаружил врага`);
          }
          break;
        }
      }
    }
    e.visible = visible;
    if (visible) {
      e.lastSeenTime = performance.now();
      e.spotted = true;
    } else {
      // Если не виден дольше spottedTimeout — снимаем метку
      if (e.lastSeenTime && performance.now() - e.lastSeenTime > VISION.spottedTimeout * 1000) {
        e.spotted = false;
      }
    }
  }
}

// Проверка: заметили ли игрока (для индикатора "ВАС ЗАМЕТИЛИ")
function checkPlayerSpotted(battle) {
  const { enemies, player } = battle;
  const decor = battle.decor || [];
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const dist = Math.hypot(e.x - player.x, e.y - player.y);
    const visionR = 380; // радиус обзора врага
    if (dist < visionR) {
      // Учитываем маскировку игрока
      let visMult = 1.0;
      const camo = getCamo(player);
      if (camo) visMult *= camo.visMult;
      for (const d of decor) {
        const dd = Math.hypot(player.x - d.x, player.y - d.y);
        if (dd < d.r) {
          if (d.type === 'bush') visMult *= 1 - VISION.bushReduce;
          else if (d.type === 'tree') visMult *= 1 - VISION.treeReduce;
        }
      }
      if (dist <= visionR * visMult) {
        return true;
      }
    }
  }
  return false;
}

console.log('vision.js loaded');