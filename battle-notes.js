const TYPES = ["Normal","Fire","Water","Electric","Grass","Ice","Fighting","Poison","Ground","Flying","Psychic","Bug","Rock","Ghost","Dragon","Dark","Steel","Fairy"];
const STORAGE_KEY = 'twfBattleNotesV1';
const TEAM_HISTORY_KEY = 'twfTeamHistoryV1';
const SLOT_COUNT = 6;
const RESERVE_COUNT = 4;
const HISTORY_TEAM_SIZE = 10;
const SIDES = ['ally', 'enemy'];
const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const STAT_SUFFIX = { hp: 'Hp', atk: 'Atk', def: 'Def', spa: 'Spa', spd: 'Spd', spe: 'Spe' };
const STATUS_VALUES = ['', 'BRN', 'PAR', 'PSN', 'TOX', 'SLP', 'FRZ'];
const BASE_STAT_MAX = 255;
const QUESTION_SPRITE = 'https://play.pokemonshowdown.com/sprites/gen5/0.png';
const TYPE_SHORT = {
  Normal: 'No', Fire: 'Fi', Water: 'Wa', Electric: 'El', Grass: 'Gr', Ice: 'Ic',
  Fighting: 'Fg', Poison: 'Po', Ground: 'Gd', Flying: 'Fl', Psychic: 'Ps', Bug: 'Bu',
  Rock: 'Ro', Ghost: 'Gh', Dragon: 'Dr', Dark: 'Da', Steel: 'St', Fairy: 'Fa'
};
const TYPE_FROM_SHORT = Object.fromEntries(Object.entries(TYPE_SHORT).map(([name, code]) => [code, name]));
TYPE_FROM_SHORT.xx = '';
const USAGE_URLS = [
  'https://data.pkmn.cc/stats/gen9ou.json',
  'https://data.pkmn.cc/stats/gen9nationaldex.json'
];

let pokedexData = {};
let usageAbilities = {};
let typeChartData = {};
let itemAliases = {};
let importTargetSide = 'ally';
let importTab = 'text';
let selectedHistoryId = '';
let pendingImport = null;
let pendingMove = null;
let state = emptyState();

function clampLevel(value) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n)) return 50;
  return Math.max(1, Math.min(100, n));
}

function emptyStats() {
  return { hp: null, atk: null, def: null, spa: null, spd: null, spe: null };
}

function cloneStats(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const next = emptyStats();
  STAT_KEYS.forEach(k => {
    const n = Number(src[k]);
    next[k] = Number.isFinite(n) && n > 0 ? Math.min(BASE_STAT_MAX, Math.round(n)) : null;
  });
  return next;
}


function hasAnyStat(stats) {
  return STAT_KEYS.some(k => Number.isFinite(stats && stats[k]) && stats[k] > 0);
}

function calcLv50Stats(baseStats) {
  if (!baseStats || typeof baseStats !== 'object') return emptyStats();
  const calcOther = base => {
    const b = Number(base);
    if (!Number.isFinite(b) || b <= 0) return null;
    return Math.floor((2 * b * 50) / 100) + 5;
  };
  const hpBase = Number(baseStats.hp);
  return {
    hp: Number.isFinite(hpBase) && hpBase > 0 ? Math.floor((2 * hpBase * 50) / 100) + 60 : null,
    atk: calcOther(baseStats.atk),
    def: calcOther(baseStats.def),
    spa: calcOther(baseStats.spa),
    spd: calcOther(baseStats.spd),
    spe: calcOther(baseStats.spe)
  };
}

function calcLv50StatsWithEvs(baseStats, evs, level = 50) {
  if (!baseStats || typeof baseStats !== 'object') return emptyStats();
  const ev = evs && typeof evs === 'object' ? evs : {};
  const lv = clampLevel(level);
  const calcOther = (base, evVal) => {
    const b = Number(base);
    if (!Number.isFinite(b) || b <= 0) return null;
    const e = Math.max(0, Math.min(252, Number(evVal) || 0));
    return Math.floor(((2 * b + Math.floor(e / 4)) * lv) / 100) + 5;
  };
  const hpBase = Number(baseStats.hp);
  const hpEv = Math.max(0, Math.min(252, Number(ev.hp) || 0));
  return {
    hp: Number.isFinite(hpBase) && hpBase > 0 ? Math.floor(((2 * hpBase + Math.floor(hpEv / 4)) * lv) / 100) + lv + 10 : null,
    atk: calcOther(baseStats.atk, ev.atk),
    def: calcOther(baseStats.def, ev.def),
    spa: calcOther(baseStats.spa, ev.spa),
    spd: calcOther(baseStats.spd, ev.spd),
    spe: calcOther(baseStats.spe, ev.spe)
  };
}

function emptySlot() {
  return {
    species: '',
    type1: '',
    type2: '',
    tera: '',
    teraActive: false,
    status: '',
    level: 50,
    evsSpe: 0,
    natureMod: 1,
    stats: emptyStats(),
    ability: '',
    item: '',
    moves: ['', '', '', ''],
    notes: '',
    shiny: false,
    manualStats: false
  };
}


function cloneSlot(slot) {
  const src = slot && typeof slot === 'object' ? slot : {};
  const moves = Array.isArray(src.moves) ? src.moves.slice(0, 4) : [];
  while (moves.length < 4) moves.push('');
  const nat = Number(src.natureMod);
  return {
    shiny: Boolean(src.shiny),
    manualStats: Boolean(src.manualStats),
    species: String(src.species || ''),
    type1: TYPES.includes(src.type1) ? src.type1 : '',
    type2: TYPES.includes(src.type2) ? src.type2 : '',
    tera: TYPES.includes(src.tera) ? src.tera : '',
    teraActive: Boolean(src.teraActive),
    status: STATUS_VALUES.includes(src.status) ? src.status : '',
    level: clampLevel(src.level),
    evsSpe: Math.max(0, Math.min(252, Number(src.evsSpe) || 0)),
    natureMod: (nat === 0.9 || nat === 1.1) ? nat : 1,
    stats: cloneStats(src.stats),
    ability: String(src.ability || ''),
    item: String(src.item || ''),
    moves: moves.map(move => String(move || '')),
    notes: String(src.notes || ''),
    shiny: Boolean(src.shiny)
  };
}

function emptyReserveList() {
  return Array.from({ length: RESERVE_COUNT }, () => emptySlot());
}

function emptyReserves() {
  return {
    ally: emptyReserveList(),
    enemy: emptyReserveList()
  };
}

function emptyState() {
  return {
    version: 3,
    activeSlot: { ally: 0, enemy: 0 },
    ally: Array.from({ length: SLOT_COUNT }, emptySlot),
    enemy: Array.from({ length: SLOT_COUNT }, emptySlot),
    reserves: emptyReserves(),
    speedMarks: {},
    draft: {
      ally: emptySlot(),
      enemy: emptySlot()
    }
  };
}

function ensureReserves() {
  if (!state.reserves || typeof state.reserves !== 'object') state.reserves = emptyReserves();
  SIDES.forEach(side => {
    if (!Array.isArray(state.reserves[side])) state.reserves[side] = emptyReserveList();
    const list = state.reserves[side];
    for (let i = 0; i < RESERVE_COUNT; i++) list[i] = cloneSlot(list[i]);
    list.length = RESERVE_COUNT;
  });
}

function getGroupSlots(side, group) {
  if (!SIDES.includes(side)) return null;
  if (group === 'reserve') {
    ensureReserves();
    return state.reserves[side];
  }
  if (group === 'starter') return state[side];
  return null;
}

function groupSlotCount(group) {
  if (group === 'reserve') return RESERVE_COUNT;
  if (group === 'starter') return SLOT_COUNT;
  return 0;
}

function clampSlotIndex(value) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(SLOT_COUNT - 1, n));
}

function normalizeState(raw) {
  const next = emptyState();
  if (!raw || typeof raw !== 'object') return next;
  next.activeSlot.ally = clampSlotIndex(raw.activeSlot && raw.activeSlot.ally);
  next.activeSlot.enemy = clampSlotIndex(raw.activeSlot && raw.activeSlot.enemy);
  const rawReserves = raw.reserves && typeof raw.reserves === 'object' ? raw.reserves : {};
  SIDES.forEach(side => {
    const list = Array.isArray(raw[side]) ? raw[side] : [];
    next[side] = Array.from({ length: SLOT_COUNT }, (_, i) => cloneSlot(list[i]));
    const reserveList = Array.isArray(rawReserves[side]) ? rawReserves[side] : [];
    next.reserves[side] = Array.from({ length: RESERVE_COUNT }, (_, i) => cloneSlot(reserveList[i]));
    const draftSrc = raw.draft && raw.draft[side] ? raw.draft[side] : next[side][next.activeSlot[side]];
    next.draft[side] = cloneSlot(draftSrc);
  });
  if (raw.speedMarks && typeof raw.speedMarks === 'object') {
    Object.entries(raw.speedMarks).forEach(([key, val]) => {
      if (val === 'faster' || val === 'slower') next.speedMarks[key] = val;
    });
  }
  return next;
}

