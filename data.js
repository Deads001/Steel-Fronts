'use strict';

const NATIONS = [
  { id: 'ussr', name: 'СССР / РФ', color: '#8a3a3a' },
  { id: 'germany', name: 'Германия', color: '#4a4a5a' },
  { id: 'usa', name: 'США', color: '#3a5a3a' },
  { id: 'britain', name: 'Великобритания', color: '#3a4a5a' },
  { id: 'china', name: 'Китай', color: '#5a4a2a' },
];
const RANKS = [7, 8, 9, 10];
const RANK_NAMES = { 7: 'VII', 8: 'VIII', 9: 'IX', 10: 'X' };
const BRANCH_TYPES = { medium: { name: 'Средние', icon: '▲' }, heavy: { name: 'Тяжёлые', icon: '■' }, light: { name: 'Лёгкие', icon: '●' } };

const RELOAD_DATA = {
  't64': 6.8, 't72b': 7.1, 't80': 6.5, 't90': 6.5, 't14': 6.0,
  't62m': 7.5, 't80bvm': 6.5, 't80l': 6.8, 't72m2': 7.1,
  'leopard1a5': 6.5, 'leopard2a5': 6.0, 'leopard2a6': 6.0, 'leopard2a7': 6.0, 'leopard2a8': 5.8,
  'm48g': 7.5, 'leopard2pso': 6.2, 'leopard2a4l': 6.0, 'leopard2a6l': 6.0,
  'm60a3': 7.0, 'm1a1': 5.3, 'm1a2': 5.3, 'm1a2sep4': 5.0,
  'm1a1ha': 5.5, 'm1a2c': 5.2, 'm1l': 5.3, 'm1a2l': 5.3,
  'challenger1': 8.0, 'challenger2': 8.0, 'challenger3': 7.5, 'challenger3m': 7.5,
  'challenger2h': 8.5, 'challenger2m': 8.2, 'challenger1l': 8.0,
  'type96': 7.0, 'type99': 6.5, 'type99a2': 6.5, 'type100': 6.2,
  'type99g': 6.8, 'type99a2h': 6.5, 'type96l': 7.0, 'type99l': 6.5,
};

