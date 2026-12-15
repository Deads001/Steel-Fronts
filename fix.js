'use strict';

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
  if (typeof state !== 'undefined') state.battle = null;
  // Переключаем экран на ангар
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const hangar = document.getElementById('hangar');
  if (hangar) hangar.classList.add('active');
  // Обновляем ангар
  if (typeof renderHangar === 'function') renderHangar();
  if (typeof state !== 'undefined') state.screen = 'hangar';
}

// ===== ПЕРЕХВАТ КЛИКОВ ПО КНОПКАМ =====
document.addEventListener('click', function (e) {
  const t = e.target;
  if (!t) return;
  // Ищем ближайшую кнопку (если клик по вложенному элементу)
  const btn = t.closest ? t.closest('button, .nav-btn, .menu-btn, .mode-btn') : t;
  if (!btn) return;
  const id = (btn.id || '').toLowerCase();
  const txt = (btn.textContent || '').toLowerCase().trim();

  // Кнопки выхода в ангар / меню / сдачи
  if (
    id.includes('resultok') ||
    id.includes('surrender') ||
    id.includes('tomenu') ||
    id.includes('pausetomenu') ||
    txt.includes('в ангар') ||
    txt.includes('выйти в ангар') ||
    txt.includes('в меню') ||
    txt.includes('сдаться')
  ) {
    // Не трогаем кнопки главного меню
    if (btn.closest && btn.closest('#mainMenu')) return;
    e.preventDefault();
    e.stopPropagation();
    hardToHangar();
    return;
  }

  // Кнопка "Продолжить" в паузе
  if (id.includes('resume') || txt.includes('продолжить')) {
    document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
    if (typeof state !== 'undefined' && state.battle) state.battle.paused = false;
    return;
  }
}, true);

console.log('fix.js loaded — выход в ангар через кнопки работает');