function dexId(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function toID(text) {
  return dexId(text);
}

function getSpriteUrl(speciesName, isShiny) {
  if (!speciesName) return QUESTION_SPRITE;
  const spriteId = speciesName.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const folder = isShiny ? 'gen5-shiny' : 'gen5';
  return 'https://play.pokemonshowdown.com/sprites/' + folder + '/' + spriteId + '.png';
}

function getSourceDex() {
  return (pokedexData && Object.keys(pokedexData).length > 0) ? pokedexData : (window.BattlePokedex || {});
}

function findSpeciesEntry(name) {
  const sourceDex = getSourceDex();
  if (!name) return null;
  const id = toID(name);
  if (sourceDex[id]) return sourceDex[id];
  return Object.values(sourceDex).find(entry => entry && entry.name && toID(entry.name) === id) || null;
}

function findMoveEntry(name) {
  if (!name) return null;
  const dex = window.BattleMovedex || {};
  const key = toID(name);
  if (dex[key]) return dex[key];
  return Object.values(dex).find(move => move && move.name && toID(move.name) === key) || null;
}

function firstOfficialAbility(entry) {
  if (!entry || !entry.abilities) return '';
  return entry.abilities['0'] || entry.abilities[0] || '';
}

function officialTypes(entry) {
  if (!entry || !Array.isArray(entry.types)) return { type1: '', type2: '' };
  return {
    type1: TYPES.includes(entry.types[0]) ? entry.types[0] : '',
    type2: TYPES.includes(entry.types[1]) ? entry.types[1] : ''
  };
}

function pickMostUsedAbility(map) {
  let best = '';
  let bestVal = -1;
  Object.entries(map || {}).forEach(([name, value]) => {
    const n = Number(value);
    if (!name || !Number.isFinite(n) || n <= bestVal) return;
    bestVal = n;
    best = name;
  });
  return best;
}

function lookupUsageAbility(speciesName) {
  if (!speciesName || !usageAbilities || !Object.keys(usageAbilities).length) return '';
  if (usageAbilities[speciesName]) return pickMostUsedAbility(usageAbilities[speciesName]);
  const id = toID(speciesName);
  const match = Object.keys(usageAbilities).find(name => toID(name) === id);
  return match ? pickMostUsedAbility(usageAbilities[match]) : '';
}

function suggestAbility(speciesName) {
  const usage = lookupUsageAbility(speciesName);
  if (usage) return usage;
  return firstOfficialAbility(findSpeciesEntry(speciesName));
}

function slotHasData(slot) {
  const data = cloneSlot(slot);
  return Boolean(
    data.species.trim() ||
    data.ability.trim() ||
    data.item.trim() ||
    data.notes.trim() ||
    data.shiny ||
    data.moves.some(Boolean)
  );
}

function sideEl(side, suffix) {
  return document.getElementById(side + suffix);
}

function readStatsFromDom(side) {
  const stats = emptyStats();
  STAT_KEYS.forEach(k => {
    const el = sideEl(side, 'Stat' + STAT_SUFFIX[k]);
    if (!el) return;
    const raw = String(el.value || '').trim();
    if (!raw) {
      stats[k] = null;
      return;
    }
    const n = parseInt(raw, 10);
    if (!Number.isFinite(n) || n <= 0) {
      stats[k] = null;
      return;
    }
    const clamped = Math.min(BASE_STAT_MAX, n);
    stats[k] = clamped;
    if (String(clamped) !== raw) el.value = String(clamped);
  });
  return stats;
}

function writeStatsToDom(side, stats) {
  const data = cloneStats(stats);
  STAT_KEYS.forEach(k => {
    const el = sideEl(side, 'Stat' + STAT_SUFFIX[k]);
    if (!el) return;
    el.value = data[k] !== null ? String(data[k]) : '';
  });
}


function calcSpeedAt(baseOrStatSpe, evSpe, level = 50, natureMod = 1) {
  const base = Number(baseOrStatSpe);
  if (!Number.isFinite(base) || base <= 0) return null;
  const ev = Math.max(0, Math.min(252, Number(evSpe) || 0));
  const lv = clampLevel(level);
  const raw = Math.floor(((2 * base + 31 + Math.floor(ev / 4)) * lv) / 100) + 5;
  return Math.floor(raw * natureMod);
}

function renderSpeedSubLabel(side, slot) {
  if (side === 'ally') {
    const el = document.getElementById('allySpeFinal');
    if (!el) return;
    const spe = slot && slot.stats && slot.stats.spe;
    const finalSpe = calcSpeedAt(spe, slot && slot.evsSpe, slot && slot.level, slot && slot.natureMod);
    el.textContent = finalSpe ? 'speed: ' + finalSpe : '';
    return;
  }
  if (side === 'enemy') {
    const el = document.getElementById('enemySpeRange');
    if (!el) return;
    const baseSpe = slot && slot.stats && slot.stats.spe;
    const lv = (slot && slot.level) || 50;
    const minSpe = calcSpeedAt(baseSpe, 0, lv, 1);
    const maxSpe = calcSpeedAt(baseSpe, 252, lv, 1.1);

    el.textContent = (minSpe && maxSpe) ? `${minSpe}-${maxSpe}` : '';
  }
}

function readEditor(side) {
  const current = state[side][state.activeSlot[side]] || emptySlot();
  const statusEl = sideEl(side, 'Status');
  const teraActiveEl = sideEl(side, 'TeraActive');
  const levelEl = sideEl(side, 'Level');
  return {
    species: (sideEl(side, 'Species')?.value || '').trim(),
    type1: sideEl(side, 'Type1')?.value || '',
    type2: sideEl(side, 'Type2')?.value || '',
    tera: sideEl(side, 'Tera')?.value || '',
    teraActive: Boolean(teraActiveEl ? teraActiveEl.checked : current.teraActive),
    status: statusEl ? statusEl.value : current.status,
    level: clampLevel(levelEl ? levelEl.value : current.level),
    evsSpe: current.evsSpe,
    natureMod: current.natureMod,
    stats: readStatsFromDom(side),
    ability: (sideEl(side, 'Ability')?.value || '').trim(),
    item: (sideEl(side, 'Item')?.value || '').trim(),
    moves: [1, 2, 3, 4].map(i => (sideEl(side, 'Move' + i)?.value || '').trim()),
    notes: sideEl(side, 'Notes')?.value || '',
    shiny: Boolean(current.shiny),
    manualStats: Boolean(current.manualStats)
  };
}


function writeEditor(side, slot) {
  const data = cloneSlot(slot);
  const species = sideEl(side, 'Species');
  const type1 = sideEl(side, 'Type1');
  const type2 = sideEl(side, 'Type2');
  const tera = sideEl(side, 'Tera');
  const teraActive = sideEl(side, 'TeraActive');
  const status = sideEl(side, 'Status');
  const levelEl = sideEl(side, 'Level');
  const ability = sideEl(side, 'Ability');
  const item = sideEl(side, 'Item');
  const notes = sideEl(side, 'Notes');
  if (species) species.value = data.species;
  if (type1) type1.value = data.type1;
  if (type2) type2.value = data.type2;
  if (tera) tera.value = data.tera;
  if (teraActive) teraActive.checked = data.teraActive;
  if (status) status.value = data.status;
  if (levelEl) levelEl.value = String(data.level || 50);
  writeStatsToDom(side, data.stats);
  if (ability) ability.value = data.ability;
  if (item) item.value = data.item;
  data.moves.forEach((move, idx) => {
    const input = sideEl(side, 'Move' + (idx + 1));
    if (input) input.value = move;
  });
  if (notes) notes.value = data.notes;
  updateSprite(side, data.species, data.shiny);
  syncTypePickers(side);
  updateAbilityItemDetails(side, data);
  applyMoveTypeStyles(side);
  renderSpeedSubLabel(side, data);
  renderBelowFold(side);
}

function getSpeedPairKey(allySpecies, enemySpecies, allyIdx, enemyIdx) {
  const a = toID(allySpecies) || ('slot' + allyIdx);
  const e = toID(enemySpecies) || ('slot' + enemyIdx);
  return a + '__vs__' + e;
}

function getAllySpeedValue(slot) {
  if (!slot) return null;
  const spe = Number(slot.stats && slot.stats.spe);
  if (Number.isFinite(spe) && spe > 0) return spe;
  return null;
}

function getEnemySpeedValue(slot) {
  if (!slot) return null;
  const spe = Number(slot.stats && slot.stats.spe);
  if (Number.isFinite(spe) && spe > 0) return spe;
  return null;
}

function getEnemyEffectiveSpeed(slot) {
  const spe = getEnemySpeedValue(slot);
  if (spe === null) return null;
  const lv = clampLevel(slot && slot.level);
  return calcSpeedAt(spe, 0, lv, 1) ?? spe;
}

function getAllyEffectiveSpeed(slot) {
  if (!slot) return null;
  const spe = Number(slot.stats && slot.stats.spe);
  if (!Number.isFinite(spe) || spe <= 0) return null;
  return calcSpeedAt(spe, slot.evsSpe, slot.level, slot.natureMod);
}

function getEnemySpeedRange(slot) {
  if (!slot) return null;
  const baseSpe = Number(slot.stats && slot.stats.spe);
  if (!Number.isFinite(baseSpe) || baseSpe <= 0) return null;
  const lv = clampLevel(slot.level);
  const minSpe = calcSpeedAt(baseSpe, 0, lv, 1);
  const maxSpe = calcSpeedAt(baseSpe, 252, lv, 1.1);

  if (minSpe === null || maxSpe === null) return null;
  return { minSpe, maxSpe };
}

function inferTransitiveAllySpeedRelation() {
  const allySlot = state.ally[state.activeSlot.ally] || emptySlot();
  const enemySlot = state.enemy[state.activeSlot.enemy] || emptySlot();
  const marks = state.speedMarks || {};

  const currentKey = getSpeedPairKey(
    allySlot.species,
    enemySlot.species,
    state.activeSlot.ally,
    state.activeSlot.enemy
  );
  if (marks[currentKey] === 'faster' || marks[currentKey] === 'slower') {
    return { relation: marks[currentKey], source: 'manual' };
  }

  const allySpe = getAllyEffectiveSpeed(allySlot);
  const enemyRange = getEnemySpeedRange(enemySlot);
  if (allySpe === null || !enemyRange) {
    return { relation: null, source: 'empty' };
  }

    if (allySpe < enemyRange.minSpe) {
    return { relation: 'faster', source: 'auto' }; // inimigo garantidamente mais rápido
  }
  if (allySpe > enemyRange.maxSpe) {
    return { relation: 'slower', source: 'auto' }; // inimigo garantidamente mais lento
  }
  return { relation: null, source: 'empty' };
}


function renderSpeedComparison() {
  const readout = document.getElementById('speedCompareReadout');
  const slowerBtn = document.getElementById('speedMarkSlowerBtn');
  const fasterBtn = document.getElementById('speedMarkFasterBtn');
  if (!readout || !slowerBtn || !fasterBtn) return;

  const allySlot = state.ally[state.activeSlot.ally] || emptySlot();
  const enemySlot = state.enemy[state.activeSlot.enemy] || emptySlot();
  const key = getSpeedPairKey(
    allySlot.species,
    enemySlot.species,
    state.activeSlot.ally,
    state.activeSlot.enemy
  );
  const manual = state.speedMarks && state.speedMarks[key];
  const { relation, source } = inferTransitiveAllySpeedRelation();

  readout.classList.remove('is-faster', 'is-slower', 'is-manual', 'is-empty');
  slowerBtn.classList.toggle('is-active', manual === 'slower');
  fasterBtn.classList.toggle('is-active', manual === 'faster');

  if (relation === 'faster') {
    readout.textContent = 'Faster';
    readout.classList.add('is-faster');
  } else if (relation === 'slower') {
    readout.textContent = 'Slower';
    readout.classList.add('is-slower');
  } else {
    readout.textContent = '';
    readout.classList.add('is-empty');
  }
  if (source === 'manual') readout.classList.add('is-manual');
}

function toggleSpeedMark(relation) {
  persist();
  const allySlot = state.ally[state.activeSlot.ally] || emptySlot();
  const enemySlot = state.enemy[state.activeSlot.enemy] || emptySlot();
  const key = getSpeedPairKey(
    allySlot.species,
    enemySlot.species,
    state.activeSlot.ally,
    state.activeSlot.enemy
  );
  if (!state.speedMarks) state.speedMarks = {};
  if (state.speedMarks[key] === relation) {
    delete state.speedMarks[key];
  } else {
    state.speedMarks[key] = relation;
  }
  saveState();
  renderSpeedComparison();
}

function saveState() {
  ensureReserves();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    version: 3,
    activeSlot: { ally: state.activeSlot.ally, enemy: state.activeSlot.enemy },
    ally: state.ally.map(cloneSlot),
    enemy: state.enemy.map(cloneSlot),
    reserves: {
      ally: state.reserves.ally.map(cloneSlot),
      enemy: state.reserves.enemy.map(cloneSlot)
    },
    speedMarks: { ...(state.speedMarks || {}) },
    draft: {
      ally: cloneSlot(state.draft.ally),
      enemy: cloneSlot(state.draft.enemy)
    }
  }));
}