const TANKS = [
  { id: 't64', nation: 'ussr', branch: 'medium', rank: 7, name: 'Т-64Б', br: 7.3, costXp: 0, unlock: null, desc: 'Старый, но живучий.', hp: 100, speed: 2.0, rot: 0.045, armor: 0.15, gunDmg: 1.0, ammo: ['AP', 'HEAT', 'APFSDS'], v: { bw: 48, bh: 28, tr: 13, bl: 38, tw: 7, tshape: 'round', hull: 'slope', extras: ['era', 'skirts'] } },
  { id: 't72b', nation: 'ussr', branch: 'medium', rank: 7, name: 'Т-72Б', br: 7.5, costXp: 5000, unlock: 't64', desc: 'Крепкая версия Т-72.', hp: 108, speed: 2.0, rot: 0.045, armor: 0.2, gunDmg: 1.06, ammo: ['AP', 'HEAT', 'APFSDS'], v: { bw: 50, bh: 29, tr: 14, bl: 40, tw: 7, tshape: 'round', hull: 'slope', extras: ['era', 'skirts', 'sight'] } },
  { id: 't80', nation: 'ussr', branch: 'medium', rank: 8, name: 'Т-80У', br: 8.3, costXp: 12000, unlock: 't72b', desc: 'Быстрый, с хорошим ОБПС.', hp: 95, speed: 2.5, rot: 0.055, armor: 0.18, gunDmg: 1.12, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 50, bh: 28, tr: 14, bl: 42, tw: 7, tshape: 'dome', hull: 'slope', extras: ['era', 'skirts', 'mg'] } },
  { id: 't90', nation: 'ussr', branch: 'medium', rank: 9, name: 'Т-90М «Прорыв»', br: 9.3, costXp: 24000, unlock: 't80', desc: 'Топ ветки РФ.', hp: 120, speed: 2.2, rot: 0.05, armor: 0.28, gunDmg: 1.2, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 52, bh: 30, tr: 15, bl: 44, tw: 8, tshape: 'wedge', hull: 'wedge', extras: ['era', 'cage', 'sight', 'mg'] } },
  { id: 't14', nation: 'ussr', branch: 'medium', rank: 10, name: 'Т-14 «Армата»', br: 10.0, costXp: 50000, unlock: 't90', desc: 'Перспективный танк. КАЗ.', hp: 130, speed: 2.4, rot: 0.055, armor: 0.34, gunDmg: 1.28, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 54, bh: 31, tr: 16, bl: 46, tw: 8, tshape: 'wedge', hull: 'wedge', extras: ['era', 'cage', 'aps', 'sight', 'mg'] } },
  { id: 't62m', nation: 'ussr', branch: 'heavy', rank: 7, name: 'Т-62М', br: 7.0, costXp: 0, unlock: null, desc: 'Старый танк с неплохой пушкой.', hp: 105, speed: 1.9, rot: 0.042, armor: 0.18, gunDmg: 1.05, ammo: ['AP', 'HEAT'], v: { bw: 52, bh: 30, tr: 14, bl: 44, tw: 7, tshape: 'round', hull: 'box', extras: ['era'] } },
  { id: 't80bvm', nation: 'ussr', branch: 'heavy', rank: 9, name: 'Т-80БВМ', br: 9.0, costXp: 20000, unlock: 't62m', desc: 'Модернизированный Т-80.', hp: 108, speed: 2.6, rot: 0.055, armor: 0.24, gunDmg: 1.18, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 50, bh: 29, tr: 15, bl: 42, tw: 8, tshape: 'dome', hull: 'slope', extras: ['era', 'skirts', 'sight'] } },
  { id: 't80l', nation: 'ussr', branch: 'light', rank: 8, name: 'Т-80УК', br: 8.0, costXp: 10000, unlock: null, desc: 'Лёгкая версия Т-80.', hp: 88, speed: 2.7, rot: 0.06, armor: 0.15, gunDmg: 1.1, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 46, bh: 26, tr: 12, bl: 40, tw: 7, tshape: 'round', hull: 'slope', extras: ['era', 'skirts'] } },
  { id: 't72m2', nation: 'ussr', branch: 'light', rank: 9, name: 'Т-72М2', br: 9.0, costXp: 22000, unlock: 't80l', desc: 'Экспортный Т-72 с КАЗ.', hp: 95, speed: 2.4, rot: 0.055, armor: 0.22, gunDmg: 1.15, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 48, bh: 27, tr: 13, bl: 42, tw: 7, tshape: 'round', hull: 'slope', extras: ['era', 'aps', 'sight'] } },

  { id: 'leopard1a5', nation: 'germany', branch: 'medium', rank: 7, name: 'Leopard 1A5', br: 7.3, costXp: 0, unlock: null, desc: 'Быстрый, но слабо бронированный.', hp: 90, speed: 2.4, rot: 0.055, armor: 0.1, gunDmg: 1.08, ammo: ['AP', 'HEAT', 'APFSDS'], v: { bw: 46, bh: 26, tr: 12, bl: 42, tw: 7, tshape: 'round', hull: 'slope', extras: ['sight'] } },
  { id: 'leopard2a5', nation: 'germany', branch: 'medium', rank: 8, name: 'Leopard 2A5', br: 8.0, costXp: 12000, unlock: 'leopard1a5', desc: 'Классический Leopard 2.', hp: 108, speed: 2.25, rot: 0.05, armor: 0.22, gunDmg: 1.14, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 50, bh: 28, tr: 14, bl: 44, tw: 7, tshape: 'wedge', hull: 'wedge', extras: ['sight', 'skirts'] } },
  { id: 'leopard2a6', nation: 'germany', branch: 'medium', rank: 8, name: 'Leopard 2A6', br: 8.3, costXp: 15000, unlock: 'leopard2a5', desc: 'Точный ОБПС.', hp: 105, speed: 2.3, rot: 0.05, armor: 0.2, gunDmg: 1.15, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 50, bh: 28, tr: 14, bl: 46, tw: 7, tshape: 'wedge', hull: 'wedge', extras: ['sight', 'skirts'] } },
  { id: 'leopard2a7', nation: 'germany', branch: 'medium', rank: 9, name: 'Leopard 2A7V', br: 9.0, costXp: 25000, unlock: 'leopard2a6', desc: 'Лучшая ветка Германии.', hp: 118, speed: 2.3, rot: 0.05, armor: 0.3, gunDmg: 1.22, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 52, bh: 30, tr: 15, bl: 48, tw: 8, tshape: 'wedge', hull: 'wedge', extras: ['era', 'cage', 'sight'] } },
  { id: 'leopard2a8', nation: 'germany', branch: 'medium', rank: 10, name: 'Leopard 2A8', br: 10.0, costXp: 52000, unlock: 'leopard2a7', desc: 'Новейший Leopard. КАЗ.', hp: 125, speed: 2.35, rot: 0.052, armor: 0.34, gunDmg: 1.3, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 54, bh: 31, tr: 16, bl: 50, tw: 8, tshape: 'wedge', hull: 'wedge', extras: ['era', 'cage', 'aps', 'sight', 'mg'] } },
  { id: 'm48g', nation: 'germany', branch: 'heavy', rank: 7, name: 'M48A2G', br: 7.0, costXp: 4000, unlock: null, desc: 'Тяжёлый немецкий танк.', hp: 115, speed: 1.8, rot: 0.04, armor: 0.2, gunDmg: 1.0, ammo: ['AP', 'HEAT'], v: { bw: 54, bh: 32, tr: 16, bl: 42, tw: 7, tshape: 'dome', hull: 'box', extras: ['mg'] } },
  { id: 'leopard2pso', nation: 'germany', branch: 'heavy', rank: 9, name: 'Leopard 2 PSO', br: 9.3, costXp: 26000, unlock: 'm48g', desc: 'Городской вариант.', hp: 130, speed: 2.0, rot: 0.045, armor: 0.34, gunDmg: 1.18, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 54, bh: 32, tr: 17, bl: 48, tw: 8, tshape: 'wedge', hull: 'wedge', extras: ['era', 'cage', 'skirts', 'sight'] } },
  { id: 'leopard2a4l', nation: 'germany', branch: 'light', rank: 8, name: 'Leopard 2A4M', br: 8.0, costXp: 11000, unlock: null, desc: 'Лёгкая модификация 2A4.', hp: 92, speed: 2.6, rot: 0.058, armor: 0.16, gunDmg: 1.1, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 46, bh: 26, tr: 12, bl: 44, tw: 7, tshape: 'wedge', hull: 'slope', extras: ['sight'] } },
  { id: 'leopard2a6l', nation: 'germany', branch: 'light', rank: 9, name: 'Leopard 2A6M', br: 9.0, costXp: 24000, unlock: 'leopard2a4l', desc: 'Лёгкая модификация с КАЗ.', hp: 98, speed: 2.5, rot: 0.058, armor: 0.2, gunDmg: 1.16, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 48, bh: 27, tr: 13, bl: 46, tw: 7, tshape: 'wedge', hull: 'wedge', extras: ['aps', 'sight'] } },

  { id: 'm60a3', nation: 'usa', branch: 'medium', rank: 7, name: 'M60A3', br: 7.0, costXp: 0, unlock: null, desc: 'Старый американский танк.', hp: 100, speed: 1.9, rot: 0.045, armor: 0.16, gunDmg: 1.02, ammo: ['AP', 'HEAT'], v: { bw: 50, bh: 30, tr: 14, bl: 42, tw: 7, tshape: 'dome', hull: 'box', extras: ['mg'] } },
  { id: 'm1a1', nation: 'usa', branch: 'medium', rank: 8, name: 'M1A1 Abrams', br: 8.0, costXp: 13000, unlock: 'm60a3', desc: 'Американская классика.', hp: 110, speed: 2.4, rot: 0.052, armor: 0.2, gunDmg: 1.12, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 52, bh: 30, tr: 15, bl: 46, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'sight'] } },
  { id: 'm1a2', nation: 'usa', branch: 'medium', rank: 9, name: 'M1A2 SEP v3', br: 9.0, costXp: 26000, unlock: 'm1a1', desc: 'Топ ветки США.', hp: 122, speed: 2.35, rot: 0.05, armor: 0.3, gunDmg: 1.25, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 54, bh: 32, tr: 16, bl: 48, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'splinter', 'sight', 'mg'] } },
  { id: 'm1a2sep4', nation: 'usa', branch: 'medium', rank: 10, name: 'M1A2 SEP v4', br: 10.0, costXp: 54000, unlock: 'm1a2', desc: 'Перспективная модернизация. КАЗ.', hp: 128, speed: 2.35, rot: 0.052, armor: 0.35, gunDmg: 1.32, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 56, bh: 33, tr: 17, bl: 50, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'splinter', 'aps', 'sight', 'mg'] } },
  { id: 'm1a1ha', nation: 'usa', branch: 'heavy', rank: 8, name: 'M1A1 HA', br: 8.3, costXp: 14000, unlock: null, desc: 'Усиленная броня Abrams.', hp: 118, speed: 2.3, rot: 0.05, armor: 0.26, gunDmg: 1.16, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 54, bh: 32, tr: 16, bl: 46, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'splinter', 'sight'] } },
  { id: 'm1a2c', nation: 'usa', branch: 'heavy', rank: 9, name: 'M1A2C', br: 9.3, costXp: 28000, unlock: 'm1a1ha', desc: 'Тяжёлая версия с КАЗ.', hp: 132, speed: 2.2, rot: 0.05, armor: 0.36, gunDmg: 1.22, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 56, bh: 33, tr: 17, bl: 48, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'splinter', 'aps', 'sight'] } },
  { id: 'm1l', nation: 'usa', branch: 'light', rank: 8, name: 'M1A1 AIM', br: 8.0, costXp: 11500, unlock: null, desc: 'Лёгкая версия Abrams.', hp: 92, speed: 2.6, rot: 0.058, armor: 0.16, gunDmg: 1.08, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 48, bh: 27, tr: 13, bl: 44, tw: 7, tshape: 'wedge', hull: 'slope', extras: ['sight'] } },
  { id: 'm1a2l', nation: 'usa', branch: 'light', rank: 9, name: 'M1A2 TUSK', br: 9.0, costXp: 25000, unlock: 'm1l', desc: 'Лёгкая версия с ПТУР.', hp: 98, speed: 2.5, rot: 0.058, armor: 0.2, gunDmg: 1.16, ammo: ['AP', 'HEAT', 'APFSDS', 'HE', 'ATGM'], v: { bw: 50, bh: 28, tr: 14, bl: 46, tw: 7, tshape: 'wedge', hull: 'slope', extras: ['era', 'sight', 'mg'] } },

  { id: 'challenger1', nation: 'britain', branch: 'medium', rank: 7, name: 'Challenger 1', br: 7.7, costXp: 0, unlock: null, desc: 'Первый Challenger. Крепкая броня.', hp: 118, speed: 1.85, rot: 0.042, armor: 0.28, gunDmg: 1.0, ammo: ['AP', 'HEAT', 'APFSDS'], v: { bw: 52, bh: 30, tr: 15, bl: 42, tw: 7, tshape: 'box', hull: 'slope', extras: ['skirts'] } },
  { id: 'challenger2', nation: 'britain', branch: 'medium', rank: 8, name: 'Challenger 2', br: 8.3, costXp: 14000, unlock: 'challenger1', desc: 'Очень крепкая броня.', hp: 125, speed: 1.8, rot: 0.04, armor: 0.32, gunDmg: 1.05, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 54, bh: 32, tr: 16, bl: 44, tw: 8, tshape: 'box', hull: 'slope', extras: ['era', 'skirts', 'sight'] } },
  { id: 'challenger3', nation: 'britain', branch: 'medium', rank: 9, name: 'Challenger 3', br: 9.3, costXp: 28000, unlock: 'challenger2', desc: 'Новое орудие, улучшенная броня.', hp: 130, speed: 2.0, rot: 0.045, armor: 0.36, gunDmg: 1.2, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 54, bh: 32, tr: 17, bl: 48, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'cage', 'sight'] } },
  { id: 'challenger3m', nation: 'britain', branch: 'medium', rank: 10, name: 'Challenger 3M', br: 10.0, costXp: 56000, unlock: 'challenger3', desc: 'Топ ветки Британии. КАЗ.', hp: 135, speed: 2.05, rot: 0.045, armor: 0.4, gunDmg: 1.28, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 56, bh: 33, tr: 17, bl: 50, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'cage', 'aps', 'sight', 'mg'] } },
  { id: 'challenger2h', nation: 'britain', branch: 'heavy', rank: 8, name: 'Challenger 2 TES', br: 8.0, costXp: 13000, unlock: null, desc: 'Тяжёлая версия с доп. бронёй.', hp: 138, speed: 1.7, rot: 0.038, armor: 0.38, gunDmg: 1.05, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 56, bh: 34, tr: 17, bl: 44, tw: 8, tshape: 'box', hull: 'slope', extras: ['era', 'skirts', 'cage'] } },
  { id: 'challenger2m', nation: 'britain', branch: 'heavy', rank: 9, name: 'Challenger 2 MED', br: 9.0, costXp: 26000, unlock: 'challenger2h', desc: 'Тяжёлая версия с КАЗ.', hp: 142, speed: 1.75, rot: 0.04, armor: 0.4, gunDmg: 1.12, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 58, bh: 35, tr: 18, bl: 46, tw: 8, tshape: 'box', hull: 'slope', extras: ['era', 'cage', 'aps', 'sight'] } },
  { id: 'challenger1l', nation: 'britain', branch: 'light', rank: 7, name: 'Challenger 1 Mk.2', br: 7.5, costXp: 4500, unlock: null, desc: 'Лёгкая версия Challenger 1.', hp: 98, speed: 2.1, rot: 0.05, armor: 0.2, gunDmg: 1.02, ammo: ['AP', 'HEAT', 'APFSDS'], v: { bw: 48, bh: 27, tr: 13, bl: 42, tw: 7, tshape: 'box', hull: 'slope', extras: ['skirts'] } },

  { id: 'type96', nation: 'china', branch: 'medium', rank: 7, name: 'Type 96A', br: 7.7, costXp: 0, unlock: null, desc: 'Китайский середняк.', hp: 98, speed: 2.3, rot: 0.05, armor: 0.18, gunDmg: 1.05, ammo: ['AP', 'HEAT', 'APFSDS'], v: { bw: 48, bh: 28, tr: 13, bl: 42, tw: 7, tshape: 'round', hull: 'slope', extras: ['era'] } },
  { id: 'type99', nation: 'china', branch: 'medium', rank: 8, name: 'Type 99A', br: 8.3, costXp: 14000, unlock: 'type96', desc: 'Быстрый и точный.', hp: 100, speed: 2.5, rot: 0.055, armor: 0.2, gunDmg: 1.1, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 50, bh: 29, tr: 14, bl: 44, tw: 7, tshape: 'wedge', hull: 'slope', extras: ['era', 'sight'] } },
  { id: 'type99a2', nation: 'china', branch: 'medium', rank: 9, name: 'Type 99A2', br: 9.0, costXp: 27000, unlock: 'type99', desc: 'Улучшенная версия.', hp: 108, speed: 2.55, rot: 0.055, armor: 0.26, gunDmg: 1.18, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 52, bh: 30, tr: 15, bl: 46, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'cage', 'sight'] } },
  { id: 'type100', nation: 'china', branch: 'medium', rank: 10, name: 'Type 100', br: 10.0, costXp: 55000, unlock: 'type99a2', desc: 'Перспективный китайский танк. КАЗ.', hp: 115, speed: 2.6, rot: 0.058, armor: 0.32, gunDmg: 1.3, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 54, bh: 31, tr: 16, bl: 48, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'cage', 'aps', 'sight', 'mg'] } },
  { id: 'type99g', nation: 'china', branch: 'heavy', rank: 8, name: 'Type 99G', br: 8.0, costXp: 12500, unlock: null, desc: 'Тяжёлая версия Type 99.', hp: 118, speed: 2.1, rot: 0.048, armor: 0.3, gunDmg: 1.1, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], v: { bw: 54, bh: 32, tr: 16, bl: 44, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'sight'] } },
  { id: 'type99a2h', nation: 'china', branch: 'heavy', rank: 9, name: 'Type 99A2H', br: 9.2, costXp: 27000, unlock: 'type99g', desc: 'Тяжёлая версия с КАЗ.', hp: 128, speed: 2.2, rot: 0.05, armor: 0.36, gunDmg: 1.18, ammo: ['AP', 'HEAT', 'APFSDS', 'HE'], hasAPS: true, v: { bw: 56, bh: 33, tr: 17, bl: 46, tw: 8, tshape: 'wedge', hull: 'slope', extras: ['era', 'cage', 'aps', 'sight'] } },
  { id: 'type96l', nation: 'china', branch: 'light', rank: 7, name: 'Type 96B', br: 7.5, costXp: 4500, unlock: null, desc: 'Лёгкая версия Type 96.', hp: 88, speed: 2.5, rot: 0.058, armor: 0.15, gunDmg: 1.05, ammo: ['AP', 'HEAT', 'APFSDS'], v: { bw: 46, bh: 26, tr: 12, bl: 42, tw: 7, tshape: 'round', hull: 'slope', extras: ['era'] } },
  { id: 'type99l', nation: 'china', branch: 'light', rank: 9, name: 'Type 99L', br: 9.0, costXp: 24000, unlock: 'type96l', desc: 'Лёгкая версия с ПТУР.', hp: 95, speed: 2.7, rot: 0.06, armor: 0.18, gunDmg: 1.14, ammo: ['AP', 'HEAT', 'APFSDS', 'HE', 'ATGM'], v: { bw: 48, bh: 27, tr: 13, bl: 44, tw: 7, tshape: 'wedge', hull: 'slope', extras: ['era', 'sight'] } },
];

