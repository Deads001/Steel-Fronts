'use strict';

// ===== ЦВЕТА =====
function shade(hex, p) {
  const n = parseInt(hex.replace('#', ''), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.round(Math.max(0, Math.min(255, r + (p < 0 ? r * p : (255 - r) * p))));
  g = Math.round(Math.max(0, Math.min(255, g + (p < 0 ? g * p : (255 - g) * p))));
  b = Math.round(Math.max(0, Math.min(255, b + (p < 0 ? b * p : (255 - b) * p))));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

const NATION_COLORS = {
  ussr: { body: '#3a4a2a', turret: '#4a5a3a' },
  germany: { body: '#4a4a52', turret: '#5a5a62' },
  usa: { body: '#5a5a3a', turret: '#6a6a4a' },
  britain: { body: '#3a4a5a', turret: '#4a5a6a' },
  china: { body: '#4a3a2a', turret: '#5a4a3a' },
  enemy: { body: '#5a2a2a', turret: '#7a3a3a' },
};

// ===== КОРПУС =====
function drawHull(c2d, bw, bh, col, hullType, extras, camoColor) {
  const hw = bw / 2, hh = bh / 2;
  const bodyCol = camoColor ? shade(camoColor, 0) : col.body;

  c2d.fillStyle = '#0e0e0e';
  c2d.fillRect(-hw, -hh - 3, bw, 6);
  c2d.fillRect(-hw, hh - 3, bw, 6);
  c2d.fillStyle = '#1e1e1e';
  for (let i = -hw + 2; i < hw - 2; i += 6) {
    c2d.fillRect(i, -hh - 3, 3, 6);
    c2d.fillRect(i, hh - 3, 3, 6);
  }

  const bg = c2d.createLinearGradient(0, -hh, 0, hh);
  bg.addColorStop(0, shade(bodyCol, 0.2));
  bg.addColorStop(0.5, bodyCol);
  bg.addColorStop(1, shade(bodyCol, -0.35));
  c2d.fillStyle = bg;
  c2d.beginPath();
  if (hullType === 'box') {
    c2d.rect(-hw + 2, -hh, bw - 4, bh);
  } else if (hullType === 'wedge') {
    c2d.moveTo(-hw + 2, -hh); c2d.lineTo(hw - 6, -hh);
    c2d.lineTo(hw, -hh + 5); c2d.lineTo(hw, hh - 5);
    c2d.lineTo(hw - 6, hh); c2d.lineTo(-hw + 2, hh);
  } else {
    c2d.moveTo(-hw + 2, -hh); c2d.lineTo(hw - 4, -hh);
    c2d.lineTo(hw, -hh + 5); c2d.lineTo(hw, hh - 5);
    c2d.lineTo(hw - 4, hh); c2d.lineTo(-hw + 2, hh);
  }
  c2d.closePath(); c2d.fill();
  c2d.strokeStyle = 'rgba(0,0,0,0.7)'; c2d.lineWidth = 1.5; c2d.stroke();
  c2d.fillStyle = 'rgba(255,255,255,0.1)';
  c2d.fillRect(-hw + 4, -hh + 2, bw - 8, 3);

  if (extras.includes('era')) {
    c2d.fillStyle = shade(bodyCol, -0.25);
    for (let i = -hw + 8; i < hw - 8; i += 9) {
      c2d.fillRect(i, -hh, 7, 4);
      c2d.fillRect(i, hh - 4, 7, 4);
    }
  }
  if (extras.includes('skirts')) {
    c2d.fillStyle = shade(bodyCol, -0.2);
    c2d.fillRect(-hw + 4, -hh + 5, bw - 8, 3);
    c2d.fillRect(-hw + 4, hh - 8, bw - 8, 3);
  }
  if (extras.includes('splinter')) {
    c2d.fillStyle = 'rgba(0,0,0,0.3)';
    for (let i = -hw + 10; i < hw - 10; i += 10) {
      c2d.beginPath(); c2d.moveTo(i, -hh); c2d.lineTo(i + 4, -hh + 3); c2d.lineTo(i - 4, -hh + 3); c2d.fill();
    }
  }
  if (extras.includes('cage')) {
    c2d.strokeStyle = shade(bodyCol, -0.4); c2d.lineWidth = 1;
    for (let i = -hw + 6; i < hw - 4; i += 7) {
      c2d.beginPath(); c2d.moveTo(i, -hh); c2d.lineTo(i, -hh + 5); c2d.stroke();
    }
  }
}

// ===== БАШНЯ =====
function drawTurret(c2d, tr, tw, bl, col, tshape, extras, camoColor) {
  const turretCol = camoColor ? shade(camoColor, 0.15) : col.turret;
  const tg = c2d.createRadialGradient(-3, -3, 2, 0, 0, tr + 2);
  tg.addColorStop(0, shade(turretCol, 0.3));
  tg.addColorStop(1, shade(turretCol, -0.35));
  c2d.fillStyle = tg;
  c2d.beginPath();
  if (tshape === 'box') {
    c2d.rect(-tr, -tr * 0.85, tr * 2, tr * 1.7);
  } else if (tshape === 'wedge') {
    c2d.moveTo(-tr, -tr * 0.85);
    c2d.lineTo(tr * 0.6, -tr * 0.7);
    c2d.lineTo(tr, 0);
    c2d.lineTo(tr * 0.6, tr * 0.7);
    c2d.lineTo(-tr, tr * 0.85);
  } else if (tshape === 'dome') {
    c2d.ellipse(0, 0, tr, tr * 0.75, 0, Math.PI, 0);
    c2d.lineTo(-tr, tr * 0.5);
    c2d.lineTo(tr, tr * 0.5);
  } else {
    c2d.ellipse(0, 0, tr, tr * 0.85, 0, 0, Math.PI * 2);
  }
  c2d.closePath(); c2d.fill();
  c2d.strokeStyle = 'rgba(0,0,0,0.7)'; c2d.lineWidth = 1.6; c2d.stroke();
  c2d.fillStyle = 'rgba(255,255,255,0.18)';
  c2d.beginPath(); c2d.ellipse(-3, -4, tr * 0.45, tr * 0.3, 0, 0, Math.PI * 2); c2d.fill();

  c2d.fillStyle = '#1a1a1a'; c2d.fillRect(tr - 2, -tw / 2, bl, tw);
  c2d.fillStyle = '#3a3a3a'; c2d.fillRect(tr - 2, -tw / 2 + 1, bl, tw / 2);
  c2d.fillStyle = '#2a2a2a'; c2d.fillRect(tr + bl - 7, -tw / 2 - 2, 8, tw + 4);
  c2d.fillStyle = '#4a4a4a'; c2d.fillRect(tr + bl - 6, -tw / 2 - 1, 6, tw + 2);

  if (extras.includes('mg')) {
    c2d.fillStyle = '#2a2a2a'; c2d.fillRect(tr - 4, -tw - 2, 12, 2.5);
  }
  if (extras.includes('sight')) {
    c2d.fillStyle = '#5b9bd5'; c2d.beginPath(); c2d.arc(-tr * 0.3, -tr * 0.5, 2.5, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = '#8a94a0'; c2d.fillRect(-tr * 0.6, -tr * 0.7, 5, 3);
  }
  if (extras.includes('aps')) {
    c2d.fillStyle = '#5b9bd5';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      c2d.beginPath(); c2d.arc(Math.cos(a) * (tr + 3), Math.sin(a) * (tr + 3), 3, 0, Math.PI * 2); c2d.fill();
    }
  }
  c2d.fillStyle = '#4a4a4a'; c2d.fillRect(-tr + 1, -tr - 1, 1.8, tr);
}

// ===== ТАНК =====
function drawTank(c2d, x, y, angle, turretAngle, nation, v, scale = 1, isEnemy = false, camoColor = null, hidden = false) {
  if (hidden) return;
  const col = isEnemy ? NATION_COLORS.enemy : (NATION_COLORS[nation] || NATION_COLORS.ussr);
  c2d.save();
  c2d.translate(x, y);
  c2d.scale(scale, scale);

  c2d.fillStyle = 'rgba(0,0,0,0.35)';
  c2d.beginPath(); c2d.ellipse(0, 5, v.bw * 0.55, v.bh * 0.6, 0, 0, Math.PI * 2); c2d.fill();

  c2d.save(); c2d.rotate(angle);
  drawHull(c2d, v.bw, v.bh, col, v.hull, v.extras || [], camoColor);
  c2d.restore();

  c2d.save(); c2d.rotate(turretAngle);
  drawTurret(c2d, v.tr, v.tw, v.bl, col, v.tshape, v.extras || [], camoColor);
  c2d.restore();

  c2d.restore();
}

// ===== МИНИ-ТАНК =====
function drawMiniTank(c2d, tank, cx, cy, scale = 0.5) {
  const col = NATION_COLORS[tank.nation] || NATION_COLORS.ussr;
  const v = tank.v;
  c2d.save(); c2d.translate(cx, cy); c2d.scale(scale, scale);
  drawHull(c2d, v.bw, v.bh, col, v.hull, v.extras || [], null);
  drawTurret(c2d, v.tr, v.tw, v.bl, col, v.tshape, v.extras || [], null);
  c2d.restore();
}

// ===== СНАРЯД =====
function drawBullet(c2d, bu) {
  const ang = Math.atan2(bu.vy, bu.vx);
  const am = AMMO[bu.ammo] || AMMO.AP;
  c2d.save();
  c2d.translate(bu.x, bu.y);
  c2d.rotate(ang);

  if (am.shape === 'ap') {
    c2d.fillStyle = '#e8b923';
    c2d.beginPath(); c2d.moveTo(-8, -3); c2d.lineTo(4, -3); c2d.lineTo(8, 0); c2d.lineTo(4, 3); c2d.lineTo(-8, 3); c2d.closePath(); c2d.fill();
    c2d.fillStyle = '#fff8d0'; c2d.fillRect(-8, -1, 8, 1.5);
    c2d.strokeStyle = 'rgba(0,0,0,0.5)'; c2d.lineWidth = 1; c2d.stroke();
  } else if (am.shape === 'apfsds') {
    c2d.fillStyle = '#3498db';
    c2d.beginPath(); c2d.moveTo(-14, -2); c2d.lineTo(6, -2); c2d.lineTo(14, 0); c2d.lineTo(6, 2); c2d.lineTo(-14, 2); c2d.closePath(); c2d.fill();
    c2d.fillStyle = '#5bc0ff'; c2d.fillRect(-14, -0.8, 18, 1.6);
    c2d.fillStyle = '#1a5a8a';
    c2d.beginPath(); c2d.moveTo(-14, -2); c2d.lineTo(-18, -4); c2d.lineTo(-16, 0); c2d.closePath(); c2d.fill();
    c2d.beginPath(); c2d.moveTo(-14, 2); c2d.lineTo(-18, 4); c2d.lineTo(-16, 0); c2d.closePath(); c2d.fill();
    c2d.strokeStyle = 'rgba(0,0,0,0.5)'; c2d.lineWidth = 1; c2d.stroke();
  } else if (am.shape === 'heat') {
    c2d.fillStyle = '#e67e22';
    c2d.beginPath(); c2d.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = '#ffaa44'; c2d.beginPath(); c2d.ellipse(2, 0, 4, 3, 0, 0, Math.PI * 2); c2d.fill();
    c2d.strokeStyle = 'rgba(255,200,100,0.7)'; c2d.lineWidth = 2;
    c2d.beginPath(); c2d.moveTo(9, 0); c2d.lineTo(20, 0); c2d.stroke();
    c2d.strokeStyle = 'rgba(255,255,200,0.4)'; c2d.lineWidth = 4;
    c2d.beginPath(); c2d.moveTo(9, 0); c2d.lineTo(18, 0); c2d.stroke();
    c2d.strokeStyle = 'rgba(0,0,0,0.5)'; c2d.lineWidth = 1; c2d.stroke();
  } else if (am.shape === 'he') {
    c2d.fillStyle = '#e74c3c';
    c2d.beginPath(); c2d.ellipse(0, 0, 8, 6, 0, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = '#ff6b6b'; c2d.beginPath(); c2d.ellipse(2, -1, 4, 3, 0, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = 'rgba(200,200,200,0.4)';
    for (let i = 0; i < 3; i++) {
      c2d.beginPath(); c2d.arc(-10 - i * 4, (i % 2 ? 1 : -1) * 2, 3 - i * 0.5, 0, Math.PI * 2); c2d.fill();
    }
    c2d.strokeStyle = 'rgba(0,0,0,0.5)'; c2d.lineWidth = 1; c2d.stroke();
  } else if (am.shape === 'atgm') {
    c2d.fillStyle = '#9b59b6';
    c2d.beginPath(); c2d.moveTo(-10, -3); c2d.lineTo(6, -3); c2d.lineTo(12, 0); c2d.lineTo(6, 3); c2d.lineTo(-10, 3); c2d.closePath(); c2d.fill();
    c2d.fillStyle = '#c08bdb'; c2d.fillRect(-10, -1, 14, 2);
    c2d.fillStyle = '#5a2a7a';
    c2d.beginPath(); c2d.moveTo(-10, -3); c2d.lineTo(-14, -5); c2d.lineTo(-12, -1); c2d.closePath(); c2d.fill();
    c2d.beginPath(); c2d.moveTo(-10, 3); c2d.lineTo(-14, 5); c2d.lineTo(-12, 1); c2d.closePath(); c2d.fill();
    c2d.fillStyle = 'rgba(255,150,50,0.7)';
    c2d.beginPath(); c2d.arc(-14, 0, 4, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = 'rgba(255,220,100,0.5)';
    c2d.beginPath(); c2d.arc(-18, 0, 3, 0, Math.PI * 2); c2d.fill();
    c2d.strokeStyle = 'rgba(0,0,0,0.5)'; c2d.lineWidth = 1; c2d.stroke();
  }
  c2d.restore();
  c2d.fillStyle = am.color + '33';
  c2d.beginPath(); c2d.arc(bu.x, bu.y, 10, 0, Math.PI * 2); c2d.fill();
}

// ===== ДЕКОР =====
function drawDecor(c2d, decor) {
  if (decor.type === 'bush') {
    c2d.fillStyle = 'rgba(40, 70, 40, 0.85)';
    c2d.beginPath(); c2d.arc(decor.x, decor.y, decor.r, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = 'rgba(60, 100, 60, 0.6)';
    c2d.beginPath(); c2d.arc(decor.x - decor.r * 0.3, decor.y - decor.r * 0.3, decor.r * 0.5, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = 'rgba(80, 130, 80, 0.4)';
    c2d.beginPath(); c2d.arc(decor.x + decor.r * 0.2, decor.y + decor.r * 0.2, decor.r * 0.4, 0, Math.PI * 2); c2d.fill();
  } else if (decor.type === 'tree') {
    c2d.fillStyle = '#3a2a1a';
    c2d.fillRect(decor.x - 4, decor.y - 6, 8, 14);
    c2d.fillStyle = 'rgba(30, 80, 30, 0.9)';
    c2d.beginPath(); c2d.arc(decor.x, decor.y - 10, decor.r, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = 'rgba(50, 110, 50, 0.7)';
    c2d.beginPath(); c2d.arc(decor.x - decor.r * 0.4, decor.y - decor.r * 0.5 - 10, decor.r * 0.6, 0, Math.PI * 2); c2d.fill();
  } else if (decor.type === 'rock') {
    c2d.fillStyle = '#5a5a62';
    c2d.beginPath();
    c2d.moveTo(decor.x - decor.r, decor.y);
    c2d.lineTo(decor.x - decor.r * 0.5, decor.y - decor.r * 0.8);
    c2d.lineTo(decor.x + decor.r * 0.3, decor.y - decor.r * 0.9);
    c2d.lineTo(decor.x + decor.r, decor.y - decor.r * 0.2);
    c2d.lineTo(decor.x + decor.r * 0.6, decor.y + decor.r * 0.3);
    c2d.lineTo(decor.x - decor.r * 0.6, decor.y + decor.r * 0.3);
    c2d.closePath(); c2d.fill();
    c2d.strokeStyle = '#3a3a42'; c2d.lineWidth = 1.5; c2d.stroke();
  }
}

// ===== АРТИЛЛЕРИЯ =====
function drawArtillery(c2d, art) {
  if (art.warningTime > 0) {
    const pulse = 0.3 + 0.3 * Math.sin(performance.now() / 100);
    c2d.strokeStyle = 'rgba(231, 76, 60, ' + pulse + ')';
    c2d.lineWidth = 3;
    c2d.setLineDash([8, 6]);
    c2d.beginPath(); c2d.arc(art.x, art.y, art.radius, 0, Math.PI * 2); c2d.stroke();
    c2d.setLineDash([]);
    c2d.fillStyle = 'rgba(231, 76, 60, 0.15)';
    c2d.beginPath(); c2d.arc(art.x, art.y, art.radius, 0, Math.PI * 2); c2d.fill();
    c2d.fillStyle = '#e74c3c'; c2d.font = 'bold 14px Segoe UI'; c2d.textAlign = 'center';
    c2d.fillText('⚠ АРТОБСТРЕЛ', art.x, art.y - art.radius - 10);
  }
}

// ===== ЗВУК =====
let audioCtx = null;
function ensureAudio() {
  if (!state.settings.sound) return null;
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function playShotSound() {
  const ctx = ensureAudio(); if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(180, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.15);
  g.gain.setValueAtTime(0.25, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
  o.connect(g); g.connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + 0.2);
}
function playExplosionSound() {
  const ctx = ensureAudio(); if (!ctx) return;
  const bufferSize = ctx.sampleRate * 0.4;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const g = ctx.createGain(); g.gain.value = 0.35;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 800;
  src.connect(filter); filter.connect(g); g.connect(ctx.destination);
  src.start();
}

console.log('render.js loaded (clean, v7)');