function persist() {
  ensureReserves();
  SIDES.forEach(side => {
    const idx = state.activeSlot[side];
    const current = readEditor(side);
    state[side][idx] = cloneSlot(current);
    state.draft[side] = cloneSlot(current);
  });
  saveState();
}

function loadState() {
  try {
    state = normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch (e) {
    state = emptyState();
  }
  ensureReserves();
}

function closeAllTypePickers() {
  document.querySelectorAll('.type-picker.is-open').forEach(el => el.classList.remove('is-open'));
}

function renderTypePickerButton(picker, value) {
  const btn = picker.querySelector('.type-picker-btn');
  if (!btn) return;
  if (!value) {
    btn.innerHTML = '<span class="type-pill is-empty">(Nenhum)</span><span>▾</span>';
    return;
  }
  btn.innerHTML = '<span class="type-badge type-' + value + '">' + value + '</span><span>▾</span>';
}

function syncTypePickers(side) {
  ['Type1', 'Type2', 'Tera'].forEach(kind => {
    const picker = sideEl(side, kind + 'Picker');
    const input = sideEl(side, kind);
    if (!picker || !input) return;
    renderTypePickerButton(picker, input.value);
    picker.querySelectorAll('.type-pill').forEach(pill => {
      pill.classList.toggle('is-selected', pill.dataset.value === input.value);
    });
  });
}

function buildTypePickers() {
  SIDES.forEach(side => {
    ['Type1', 'Type2', 'Tera'].forEach(kind => {
      const picker = sideEl(side, kind + 'Picker');
      const input = sideEl(side, kind);
      if (!picker || !input) return;
      picker.innerHTML = '';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'type-picker-btn';
      btn.addEventListener('click', event => {
        event.stopPropagation();
        const willOpen = !picker.classList.contains('is-open');
        closeAllTypePickers();
        picker.classList.toggle('is-open', willOpen);
      });

      const menu = document.createElement('div');
      menu.className = 'type-picker-menu';
      ['', ...TYPES].forEach(type => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'type-pill' + (type ? ' type-' + type : ' is-empty');
        pill.dataset.value = type;
        pill.textContent = type || '(Nenhum)';
        pill.addEventListener('click', event => {
          event.stopPropagation();
          input.value = type;
          picker.classList.remove('is-open');
          onSideInput(side);
          syncTypePickers(side);
        });
        menu.appendChild(pill);
      });

      picker.append(btn, menu);
    });
  });
}

function fillDatalist(id, items) {
  const dl = document.getElementById(id);
  if (!dl) return;
  dl.innerHTML = '';
  items.forEach(val => {
    const opt = document.createElement('option');
    opt.value = val;
    dl.appendChild(opt);
  });
}