// Зоны попадания: множители урона и шанс крита
const HIT_ZONES = {
  front:  { name: 'Лоб',     dmgMult: 1.0, critMult: 1.0, crewHit: 0.15 },
  cheek:  { name: 'Щека',    dmgMult: 0.8, critMult: 0.8, crewHit: 0.10 },
  side:   { name: 'Борт',    dmgMult: 1.3, critMult: 2.2, crewHit: 0.35 },
  rear:   { name: 'Корма',   dmgMult: 1.6, critMult: 2.8, crewHit: 0.45 },
  engine: { name: 'Двигатель', dmgMult: 1.4, critMult: 2.0, crewHit: 0.20, effect: 'engine' },
  hatch:  { name: 'Люк',     dmgMult: 1.2, critMult: 2.5, crewHit: 0.70, effect: 'crew' },
};

// Типы снарядов с уникальной формой и механикой
const AMMO = {
  AP:     { name: 'Бронебойный', short: 'ББ',   dmg: 1.0,  pen: 1.0, speed: 8.0,  reload: 1.0,  color: '#e8b923', radius: 0,  pierce: false, atgm: false, shape: 'ap',     critChance: 0.15, apCost: 0 },
  APFSDS: { name: 'ОБПС',        short: 'ОБПС', dmg: 1.15, pen: 1.4, speed: 12.0, reload: 1.05, color: '#3498db', radius: 0,  pierce: true,  atgm: false, shape: 'apfsds', critChance: 0.25, apCost: 1500 },
  HEAT:   { name: 'Кумулятив',   short: 'КС',   dmg: 1.25, pen: 1.1, speed: 6.0,  reload: 1.15, color: '#e67e22', radius: 34, pierce: false, atgm: false, shape: 'heat',   critChance: 0.20, apCost: 1000 },
  HE:     { name: 'Фугас',       short: 'ОФ',   dmg: 0.95, pen: 0.5, speed: 5.5,  reload: 1.25, color: '#e74c3c', radius: 60, pierce: false, atgm: false, shape: 'he',     critChance: 0.10, apCost: 800 },
  ATGM:   { name: 'ПТУР',        short: 'ПТУР', dmg: 1.5,  pen: 1.3, speed: 5.0,  reload: 1.6,  color: '#9b59b6', radius: 45, pierce: false, atgm: true,  shape: 'atgm',   critChance: 0.30, apCost: 3000 },
};

