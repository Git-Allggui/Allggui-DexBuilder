(function (global) {
  'use strict';

  var STAT_LABELS = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Speed' };

  function normalizeSearch(text) {
    if (global.DexData && typeof global.DexData.normalizeSearch === 'function') {
      return global.DexData.normalizeSearch(text);
    }
    return String(text == null ? '' : text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }

  function toNumber(value) {
    if (value === '' || value == null) return null;
    var n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function compareOp(left, op, right) {
    if (left == null || right == null) return false;
    if (op === '>') return left > right;
    if (op === '>=') return left >= right;
    if (op === '<') return left < right;
    if (op === '<=') return left <= right;
    if (op === '=') return left === right;
    return left >= right;
  }

  function includesNormalized(haystack, needle) {
    if (!needle) return true;
    return normalizeSearch(haystack).indexOf(needle) !== -1;
  }

  function compactId(text) {
    if (global.DexData && typeof global.DexData.toId === 'function') return global.DexData.toId(text);
    return String(text == null ? '' : text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  }

  function matchesCompactName(entry, query) {
    var qid = compactId(query);
    if (!qid) return false;
    return compactId(entry && entry.id).indexOf(qid) !== -1 || compactId(entry && entry.name).indexOf(qid) !== -1;
  }

  function defaultPokemonFilters() {
    return {
      query: '',
      sort: 'num-asc',
      typeMode: '',
      type1: '',
      type2: '',
      numMin: '',
      numMax: '',
      statKey: 'spe',
      statOp: '>=',
      statVal: '',
      gen: '',
      bstMin: '',
      bstMax: '',
      tags: []
    };
  }

    function defaultMoveFilters() {
    return {
      query: '',
      types: [],
      category: '',
      bpMin: '',
      bpMax: '',
      accMin: '',
      accMax: '',
      abilities: [],
      hazardMode: ''
    };
  }


  function defaultAbilityFilters() {
    return { query: '' };
  }

  function defaultItemFilters() {
    return { query: '', sort: 'usage-desc', format: 'gen9ou', rating: '1695' };
  }

  function pokemonMatchesQuery(entry, query) {
    if (!query) return true;
    var q = normalizeSearch(query);
    if (!q) return true;
    if (includesNormalized(entry.name, q) || matchesCompactName(entry, query)) return true;
    if (entry.num != null && String(entry.num).indexOf(q) !== -1) return true;
    var padded = entry.num != null ? String(entry.num).padStart(4, '0') : '';
    return padded.indexOf(q) !== -1;
  }

  function pokemonMatchesTypes(entry, filters) {
    var types = Array.isArray(entry.types) ? entry.types : [];
    if (filters.typeMode === 'single' && types.length !== 1) return false;
    if (filters.typeMode === 'dual' && types.length < 2) return false;
    if (filters.type1 && types.indexOf(filters.type1) === -1) return false;
    if (filters.type2 && types.indexOf(filters.type2) === -1) return false;
    return true;
  }

  function pokemonMatchesTags(entry, tags) {
    if (!tags || !tags.length) return true;
    return tags.every(function (tag) {
      if (tag === 'legendary') return Boolean(entry.legendary);
      if (tag === 'mythical') return Boolean(entry.mythical);
      if (tag === 'ultraBeast') return Boolean(entry.ultraBeast);
      if (tag === 'paradox') return Boolean(entry.paradox);
      return true;
    });
  }

  function filterPokemon(list, filters) {
    var f = filters || defaultPokemonFilters();
    var numMin = toNumber(f.numMin);
    var numMax = toNumber(f.numMax);
    var bstMin = toNumber(f.bstMin);
    var bstMax = toNumber(f.bstMax);
    var statVal = toNumber(f.statVal);
    var gen = toNumber(f.gen);
    return (list || []).filter(function (entry) {
      if (!entry) return false;
      if (!pokemonMatchesQuery(entry, f.query)) return false;
      if (!pokemonMatchesTypes(entry, f)) return false;
      if (numMin != null && (entry.num == null || entry.num < numMin)) return false;
      if (numMax != null && (entry.num == null || entry.num > numMax)) return false;
      if (gen != null && entry.gen !== gen) return false;
      if (bstMin != null && (entry.bst == null || entry.bst < bstMin)) return false;
      if (bstMax != null && (entry.bst == null || entry.bst > bstMax)) return false;
      if (statVal != null) {
        var stat = entry.stats && f.statKey ? entry.stats[f.statKey] : null;
        if (!compareOp(stat, f.statOp || '>=', statVal)) return false;
      }
      if (!pokemonMatchesTags(entry, f.tags)) return false;
      return true;
    });
  }

  function sortPokemon(list, sortKey) {
    var key = sortKey || 'num-asc';
    var copy = (list || []).slice();
    copy.sort(function (a, b) {
      var an = a && a.num != null ? a.num : 99999;
      var bn = b && b.num != null ? b.num : 99999;
      var aname = normalizeSearch(a && a.name);
      var bname = normalizeSearch(b && b.name);
      if (key === 'name-asc') return aname.localeCompare(bname) || (an - bn);
      if (key === 'name-desc') return bname.localeCompare(aname) || (an - bn);
      if (key === 'bst-desc') return ((b && b.bst) || 0) - ((a && a.bst) || 0) || (an - bn);
      if (key === 'bst-asc') return ((a && a.bst) || 0) - ((b && b.bst) || 0) || (an - bn);
      if (key === 'spe-desc') return (((b && b.stats) || {}).spe || 0) - (((a && a.stats) || {}).spe || 0) || (an - bn);
      if (key === 'hp-desc') return (((b && b.stats) || {}).hp || 0) - (((a && a.stats) || {}).hp || 0) || (an - bn);
      if (key === 'atk-desc') return (((b && b.stats) || {}).atk || 0) - (((a && a.stats) || {}).atk || 0) || (an - bn);
      if (key === 'spa-desc') return (((b && b.stats) || {}).spa || 0) - (((a && a.stats) || {}).spa || 0) || (an - bn);
      if (key === 'gen-asc') return ((a && a.gen) || 99) - ((b && b.gen) || 99) || (an - bn);
      if (key === 'num-desc') return bn - an;
      return an - bn || aname.localeCompare(bname);
    });
    return copy;
  }

  function moveMatchesQuery(entry, query) {
    var q = normalizeSearch(query);
    if (!q) return true;
    return matchesCompactName(entry, query) || includesNormalized(entry.name, q) || includesNormalized(entry.desc, q);
  }

  function filterMoves(list, filters) {
    var f = filters || defaultMoveFilters();
    var bpMin = toNumber(f.bpMin);
    var bpMax = toNumber(f.bpMax);
    var accMin = toNumber(f.accMin);
    var accMax = toNumber(f.accMax);
    var types = Array.isArray(f.types) ? f.types : [];
    var abilities = Array.isArray(f.abilities) ? f.abilities : [];
    return (list || []).filter(function (entry) {
      if (!entry) return false;
      if (!moveMatchesQuery(entry, f.query)) return false;
      if (types.length) {
        var moveType = (entry.types && entry.types[0]) || '';
        if (types.indexOf(moveType) === -1) return false;
      }
      if (f.category && String(entry.category || '') !== f.category) return false;
      if (bpMin != null && (entry.bp == null || entry.bp < bpMin)) return false;
      if (bpMax != null && (entry.bp == null || entry.bp > bpMax)) return false;
      if (accMin != null) {
        if (entry.accAlways) {
          if (100 < accMin) return false;
        } else if (entry.acc == null || entry.acc < accMin) return false;
      }
      if (accMax != null) {
        if (entry.accAlways) {
          if (100 > accMax) return false;
        } else if (entry.acc == null || entry.acc > accMax) return false;
      }
      if (abilities.length) {
        var matcher = global.DexData && global.DexData.moveMatchesInteraction;
        var ok = abilities.every(function (abilityId) {
          return typeof matcher === 'function' ? matcher(entry, abilityId) : false;
        });
        if (!ok) return false;
      }
            if (f.hazardMode) {
        var hMatcher = global.DexData && global.DexData.moveMatchesHazard;
        if (typeof hMatcher === 'function' && !hMatcher(entry, f.hazardMode)) return false;
      }
      return true;
    });
  }

  function sortMoves(list) {
    return (list || []).slice().sort(function (a, b) {
      return normalizeSearch(a && a.name).localeCompare(normalizeSearch(b && b.name));
    });
  }

  function textMatchesUnified(entry, query) {
    var q = normalizeSearch(query);
    if (!q) return true;
    if (matchesCompactName(entry, query)) return true;
    var blob = normalizeSearch((entry && entry.name) + ' ' + (entry && entry.desc));
    if (blob.indexOf(q) !== -1) return true;
    var words = q.split(/\s+/).filter(Boolean);
    return words.every(function (word) { return blob.indexOf(word) !== -1; });
  }

  function filterAbilities(list, filters) {
    var f = filters || defaultAbilityFilters();
    return (list || []).filter(function (entry) {
      return entry && textMatchesUnified(entry, f.query);
    });
  }

  function sortAbilities(list) {
    return (list || []).slice().sort(function (a, b) {
      return normalizeSearch(a && a.name).localeCompare(normalizeSearch(b && b.name));
    });
  }

  function filterItems(list, filters) {
    var f = filters || defaultItemFilters();
    return (list || []).filter(function (entry) {
      return entry && textMatchesUnified(entry, f.query);
    });
  }

  function sortItems(list, sortKey) {
    var key = sortKey || 'usage-desc';
    return (list || []).slice().sort(function (a, b) {
      var aname = normalizeSearch(a && a.name);
      var bname = normalizeSearch(b && b.name);
      if (key === 'name-asc') return aname.localeCompare(bname);
      if (key === 'name-desc') return bname.localeCompare(aname);
      var aHas = a && a.usage != null && Number.isFinite(Number(a.usage));
      var bHas = b && b.usage != null && Number.isFinite(Number(b.usage));
      if (aHas && !bHas) return -1;
      if (!aHas && bHas) return 1;
      if (aHas && bHas && Number(b.usage) !== Number(a.usage)) return Number(b.usage) - Number(a.usage);
      return aname.localeCompare(bname);
    });
  }

  function pokemonChips(filters) {
    var f = filters || defaultPokemonFilters();
    var chips = [];
    if (f.typeMode === 'single') chips.push({ key: 'typeMode', label: 'Tipagem única' });
    if (f.typeMode === 'dual') chips.push({ key: 'typeMode', label: 'Tipagem dupla' });
    if (f.type1) chips.push({ key: 'type1', label: 'Tipo: ' + f.type1 });
    if (f.type2) chips.push({ key: 'type2', label: 'Tipo 2: ' + f.type2 });
    if (f.numMin !== '' && f.numMin != null) chips.push({ key: 'numMin', label: 'Dex ≥ ' + f.numMin });
    if (f.numMax !== '' && f.numMax != null) chips.push({ key: 'numMax', label: 'Dex ≤ ' + f.numMax });
    if (f.statVal !== '' && f.statVal != null) {
      chips.push({ key: 'statVal', label: (STAT_LABELS[f.statKey] || f.statKey) + ' ' + (f.statOp || '>=') + ' ' + f.statVal });
    }
    if (f.gen) chips.push({ key: 'gen', label: 'Gen ' + f.gen });
    if (f.bstMin !== '' && f.bstMin != null) chips.push({ key: 'bstMin', label: 'BST ≥ ' + f.bstMin });
    if (f.bstMax !== '' && f.bstMax != null) chips.push({ key: 'bstMax', label: 'BST ≤ ' + f.bstMax });
    (f.tags || []).forEach(function (tag) {
      var labels = { legendary: 'Lendário', mythical: 'Mítico', ultraBeast: 'Ultra Beast', paradox: 'Paradoxo' };
      chips.push({ key: 'tag:' + tag, label: labels[tag] || tag });
    });
    return chips;
  }

  function moveChips(filters) {
    var f = filters || defaultMoveFilters();
    var chips = [];
    (f.types || []).forEach(function (type) {
      chips.push({ key: 'type:' + type, label: type });
    });
    if (f.category) chips.push({ key: 'category', label: f.category });
    if (f.bpMin !== '' && f.bpMin != null) chips.push({ key: 'bpMin', label: 'BP ≥ ' + f.bpMin });
    if (f.bpMax !== '' && f.bpMax != null) chips.push({ key: 'bpMax', label: 'BP ≤ ' + f.bpMax });
    if (f.accMin !== '' && f.accMin != null) chips.push({ key: 'accMin', label: 'ACC ≥ ' + f.accMin });
    if (f.accMax !== '' && f.accMax != null) chips.push({ key: 'accMax', label: 'ACC ≤ ' + f.accMax });
    (f.abilities || []).forEach(function (id) {
      var map = (global.DexData && global.DexData.ABILITY_MOVE_INTERACTIONS) || {};
      var info = map[id];
      chips.push({ key: 'ability:' + id, label: info ? info.name : id });
    });
        if (f.hazardMode) {
      var hMap = (global.DexData && global.DexData.HAZARD_MOVE_FILTERS) || {};
      var hInfo = hMap[f.hazardMode];
      chips.push({ key: 'hazardMode', label: hInfo ? hInfo.name : f.hazardMode });
    }
    return chips;
  }

  function clearPokemonChip(filters, key) {
    var next = Object.assign(defaultPokemonFilters(), filters, { tags: (filters.tags || []).slice() });
    if (key === 'typeMode') next.typeMode = '';
    else if (key === 'type1') next.type1 = '';
    else if (key === 'type2') next.type2 = '';
    else if (key === 'numMin') next.numMin = '';
    else if (key === 'numMax') next.numMax = '';
    else if (key === 'statVal') next.statVal = '';
    else if (key === 'gen') next.gen = '';
    else if (key === 'bstMin') next.bstMin = '';
    else if (key === 'bstMax') next.bstMax = '';
    else if (String(key).indexOf('tag:') === 0) {
      var tag = key.slice(4);
      next.tags = next.tags.filter(function (item) { return item !== tag; });
    }
    return next;
  }

  function clearMoveChip(filters, key) {
    var next = Object.assign(defaultMoveFilters(), filters, {
      types: (filters.types || []).slice(),
      abilities: (filters.abilities || []).slice()
    });
    if (key === 'category') next.category = '';
    else if (key === 'bpMin') next.bpMin = '';
    else if (key === 'bpMax') next.bpMax = '';
    else if (key === 'accMin') next.accMin = '';
    else if (key === 'accMax') next.accMax = '';
    else if (String(key).indexOf('type:') === 0) {
      var type = key.slice(5);
      next.types = next.types.filter(function (item) { return item !== type; });
    } else if (String(key).indexOf('ability:') === 0) {
      var ability = key.slice(8);
      next.abilities = next.abilities.filter(function (item) { return item !== ability; });
    }
    else if (key === 'hazardMode') next.hazardMode = '';
    return next;
  }

  global.DexFilters = {
    normalizeSearch: normalizeSearch,
    defaultPokemonFilters: defaultPokemonFilters,
    defaultMoveFilters: defaultMoveFilters,
    defaultAbilityFilters: defaultAbilityFilters,
    defaultItemFilters: defaultItemFilters,
    filterPokemon: filterPokemon,
    sortPokemon: sortPokemon,
    filterMoves: filterMoves,
    sortMoves: sortMoves,
    filterAbilities: filterAbilities,
    sortAbilities: sortAbilities,
    filterItems: filterItems,
    sortItems: sortItems,
    pokemonChips: pokemonChips,
    moveChips: moveChips,
    clearPokemonChip: clearPokemonChip,
    clearMoveChip: clearMoveChip
  };
})(window);