function injectDataScript(relativePath) {
  return new Promise(resolve => {
    window.exports = window;
    const s = document.createElement('script');
    s.src = 'https://play.pokemonshowdown.com/data/' + relativePath;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

async function loadLocalExport(path, exportName) {
  try {
    const src = await fetch(path).then(res => (res.ok ? res.text() : ''));
    if (!src) return null;
    const module = { exports: {} };
    const runner = new Function('module', 'exports', 'require', src + '\nreturn module.exports;');
    const exported = runner(module, module.exports, function () { return {}; }) || {};
    return exported[exportName] || module.exports[exportName] || null;
  } catch (e) {
    return null;
  }
}

async function loadMovesText() {
  if (window.MovesText || window.BattleMovedexText) return true;
  const urls = [
    'https://play.pokemonshowdown.com/data/text/moves.js',
    'https://cdn.jsdelivr.net/npm/pokemon-showdown/dist/data/text/moves.js',
    'https://unpkg.com/pokemon-showdown/dist/data/text/moves.js'
  ];
  for (const url of urls) {
    try {
      const src = await fetch(url).then(res => (res.ok ? res.text() : ''));
      if (!src || src.trim().startsWith('<')) continue;
      const module = { exports: {} };
      const runner = new Function('module', 'exports', 'require', src + '\nreturn module.exports;');
      const exported = runner(module, module.exports, function () { return {}; }) || {};
      const table = exported.MovesText || exported.BattleMovedexText || module.exports.MovesText;
      if (table && typeof table === 'object' && Object.keys(table).length) {
        window.MovesText = table;
        return true;
      }
    } catch (e) {}
  }
  const localText = await loadLocalExport('dist/data/text/moves.js', 'MovesText');
  if (localText && typeof localText === 'object') {
    window.MovesText = localText;
    return true;
  }
  return false;
}

async function loadTextTableFromCdn(fileName, exportNames, windowKeys) {
  if (windowKeys.some(k => window[k] && typeof window[k] === 'object')) return;
  const urls = [
    `https://cdn.jsdelivr.net/npm/pokemon-showdown/dist/data/text/${fileName}`,
    `https://unpkg.com/pokemon-showdown/dist/data/text/${fileName}`
  ];
  for (const url of urls) {
    try {
      const src = await fetch(url).then(res => (res.ok ? res.text() : ''));
      if (!src) continue;
      const module = { exports: {} };
      const runner = new Function('module', 'exports', 'require', src + '\nreturn module.exports;');
      const exported = runner(module, module.exports, () => ({})) || {};
      const table = exportNames.map(n => exported[n] || module.exports[n]).find(t => t && typeof t === 'object');
      if (table) {
        windowKeys.forEach(k => { window[k] = table; });
        return;
      }
    } catch (e) {}
  }
}

function textTableReady(name) {
  const table = window[name];
  return Boolean(table && typeof table === 'object' && Object.keys(table).length);
}

async function ensureTextTable(globalName, path, exportName) {
  if (textTableReady(globalName)) return true;
  const local = await loadLocalExport(path, exportName);
  if (local && typeof local === 'object' && Object.keys(local).length) {
    window[globalName] = local;
    return true;
  }
  return false;
}

async function ensureDataset(globalName, path, exportName) {
  if (textTableReady(globalName)) return true;
  const local = await loadLocalExport(path, exportName);
  if (local && typeof local === 'object' && Object.keys(local).length) {
    window[globalName] = local;
    return true;
  }
  return false;
}

function itemDexId(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

async function ensureLocalDescriptionTables() {
  if (textTableReady('AbilitiesText') && textTableReady('ItemsText')) return true;
  await Promise.allSettled([
    loadTextTableFromCdn('abilities.js', ['AbilitiesText'], ['AbilitiesText']),
    loadTextTableFromCdn('items.js', ['ItemsText'], ['ItemsText'])
  ]);
  return textTableReady('AbilitiesText') && textTableReady('ItemsText');
}

async function loadCanonicalItemData() {
  await ensureLocalDescriptionTables();
  if (!textTableReady('ItemsText')) {
    const text = await loadLocalExport('dist/data/text/items.js', 'ItemsText');
    if (text && typeof text === 'object' && Object.keys(text).length) window.ItemsText = text;
  }
  if (!textTableReady('BattleItems')) {
    const items = await loadLocalExport('dist/data/items.js', 'Items');
    if (items && typeof items === 'object' && Object.keys(items).length) window.BattleItems = items;
  }
  if (!Object.keys(itemAliases).length) {
    const aliases = await loadLocalExport('dist/data/aliases.js', 'Aliases');
    if (aliases && typeof aliases === 'object') itemAliases = aliases;
  }
}

async function loadCanonicalShowdownData() {
  await ensureLocalDescriptionTables();
  await loadCanonicalItemData();
  const files = ['pokedex.js', 'abilities.js', 'moves.js', 'items.js', 'text.js', 'text/abilities.js', 'text/items.js'];
  for (const file of files) await injectDataScript(file);
  await loadMovesText();
  if (!textTableReady('AbilitiesText')) {
    await ensureTextTable('AbilitiesText', 'dist/data/text/abilities.js', 'AbilitiesText');
  }
  await ensureTextTable('MovesText', 'dist/data/text/moves.js', 'MovesText');
  await ensureDataset('BattleAbilities', 'dist/data/abilities.js', 'Abilities');
  await ensureDataset('BattleMovedex', 'dist/data/moves.js', 'Moves');
  await loadCanonicalItemData();
}

async function loadTypeChart() {
  if (typeChartData && Object.keys(typeChartData).length) return true;
  const localChart = await loadLocalExport('dist/data/typechart.js', 'TypeChart');
  if (localChart && typeof localChart === 'object') {
    typeChartData = localChart;
    return true;
  }
  await injectDataScript('typechart.js');
  typeChartData = window.BattleTypeChart || window.TypeChart || {};
  return Object.keys(typeChartData).length > 0;
}

function getBestDesc(textEntry) {
  if (!textEntry || typeof textEntry !== 'object') return '';
  if (textEntry.shortDesc) return textEntry.shortDesc;
  if (textEntry.desc) return textEntry.desc;
  const fallbackKey = Object.keys(textEntry).find(k => k.toLowerCase().includes('desc') && typeof textEntry[k] === 'string');
  return fallbackKey ? textEntry[fallbackKey] : '';
}

function getMoveDesc(move) {
  if (!move) return '';
  const key = dexId(move.name);
  const tables = [window.MovesText, window.BattleMovedexText, window.BattleText];
  for (const table of tables) {
    if (table && table[key]) {
      const desc = getBestDesc(table[key]);
      if (desc) return desc;
    }
  }
  return getBestDesc(move);
}

function formatMovePower(move) {
  if (!move) return '—';
  if (move.category === 'Status') return 'Status';
  if (!move.basePower) return '—';
  return 'BP ' + move.basePower;
}

function chartCodeToMultiplier(code) {
  if (code === 1) return 2;
  if (code === 2) return 0.5;
  if (code === 3) return 0;
  return 1;
}

function getDefendTypes(slot) {
  if (!slot) return [];
  if (slot.teraActive && TYPES.includes(slot.tera)) {
    return [slot.tera];
  }
  const types = [];
  if (TYPES.includes(slot.type1)) types.push(slot.type1);
  if (TYPES.includes(slot.type2) && slot.type2 !== slot.type1) types.push(slot.type2);
  return types;
}

function effectivenessAgainst(attackType, defendTypes) {
  if (!attackType || !defendTypes.length) return 1;
  const chart = typeChartData && Object.keys(typeChartData).length
    ? typeChartData
    : (window.BattleTypeChart || window.TypeChart || {});
  let mult = 1;
  defendTypes.forEach(defendType => {
    const row = chart[toID(defendType)];
    const taken = row && row.damageTaken ? row.damageTaken[attackType] : 0;
    mult *= chartCodeToMultiplier(taken);
  });
  return mult;
}

function formatMultiplier(mult) {
  if (mult === 0.25) return '0.25x';
  if (mult === 0.5) return '0.5x';
  if (mult === 1) return '1x';
  if (mult === 2) return '2x';
  if (mult === 4) return '4x';
  if (mult === 0) return '0x';
  return String(mult) + 'x';
}

function bucketMultiplier(mult) {
  if (mult >= 2) return 'weak';
  if (mult === 1) return 'neutral';
  if (mult > 0) return 'resist';
  return 'immune';
}

function renderTypeMatchupBadges(entries, showExact) {
  if (!entries.length) return '<span class="bn-matchup-empty">—</span>';
  return entries.map(entry => {
    const extra = showExact && entry.mult !== 1 ? '<small>' + formatMultiplier(entry.mult) + '</small>' : '';
    return '<span class="type-badge type-' + entry.type + '">' + entry.type + extra + '</span>';
  }).join('');
}

function fillMatchupGroup(side, prefix, buckets, showExact) {
  const map = {
    Weak: buckets.weak,
    Neutral: buckets.neutral,
    Resist: buckets.resist,
    Immune: buckets.immune
  };
  Object.keys(map).forEach(key => {
    const box = document.getElementById(side + prefix + key);
    if (box) box.innerHTML = renderTypeMatchupBadges(map[key], showExact);
  });
}

function emptyMatchupBuckets() {
  return { weak: [], neutral: [], resist: [], immune: [] };
}

function renderDefensiveTypes(side, slot) {
  const grid = sideEl(side, 'DefTypes');
  if (!grid) return;
  const defendTypes = getDefendTypes(slot);
  if (!defendTypes.length) {
    grid.innerHTML = '<div class="bn-matchup-empty-state">Defina Type 1 (ou Tera ativo) para calcular as fraquezas e resistências.</div>';
    return;
  }
  if (!grid.querySelector('.bn-matchup-row')) {
    grid.innerHTML =
      '<div class="bn-matchup-row"><span class="bn-mult">4x/2x</span><div class="bn-matchup-types" id="' + side + 'DefWeak"></div></div>' +
      '<div class="bn-matchup-row"><span class="bn-mult">1x</span><div class="bn-matchup-types" id="' + side + 'DefNeutral"></div></div>' +
      '<div class="bn-matchup-row"><span class="bn-mult">0.5x/0.25x</span><div class="bn-matchup-types" id="' + side + 'DefResist"></div></div>' +
      '<div class="bn-matchup-row"><span class="bn-mult">0x</span><div class="bn-matchup-types" id="' + side + 'DefImmune"></div></div>';
  }
  const buckets = emptyMatchupBuckets();
  TYPES.forEach(attackType => {
    const mult = effectivenessAgainst(attackType, defendTypes);
    buckets[bucketMultiplier(mult)].push({ type: attackType, mult });
  });
  fillMatchupGroup(side, 'Def', buckets, true);
}

function getOffensiveMoves(slot) {
  return (slot.moves || []).map(name => String(name || '').trim()).filter(Boolean).map(findMoveEntry).filter(move => {
    return move && move.category && move.category !== 'Status' && move.type;
  });
}

function renderOffensiveTypes(side, slot) {
  const grid = sideEl(side, 'OffTypes');
  if (!grid) return;
  const damagingMoves = getOffensiveMoves(slot);
  if (!damagingMoves.length) {
    grid.innerHTML = '<div class="bn-matchup-empty-state">Nenhum golpe ofensivo válido neste slot.</div>';
    return;
  }
  if (!grid.querySelector('.bn-matchup-row')) {
    grid.innerHTML =
      '<div class="bn-matchup-row"><span class="bn-mult">4x/2x</span><div class="bn-matchup-types" id="' + side + 'OffWeak"></div></div>' +
      '<div class="bn-matchup-row"><span class="bn-mult">1x</span><div class="bn-matchup-types" id="' + side + 'OffNeutral"></div></div>' +
      '<div class="bn-matchup-row"><span class="bn-mult">0.5x/0.25x</span><div class="bn-matchup-types" id="' + side + 'OffResist"></div></div>' +
      '<div class="bn-matchup-row"><span class="bn-mult">0x</span><div class="bn-matchup-types" id="' + side + 'OffImmune"></div></div>';
  }
  const buckets = emptyMatchupBuckets();
  TYPES.forEach(defendType => {
    let best = null;
    damagingMoves.forEach(move => {
      const mult = effectivenessAgainst(move.type, [defendType]);
      if (best === null || mult > best) best = mult;
    });
    buckets[bucketMultiplier(best)].push({ type: defendType, mult: best });
  });
  fillMatchupGroup(side, 'Off', buckets, true);
}

function renderMoveDetails(side, slot) {
  const details = sideEl(side, 'MoveDetails');
  if (!details) return;
  details.innerHTML = slot.moves.map((name, idx) => {
    if (!name) {
      return '<article class="bn-move-card is-empty"><div class="bn-move-card-name">Golpe ' + (idx + 1) + '</div><div class="bn-move-card-desc">Nenhum golpe neste slot.</div></article>';
    }
    const move = findMoveEntry(name);
    if (!move) {
      return '<article class="bn-move-card"><div class="bn-move-card-name">' + escapeHtml(name) + '</div><div class="bn-move-card-desc">Golpe fora do dataset atual.</div></article>';
    }
    const type = move.type || 'Normal';
    const desc = getMoveDesc(move) || 'Sem descrição disponível.';
    return (
      '<article class="bn-move-card">' +
        '<div class="bn-move-card-head">' +
          '<div class="bn-move-card-name">' + escapeHtml(move.name || name) + '</div>' +
          '<span class="type-badge type-' + type + '">' + escapeHtml(type) + '</span>' +
        '</div>' +
        '<div class="bn-move-card-meta">' +
          '<span>Cat: <strong>' + escapeHtml(move.category || '—') + '</strong></span>' +
          '<span>' + escapeHtml(formatMovePower(move)) + '</span>' +
        '</div>' +
        '<div class="bn-move-card-desc">' + escapeHtml(desc) + '</div>' +
      '</article>'
    );
  }).join('');
}

function ingestUsagePayload(payload) {
  const table = payload && payload.pokemon && typeof payload.pokemon === 'object'
    ? payload.pokemon
    : (payload && payload.data && typeof payload.data === 'object' ? payload.data : null);
  if (!table) return false;
  const next = {};
  Object.entries(table).forEach(([name, entry]) => {
    const abilities = entry && (entry.abilities || entry.Abilities);
    if (abilities && typeof abilities === 'object') next[name] = abilities;
  });
  if (!Object.keys(next).length) return false;
  usageAbilities = next;
  return true;
}

async function loadUsageAbilities() {
  for (const url of USAGE_URLS) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const payload = await res.json();
      if (ingestUsagePayload(payload)) return true;
    } catch (e) {}
  }
  return false;
}

async function loadShowdownLookups() {
  await ensureLocalDescriptionTables();
  SIDES.forEach(side => updateAbilityItemDetails(side, readEditor(side)));
  await loadCanonicalShowdownData();
  await loadTypeChart();
  await loadUsageAbilities();

  if (window.BattlePokedex) {
    pokedexData = window.BattlePokedex;
    const names = Object.values(window.BattlePokedex)
      .filter(p => p && p.num > 0 && p.name)
      .map(p => p.name)
      .sort();
    fillDatalist('speciesList', names);
  }
  if (window.BattleAbilities) {
    const abNames = Object.values(window.BattleAbilities)
      .filter(a => a && a.name && a.name !== 'No Ability')
      .map(a => a.name)
      .sort();
    fillDatalist('abilitiesList', abNames);
  }
  if (window.BattleMovedex) {
    const moveNames = Object.values(window.BattleMovedex)
      .filter(m => m && m.name)
      .map(m => m.name)
      .sort();
    fillDatalist('movesList', moveNames);
  }
  if (window.BattleItems) {
    const itemNames = Object.values(window.BattleItems)
      .filter(item => item && item.name)
      .map(item => item.name)
      .sort();
    fillDatalist('itemsList', itemNames);
  }
  SIDES.forEach(side => {
    applyMoveTypeStyles(side);
    updateAbilityItemDetails(side, readEditor(side));
    renderBelowFold(side);
  });
  renderSpeedComparison();
}

function updateSprite(side, species, shiny) {
  const img = sideEl(side, 'Sprite');
  if (!img) return;
  img.src = getSpriteUrl(species, shiny);
  img.onerror = function () {
    this.onerror = null;
    if (shiny) {
      this.src = getSpriteUrl(species, false);
      this.onerror = function () {
        this.onerror = null;
        this.src = QUESTION_SPRITE;
      };
      return;
    }
    this.src = QUESTION_SPRITE;
  };
}

function resolveItemId(name) {
  const raw = itemDexId(name);
  if (!raw) return '';
  if ((window.ItemsText && window.ItemsText[raw]) || (window.BattleItems && window.BattleItems[raw])) return raw;
  const alias = itemAliases[raw];
  if (typeof alias === 'string') {
    const mapped = itemDexId(alias);
    if (mapped && ((window.ItemsText && window.ItemsText[mapped]) || (window.BattleItems && window.BattleItems[mapped]))) {
      return mapped;
    }
  }
  const textMatch = Object.entries(window.ItemsText || {}).find(([, entry]) => entry && entry.name && itemDexId(entry.name) === raw);
  if (textMatch) return textMatch[0];
  const itemMatch = Object.entries(window.BattleItems || {}).find(([, entry]) => entry && entry.name && itemDexId(entry.name) === raw);
  if (itemMatch) return itemMatch[0];
  return raw;
}

function findItemEntry(name) {
  if (!name) return null;
  const dex = window.BattleItems || {};
  const key = resolveItemId(name);
  if (dex[key]) return dex[key];
  return Object.values(dex).find(entry => entry && entry.name && itemDexId(entry.name) === itemDexId(name)) || null;
}

function resolveAbilityId(name) {
  const raw = dexId(name);
  if (!raw) return '';
  if (window.AbilitiesText && window.AbilitiesText[raw]) return raw;
  if (window.BattleAbilities && window.BattleAbilities[raw]) return raw;
  const textMatch = Object.entries(window.AbilitiesText || {}).find(([, entry]) => entry && entry.name && dexId(entry.name) === raw);
  if (textMatch) return textMatch[0];
  const abilityMatch = Object.entries(window.BattleAbilities || {}).find(([, entry]) => entry && entry.name && dexId(entry.name) === raw);
  if (abilityMatch) return abilityMatch[0];
  return raw;
}

function getCurrentDesc(entry) {
  if (!entry || typeof entry !== 'object') return '';
  if (typeof entry.shortDesc === 'string' && entry.shortDesc.trim()) return entry.shortDesc;
  if (typeof entry.desc === 'string' && entry.desc.trim()) return entry.desc;
  return '';
}

function getAbilityDesc(abilityName) {
  if (!abilityName) return '';
  const key = resolveAbilityId(abilityName);
  const local = window.AbilitiesText && window.AbilitiesText[key];
  const localDesc = getCurrentDesc(local);
  if (localDesc) return localDesc;
  const battle = window.BattleText && window.BattleText[key];
  return getCurrentDesc(battle);
}

function getCanonicalItemDesc(entry) {
  if (!entry || typeof entry !== 'object') return '';
  if (typeof entry.shortDesc === 'string' && entry.shortDesc.trim()) return entry.shortDesc;
  if (typeof entry.desc === 'string' && entry.desc.trim()) return entry.desc;
  return '';
}

const ITEM_DESC_FALLBACK = {
  sitrusberry: 'Restores 1/4 max HP when at 1/2 max HP or less. Single use.',
  rockyhelmet: 'If holder is hit by a contact move, the attacker loses 1/6 of its max HP.'
};

const ABILITY_DESC_FALLBACK = {
  torrent: "At 1/3 or less of its max HP, this Pokemon's offensive stat is 1.5x with Water attacks.",
  solarpower: "If Sun is active, this Pokemon's Sp. Atk is 1.5x; loses 1/8 max HP per turn.",
  supremeoverlord: "This Pokemon's moves have 10% more power for each fainted ally, up to 5 allies.",
  asoneglastrier: 'Combination of the Unnerve and Chilling Neigh Abilities.'
};

function getItemDesc(itemName) {
  if (!itemName) return '';
  const key = resolveItemId(itemName);
  const entry = window.ItemsText && window.ItemsText[key];
  return getCanonicalItemDesc(entry) || ITEM_DESC_FALLBACK[key] || '';
}

function setCompactDesc(box, text, fallback) {
  if (!box) return;
  box.textContent = text || '';
  box.classList.toggle('is-fallback', Boolean(fallback));
}

function updateAbilityItemDetails(side, slot) {
  const abilityName = String(slot && slot.ability || '').trim();
  const itemName = String(slot && slot.item || '').trim();
  const abilityBox = sideEl(side, 'AbilityDesc');
  const itemBox = sideEl(side, 'ItemDesc');
  const spriteEl = sideEl(side, 'ItemSprite');

  if (!abilityName) {
    setCompactDesc(abilityBox, 'Sem ability neste slot.', true);
  } else {
    const desc = getAbilityDesc(abilityName) || ABILITY_DESC_FALLBACK[resolveAbilityId(abilityName)] || '';
    setCompactDesc(abilityBox, desc || 'Sem descrição de ability no dataset atual.', !desc);
  }

  if (spriteEl) {
    const item = findItemEntry(itemName);
    const spritenum = item && item.spritenum;
    if (typeof spritenum === 'number') {
      const x = -(spritenum % 16) * 24;
      const y = -Math.floor(spritenum / 16) * 24;
      spriteEl.style.backgroundImage = 'url("https://play.pokemonshowdown.com/sprites/itemicons-sheet.png")';
      spriteEl.style.backgroundPosition = x + 'px ' + y + 'px';
      spriteEl.classList.add('is-visible');
    } else {
      spriteEl.style.backgroundImage = '';
      spriteEl.classList.remove('is-visible');
    }
  }

  if (!itemName) {
    setCompactDesc(itemBox, 'Sem item neste slot.', true);
  } else {
    const desc = getItemDesc(itemName);
    setCompactDesc(itemBox, desc || 'Sem descrição de item no dataset atual.', !desc);
  }
}

function updateDefTypeMirror(side, slot) {
  const box = document.getElementById(side + 'DefTypeMirror');
  if (!box) return;
  if (slot.teraActive && slot.tera) {
    box.innerHTML = '<span class="type-badge type-' + slot.tera + '">Tera ' + slot.tera + '</span>';
    return;
  }
  const types = [slot.type1, slot.type2].filter(Boolean);
  box.innerHTML = types.length
    ? types.map(type => '<span class="type-badge type-' + type + '">' + type + '</span>').join('')
    : '<span class="bn-type-mirror-empty">—</span>';
}

function updateNotesTitle(side, slot) {
  const title = document.getElementById(side + 'NotesTitle');
  if (!title) return;
  const species = String(slot && slot.species || '').trim();
  title.textContent = 'Observações — ' + (species || ('Slot #' + (state.activeSlot[side] + 1)));
}

function applyMoveTypeStyles(side) {
  for (let i = 1; i <= 4; i++) {
    const input = sideEl(side, 'Move' + i);
    if (!input) continue;
    const move = findMoveEntry(input.value.trim());
    if (move && move.type) input.dataset.type = move.type;
    else delete input.dataset.type;
  }
}

function renderSlotList(side) {
  const list = sideEl(side, 'SlotList');
  if (!list) return;
  const active = state.activeSlot[side];
  list.innerHTML = state[side].map((slot, idx) => {
    const name = slot.species || 'Vazio';
    const emptyClass = slot.species ? '' : ' is-empty';
    const activeClass = idx === active ? ' active' : '';
    const shinyClass = slot.shiny ? ' is-shiny' : '';
    return (
      '<div class="bn-slot-card' + activeClass + '" data-side="' + side + '" data-slot="' + idx + '" role="option" tabindex="0" aria-selected="' + (idx === active) + '">' +
        '<span class="bn-slot-index">#' + (idx + 1) + '</span>' +
        '<img class="' + shinyClass.trim() + '" src="' + getSpriteUrl(slot.species, slot.shiny) + '" alt="" onerror="this.src=\'' + QUESTION_SPRITE + '\'" />' +
        '<span class="bn-slot-name' + emptyClass + '">' + escapeHtml((slot.shiny ? '✨ ' : '') + name) + '</span>' +
        '<button type="button" class="bn-slot-move-btn" data-move-side="' + side + '" data-move-index="' + idx + '" title="Mover" aria-label="Mover slot ' + (idx + 1) + '">' +
          '<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" focusable="false">' +
            '<path d="M1.6 4.4h8.1M7.6 2.5l2.5 1.9-2.5 1.9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<path d="M12.4 9.6H4.3M6.4 7.7 3.9 9.6l2.5 1.9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '</svg>' +
        '</button>' +
      '</div>'
    );
  }).join('');
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderBelowFold(side) {
  const slot = cloneSlot(state[side][state.activeSlot[side]]);
  const belowSlot = document.getElementById(side + 'BelowSlot');
  const activeLabel = sideEl(side, 'ActiveLabel');
  if (belowSlot) belowSlot.textContent = String(state.activeSlot[side] + 1);
  if (activeLabel) activeLabel.textContent = 'Slot ' + (state.activeSlot[side] + 1);

  renderMoveDetails(side, slot);
  renderDefensiveTypes(side, slot);
  renderOffensiveTypes(side, slot);
  updateDefTypeMirror(side, slot);
  updateNotesTitle(side, slot);
}

function renderSide(side) {
  const slot = state[side][state.activeSlot[side]];
  writeEditor(side, slot);
  renderSlotList(side);
  renderSpeedComparison();
}

function renderAll() {
  SIDES.forEach(renderSide);
}

function selectSlot(side, index) {
  if (!SIDES.includes(side)) return;
  persist();
  state.activeSlot[side] = clampSlotIndex(index);
  renderSide(side);
  persist();
}

function firstFilledStarterIndex(side) {
  const list = Array.isArray(state[side]) ? state[side] : [];
  const idx = list.findIndex(slot => slotHasData(slot) || String((slot && slot.species) || '').trim());
  return idx >= 0 ? idx : 0;
}

function moveSlotBetweenGroups(side, fromGroup, fromIndex, toGroup, toIndex) {
  if (!SIDES.includes(side)) return false;
  const fromMax = groupSlotCount(fromGroup);
  const toMax = groupSlotCount(toGroup);
  const fi = parseInt(fromIndex, 10);
  const ti = parseInt(toIndex, 10);
  if (!fromMax || !toMax) return false;
  if (!Number.isFinite(fi) || !Number.isFinite(ti)) return false;
  if (fi < 0 || fi >= fromMax || ti < 0 || ti >= toMax) return false;
  if (fromGroup === toGroup && fi === ti) return false;

  persist();
  ensureReserves();
  const fromList = getGroupSlots(side, fromGroup);
  const toList = getGroupSlots(side, toGroup);
  if (!fromList || !toList) return false;

  const movingActiveStarter = fromGroup === 'starter' && state.activeSlot[side] === fi;
  const swapped = cloneSlot(fromList[fi]);
  fromList[fi] = cloneSlot(toList[ti]);
  toList[ti] = swapped;

  if (movingActiveStarter) {
    if (toGroup === 'starter') {
      state.activeSlot[side] = ti;
    } else {
      const occupant = state[side][fi];
      if (occupant && (slotHasData(occupant) || String(occupant.species || '').trim())) {
        state.activeSlot[side] = fi;
      } else {
        state.activeSlot[side] = firstFilledStarterIndex(side);
      }
    }
  } else if (toGroup === 'starter' && fromGroup === 'reserve' && state.activeSlot[side] === ti) {
    state.activeSlot[side] = ti;
  }

  state.draft[side] = cloneSlot(state[side][state.activeSlot[side]] || emptySlot());
  saveState();
  renderSide(side);
  renderSpeedComparison();
  return true;
}

function resolveMoveReserveIndex(side, starterIndex) {
  ensureReserves();
  if (starterIndex >= 0 && starterIndex < RESERVE_COUNT) return starterIndex;
  const emptyIdx = state.reserves[side].findIndex(slot => !slotHasData(slot) && !String((slot && slot.species) || '').trim());
  return emptyIdx >= 0 ? emptyIdx : 0;
}

function handleSlotMoveClick(side, index) {
  openMoveSlotModal(side, 'starter', index);
}

function moveSlotTypeBadges(slot) {
  return [slot && slot.type1, slot && slot.type2]
    .filter(type => TYPES.includes(type))
    .map(type => '<span class="type-badge type-' + type + '">' + escapeHtml(type) + '</span>')
    .join('');
}

function renderMoveSlotButton(slot, group, index, label) {
  const data = cloneSlot(slot);
  const isOrigin = pendingMove && pendingMove.group === group && pendingMove.index === index;
  const name = data.species || 'Vazio';
  const emptyClass = data.species ? '' : ' is-empty';
  const originClass = isOrigin ? ' is-origin' : '';
  const types = moveSlotTypeBadges(data);
  return (
    '<button type="button" class="bn-move-slot' + originClass + '" data-move-group="' + group + '" data-move-index="' + index + '"' +
      (isOrigin ? ' aria-current="true"' : '') + '>' +
      '<img src="' + getSpriteUrl(data.species, data.shiny) + '" alt="" onerror="this.src=\'' + QUESTION_SPRITE + '\'" />' +
      '<span class="bn-move-slot-meta">' +
        '<span class="bn-move-slot-top">' +
          '<span class="bn-move-slot-index">' + label + '</span>' +
          '<span class="bn-move-slot-name' + emptyClass + '">' + escapeHtml((data.shiny ? '✨ ' : '') + name) + '</span>' +
          (isOrigin ? '<span class="bn-move-origin-tag">Origem</span>' : '') +
        '</span>' +
        (types ? '<span class="bn-move-slot-types">' + types + '</span>' : '') +
      '</span>' +
    '</button>'
  );
}

function renderMoveSlotModal() {
  if (!pendingMove) return;
  ensureReserves();
  const side = pendingMove.side;
  const starterGrid = document.getElementById('moveStarterGrid');
  const reserveGrid = document.getElementById('moveReserveGrid');
  const title = document.getElementById('moveSlotTitle');
  const hint = document.getElementById('moveSlotHint');
  const sideLabel = side === 'ally' ? 'Aliado' : 'Inimigo';
  const originLabel = pendingMove.group === 'reserve'
    ? ('R' + (pendingMove.index + 1))
    : ('#' + (pendingMove.index + 1));
  if (title) title.textContent = 'Mover slot · ' + sideLabel;
  if (hint) hint.textContent = 'Origem: ' + originLabel + ' (' + sideLabel + '). Escolha o destino entre titulares e reservas.';
  if (starterGrid) {
    starterGrid.innerHTML = (state[side] || []).map((slot, idx) => renderMoveSlotButton(slot, 'starter', idx, '#' + (idx + 1))).join('');
  }
  if (reserveGrid) {
    reserveGrid.innerHTML = (state.reserves[side] || []).map((slot, idx) => renderMoveSlotButton(slot, 'reserve', idx, 'R' + (idx + 1))).join('');
  }
}

function openMoveSlotModal(side, group, index) {
  if (!SIDES.includes(side)) return;
  const fromGroup = group === 'reserve' ? 'reserve' : 'starter';
  const max = groupSlotCount(fromGroup);
  const idx = parseInt(index, 10);
  if (!Number.isFinite(idx) || idx < 0 || idx >= max) return;
  persist();
  pendingMove = { side, group: fromGroup, index: idx };
  renderMoveSlotModal();
  openModal('moveSlotModal');
}

function closeMoveSlotModal() {
  pendingMove = null;
  closeModal('moveSlotModal');
}

function applyMoveSlotDestination(toGroup, toIndex) {
  if (!pendingMove) return;
  const group = toGroup === 'reserve' ? 'reserve' : 'starter';
  const idx = parseInt(toIndex, 10);
  if (pendingMove.group === group && pendingMove.index === idx) return;
  const moved = moveSlotBetweenGroups(pendingMove.side, pendingMove.group, pendingMove.index, group, idx);
  if (moved) closeMoveSlotModal();
}

function applySpeciesAutofill(side, options) {
  const opts = options || {};
  const input = sideEl(side, 'Species');
  const name = (input?.value || '').trim();
  const entry = name ? findSpeciesEntry(name) : null;
  const idx = state.activeSlot[side];
  const prevSlot = state[side][idx] || emptySlot();
  const prevSpeciesId = toID(prevSlot.species);
  const nextSpeciesId = toID(entry ? entry.name : name);
  const speciesChanged = prevSpeciesId !== nextSpeciesId;

  if (entry) {
    if (input) input.value = entry.name;
    const types = officialTypes(entry);
    const type1 = sideEl(side, 'Type1');
    const type2 = sideEl(side, 'Type2');
    const tera = sideEl(side, 'Tera');
    if (type1) type1.value = types.type1;
    if (type2) type2.value = types.type2;
    if (tera && (!tera.value || speciesChanged)) tera.value = types.type1;
    if (opts.fillAbility !== false) {
      const ability = sideEl(side, 'Ability');
      if (ability) ability.value = suggestAbility(entry.name);
    }
    if (!prevSlot.manualStats && entry.baseStats) {
      const base = cloneStats(entry.baseStats);
      state[side][idx].stats = base;
      state[side][idx].manualStats = false;
      writeStatsToDom(side, base);
    }
  }

  persist();
  renderSide(side);
}

function resetSlot(side) {
  if (!SIDES.includes(side)) return;
  const idx = state.activeSlot[side];
  const prevNotes = state[side][idx] ? state[side][idx].notes : '';
  const fresh = emptySlot();
  fresh.notes = prevNotes;
  fresh.manualStats = false;
  state[side][idx] = fresh;
  state.draft[side] = cloneSlot(fresh);
  saveState();
  renderSide(side);
  showToast('Slot ' + (idx + 1) + ' (' + (side === 'ally' ? 'Aliado' : 'Inimigo') + ') resetado.');
}


function onSpeciesChange(side) {
  applySpeciesAutofill(side, { fillAbility: true });
}

function onSideInput(side) {
  persist();
  const current = readEditor(side);
  updateSprite(side, current.species, current.shiny);
  syncTypePickers(side);
  updateAbilityItemDetails(side, current);
  applyMoveTypeStyles(side);
  renderSpeedSubLabel('ally', state.ally[state.activeSlot.ally]);
  renderSpeedSubLabel('enemy', state.enemy[state.activeSlot.enemy]);
  renderSlotList(side);
  renderBelowFold(side);
  renderSpeedComparison();
}

function showToast(message, warn) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  toast.classList.toggle('is-warn', !!warn);
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 3200);
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.hidden = false;
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.hidden = true;
}

function setResetWarn(message) {
  const warn = document.getElementById('resetSessionWarn');
  if (!warn) return;
  if (!message) {
    warn.hidden = true;
    warn.textContent = '';
    return;
  }
  warn.hidden = false;
  warn.textContent = message;
}

function openResetModal() {
  persist();
  const nameInput = document.getElementById('resetHistoryNameInput');
  const noteInput = document.getElementById('resetHistoryNoteInput');
  if (nameInput) nameInput.value = '';
  if (noteInput) noteInput.value = '';
  setResetWarn('');
  openModal('resetSessionModal');
}

function closeResetModal() {
  closeModal('resetSessionModal');
}

function clearBattleNotesSession() {
  state = emptyState();
  ensureReserves();
  saveState();
  renderAll();
}

function confirmResetSession() {
  clearBattleNotesSession();
  closeResetModal();
  showToast('Sessão de Battle Notes apagada.');
}

function emptyHistorySlot() {
  return {
    species: '', nickname: '', type1: 'Normal', type2: '', level: 50, tera: 'Normal', nature: 'Hardy',
    shiny: false,
    stats: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    ability: '', item: '', moves: ['', '', '', '']
  };
}

function toHistorySlot(slot) {
  const data = cloneSlot(slot);
  if (!data.species.trim()) return emptyHistorySlot();
  const entry = findSpeciesEntry(data.species);
  const stats = hasAnyStat(data.stats)
    ? cloneStats(data.stats)
    : (entry && entry.baseStats ? cloneStats(entry.baseStats) : { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  const type1 = data.type1 || (entry ? officialTypes(entry).type1 : '') || 'Normal';
  return {
    species: data.species,
    nickname: '',
    type1,
    type2: data.type2 || '',
    level: clampLevel(data.level),
    tera: data.tera || type1,
    nature: 'Hardy',
    shiny: data.shiny,
    stats,
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    ability: data.ability,
    item: data.item,
    moves: data.moves.slice()
  };
}

function makeHistoryId() {
  return 'twf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function readRawTeamHistoryList() {
  try {
    const raw = JSON.parse(localStorage.getItem(TEAM_HISTORY_KEY) || 'null');
    if (Array.isArray(raw)) return raw.slice();
    if (raw && Array.isArray(raw.snapshots)) return raw.snapshots.slice();
    if (raw && Array.isArray(raw.history)) return raw.history.slice();
    return [];
  } catch (e) {
    return [];
  }
}

function persistEnemyTeamHistory(name, note) {
  ensureReserves();
  const team = [];
  for (let i = 0; i < SLOT_COUNT; i++) team.push(toHistorySlot(state.enemy[i]));
  for (let i = 0; i < RESERVE_COUNT; i++) team.push(toHistorySlot(state.reserves.enemy[i]));
  while (team.length < HISTORY_TEAM_SIZE) team.push(emptyHistorySlot());
  const entry = {
    id: makeHistoryId(),
    name: String(name || '').trim(),
    note: String(note || '').trim(),
    savedAt: new Date().toISOString(),
    team
  };
  const list = readRawTeamHistoryList();
  list.unshift(entry);
  localStorage.setItem(TEAM_HISTORY_KEY, JSON.stringify(list));
  return entry;
}

function saveEnemyTeamAndExit() {
  persist();
  ensureReserves();
  const hasEnemy = state.enemy.some(slot => String(slot.species || '').trim())
    || state.reserves.enemy.some(slot => String(slot.species || '').trim());
  if (!hasEnemy) {
    setResetWarn('Preencha ao menos 1 Pokémon no time inimigo antes de salvar.');
    showToast('O time inimigo está vazio. Nada foi gravado.', true);
    return;
  }
  const nameInput = document.getElementById('resetHistoryNameInput');
  const noteInput = document.getElementById('resetHistoryNoteInput');
  try {
    persistEnemyTeamHistory(nameInput ? nameInput.value : '', noteInput ? noteInput.value : '');
  } catch (e) {
    setResetWarn('Não foi possível gravar o histórico. A sessão foi mantida.');
    showToast('Falha ao salvar o time inimigo. A sessão não foi limpa.', true);
    return;
  }
  clearBattleNotesSession();
  closeResetModal();
  showToast('Time inimigo salvo no histórico. Sessão de Battle Notes limpa.');
}

function normalizeTwfTypeCode(code) {
  const raw = String(code || '');
  if (raw.toLowerCase() === 'xx') return 'xx';
  return raw.charAt(0).toUpperCase() + raw.charAt(1).toLowerCase();
}

function parseTwfHeaderCode(headerName) {
  const match = String(headerName || '').trim().match(/^z([A-Za-z]{2})([A-Za-z]{2})([0-9a-fA-F]{12})\s*\((.+)\)\s*$/);
  if (!match) return null;
  const code1 = normalizeTwfTypeCode(match[1]);
  const code2 = normalizeTwfTypeCode(match[2]);
  const hex = match[3];
  const bytes = STAT_KEYS.map((_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16));
  return {
    species: match[4].trim(),
    type1: TYPE_FROM_SHORT[code1] || '',
    type2: Object.prototype.hasOwnProperty.call(TYPE_FROM_SHORT, code2) ? TYPE_FROM_SHORT[code2] : '',
    stats: {
      hp: bytes[0] || null,
      atk: bytes[1] || null,
      def: bytes[2] || null,
      spa: bytes[3] || null,
      spd: bytes[4] || null,
      spe: bytes[5] || null
    }
  };
}

function parseStatSpreadLine(line, prefix) {
  const re = new RegExp('^' + prefix + ':\\s*(.+)$', 'i');
  const m = String(line || '').trim().match(re);
  if (!m) return null;
  const map = { hp: null, atk: null, def: null, spa: null, spd: null, spe: null };
  const labelMap = {
    hp: 'hp', atk: 'atk', def: 'def',
    spa: 'spa', spatk: 'spa',
    spd: 'spd', spdef: 'spd',
    spe: 'spe', vel: 'spe'
  };
  let found = false;
  m[1].split('/').forEach(part => {
    const seg = part.trim().match(/^(\d+)\s+([A-Za-z]+)$/);
    if (!seg) return;
    const key = labelMap[seg[2].toLowerCase()];
    if (!key) return;
    map[key] = Math.min(999, parseInt(seg[1], 10));
    found = true;
  });
  return found ? map : null;
}

function hydrateImportedSlot(raw) {
  const slot = emptySlot();
  const speciesName = String(raw.species || '').trim();
  const entry = findSpeciesEntry(speciesName);
  slot.species = (entry && entry.name) || speciesName;
  slot.shiny = Boolean(raw.shiny);
  slot.ability = String(raw.ability || '').trim();
  slot.item = String(raw.item || '').trim();
  slot.moves = [0, 1, 2, 3].map(i => String((raw.moves && raw.moves[i]) || '').trim());
  slot.notes = '';
  slot.level = clampLevel(raw.level);
  slot.evsSpe = Math.max(0, Math.min(252, Number(raw.evs && raw.evs.spe) || 0));

  const importedType1 = TYPES.includes(raw.type1) ? raw.type1 : '';
  const importedType2 = TYPES.includes(raw.type2) ? raw.type2 : '';
  if (raw.keepImportedTypes && (importedType1 || importedType2)) {
    slot.type1 = importedType1;
    slot.type2 = importedType2;
  } else if (entry) {
    const types = officialTypes(entry);
    slot.type1 = types.type1;
    slot.type2 = types.type2;
  } else {
    slot.type1 = importedType1;
    slot.type2 = importedType2;
  }

  slot.tera = TYPES.includes(raw.tera) ? raw.tera : slot.type1;
  slot.teraActive = false;

  if (raw.stats && hasAnyStat(raw.stats)) {
    slot.stats = cloneStats(raw.stats);
  } else if (entry && entry.baseStats) {
    slot.stats = cloneStats(entry.baseStats);
  } else {
    slot.stats = emptyStats();
  }

  if (!slot.ability) slot.ability = suggestAbility(slot.species);
  
  slot.manualStats = Boolean(raw.stats && hasAnyStat(raw.stats));
  if (!slot.ability) slot.ability = suggestAbility(slot.species);
  return slot;
}

function parseImportedPokemonBlock(block) {
  const lines = String(block || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) return null;

  let header = lines[0];
  let item = '';
  const atIndex = header.indexOf(' @ ');
  if (atIndex !== -1) {
    item = header.slice(atIndex + 3).trim();
    header = header.slice(0, atIndex).trim();
  }
  if (header.endsWith(' (M)') || header.endsWith(' (F)')) header = header.slice(0, -4).trim();

  const raw = {
    species: '', type1: '', type2: '', tera: '', ability: '', item,
    moves: [], shiny: false, keepImportedTypes: false, stats: null, evs: null, level: 50
  };
  const twf = parseTwfHeaderCode(header);
  if (twf) {
    raw.species = twf.species;
    raw.type1 = twf.type1;
    raw.type2 = twf.type2;
    raw.stats = twf.stats;
    raw.keepImportedTypes = true;
  } else if (header.endsWith(')') && header.includes('(')) {
    const open = header.lastIndexOf('(');
    raw.species = header.slice(open + 1, -1).trim();
  } else {
    raw.species = header;
  }
  if (!raw.species) return null;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (/<!--\s*TWF_FUSION:/i.test(line)) {
      continue;
    } else if (line.startsWith('Ability: ') || line.startsWith('Trait: ')) {
      raw.ability = line.slice(line.indexOf(':') + 1).trim();
    } else if (/^Tera Type:\s*/i.test(line)) {
      raw.tera = line.replace(/^Tera Type:\s*/i, '').trim();
    } else if (/^Level:\s*\d+/i.test(line)) {
      raw.level = clampLevel(line.replace(/^Level:\s*/i, ''));
    } else if (/^Stats:\s*/i.test(line)) {
      raw.stats = parseStatSpreadLine(line, 'Stats');
    } else if (/^EVs:\s*/i.test(line)) {
      raw.evs = parseStatSpreadLine(line, 'EVs');
    } else if (/^Shiny:\s*Yes$/i.test(line)) {
      raw.shiny = true;
    } else if (line.startsWith('-') || line.startsWith('~')) {
      const move = line.replace(/^[-~]\s*/, '').trim();
      if (move && raw.moves.length < 4) raw.moves.push(move);
    }
  }
  return hydrateImportedSlot(raw);
}

function parseImportedTeamText(text) {
  const raw = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = raw.split(/\n\s*\n/).map(block => block.trim()).filter(Boolean);
  return blocks.map(parseImportedPokemonBlock).filter(Boolean);
}

function readTeamHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(TEAM_HISTORY_KEY) || 'null');
    const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.snapshots) ? raw.snapshots : (raw && Array.isArray(raw.history) ? raw.history : []));
    return list.map((entry, index) => {
      if (!entry || typeof entry !== 'object') return null;
      const teamSlots = Array.isArray(entry.team) ? entry.team : (Array.isArray(entry.slots) ? entry.slots : []);
      return {
        id: String(entry.id || ('partial-' + index)),
        name: String(entry.name || '').trim(),
        note: String(entry.note || '').trim(),
        savedAt: entry.savedAt || '',
        team: teamSlots
      };
    }).filter(Boolean).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
  } catch (e) {
    return [];
  }
}