// Экипаж: 4 специалиста, у каждого 3 навыка + общие
const CREW_SPECS = {
  commander: {
    name: 'Командир', icon: '🎖',
    skills: {
      spotting:   { name: 'Зоркость',    desc: '+8% радиуса обзора', max: 5 },
      radio:      { name: 'Радиосвязь',  desc: '+10% разведданных', max: 5 },
      leadership: { name: 'Лидерство',   desc: '+5% ко всем навыкам экипажа', max: 5 },
    },
  },
  driver: {
    name: 'Механик-водитель', icon: '🔧',
    skills: {
      driving:  { name: 'Вождение',   desc: '+5% скорости движения', max: 5 },
      braking:  { name: 'Торможение', desc: '+6% скорости поворота', max: 5 },
      repair:   { name: 'Ремонт',     desc: '-10% времени ремонта', max: 5 },
    },
  },
  gunner: {
    name: 'Наводчик', icon: '🎯',
    skills: {
      aiming:    { name: 'Наводка',        desc: '+6% точности', max: 5 },
      rangefind: { name: 'Дальнозоркость', desc: '+10% дальности прицела', max: 5 },
      quality:   { name: 'Качество наводки', desc: '-8% разброса', max: 5 },
    },
  },
  loader: {
    name: 'Заряжающий', icon: '💥',
    skills: {
      speed:   { name: 'Скорость перезарядки', desc: '-6% времени перезарядки', max: 5 },
      quality: { name: 'Качество перезарядки', desc: '+5% урона', max: 5 },
      stamina: { name: 'Выносливость',         desc: '+10% БК', max: 5 },
    },
  },
};