function historyDisplayName(entry) {
  if (entry.name) return entry.name;
  const date = new Date(entry.savedAt);
  if (!Number.isNaN(date.getTime())) return 'Time de ' + date.toLocaleString('pt-BR');
  return 'Time salvo';
}

function hydrateHistoryTeamSlot(slot) {
  if (!slot || !String(slot.species || '').trim()) return emptySlot();
  return hydrateImportedSlot({
    species: slot.species,
    type1: slot.type1,
    type2: slot.type2,
    tera: slot.tera,
    level: slot.level,
    stats: slot.stats,
    evs: slot.evs,
    ability: slot.ability,
    item: slot.item,
    moves: slot.moves,
    shiny: slot.shiny || slot.isShiny,
    keepImportedTypes: Boolean(slot.type1 || slot.type2)
  });
}

function extractHistoryLeads(entry) {
  const teamSlots = Array.isArray(entry.team) ? entry.team : [];
  const leads = Array.from({ length: SLOT_COUNT }, (_, i) => hydrateHistoryTeamSlot(teamSlots[i]));
  const reserves = Array.from({ length: RESERVE_COUNT }, (_, i) => hydrateHistoryTeamSlot(teamSlots[SLOT_COUNT + i]));
  const reserveCount = reserves.filter(slot => slot && String(slot.species || '').trim()).length;
  return { leads, reserves, reserveCount };
}