// Общие навыки экипажа
const CREW_COMMON = {
  survivability: { name: 'Живучесть', desc: '+8% HP экипажа', max: 5 },
  experience:    { name: 'Опыт',      desc: '+10% опыта экипажа', max: 5 },
};

// Модификации: отдельные ветки за очки исследований
const MOD_BRANCHES = {
  weapons: {
    name: 'Вооружение', icon: '🔫',
    mods: {
      gun:       { name: 'Орудие',        desc: '+6% урона', max: 3, cost: 2000 },
      reload:    { name: 'Автомат заряжания', desc: '-6% перезарядки', max: 3, cost: 2500 },
      accuracy:  { name: 'Точность',      desc: '-10% разброса', max: 3, cost: 2000 },
      ammoAP:    { name: 'ОБПС',          desc: 'Открывает ОБПС', max: 1, cost: 3000 },
      ammoHEAT:  { name: 'Кумулятив',     desc: 'Открывает КС', max: 1, cost: 2000 },
      ammoHE:    { name: 'Фугас',         desc: 'Открывает ОФ', max: 1, cost: 1500 },
      ammoATGM:  { name: 'ПТУР',          desc: 'Открывает ПТУР', max: 1, cost: 5000 },
    },
  },
  mobility: {
    name: 'Подвижность', icon: '⚙',
    mods: {
      engine:    { name: 'Двигатель',     desc: '+8% скорости', max: 3, cost: 2500 },
      transmission: { name: 'Трансмиссия', desc: '+6% поворота', max: 3, cost: 2000 },
      suspension: { name: 'Подвеска',     desc: '-15% раскачки', max: 3, cost: 1800 },
      brakes:    { name: 'Тормоза',       desc: '+10% торможения', max: 3, cost: 1500 },
    },
  },
  armor: {
    name: 'Бронирование', icon: '🛡',
    mods: {
      hull:      { name: 'Корпус',        desc: '+5% брони', max: 3, cost: 2500 },
      turret:    { name: 'Башня',         desc: '+5% брони башни', max: 3, cost: 2500 },
      era:       { name: 'ДЗ',            desc: '+8% против КС', max: 3, cost: 3000 },
      aps:       { name: 'КАЗ',           desc: 'Активная защита', max: 1, cost: 6000 },
      camo:      { name: 'Маскировка',    desc: '-20% видимость', max: 3, cost: 2000 },
    },
  },
  special: {
    name: 'Специальные', icon: '⭐',
    mods: {
      repair:    { name: 'Ремкомплект',   desc: '-15% времени ремонта', max: 3, cost: 2000 },
      artillery: { name: 'Артиллерия',    desc: 'Вызов артобстрела', max: 1, cost: 4000 },
      recon:     { name: 'Разведка',      desc: '+15% радиуса разведки', max: 3, cost: 2200 },
      camoNet:   { name: 'Масксеть',      desc: '-25% видимость в кустах', max: 3, cost: 2500 },
    },
  },
};

// Уровни ИИ: 5 обычных + 5 киберспортсменов
const AI_LEVELS = [
  { id: 'noob',      name: 'Чайник',      accuracy: 0.25, reaction: 1.6, tacticSkill: 0.2,  leadSkill: 0.1, reloadMult: 1.6, damageMult: 0.8, color: '#8a94a0', esports: false },
  { id: 'average',   name: 'Середняк',    accuracy: 0.55, reaction: 1.0, tacticSkill: 0.5,  leadSkill: 0.4, reloadMult: 1.3, damageMult: 0.9, color: '#e8b923', esports: false },
  { id: 'veteran',   name: 'Ветеран',     accuracy: 0.75, reaction: 0.7, tacticSkill: 0.75, leadSkill: 0.7, reloadMult: 1.1, damageMult: 1.0, color: '#e67e22', esports: false },
  { id: 'sniper',    name: 'Снайпер',     accuracy: 0.9,  reaction: 0.5, tacticSkill: 0.6,  leadSkill: 1.0, reloadMult: 1.2, damageMult: 1.1, color: '#3498db', esports: false },
  { id: 'aggressor', name: 'Агрессор',    accuracy: 0.65, reaction: 0.6, tacticSkill: 0.85, leadSkill: 0.5, reloadMult: 0.9, damageMult: 1.2, color: '#e74c3c', esports: false },
  // Киберспортсмены — равны игроку
  { id: 'cyber_pro',     name: 'Кибер-Про',     accuracy: 0.85, reaction: 0.4, tacticSkill: 0.9,  leadSkill: 0.9, reloadMult: 0.95, damageMult: 1.15, color: '#00d4ff', esports: true },
  { id: 'cyber_sniper',  name: 'Кибер-Снайпер', accuracy: 0.95, reaction: 0.35,tacticSkill: 0.7,  leadSkill: 1.0, reloadMult: 1.05, damageMult: 1.2,  color: '#00ffaa', esports: true },
  { id: 'cyber_rusher',  name: 'Кибер-Рашер',   accuracy: 0.7,  reaction: 0.3, tacticSkill: 0.95, leadSkill: 0.6, reloadMult: 0.85, damageMult: 1.25, color: '#ff00d4', esports: true },
  { id: 'cyber_tactician', name: 'Кибер-Тактик', accuracy: 0.8, reaction: 0.45,tacticSkill: 1.0,  leadSkill: 0.8, reloadMult: 1.0,  damageMult: 1.1,  color: '#ffaa00', esports: true },
  { id: 'cyber_legend',  name: 'Кибер-Легенда', accuracy: 0.92, reaction: 0.3, tacticSkill: 0.98, leadSkill: 0.95,reloadMult: 0.9,  damageMult: 1.3,  color: '#ff3366', esports: true },
];