function setImportTab(tab) {
  importTab = tab === 'history' ? 'history' : 'text';
  const textTab = document.getElementById('importTabText');
  const historyTab = document.getElementById('importTabHistory');
  const textPanel = document.getElementById('importTextPanel');
  const historyPanel = document.getElementById('importHistoryPanel');
  if (textTab) {
    textTab.classList.toggle('is-active', importTab === 'text');
    textTab.setAttribute('aria-selected', importTab === 'text' ? 'true' : 'false');
  }
  if (historyTab) {
    historyTab.classList.toggle('is-active', importTab === 'history');
    historyTab.setAttribute('aria-selected', importTab === 'history' ? 'true' : 'false');
  }
  if (textPanel) textPanel.hidden = importTab !== 'text';
  if (historyPanel) historyPanel.hidden = importTab !== 'history';
}

function renderImportHistoryList() {
  const list = document.getElementById('importHistoryList');
  if (!list) return;
  const history = readTeamHistory();
  if (!history.length) {
    list.innerHTML = '<div class="import-history-empty">Nenhum time salvo no histórico.</div>';
    selectedHistoryId = '';
    return;
  }
  if (!history.some(entry => entry.id === selectedHistoryId)) selectedHistoryId = history[0].id;
  list.innerHTML = history.map(entry => {
    const selected = entry.id === selectedHistoryId ? ' is-selected' : '';
    const occupied = (entry.team || []).filter(slot => slot && String(slot.species || '').trim());
    const sprites = occupied.map(slot => {
      const shiny = Boolean(slot.shiny || slot.isShiny);
      const src = getSpriteUrl(slot.species, shiny);
      const label = escapeHtml(slot.nickname || slot.species);
      return '<img src="' + escapeHtml(src) + '" alt="' + label + '" title="' + label + '" onerror="this.remove()" />';
    }).join('');
    return (
      '<button type="button" class="import-history-item' + selected + '" data-history-id="' + escapeHtml(entry.id) + '">' +
        '<span>' +
          '<div class="import-history-name">' + escapeHtml(historyDisplayName(entry)) + '</div>' +
          '<div class="import-history-meta">' + occupied.length + ' Pokémon' + (entry.note ? ' · ' + escapeHtml(entry.note) : '') + '</div>' +
        '</span>' +
        (sprites ? '<div class="import-history-sprites">' + sprites + '</div>' : '') +
      '</button>'
    );
  }).join('');
}