const MODES = [
  { id: 'capture', name: '🚩 Захват точек', desc: '3 точки, кто захватил больше — победил.', time: 300, teamBased: true },
  { id: 'ffa',     name: '💀 Каждый за себя', desc: 'Все против всех.', time: 300, teamBased: false },
  { id: 'team',    name: '🤝 Командный', desc: 'Синие против красных, как в CS:GO.', time: 180, teamBased: true },
  { id: 'king',    name: '👑 Король горы', desc: 'Одна точка в центре. Удержи её.', time: 240, teamBased: true },
  { id: 'escort',  name: '🚚 Эскорт', desc: 'Защищай конвой от врагов.', time: 240, teamBased: true },
  { id: 'assault', name: '⚔ Штурм', desc: 'Волны врагов, выживи.', time: 300, teamBased: false },
  { id: 'duel',    name: '🥊 Дуэль', desc: '1 на 1 против сильного врага.', time: 180, teamBased: false },
];

// Маскировки: выбор в ангаре
const CAMOS = [
  { id: 'default', name: 'Стандарт',   cost: 0,    visMult: 1.0,  color: null },
  { id: 'winter',  name: 'Зимний',      cost: 2000, visMult: 1.05, color: '#aabbcc' },
  { id: 'desert',  name: 'Пустынный',   cost: 2000, visMult: 1.0,  color: '#c2a878' },
  { id: 'forest',  name: 'Лесной',      cost: 2500, visMult: 0.9,  color: '#3a5a2a' },
  { id: 'urban',   name: 'Городской',   cost: 3000, visMult: 0.95, color: '#5a5a62' },
  { id: 'night',   name: 'Ночной',      cost: 4000, visMult: 0.8,  color: '#1a1a22' },
  { id: 'stealth', name: 'Стелс',       cost: 6000, visMult: 0.7,  color: '#2a2a2a' },
];

console.log('data.js loaded: 30 танков, 5 наций, 10 уровней ИИ (5 киберспортсменов), 7 режимов, 7 маскировок');