function openImportModal(side) {
  persist();
  importTargetSide = SIDES.includes(side) ? side : 'ally';
  selectedHistoryId = '';
  pendingImport = null;
  const title = document.getElementById('importSlotTitle');
  const hint = document.getElementById('importSlotHint');
  const area = document.getElementById('importSlotArea');
  const sideLabel = importTargetSide === 'ally' ? 'Aliado' : 'Inimigo';
  if (title) title.textContent = 'Import · ' + sideLabel;
  if (hint) hint.textContent = 'Importe só no lado ' + sideLabel + '. Até 10 slots: titulares ocupam os slots 1 a 6 e reservas os slots 7 a 10. Excedentes acima de 10 são ignorados.';
  if (area) area.value = '';
  setImportTab('text');
  renderImportHistoryList();
  openModal('importSlotModal');
}

function closeImportModal() {
  closeModal('importSlotModal');
}

function closeOverwriteModal() {
  closeModal('importOverwriteModal');
}

function occupiedImportIndexes(side, leads, reserves) {
  ensureReserves();
  const starterOccupied = (leads || [])
    .map((slot, idx) => (slot && slot.species ? idx : -1))
    .filter(idx => idx >= 0 && slotHasData(state[side][idx]));
  const reserveOccupied = (reserves || [])
    .map((slot, idx) => (slot && slot.species ? SLOT_COUNT + idx : -1))
    .filter(idx => idx >= SLOT_COUNT && slotHasData(state.reserves[side][idx - SLOT_COUNT]));
  return starterOccupied.concat(reserveOccupied);
}

function commitImport(side, leads, reserves) {
  persist();
  ensureReserves();
  (leads || []).forEach((lead, idx) => {
    if (!lead || !lead.species) return;
    const notes = state[side][idx] ? state[side][idx].notes : '';
    state[side][idx] = cloneSlot({ ...lead, notes });
  });
  (reserves || []).forEach((reserve, idx) => {
    if (!reserve || !reserve.species) return;
    const notes = state.reserves[side][idx] ? state.reserves[side][idx].notes : '';
    state.reserves[side][idx] = cloneSlot({ ...reserve, notes });
  });
  state.activeSlot[side] = 0;
  state.draft[side] = cloneSlot(state[side][0]);
  saveState();
  renderSide(side);
}

function finishImport(payload) {
  const side = payload.side;
  const leads = payload.leads || [];
  const reserves = payload.reserves || [];
  const filled = leads.concat(reserves).filter(slot => slot && slot.species);
  if (!filled.length) {
    showToast('Nenhum Pokémon válido encontrado para importar.', true);
    return;
  }
  const occupied = occupiedImportIndexes(side, leads, reserves);
  pendingImport = payload;
  if (occupied.length) {
    const hint = document.getElementById('importOverwriteHint');
    const sideLabel = side === 'ally' ? 'Aliado' : 'Inimigo';
    if (hint) {
      hint.textContent = 'Os slots ' + occupied.map(i => i + 1).join(', ') + ' do lado ' + sideLabel +
        ' já têm dados. Confirme para substituir espécie, tipos, ability, item e golpes. As observações de cada slot são mantidas.';
    }
    openModal('importOverwriteModal');
    return;
  }
  applyPendingImport();
}

function applyPendingImport() {
  if (!pendingImport) return;
  const payload = pendingImport;
  pendingImport = null;
  closeOverwriteModal();
  closeImportModal();
  commitImport(payload.side, payload.leads, payload.reserves);
  if (payload.extraCount > 0) {
    showToast('Import aplicado em até 10 slots (6 titulares + 4 reservas). ' + payload.extraCount + ' excedente(s) acima de 10 ignorado(s).', true);
  } else {
    showToast('Time importado no lado ' + (payload.side === 'ally' ? 'Aliado' : 'Inimigo') + ' (até 10 slots: 6 titulares + 4 reservas).');
  }
}

function applyImportFromModal() {
  persist();
  const side = importTargetSide;
  if (importTab === 'history') {
    const entry = readTeamHistory().find(item => item.id === selectedHistoryId);
    if (!entry) {
      showToast('Selecione um time do histórico.', true);
      return;
    }
    const extracted = extractHistoryLeads(entry);
    const leads = Array.from({ length: SLOT_COUNT }, (_, i) => extracted.leads[i] || emptySlot());
    const reserves = Array.from({ length: RESERVE_COUNT }, (_, i) => (extracted.reserves && extracted.reserves[i]) || emptySlot());
    finishImport({ side, leads, reserves, reserveCount: extracted.reserveCount, extraCount: 0 });
    return;
  }

  const parsed = parseImportedTeamText(document.getElementById('importSlotArea')?.value || '');
  if (!parsed.length) {
    showToast('Nenhum Pokémon válido encontrado no texto.', true);
    return;
  }
  const leads = Array.from({ length: SLOT_COUNT }, (_, i) => parsed[i] || emptySlot());
  const reserves = Array.from({ length: RESERVE_COUNT }, (_, i) => parsed[SLOT_COUNT + i] || emptySlot());
  finishImport({
    side,
    leads,
    reserves,
    reserveCount: reserves.filter(slot => slot && slot.species).length,
    extraCount: Math.max(0, parsed.length - (SLOT_COUNT + RESERVE_COUNT))
  });
}

function bindSide(side) {
  const species = sideEl(side, 'Species');
  const ability = sideEl(side, 'Ability');
  const item = sideEl(side, 'Item');
  const notes = sideEl(side, 'Notes');
  const status = sideEl(side, 'Status');
  const teraActive = sideEl(side, 'TeraActive');
  const levelEl = sideEl(side, 'Level');
  const resetSlotBtn = sideEl(side, 'ResetSlotBtn');

  if (resetSlotBtn) {
    resetSlotBtn.addEventListener('click', event => {
      event.stopPropagation();
      resetSlot(side);
    });
  }

  if (species) {
    species.addEventListener('change', () => onSpeciesChange(side));
    species.addEventListener('input', () => onSideInput(side));
  }

  if (ability) {
    ability.addEventListener('input', () => onSideInput(side));
    ability.addEventListener('change', () => onSideInput(side));
  }
  if (item) {
    item.addEventListener('input', () => onSideInput(side));
    item.addEventListener('change', () => onSideInput(side));
  }
  if (status) {
    status.addEventListener('change', () => onSideInput(side));
  }
  if (teraActive) {
    teraActive.addEventListener('change', () => onSideInput(side));
  }
  if (levelEl) {
    levelEl.addEventListener('input', () => onSideInput(side));
    levelEl.addEventListener('change', () => {
      levelEl.value = String(clampLevel(levelEl.value));
      onSideInput(side);
    });
  }
    STAT_KEYS.forEach(k => {
  const statInput = sideEl(side, 'Stat' + STAT_SUFFIX[k]);
  if (!statInput) return;
  const handleStat = () => {
    const raw = String(statInput.value || '').trim();
    if (raw !== '') {
      const n = parseInt(raw, 10);
      if (Number.isFinite(n) && n > BASE_STAT_MAX) {
        statInput.value = String(BASE_STAT_MAX);
      }
    }
    const idx = state.activeSlot[side];
    if (state[side][idx]) state[side][idx].manualStats = true;
    onSideInput(side);
  };
  statInput.addEventListener('input', handleStat);
  statInput.addEventListener('change', handleStat);
});

  if (notes) notes.addEventListener('input', () => onSideInput(side));
  for (let i = 1; i <= 4; i++) {
    const move = sideEl(side, 'Move' + i);
    if (!move) continue;
    move.addEventListener('input', () => onSideInput(side));
    move.addEventListener('change', () => onSideInput(side));
  }

  const list = sideEl(side, 'SlotList');
  if (list) {
    list.addEventListener('click', event => {
      const importBtn = event.target.closest('[data-import-index]');
      if (importBtn) {
        event.stopPropagation();
        openSlotImportModal(importBtn.getAttribute('data-import-side') || side, importBtn.getAttribute('data-import-index'));
        return;
      }
      const moveBtn = event.target.closest('.bn-slot-move-btn');
      if (moveBtn) {
        event.stopPropagation();
        handleSlotMoveClick(moveBtn.getAttribute('data-move-side') || side, moveBtn.getAttribute('data-move-index'));
        return;
      }
      const btn = event.target.closest('.bn-slot-card');
      if (!btn) return;
      selectSlot(side, btn.dataset.slot);
    });
  }
  const importBtn = sideEl(side, 'ImportBtn');
  if (importBtn) importBtn.addEventListener('click', () => openImportModal(side));
}

function bindUi() {
  buildTypePickers();
  SIDES.forEach(bindSide);

  document.getElementById('speedMarkSlowerBtn')?.addEventListener('click', () => toggleSpeedMark('slower'));
  document.getElementById('speedMarkFasterBtn')?.addEventListener('click', () => toggleSpeedMark('faster'));
  document.getElementById('speedCompareReadout')?.addEventListener('click', () => {
    persist();
    const allySlot = state.ally[state.activeSlot.ally] || emptySlot();
    const enemySlot = state.enemy[state.activeSlot.enemy] || emptySlot();
    const key = getSpeedPairKey(allySlot.species, enemySlot.species, state.activeSlot.ally, state.activeSlot.enemy);
    const enemySuffix = '__vs__' + (toID(enemySlot.species) || ('slot' + state.activeSlot.enemy));
    if (state.speedMarks) {
      delete state.speedMarks[key];
      Object.keys(state.speedMarks).forEach(k => {
        if (k.endsWith(enemySuffix)) delete state.speedMarks[k];
      });
    }
    saveState();
    renderSpeedComparison();
  });

  document.getElementById('resetSessionBtn')?.addEventListener('click', openResetModal);
  document.getElementById('closeResetSessionBtn')?.addEventListener('click', closeResetModal);
  document.getElementById('cancelResetSessionBtn')?.addEventListener('click', closeResetModal);
  document.getElementById('confirmResetSessionBtn')?.addEventListener('click', confirmResetSession);
  document.getElementById('saveEnemyAndExitBtn')?.addEventListener('click', saveEnemyTeamAndExit);
  document.getElementById('closeImportSlotBtn')?.addEventListener('click', closeImportModal);
  document.getElementById('cancelImportSlotBtn')?.addEventListener('click', closeImportModal);
  document.getElementById('applyImportSlotBtn')?.addEventListener('click', applyImportFromModal);
  document.getElementById('closeImportOverwriteBtn')?.addEventListener('click', closeOverwriteModal);
  document.getElementById('cancelImportOverwriteBtn')?.addEventListener('click', () => {
    pendingImport = null;
    closeOverwriteModal();
  });
  document.getElementById('confirmImportOverwriteBtn')?.addEventListener('click', applyPendingImport);
  document.getElementById('closeMoveSlotBtn')?.addEventListener('click', closeMoveSlotModal);
  document.getElementById('cancelMoveSlotBtn')?.addEventListener('click', closeMoveSlotModal);
  document.getElementById('moveSlotModal')?.addEventListener('click', event => {
    const slotBtn = event.target.closest('.bn-move-slot');
    if (!slotBtn) return;
    applyMoveSlotDestination(slotBtn.getAttribute('data-move-group'), slotBtn.getAttribute('data-move-index'));
  });

  document.getElementById('importTabs')?.addEventListener('click', event => {
    const btn = event.target.closest('[data-import-tab]');
    if (!btn) return;
    setImportTab(btn.getAttribute('data-import-tab'));
    if (importTab === 'history') renderImportHistoryList();
  });

  document.getElementById('importHistoryList')?.addEventListener('click', event => {
    const btn = event.target.closest('[data-history-id]');
    if (!btn) return;
    selectedHistoryId = btn.getAttribute('data-history-id') || '';
    renderImportHistoryList();
  });

  document.querySelectorAll('[data-modal-cancel]').forEach(el => {
    el.addEventListener('click', () => {
      const kind = el.getAttribute('data-modal-cancel');
      if (kind === 'reset') closeResetModal();
      if (kind === 'import') closeImportModal();
      if (kind === 'overwrite') {
        pendingImport = null;
        closeOverwriteModal();
      }
      if (kind === 'move') closeMoveSlotModal();
    });
  });

  document.addEventListener('click', () => closeAllTypePickers());

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    closeAllTypePickers();
    closeResetModal();
    closeImportModal();
    pendingImport = null;
    closeOverwriteModal();
    closeMoveSlotModal();
  });
}

function init() {
  bindUi();
  loadState();
  renderAll();
  persist();
  loadShowdownLookups();
}

init();

Promise.allSettled([
  loadTextTableFromCdn('abilities.js', ['AbilitiesText'], ['AbilitiesText']),
  loadTextTableFromCdn('items.js', ['ItemsText'], ['ItemsText']),
  loadTextTableFromCdn('moves.js', ['MovesText', 'BattleMovedexText'], ['MovesText', 'BattleMovedexText'])
]).then(() => {
  if (typeof render === 'function') render();
  if (typeof renderAll === 'function') renderAll();
  if (typeof updateDescriptions === 'function') updateDescriptions();
});
