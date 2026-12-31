(function (global) {
  'use strict';

  var TABS = ['pokemon', 'moves', 'abilities', 'items', 'builder'];
  var CHUNK_SIZE = 48;
  var FALLBACK_SVG = {
    pokemon: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><rect width="72" height="72" rx="12" fill="#1e293b"/><circle cx="36" cy="30" r="12" fill="#334155"/><rect x="18" y="46" width="36" height="10" rx="5" fill="#334155"/></svg>'),
    item: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="#1e293b"/><rect x="12" y="14" width="24" height="20" rx="4" fill="#334155"/><rect x="18" y="10" width="12" height="6" rx="2" fill="#475569"/></svg>'),
    generic: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="#1e293b"/><circle cx="24" cy="24" r="10" fill="#334155"/></svg>')
  };

  var CATEGORY_SVG = {
    Physical: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="13" fill="#f59e0b"/><path d="M14 2.4 16.1 8.2 22.2 5.4 18.4 11.2 26 12.4 18.6 15.2 22.4 22.2 15.2 17.6 14 25.6 12.8 17.6 5.6 22.2 9.4 15.2 2 12.4 9.6 11.2 5.8 5.4 11.9 8.2 Z" fill="#fff7d6"/><path d="M14 6.2 15.3 10.2 19.4 8.6 16.8 12.4 21.4 13.2 16.8 14.8 19.2 19.2 14.8 16.4 14 21.2 13.2 16.4 8.8 19.2 11.2 14.8 6.6 13.2 11.2 12.4 8.6 8.6 12.7 10.2 Z" fill="#f97316"/></svg>',
    Special: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="13" fill="#1d4ed8"/><circle cx="14" cy="14" r="9.2" fill="none" stroke="#bfdbfe" stroke-width="2.1"/><circle cx="14" cy="14" r="5.2" fill="none" stroke="#eff6ff" stroke-width="2"/><circle cx="14" cy="14" r="1.8" fill="#ffffff"/></svg>',
    Status: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="13" fill="#64748b"/><path d="M18.4 8.6c-2.4-1.6-5.8-.7-7.1 1.9-1.3 2.6.3 5.4 2.9 6 1.7.4 3.1-.5 3.5-1.8" fill="none" stroke="#f8fafc" stroke-width="2.1" stroke-linecap="round"/><path d="M9.6 19.4c2.6 1.3 5.6.2 6.7-2.1" fill="none" stroke="#e2e8f0" stroke-width="2.1" stroke-linecap="round"/></svg>'
  };

  var MOVE_FLAG_TAGS = [
    { key: 'contact', label: 'Contact' },
    { key: 'wind', label: 'Wind' },
    { key: 'sound', label: 'Sound' },
    { key: 'bullet', label: 'Bullet' },
    { key: 'powder', label: 'Powder' },
    { key: 'bite', label: 'Bite' },
    { key: 'punch', label: 'Punch' },
    { key: 'slicing', label: 'Slicing' },
    { key: 'pulse', label: 'Pulse' },
    { key: 'dance', label: 'Dance' },
    { key: 'heal', label: 'Heal' }
  ];

  var appState = {
    tab: 'builder',
    mounted: {},
    cache: {},
    visibleCount: { pokemon: CHUNK_SIZE, moves: CHUNK_SIZE, abilities: CHUNK_SIZE, items: CHUNK_SIZE },
    pokemonFilters: null,
    moveFilters: null,
    abilityFilters: null,
    itemFilters: null,
    builderMoveFilters: null,
    booted: false,
    detailHistory: [],
    detailCurrentId: '',
    learnsetFilters: { query: '', method: '' },
    scrollY: 0
  };

  function $(id) { return document.getElementById(id); }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function dash(value) {
    if (value == null || value === '') return '—';
    return String(value);
  }

  function fallbackSrc(kind) {
    return FALLBACK_SVG[kind] || FALLBACK_SVG.generic;
  }

  function bindImageFallback(img, kind) {
    if (!img) return;
    var candidates = String(img.getAttribute('data-candidates') || '').split('|').filter(Boolean);
    var index = 0;
    img.addEventListener('error', function onErr() {
      index += 1;
      if (index < candidates.length) {
        img.src = candidates[index];
        return;
      }
      img.removeEventListener('error', onErr);
      var spriteRaw = img.getAttribute('data-spritenum');
      var spritenum = Number(spriteRaw);
      if (kind === 'item' && spriteRaw !== null && spriteRaw !== '' && Number.isFinite(spritenum) && spritenum >= 0) {
        applyItemSheet(img, spritenum);
        return;
      }
      img.src = fallbackSrc(kind);
    });
    if (!img.getAttribute('src')) img.src = fallbackSrc(kind);
  }

  function applyItemSheet(img, spritenum) {
    var sheet = new Image();
    sheet.onload = function () {
      var span = document.createElement('span');
           span.className = 'dex-item-icon dex-item-sheet';
      span.setAttribute('aria-hidden', 'true');
      var x = -(spritenum % 16) * 24;
      var y = -Math.floor(spritenum / 16) * 24;
      span.style.width = '24px';
      span.style.height = '24px';
      span.style.backgroundSize = '384px auto';
      span.style.backgroundImage = 'url("https://play.pokemonshowdown.com/sprites/itemicons-sheet.png")';
      span.style.backgroundPosition = x + 'px ' + y + 'px';
      if (img.parentNode) img.parentNode.replaceChild(span, img);
    };
    sheet.onerror = function () {
      img.src = fallbackSrc('item');
    };
    sheet.src = 'https://play.pokemonshowdown.com/sprites/itemicons-sheet.png';
  }

  function moveFlagTags(entry) {
    var tags = (global.DexData && global.DexData.MOVE_FLAG_TAGS) || MOVE_FLAG_TAGS;
    var flags = (entry && entry.flags) || {};
    return tags.filter(function (tag) { return Boolean(flags[tag.key]); }).map(function (tag) {
      return '<span class="dex-flag-tag">' + escapeHtml(tag.label) + '</span>';
    }).join('');
  }

  function typeBadge(type) {
    if (!type) return '';
    return '<span class="type-badge type-' + escapeHtml(type) + '">' + escapeHtml(type) + '</span>';
  }

  function formatMultiplier(mult) {
    if (mult === 0) return '0';
    if (mult === 0.25) return '¼';
    if (mult === 0.5) return '½';
    if (mult === 1) return '1';
    if (mult === 2) return '2';
    if (mult === 4) return '4';
    return String(mult);
  }

  function multiplierClass(mult) {
    if (mult === 0) return 'dex-mult-0';
    if (mult === 0.25 || mult === 0.5) return 'dex-mult-half';
    if (mult === 2) return 'dex-mult-2';
    if (mult === 4) return 'dex-mult-4';
    return '';
  }

  function parseHash() {
    var raw = String(global.location.hash || '').replace(/^#/, '').toLowerCase();
    return TABS.indexOf(raw) !== -1 ? raw : 'builder';
  }

  function setHash(tab) {
    var next = '#' + tab;
    if (global.location.hash !== next) {
      if (history && history.replaceState) history.replaceState(null, '', next);
      else global.location.hash = next;
    }
  }

  function errorCard(tab, err) {
    var message = err && err.message ? err.message : 'Falha ao renderizar esta aba.';
    return (
      '<div class="dex-error-card" role="alert">' +
        '<p><strong>Não foi possível abrir esta aba.</strong> ' + escapeHtml(message) + '</p>' +
        '<button type="button" class="dex-retry-btn" data-retry-tab="' + escapeHtml(tab) + '">Tentar novamente</button>' +
      '</div>'
    );
  }

  function showPanel(tab) {
    TABS.forEach(function (name) {
      var panel = $('panel-' + name);
      var btn = document.querySelector('.dex-hud-btn[data-tab="' + name + '"]');
      var active = name === tab;
      if (panel) {
        panel.classList.toggle('is-active', active);
        panel.hidden = !active;
      }
      if (btn) btn.classList.toggle('is-active', active);
    });
    if (document.body) document.body.classList.toggle('dex-builder-lock', tab === 'builder');
  }

  function fillTypeSelect(select, allowEmpty) {
    if (!select) return;
    var types = (global.DexData && global.DexData.TYPES) || [];
    select.innerHTML = (allowEmpty ? '<option value="">Qualquer</option>' : '') + types.map(function (type) {
      return '<option value="' + escapeHtml(type) + '">' + escapeHtml(type) + '</option>';
    }).join('');
  }

  function fillMoveTypePicks() {
    var wrap = $('moveTypePicks');
    if (!wrap) return;
    var types = (global.DexData && global.DexData.TYPES) || [];
    wrap.innerHTML = types.map(function (type) {
      return '<button type="button" class="dex-type-pick" data-move-type="' + escapeHtml(type) + '">' + escapeHtml(type) + '</button>';
    }).join('');
  }

  function fillAbilityChecks() {
    var wrap = $('moveAbilityChecks');
    if (!wrap) return;
    var map = (global.DexData && global.DexData.ABILITY_MOVE_INTERACTIONS) || {};
    wrap.innerHTML = Object.keys(map).map(function (id) {
      return '<label class="dex-check"><input type="checkbox" name="moveAbility" value="' + escapeHtml(id) + '" /> ' + escapeHtml(map[id].name) + '</label>';
    }).join('');
  }

  function readPokemonModal() {
    var tags = Array.prototype.map.call(document.querySelectorAll('input[name="pokeTag"]:checked'), function (el) { return el.value; });
    var modeEl = document.querySelector('input[name="pokeTypeMode"]:checked');
    return {
      query: appState.pokemonFilters.query,
      sort: appState.pokemonFilters.sort,
      typeMode: modeEl ? modeEl.value : '',
      type1: $('pokeType1').value,
      type2: $('pokeType2').value,
      numMin: $('pokeNumMin').value,
      numMax: $('pokeNumMax').value,
      statKey: $('pokeStatKey').value,
      statOp: $('pokeStatOp').value,
      statVal: $('pokeStatVal').value,
      gen: $('pokeGen').value,
      bstMin: $('pokeBstMin').value,
      bstMax: $('pokeBstMax').value,
      tags: tags
    };
  }

  function writePokemonModal(filters) {
    var f = filters || global.DexFilters.defaultPokemonFilters();
    var mode = document.querySelector('input[name="pokeTypeMode"][value="' + (f.typeMode || '') + '"]');
    if (mode) mode.checked = true;
    $('pokeType1').value = f.type1 || '';
    $('pokeType2').value = f.type2 || '';
    $('pokeNumMin').value = f.numMin || '';
    $('pokeNumMax').value = f.numMax || '';
    $('pokeStatKey').value = f.statKey || 'spe';
    $('pokeStatOp').value = f.statOp || '>=';
    $('pokeStatVal').value = f.statVal || '';
    $('pokeGen').value = f.gen || '';
    $('pokeBstMin').value = f.bstMin || '';
    $('pokeBstMax').value = f.bstMax || '';
    Array.prototype.forEach.call(document.querySelectorAll('input[name="pokeTag"]'), function (el) {
      el.checked = (f.tags || []).indexOf(el.value) !== -1;
    });
  }

  function readMoveModal() {
    var types = Array.prototype.map.call(document.querySelectorAll('#moveTypePicks .dex-type-pick.is-active'), function (el) {
      return el.getAttribute('data-move-type');
    });
    var abilities = Array.prototype.map.call(document.querySelectorAll('input[name="moveAbility"]:checked'), function (el) {
      return el.value;
    });
        return {
      query: appState.moveFilters.query,
      types: types,
      category: $('moveCategory').value,
      bpMin: $('moveBpMin').value,
      bpMax: $('moveBpMax').value,
      accMin: $('moveAccMin').value,
      accMax: $('moveAccMax').value,
      abilities: abilities,
      hazardMode: $('moveHazardMode') ? $('moveHazardMode').value : ''
    };
  }

  function writeMoveModal(filters) {
    var f = filters || global.DexFilters.defaultMoveFilters();
    $('moveCategory').value = f.category || '';
    $('moveBpMin').value = f.bpMin || '';
    $('moveBpMax').value = f.bpMax || '';
    $('moveAccMin').value = f.accMin || '';
    $('moveAccMax').value = f.accMax || '';
    Array.prototype.forEach.call(document.querySelectorAll('#moveTypePicks .dex-type-pick'), function (el) {
      el.classList.toggle('is-active', (f.types || []).indexOf(el.getAttribute('data-move-type')) !== -1);
    });
    Array.prototype.forEach.call(document.querySelectorAll('input[name="moveAbility"]'), function (el) {
      el.checked = (f.abilities || []).indexOf(el.value) !== -1;
    });
    if ($('moveHazardMode')) $('moveHazardMode').value = f.hazardMode || '';
  }

  function renderChips(container, chips, onClear, onClearAll) {
    if (!container) return;
    if (!chips.length) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = chips.map(function (chip) {
      return '<span class="dex-chip">' + escapeHtml(chip.label) + '<button type="button" data-chip="' + escapeHtml(chip.key) + '" aria-label="Remover filtro">×</button></span>';
    }).join('') + '<button type="button" class="dex-chip-clear" data-clear-all="1">Limpar</button>';
    container.onclick = function (ev) {
      var chipBtn = ev.target.closest('[data-chip]');
      if (chipBtn) onClear(chipBtn.getAttribute('data-chip'));
      if (ev.target.closest('[data-clear-all]')) onClearAll();
    };
  }

  function pokemonResults() {
    var pool = global.DexData.getPokemon();
    if (!(appState.pokemonFilters && appState.pokemonFilters.query) && typeof global.DexData.listDefaultForms === 'function') {
      pool = global.DexData.listDefaultForms();
    }
    var filtered = global.DexFilters.filterPokemon(pool, appState.pokemonFilters);
    return global.DexFilters.sortPokemon(filtered, appState.pokemonFilters.sort);
  }

  function moveResults() {
    return global.DexFilters.sortMoves(global.DexFilters.filterMoves(global.DexData.getMoves(), appState.moveFilters));
  }

  function abilityResults() {
    return global.DexFilters.sortAbilities(global.DexFilters.filterAbilities(global.DexData.getAbilities(), appState.abilityFilters));
  }

  function itemResults() {
    var filters = appState.itemFilters || global.DexFilters.defaultItemFilters();
    return global.DexFilters.sortItems(global.DexFilters.filterItems(global.DexData.getItems(), filters), 'usage-desc');
  }

  function formatUsage(value) {
    if (value == null || !Number.isFinite(Number(value))) return '—';
    return Number(value).toFixed(1) + '%';
  }

  function usageNoticeText() {
    var report = global.DexData && global.DexData.getItemUsageReport ? global.DexData.getItemUsageReport() : null;
    if (!report) return '';
    if (report.status === 'loading') return 'Carregando % usage do Showdown...';
    if (report.status === 'ready') {
      var bits = ['Usage ' + (report.format || 'gen9ou')];
      if (report.month) bits.push(report.month);
      var text = bits.join(' · ');
      if (report.source === 'pkmn-smogon-stats') text += ' — Fallback data.pkmn.cc ativo.';
      else if (report.warning) text += ' — ' + report.warning;
      return text;
    }
    return report.warning || 'Usage indisponível. Catálogo mantido.';
  }

  function renderPokemonList() {
    var list = pokemonResults();
    appState.cache.pokemon = list;
    var visible = list.slice(0, appState.visibleCount.pokemon);
    var grid = $('pokemonGrid');
    var count = $('pokemonCount');
    var more = $('pokemonLoadMore');
    if (count) count.textContent = list.length + ' Pokémon';
    renderChips($('pokemonChips'), global.DexFilters.pokemonChips(appState.pokemonFilters), function (key) {
      appState.pokemonFilters = global.DexFilters.clearPokemonChip(appState.pokemonFilters, key);
      appState.visibleCount.pokemon = CHUNK_SIZE;
      renderPokemonList();
    }, function () {
      var query = appState.pokemonFilters.query;
      var sort = appState.pokemonFilters.sort;
      appState.pokemonFilters = global.DexFilters.defaultPokemonFilters();
      appState.pokemonFilters.query = query;
      appState.pokemonFilters.sort = sort;
      appState.visibleCount.pokemon = CHUNK_SIZE;
      renderPokemonList();
    });
    if (!grid) return;
    if (!visible.length) {
      grid.innerHTML = '<div class="dex-empty">Nenhum Pokémon encontrado com os filtros atuais.</div>';
    } else {
      grid.innerHTML = visible.map(function (entry) {
        var types = entry.types || [];
        return (
          '<article class="dex-card" data-poke-id="' + escapeHtml(entry.id || '') + '" tabindex="0" role="button">' +
            '<img alt="' + escapeHtml(entry.name) + '" src="' + escapeHtml(entry.sprite || fallbackSrc('pokemon')) + '" data-fallback="pokemon" />' +
            '<div class="dex-num">#' + escapeHtml(entry.num == null ? '—' : String(entry.num).padStart(4, '0')) + '</div>' +
            '<div class="dex-name">' + escapeHtml(entry.name || '—') + '</div>' +
            '<div class="dex-types">' + typeBadge(types[0]) + typeBadge(types[1]) + '</div>' +
          '</article>'
        );
      }).join('');
      Array.prototype.forEach.call(grid.querySelectorAll('img[data-fallback]'), function (img) {
        bindImageFallback(img, 'pokemon');
      });
    }
    if (more) more.hidden = list.length <= appState.visibleCount.pokemon;
  }

  function renderMoveList() {
    var list = moveResults();
    appState.cache.moves = list;
    var visible = list.slice(0, appState.visibleCount.moves);
    var wrap = $('movesList');
    var count = $('movesCount');
    var more = $('movesLoadMore');
    if (count) count.textContent = list.length + ' Moves';
    renderChips($('movesChips'), global.DexFilters.moveChips(appState.moveFilters), function (key) {
      appState.moveFilters = global.DexFilters.clearMoveChip(appState.moveFilters, key);
      appState.visibleCount.moves = CHUNK_SIZE;
      renderMoveList();
    }, function () {
      var query = appState.moveFilters.query;
      appState.moveFilters = global.DexFilters.defaultMoveFilters();
      appState.moveFilters.query = query;
      appState.visibleCount.moves = CHUNK_SIZE;
      renderMoveList();
    });
    if (!wrap) return;
    if (!visible.length) {
      wrap.innerHTML = '<div class="dex-empty">Nenhum golpe encontrado com os filtros atuais.</div>';
    } else {
      wrap.innerHTML = visible.map(function (entry) {
        var cat = entry.category || 'Status';
        var acc = entry.accAlways ? '—' : dash(entry.acc);
        return (
          '<article class="dex-row">' +
            '<div class="dex-name">' + escapeHtml(entry.name || '—') + (entry.isNonstandard ? ' <span class="dex-nonstd-badge">' + escapeHtml(entry.isNonstandard) + '</span>' : '') + '</div>' +
            '<div class="dex-types">' + typeBadge((entry.types || [])[0]) + '</div>' +
            '<div class="dex-meta">BP ' + escapeHtml(entry.bp == null || entry.bp === 0 && cat === 'Status' ? '—' : dash(entry.bp)) + '</div>' +
            '<div class="dex-cat-icon" title="' + escapeHtml(cat) + '">' + (CATEGORY_SVG[cat] || CATEGORY_SVG.Status) + '</div>' +
            '<div class="dex-meta">ACC ' + escapeHtml(acc) + '</div>' +
            '<div class="dex-pp-cell"><span class="dex-meta">PP ' + escapeHtml(dash(entry.pp)) + '</span><span class="dex-flag-tags">' + moveFlagTags(entry) + '</span></div>' +
            '<div class="dex-desc">' + escapeHtml(entry.desc || 'Sem descrição.') + '</div>' +
          '</article>'
        );
      }).join('');
    }
    if (more) more.hidden = list.length <= appState.visibleCount.moves;
  }

  function renderAbilityList() {
    var list = abilityResults();
    appState.cache.abilities = list;
    var visible = list.slice(0, appState.visibleCount.abilities);
    var wrap = $('abilitiesList');
    var count = $('abilitiesCount');
    var more = $('abilitiesLoadMore');
    if (count) count.textContent = list.length + ' Abilities';
    if (!wrap) return;
    if (!visible.length) {
      wrap.innerHTML = '<div class="dex-empty">Nenhuma ability encontrada.</div>';
    } else {
      wrap.innerHTML = visible.map(function (entry) {
        return (
          '<article class="dex-row dex-row-ability">' +
            '<div class="dex-name">' + escapeHtml(entry.name || '—') + '</div>' +
            '<div class="dex-desc">' + escapeHtml(entry.desc || 'Sem descrição.') + '</div>' +
          '</article>'
        );
      }).join('');
    }
    if (more) more.hidden = list.length <= appState.visibleCount.abilities;
  }

  function renderItemList() {
    var list = itemResults();
    appState.cache.items = list;
    var visible = list.slice(0, appState.visibleCount.items);
    var wrap = $('itemsList');
    var count = $('itemsCount');
    var more = $('itemsLoadMore');
    if (count) count.textContent = list.length + ' Itens';
    var notice = $('itemsUsageNotice');
    if (notice) notice.textContent = usageNoticeText();
    if (!wrap) return;
    if (!visible.length) {
      wrap.innerHTML = '<div class="dex-empty">Nenhum item encontrado.</div>';
    } else {
      wrap.innerHTML = visible.map(function (entry) {
        return (
          '<article class="dex-row dex-row-item">' +
            '<img class="dex-item-icon" alt="" src="' + escapeHtml((entry.iconCandidates && entry.iconCandidates[0]) || entry.icon || fallbackSrc('item')) + '" data-fallback="item" data-spritenum="' + escapeHtml(entry.spritenum == null ? '' : String(entry.spritenum)) + '" data-candidates="' + escapeHtml(((entry.iconCandidates && entry.iconCandidates.length) ? entry.iconCandidates : [entry.icon || '']).join('|')) + '" />' +
            '<div class="dex-name">' + escapeHtml(entry.name || '—') + '</div>' +
            '<div class="dex-usage-badge' + (entry.usage == null ? ' is-empty' : '') + '" title="% usage">' + escapeHtml(formatUsage(entry.usage)) + '</div>' +
            '<div class="dex-desc">' + escapeHtml(entry.desc || 'Sem descrição.') + '</div>' +
          '</article>'
        );
      }).join('');
      Array.prototype.forEach.call(wrap.querySelectorAll('img[data-fallback]'), function (img) {
        bindImageFallback(img, 'item');
      });
    }
    if (more) more.hidden = list.length <= appState.visibleCount.items;
  }

  function mountPokemon(panel) {
    panel.innerHTML =
      '<div class="dex-toolbar">' +
        '<input type="search" id="pokemonSearch" placeholder="Buscar por nome ou Dex Num" autocomplete="off" />' +
        '<select id="pokemonSort" aria-label="Organizar por">' +
          '<option value="num-asc">Organizar por Dex Num</option>' +
          '<option value="num-desc">Dex Num decrescente</option>' +
          '<option value="name-asc">Nome A–Z</option>' +
          '<option value="name-desc">Nome Z–A</option>' +
          '<option value="bst-desc">BST maior</option>' +
          '<option value="bst-asc">BST menor</option>' +
          '<option value="spe-desc">Speed maior</option>' +
          '<option value="hp-desc">HP maior</option>' +
          '<option value="atk-desc">Atk maior</option>' +
          '<option value="spa-desc">SpA maior</option>' +
          '<option value="gen-asc">Geração</option>' +
        '</select>' +
        '<button type="button" class="dex-btn" id="pokemonFilterBtn">Filtros</button>' +
        '<span class="dex-count" id="pokemonCount"></span>' +
      '</div>' +
      '<div class="dex-chips" id="pokemonChips"></div>' +
      '<div class="dex-grid" id="pokemonGrid"></div>' +
      '<button type="button" class="dex-load-more" id="pokemonLoadMore">Carregar mais</button>';
    $('pokemonSearch').value = appState.pokemonFilters.query || '';
    $('pokemonSort').value = appState.pokemonFilters.sort || 'num-asc';
    $('pokemonSearch').addEventListener('input', function () {
      appState.pokemonFilters.query = this.value;
      appState.visibleCount.pokemon = CHUNK_SIZE;
      renderPokemonList();
    });
    $('pokemonSort').addEventListener('change', function () {
      appState.pokemonFilters.sort = this.value;
      renderPokemonList();
    });
    $('pokemonFilterBtn').addEventListener('click', function () {
      writePokemonModal(appState.pokemonFilters);
      $('pokemonFilterModal').hidden = false;
    });
    $('pokemonLoadMore').addEventListener('click', function () {
      appState.visibleCount.pokemon += CHUNK_SIZE;
      renderPokemonList();
    });
    $('pokemonGrid').addEventListener('click', function (ev) {
      var card = ev.target.closest('[data-poke-id]');
      if (!card) return;
      openPokemonDetail(card.getAttribute('data-poke-id'), true);
    });
    $('pokemonGrid').addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var card = ev.target.closest('[data-poke-id]');
      if (!card) return;
      ev.preventDefault();
      openPokemonDetail(card.getAttribute('data-poke-id'), true);
    });
    renderPokemonList();
  }

  function lockPageScroll() {
    appState.scrollY = global.scrollY || global.pageYOffset || 0;
    document.body.classList.add('dex-modal-open');
    document.body.style.top = '-' + appState.scrollY + 'px';
    document.body.style.position = 'fixed';
    document.body.style.width = '100%';
  }

  function unlockPageScroll() {
    document.body.classList.remove('dex-modal-open');
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    global.scrollTo(0, appState.scrollY || 0);
  }

  function closePokemonDetail() {
    var modal = $('pokemonDetailModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    appState.detailHistory = [];
    appState.detailCurrentId = '';
    unlockPageScroll();
  }

  function openPokemonDetail(id, resetHistory) {
    var entry = global.DexData.getPokemonById(id);
    if (!entry) return;
    if (resetHistory) appState.detailHistory = [];
    if (appState.detailCurrentId !== entry.id) appState.learnsetFilters = { query: '', method: '' };
    appState.detailCurrentId = entry.id;
    var modal = $('pokemonDetailModal');
    if (modal.hidden) lockPageScroll();
    modal.hidden = false;
    renderPokemonDetail(entry);
  }

  function renderPokemonDetail(entry) {
    var body = $('pokemonDetailBody');
    var title = $('pokemonDetailTitle');
    var backBtn = $('pokemonDetailBackBtn');
    if (!body || !entry) return;
    if (title) title.textContent = entry.name || 'Detalhes';
    if (backBtn) backBtn.hidden = appState.detailHistory.length === 0;
    var forms = global.DexData.getForms(entry) || [entry];
    var types = entry.types || [];
    var stats = entry.stats || {};
    var abilities = entry.abilities || [];
    var defenses = global.DexData.getTypeDefenses(types) || [];
    var evoLine = global.DexData.getEvolutionLine(entry) || [];
    var statKeys = [
      { key: 'hp', label: 'HP' }, { key: 'atk', label: 'Atk' }, { key: 'def', label: 'Def' },
      { key: 'spa', label: 'SpA' }, { key: 'spd', label: 'SpD' }, { key: 'spe', label: 'Spe' }
    ];
    body.innerHTML =
      (forms.length > 1
        ? '<div class="dex-forme-row" id="pokemonFormeRow">' + forms.map(function (form) {
            return '<button type="button" class="dex-forme-btn' + (form.id === entry.id ? ' is-active' : '') + '" data-forme-id="' + escapeHtml(form.id) + '">' + escapeHtml(form.forme || form.name) + '</button>';
          }).join('') + '</div>'
        : '') +
      '<div class="dex-detail-layout">' +
        '<div class="dex-detail-identity">' +
          '<img class="dex-detail-sprite" alt="' + escapeHtml(entry.name) + '" src="' + escapeHtml(entry.sprite || fallbackSrc('pokemon')) + '" data-fallback="pokemon" />' +
          '<div class="dex-num">National № ' + escapeHtml(entry.num == null ? '—' : String(entry.num).padStart(4, '0')) + '</div>' +
          '<div class="dex-name">' + escapeHtml(entry.name || '—') + '</div>' +
          '<div class="dex-types">' + typeBadge(types[0]) + typeBadge(types[1]) + '</div>' +
        '</div>' +
        '<div>' +
          '<section class="dex-detail-section"><h3>Abilities</h3><div class="dex-ability-list">' +
            (abilities.length ? abilities.map(function (ability) {
              return '<div class="dex-ability-item' + (ability.hidden ? ' is-hidden' : '') + '"><strong>' + escapeHtml(ability.slot) + '.</strong> ' + escapeHtml(ability.name) + (ability.hidden ? ' <em>Hidden Ability</em>' : '') + '</div>';
            }).join('') : '<div class="dex-empty">Abilities indisponíveis.</div>') +
          '</div></section>' +
          '<section class="dex-detail-section"><h3>Base Stats</h3><div class="dex-stat-table">' +
            statKeys.map(function (stat) {
              var value = stats[stat.key];
              var width = value == null ? 0 : Math.max(4, Math.min(100, (value / 255) * 100));
              return '<div class="dex-stat-row"><span>' + stat.label + '</span><strong>' + escapeHtml(dash(value)) + '</strong><div class="dex-stat-bar"><div class="dex-stat-fill" style="width:' + width + '%"></div></div></div>';
            }).join('') +
            '<div class="dex-stat-total">Total (BST): ' + escapeHtml(dash(entry.bst)) + '</div>' +
          '</div></section>' +
        '</div>' +
      '</div>' +
      '<section class="dex-detail-section"><h3>Type Defenses</h3><div class="dex-defense-grid">' +
        defenses.map(function (cell) {
          return '<div class="dex-defense-cell ' + multiplierClass(cell.multiplier) + '">' + typeBadge(cell.type) + '<span class="dex-mult-label">' + escapeHtml(formatMultiplier(cell.multiplier)) + 'x</span></div>';
        }).join('') +
      '</div></section>' +
      '<section class="dex-detail-section"><h3>Evoluções</h3>' +
        (evoLine.length ? '<div class="dex-evo-row">' + evoLine.map(function (stage, stageIndex) {
          return (stageIndex ? '<span class="dex-evo-arrow" aria-hidden="true">→</span>' : '') + stage.map(function (member) {
            return '<button type="button" class="dex-evo-card' + (member.id === entry.id || toSafeId(member.name) === toSafeId(entry.baseSpecies) ? ' is-active' : '') + '" data-evo-id="' + escapeHtml(member.id) + '">' +
              '<img alt="' + escapeHtml(member.name) + '" src="' + escapeHtml(member.sprite || fallbackSrc('pokemon')) + '" data-fallback="pokemon" />' +
              '<span>' + escapeHtml(member.name) + '</span>' +
              '<span class="dex-num">#' + escapeHtml(member.num == null ? '—' : String(member.num).padStart(4, '0')) + '</span>' +
            '</button>';
          }).join('');
        }).join('') + '</div>' : '<div class="dex-empty">Sem cadeia evolutiva registrada.</div>') +
      '</section>' +
      renderLearnsetSection(entry);
    Array.prototype.forEach.call(body.querySelectorAll('img[data-fallback]'), function (img) {
      bindImageFallback(img, 'pokemon');
    });
    bindLearnsetControls(entry);
  }

  function learnsetMethodLabel(group) {
    return {
      level: 'Level-up',
      tm: 'TM/TR',
      egg: 'Egg',
      tutor: 'Tutor',
      event: 'Event',
      other: 'Outros'
    }[group] || group;
  }

  function renderLearnsetSection(entry) {
    var filters = appState.learnsetFilters || { query: '', method: '' };
    var data = global.DexData.getLearnset ? global.DexData.getLearnset(entry, { query: filters.query, method: filters.method }) : { available: false, moves: [], methods: [], gen: null };
    var methodOrder = ['level', 'tm', 'egg', 'tutor', 'event', 'other'];
    var chips = ['<button type="button" class="dex-learn-chip' + (!filters.method ? ' is-active' : '') + '" data-learn-method="">Todos</button>']
      .concat(methodOrder.filter(function (group) { return (data.methods || []).indexOf(group) !== -1 || filters.method === group; }).map(function (group) {
        return '<button type="button" class="dex-learn-chip' + (filters.method === group ? ' is-active' : '') + '" data-learn-method="' + group + '">' + learnsetMethodLabel(group) + '</button>';
      })).join('');
    var rows = (data.moves || []).map(function (move) {
      var acc = move.accAlways ? '—' : dash(move.acc);
      var methodText = (move.methods || []).map(learnsetMethodLabel).join(', ');
      if (move.level != null) methodText = 'Nv. ' + move.level + (methodText ? ' · ' + methodText : '');
      return '<div class="dex-learn-row">' +
        '<div class="dex-learn-name">' + escapeHtml(move.name) + (move.isNonstandard ? ' <span class="dex-nonstd-badge">' + escapeHtml(move.isNonstandard) + '</span>' : '') + '<span class="dex-learn-method">' + escapeHtml(methodText) + '</span></div>' +
        '<div class="dex-types">' + typeBadge((move.types || [])[0]) + '</div>' +
        '<div class="dex-meta">' + escapeHtml(move.category || '—') + '</div>' +
        '<div class="dex-meta">BP ' + escapeHtml(dash(move.bp)) + '</div>' +
        '<div class="dex-meta">ACC ' + escapeHtml(acc) + '</div>' +
        '<div class="dex-meta">PP ' + escapeHtml(dash(move.pp)) + '</div>' +
      '</div>';
    }).join('');
    return '<section class="dex-detail-section" id="pokemonLearnsetSection"><h3>Golpes aprendidos' + (data.gen ? ' · Gen ' + data.gen : '') + '</h3>' +
      (data.available
        ? '<div class="dex-learn-toolbar"><input type="search" id="learnsetSearch" placeholder="Buscar golpe" value="' + escapeHtml(filters.query || '') + '" autocomplete="off" /><div class="dex-learn-chips">' + chips + '</div></div>' +
          '<div class="dex-learn-head"><span>Nome</span><span>Tipo</span><span>Cat.</span><span>BP</span><span>ACC</span><span>PP</span></div>' +
          (rows || '<div class="dex-empty">Nenhum golpe neste filtro.</div>')
        : '<div class="dex-empty">Learnset indisponível para esta forma.</div>') +
      '</section>';
  }

  function bindLearnsetControls(entry) {
    var search = $('learnsetSearch');
    if (search) {
      search.addEventListener('input', function () {
        appState.learnsetFilters.query = this.value;
        renderPokemonDetail(entry);
        var next = $('learnsetSearch');
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-learn-method]'), function (btn) {
      btn.addEventListener('click', function () {
        appState.learnsetFilters.method = btn.getAttribute('data-learn-method') || '';
        renderPokemonDetail(entry);
      });
    });
  }

  function toSafeId(value) {
    return global.DexData && global.DexData.toId ? global.DexData.toId(value) : String(value || '').toLowerCase();
  }

  function mountMoves(panel) {
    panel.innerHTML =
      '<div class="dex-toolbar">' +
        '<input type="search" id="movesSearch" placeholder="Buscar por nome ou descrição" autocomplete="off" />' +
        '<button type="button" class="dex-btn" id="movesFilterBtn">Filtros</button>' +
        '<span class="dex-count" id="movesCount"></span>' +
      '</div>' +
      '<div class="dex-chips" id="movesChips"></div>' +
      '<div class="dex-list" id="movesList"></div>' +
      '<button type="button" class="dex-load-more" id="movesLoadMore">Carregar mais</button>';
    $('movesSearch').value = appState.moveFilters.query || '';
    $('movesSearch').addEventListener('input', function () {
      appState.moveFilters.query = this.value;
      appState.visibleCount.moves = CHUNK_SIZE;
      renderMoveList();
    });
    $('movesFilterBtn').addEventListener('click', function () {
      writeMoveModal(appState.moveFilters);
      $('moveFilterModal').hidden = false;
    });
    $('movesLoadMore').addEventListener('click', function () {
      appState.visibleCount.moves += CHUNK_SIZE;
      renderMoveList();
    });
    renderMoveList();
  }

  function mountAbilities(panel) {
    panel.innerHTML =
      '<div class="dex-toolbar">' +
        '<input type="search" id="abilitiesSearch" placeholder="Buscar por nome ou palavras da descrição" autocomplete="off" />' +
        '<span class="dex-count" id="abilitiesCount"></span>' +
      '</div>' +
      '<div class="dex-list" id="abilitiesList"></div>' +
      '<button type="button" class="dex-load-more" id="abilitiesLoadMore">Carregar mais</button>';
    $('abilitiesSearch').value = appState.abilityFilters.query || '';
    $('abilitiesSearch').addEventListener('input', function () {
      appState.abilityFilters.query = this.value;
      appState.visibleCount.abilities = CHUNK_SIZE;
      renderAbilityList();
    });
    $('abilitiesLoadMore').addEventListener('click', function () {
      appState.visibleCount.abilities += CHUNK_SIZE;
      renderAbilityList();
    });
    renderAbilityList();
  }

  function fillUsageSelects() {
    var formatSelect = $('itemsFormat');
    var formats = (global.DexData && global.DexData.USAGE_FORMATS) || [{ id: 'gen9ou', label: 'gen9ou' }];
    if (formatSelect) {
      formatSelect.innerHTML = formats.map(function (entry) {
        return '<option value="' + escapeHtml(entry.id) + '">' + escapeHtml(entry.label || entry.id) + '</option>';
      }).join('');
      formatSelect.value = appState.itemFilters.format || 'gen9ou';
    }
  }

  function refreshItemUsage() {
    if (!global.DexData || typeof global.DexData.loadItemUsage !== 'function') return Promise.resolve(null);
    var notice = $('itemsUsageNotice');
    if (notice) notice.textContent = 'Carregando % usage do Showdown...';
    return global.DexData.loadItemUsage({
      format: appState.itemFilters.format || 'gen9ou',
      rating: appState.itemFilters.rating || '1695'
    }).then(function () {
      if (appState.mounted.items) renderItemList();
      return global.DexData.getItemUsageReport ? global.DexData.getItemUsageReport() : null;
    }).catch(function () {
      if (appState.mounted.items) renderItemList();
      return null;
    });
  }

  function mountItems(panel) {
    panel.innerHTML =
      '<div class="dex-toolbar">' +
        '<input type="search" id="itemsSearch" placeholder="Buscar por nome ou palavras da descrição" autocomplete="off" />' +
        '<select id="itemsFormat" aria-label="Formato de usage"></select>' +
        '<span class="dex-count" id="itemsCount"></span>' +
      '</div>' +
      '<div class="dex-usage-notice" id="itemsUsageNotice" role="status"></div>' +
      '<div class="dex-list" id="itemsList"></div>' +
      '<button type="button" class="dex-load-more" id="itemsLoadMore">Carregar mais</button>';
    fillUsageSelects();
    appState.itemFilters.sort = 'usage-desc';
    $('itemsSearch').value = appState.itemFilters.query || '';
    $('itemsSearch').addEventListener('input', function () {
      appState.itemFilters.query = this.value;
      appState.visibleCount.items = CHUNK_SIZE;
      renderItemList();
    });
    $('itemsFormat').addEventListener('change', function () {
      appState.itemFilters.format = this.value;
      appState.visibleCount.items = CHUNK_SIZE;
      refreshItemUsage();
    });
    $('itemsLoadMore').addEventListener('click', function () {
      appState.visibleCount.items += CHUNK_SIZE;
      renderItemList();
    });
    renderItemList();
    refreshItemUsage();
  }

  var BUILDER_SLOTS_KEY = 'twf-dex-builder-slots';
  var BUILDER_POOL_KEY = 'twf-dex-builder-pool';
  var BUILDER_ACTIVE_KEY = 'twf-dex-builder-active';
  var BUILDER_STATS = [
    { key: 'hp', label: 'HP' },
    { key: 'atk', label: 'Atk' },
    { key: 'def', label: 'Def' },
    { key: 'spa', label: 'SpA' },
    { key: 'spd', label: 'SpD' },
    { key: 'spe', label: 'Spe' }
  ];
  var BUILDER_TYPE_SHORT = {
    Normal: 'No', Fire: 'Fi', Water: 'Wa', Electric: 'El', Grass: 'Gr', Ice: 'Ic',
    Fighting: 'Fg', Poison: 'Po', Ground: 'Gd', Flying: 'Fl', Psychic: 'Ps', Bug: 'Bu',
    Rock: 'Ro', Ghost: 'Gh', Dragon: 'Dr', Dark: 'Da', Steel: 'St', Fairy: 'Fa'
  };

  function emptyBuilderSlot() {
    return {
      species: '',
      type1: '',
      type2: '',
      type1From: '',
      type2From: '',
      ability: '',
      abilityFrom: '',
      item: '',
      stats: { hp: '', atk: '', def: '', spa: '', spd: '', spe: '' },
      statFrom: { hp: '', atk: '', def: '', spa: '', spd: '', spe: '' },
      moves: ['', '', '', ''],
      moveFrom: ['', '', '', ''],
      pool: []
    };
  }

  function readBuilderStore(key, fallback) {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(key) : '';
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeBuilderStore(key, value) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {}
  }

  function ensureBuilderState() {
    if (appState.builder) return appState.builder;
    var slots = readBuilderStore(BUILDER_SLOTS_KEY, null);
    var pool = readBuilderStore(BUILDER_POOL_KEY, []);
    var active = Number(readBuilderStore(BUILDER_ACTIVE_KEY, 0));
    if (!Array.isArray(slots) || slots.length !== 10) {
      slots = [];
      for (var i = 0; i < 10; i += 1) slots.push(emptyBuilderSlot());
    }
    slots = slots.map(function (slot) {
      var next = emptyBuilderSlot();
      if (!slot || typeof slot !== 'object') return next;
      next.species = slot.species || '';
      next.type1 = slot.type1 || '';
      next.type2 = slot.type2 || '';
      next.type1From = slot.type1From || slot.species || '';
      next.type2From = slot.type2From || (slot.type2 ? (slot.species || '') : '');
      next.ability = slot.ability || '';
      next.abilityFrom = slot.abilityFrom || slot.species || '';
      next.item = slot.item || '';
      BUILDER_STATS.forEach(function (stat) {
        next.stats[stat.key] = slot.stats && slot.stats[stat.key] != null ? slot.stats[stat.key] : '';
        next.statFrom[stat.key] = (slot.statFrom && slot.statFrom[stat.key]) || (next.stats[stat.key] !== '' ? (slot.species || '') : '');
      });
      next.moves = [0, 1, 2, 3].map(function (idx) { return (slot.moves && slot.moves[idx]) || ''; });
      next.moveFrom = [0, 1, 2, 3].map(function (idx) { return (slot.moveFrom && slot.moveFrom[idx]) || ''; });
      next.pool = Array.isArray(slot.pool) ? slot.pool.slice() : [];
      return next;
    });
    if (!Array.isArray(pool)) pool = [];
    if (!Number.isFinite(active) || active < 0 || active > 9) active = 0;
    if (pool.length && !slots[active].pool.length) slots[active].pool = pool.slice();
    appState.builder = { slots: slots, pool: slots[active].pool, active: active, panel: { kind: 'pool', field: '' } };
    return appState.builder;
  }

  function persistBuilderState() {
    var builder = ensureBuilderState();
    builder.pool = (builder.slots[builder.active] && builder.slots[builder.active].pool) || [];
    writeBuilderStore(BUILDER_SLOTS_KEY, builder.slots);
    writeBuilderStore(BUILDER_POOL_KEY, builder.pool);
    writeBuilderStore(BUILDER_ACTIVE_KEY, builder.active);
  }

  function currentBuilderSlot() {
    var builder = ensureBuilderState();
    return builder.slots[builder.active] || emptyBuilderSlot();
  }

  function findBuilderPokemon(name) {
    if (!name || !global.DexData) return null;
    if (global.DexData.getPokemonById) {
      var hit = global.DexData.getPokemonById(name);
      if (hit) return hit;
    }
    var id = global.DexData.toId ? global.DexData.toId(name) : String(name).toLowerCase();
    return (global.DexData.getPokemon() || []).find(function (entry) {
      return entry && (entry.id === id || (global.DexData.toId && global.DexData.toId(entry.name) === id));
    }) || null;
  }

  function fillBuilderDatalist(id, values) {
    var list = $(id);
    if (!list) return;
    list.innerHTML = (values || []).map(function (value) {
      return '<option value="' + escapeHtml(value) + '"></option>';
    }).join('');
  }

  function applySpeciesToSlot(slot, pokemon) {
    if (!slot || !pokemon) return;
    slot.species = pokemon.name || '';
    slot.type1 = (pokemon.types && pokemon.types[0]) || '';
    slot.type2 = (pokemon.types && pokemon.types[1]) || '';
    slot.type1From = slot.type1 ? slot.species : '';
    slot.type2From = slot.type2 ? slot.species : '';
    slot.ability = (pokemon.abilities && pokemon.abilities[0] && pokemon.abilities[0].name) || '';
    slot.abilityFrom = slot.ability ? slot.species : '';
    BUILDER_STATS.forEach(function (stat) {
      slot.stats[stat.key] = pokemon.stats && pokemon.stats[stat.key] != null ? pokemon.stats[stat.key] : '';
      slot.statFrom[stat.key] = slot.stats[stat.key] !== '' ? slot.species : '';
    });
  }

  function builderFilledLabel(value, from) {
    if (value == null || value === '') return '—';
    return from ? (String(value) + ' (' + from + ')') : String(value);
  }

  function currentBuilderPool() {
    var slot = currentBuilderSlot();
    if (!Array.isArray(slot.pool)) slot.pool = [];
    return slot.pool;
  }

  function builderPoolPokemon() {
    return currentBuilderPool().map(findBuilderPokemon).filter(Boolean);
  }

  function ensureMainPokemonInPool() {
    var pokemon = findBuilderPokemon(currentBuilderSlot().species);
    if (pokemon && currentBuilderPool().indexOf(pokemon.id) === -1) currentBuilderPool().push(pokemon.id);
  }

  function findBuilderAbility(name) {
    var id = global.DexData && global.DexData.toId ? global.DexData.toId(name) : String(name || '').toLowerCase();
    return ((global.DexData && global.DexData.getAbilities()) || []).find(function (entry) {
      return entry && (entry.id === id || (global.DexData.toId && global.DexData.toId(entry.name) === id) || entry.name === name);
    }) || null;
  }

    function findBuilderItem(name) {
    if (!name || !global.DexData) return null;
    if (typeof global.DexData.getItemById === 'function') {
      var hit = global.DexData.getItemById(name);
      if (hit) return hit;
    }
    var id = global.DexData.toId ? global.DexData.toId(name) : String(name || '').toLowerCase();
    return ((global.DexData.getItems && global.DexData.getItems()) || []).find(function (entry) {
      return entry && (entry.id === id || (global.DexData.toId && global.DexData.toId(entry.name) === id) || entry.name === name);
    }) || null;
  }

  function builderItemsPool(query) {
    var q = String(query || '').trim().toLowerCase();
    var items = (global.DexData && typeof global.DexData.getItems === 'function') ? global.DexData.getItems().slice() : [];
    var ranked = (global.DexFilters && typeof global.DexFilters.sortItems === 'function')
      ? global.DexFilters.sortItems(items, 'usage-desc')
      : items.sort(function (a, b) { return (Number(b.usage) || 0) - (Number(a.usage) || 0); });
    if (!q) return ranked;
    return ranked.filter(function (entry) {
      var name = String((entry && entry.name) || '').toLowerCase();
      var desc = String((entry && entry.desc) || '').toLowerCase();
      return name.indexOf(q) !== -1 || desc.indexOf(q) !== -1;
    });
  }

  function builderDefenseHtml(type1, type2) {
    var types = [type1, type2].filter(Boolean);
    if (!types.length) return '<div class="dex-builder-empty">Defina Type 1 para calcular forças e fraquezas.</div>';
    var defenses = global.DexData.getTypeDefenses ? global.DexData.getTypeDefenses(types) : [];
    var buckets = { weak: [], neutral: [], resist: [], immune: [] };
    defenses.forEach(function (cell) {
      var mult = cell.multiplier;
      var bucket = mult >= 2 ? 'weak' : (mult === 1 ? 'neutral' : (mult > 0 ? 'resist' : 'immune'));
      buckets[bucket].push(cell);
    });
    function badges(list) {
      if (!list.length) return '<span class="dex-builder-empty">—</span>';
      return list.map(function (cell) {
        var extra = cell.multiplier !== 1 ? '<small>' + escapeHtml(String(cell.multiplier)) + 'x</small>' : '';
        return '<span class="type-badge type-' + escapeHtml(cell.type) + '">' + escapeHtml(cell.type) + extra + '</span>';
      }).join('');
    }
    return (
      '<div class="dex-builder-matchup"><span>4x/2x</span><div>' + badges(buckets.weak) + '</div></div>' +
      '<div class="dex-builder-matchup"><span>1x</span><div>' + badges(buckets.neutral) + '</div></div>' +
      '<div class="dex-builder-matchup"><span>0.5x/0.25x</span><div>' + badges(buckets.resist) + '</div></div>' +
      '<div class="dex-builder-matchup"><span>0x</span><div>' + badges(buckets.immune) + '</div></div>'
    );
  }

    var BUILDER_REGIONAL_FORMS = ['alola', 'galar', 'hisui', 'paldea'];
  var lineageMembersCache = null;

  function builderRegionalSuffix(mon) {
    if (!mon) return '';
    var forme = String(mon.forme || '').toLowerCase();
    var byForme = BUILDER_REGIONAL_FORMS.find(function (region) {
      return forme === region || forme.indexOf(region + '-') === 0;
    });
    if (byForme) return byForme;
    var name = String(mon.name || '').toLowerCase();
    return BUILDER_REGIONAL_FORMS.find(function (region) {
      return name.endsWith('-' + region) || name.indexOf('-' + region + '-') !== -1;
    }) || '';
  }

  function builderEvolutionRootKey(pokemon) {
    if (!pokemon || !global.DexData || typeof global.DexData.getPokemon !== 'function') return '';
    var all = global.DexData.getPokemon() || [];
    var byId = {};
    all.forEach(function (entry) {
      if (!entry) return;
      if (entry.id) byId[toSafeId(entry.id)] = entry;
      if (entry.name) byId[toSafeId(entry.name)] = entry;
    });
    var chain = [];
    var seen = {};
    var current = pokemon;
    while (current && current.name && !seen[current.name]) {
      seen[current.name] = true;
      chain.push(current);
      if (current.prevo) {
        var prev = byId[toSafeId(current.prevo)];
        if (!prev) break;
        current = prev;
        continue;
      }
      var hasRegional = chain.some(function (m) { return Boolean(builderRegionalSuffix(m)); });
      if (!hasRegional && current.baseSpecies && toSafeId(current.baseSpecies) !== toSafeId(current.name)) {
        var base = byId[toSafeId(current.baseSpecies)];
        if (!base) break;
        current = base;
        continue;
      }
      break;
    }
    var region = chain.map(builderRegionalSuffix).filter(Boolean)[0] || '';
    var root = chain[chain.length - 1] || pokemon;
    var baseName = root.baseSpecies || root.name || '';
    return toSafeId(baseName) + region;
  }

  function getLineageMembers(pokemon) {
    if (!pokemon || !global.DexData || typeof global.DexData.getPokemon !== 'function') return [pokemon].filter(Boolean);
    if (!lineageMembersCache) {
      lineageMembersCache = {};
      (global.DexData.getPokemon() || []).forEach(function (entry) {
        if (!entry || !entry.name) return;
        var key = builderEvolutionRootKey(entry);
        if (!key) return;
        if (!lineageMembersCache[key]) lineageMembersCache[key] = [];
        lineageMembersCache[key].push(entry);
      });
    }
    var key = builderEvolutionRootKey(pokemon);
    return (key && lineageMembersCache[key]) || [pokemon];
  }

    function builderPoolMoves() {
    var map = {};
    var seenMembers = {};

    builderPoolPokemon().forEach(function (pokemon) {
      var members = getLineageMembers(pokemon);
      members.forEach(function (member) {
        if (!member) return;
        var memberKey = member.id || toSafeId(member.name);
        if (!memberKey || seenMembers[memberKey]) return;
        seenMembers[memberKey] = true;

        var data = global.DexData.getLearnset ? global.DexData.getLearnset(member, { allGens: true }) : { moves: [] };
        (data.moves || []).forEach(function (row) {
          var move = (global.DexData.getMoveById && global.DexData.getMoveById(row.id || row.name)) || row;
          if (!move || !move.name) return;
          var id = move.id || move.name;
          if (!map[id]) map[id] = { move: move, from: [] };
          if (map[id].from.indexOf(member.name) === -1) map[id].from.push(member.name);
        });
      });
    });

    return Object.keys(map).map(function (id) { return map[id]; }).sort(function (a, b) {
      return String(a.move.name || '').localeCompare(String(b.move.name || ''));
    });
    }

  function builderMoveEntry(name) {
    if (!name || !global.DexData || !global.DexData.getMoveById) return null;
    return global.DexData.getMoveById(name);
  }

  function builderOffenseHtml(slot) {
    var damaging = (slot.moves || []).map(builderMoveEntry).filter(function (move) {
      return move && move.category && move.category !== 'Status' && ((move.types && move.types[0]) || move.type);
    });
    if (!damaging.length) return '<div class="dex-builder-empty">Nenhum golpe ofensivo válido neste slot.</div>';
    var buckets = { weak: [], neutral: [], resist: [], immune: [] };
    (global.DexData.TYPES || []).forEach(function (defendType) {
      var best = null;
      damaging.forEach(function (move) {
        var atk = (move.types && move.types[0]) || move.type;
        var defenses = global.DexData.getTypeDefenses ? global.DexData.getTypeDefenses([defendType]) : [];
        var cell = defenses.filter(function (entry) { return entry.type === atk; })[0];
        var mult = cell ? cell.multiplier : 1;
        if (best === null || mult > best) best = mult;
      });
      var bucket = best >= 2 ? 'weak' : (best === 1 ? 'neutral' : (best > 0 ? 'resist' : 'immune'));
      buckets[bucket].push({ type: defendType, multiplier: best });
    });
    function badges(list) {
      if (!list.length) return '<span class="dex-builder-empty">—</span>';
      return list.map(function (cell) {
        var extra = cell.multiplier !== 1 ? '<small>' + escapeHtml(String(cell.multiplier)) + 'x</small>' : '';
        return '<span class="type-badge type-' + escapeHtml(cell.type) + '">' + escapeHtml(cell.type) + extra + '</span>';
      }).join('');
    }
    return (
      '<div class="dex-builder-matchup"><span>4x/2x</span><div>' + badges(buckets.weak) + '</div></div>' +
      '<div class="dex-builder-matchup"><span>1x</span><div>' + badges(buckets.neutral) + '</div></div>' +
      '<div class="dex-builder-matchup"><span>0.5x/0.25x</span><div>' + badges(buckets.resist) + '</div></div>' +
      '<div class="dex-builder-matchup"><span>0x</span><div>' + badges(buckets.immune) + '</div></div>'
    );
  }

  function builderMoveDetailHtml(slot, index) {
    var name = slot.moves[index];
    if (!name) return '<article class="dex-builder-move-card is-empty"><strong>Golpe ' + (index + 1) + '</strong><span>Nenhum golpe neste slot.</span></article>';
    var move = builderMoveEntry(name);
    if (!move) return '<article class="dex-builder-move-card"><strong>' + escapeHtml(name) + '</strong><span>Golpe fora do dataset atual.</span></article>';
    var cat = move.category || 'Status';
    return '<article class="dex-builder-move-card">' +
      '<div class="dex-builder-move-card-head"><strong>' + escapeHtml(move.name || name) + '</strong>' + typeBadge((move.types || [])[0] || move.type) + '</div>' +
      '<div class="dex-meta">' + escapeHtml(cat) + ' · BP ' + escapeHtml(move.bp == null || (move.bp === 0 && cat === 'Status') ? '—' : dash(move.bp)) + '</div>' +
      '<div class="dex-desc">' + escapeHtml(move.desc || 'Sem descrição.') + '</div>' +
    '</article>';
  }

  function builderModalMovePickHtml(slot, index, active) {
    var move = builderMoveEntry(slot.moves[index]);
    var moveType = move ? ((move.types && move.types[0]) || move.type || '') : '';
    return '<button type="button" class="dex-builder-pick dex-builder-move-pick' + (moveType ? ' type-outline-' + moveType : '') + (active ? ' is-active' : '') + '" data-builder-move-slot="' + index + '"><span class="dex-builder-ellipsis">' + escapeHtml(slot.moves[index] || '—') + '</span></button>';
  }

  function renderBuilderMovesModal() {
    var body = $('builderMovesModalBody');
    if (!body) return;
    ensureMainPokemonInPool();
    var builder = ensureBuilderState();
    var slot = currentBuilderSlot();
    var activeMoveSlot = Number(builder.panel && builder.panel.field);
    if (!Number.isFinite(activeMoveSlot) || activeMoveSlot < 0 || activeMoveSlot > 3) activeMoveSlot = 0;
    var filters = appState.builderMoveFilters || global.DexFilters.defaultMoveFilters();
    var poolMoves = builderPoolMoves();
    var filteredMoves = global.DexFilters.filterMoves(poolMoves.map(function (entry) { return entry.move; }), filters);
    var allowed = {};
    filteredMoves.forEach(function (move) { allowed[move.id || move.name] = true; });
    var visibleMoves = poolMoves.filter(function (entry) { return allowed[entry.move.id || entry.move.name]; });
    var searchValue = filters.query || '';
    body.innerHTML =
      '<div class="dex-builder-moves-shell">' +
        '<div class="dex-builder-moves-stage">' +
          '<div class="dex-builder-moves-left">' +
            '<div class="dex-builder-moves-top">' +
              '<input type="search" id="builderMoveSearch" placeholder="Pesquisar golpe" value="' + escapeHtml(searchValue) + '" autocomplete="off" />' +
              '<button type="button" class="dex-btn dex-builder-filter-btn" data-builder-move-filters aria-label="Filtros" title="Filtros">' +
                '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-6.2 7.4V19l-3.6 2v-8.6L4 5z" fill="currentColor"/></svg>' +
              '</button>' +
            '</div>' +
            '<div class="dex-builder-moves dex-builder-modal-slots">' +
              [0, 1, 2, 3].map(function (idx) { return builderModalMovePickHtml(slot, idx, idx === activeMoveSlot); }).join('') +
            '</div>' +
            '<section class="dex-builder-moves-block" id="builderMoveAdvantages">' +
              '<h3>VANTAGENS</h3>' +
              builderOffenseHtml(slot) +
            '</section>' +
          '</div>' +
          '<section class="dex-builder-moves-block dex-builder-moves-scroll" id="builderMovesList">' +
            '<h3>MOVES</h3>' +
            (visibleMoves.length ? visibleMoves.map(function (entry) {
              var move = entry.move;
              var cat = move.category || 'Status';
              var acc = move.accAlways ? '—' : dash(move.acc);
              return '<button type="button" class="dex-builder-move-row" data-builder-move="' + escapeHtml(move.name) + '" data-builder-move-from="' + escapeHtml(entry.from.join(', ')) + '">' +
                '<span class="dex-name">' + escapeHtml(move.name) + (move.isNonstandard ? ' <span class="dex-nonstd-badge">' + escapeHtml(move.isNonstandard) + '</span>' : '') + '</span>' +
                typeBadge((move.types || [])[0] || move.type) +
                '<span class="dex-cat-icon" title="' + escapeHtml(cat) + '">' + (CATEGORY_SVG[cat] || CATEGORY_SVG.Status) + '</span>' +
                '<span class="dex-meta">BP ' + escapeHtml(move.bp == null || (move.bp === 0 && cat === 'Status') ? '—' : dash(move.bp)) + '</span>' +
                '<span class="dex-meta">ACC ' + escapeHtml(acc) + '</span>' +
                '<span class="dex-pp-cell"><span class="dex-meta">PP ' + escapeHtml(dash(move.pp)) + '</span><span class="dex-flag-tags">' + moveFlagTags(move) + '</span></span>' +
              '</button>';
            }).join('') : '<div class="dex-builder-empty">Nenhum golpe da pool com os filtros atuais.</div>') +
          '</section>' +
        '</div>' +
        '<section class="dex-builder-move-details">' +
          '<h3>Golpes detalhados</h3>' +
          '<div class="dex-builder-move-grid">' + [0, 1, 2, 3].map(function (idx) { return builderMoveDetailHtml(slot, idx); }).join('') + '</div>' +
        '</section>' +
      '</div>';
    if ($('builderMoveSearch')) {
      $('builderMoveSearch').addEventListener('input', function () {
        if (!appState.builderMoveFilters) appState.builderMoveFilters = global.DexFilters.defaultMoveFilters();
        appState.builderMoveFilters.query = this.value;
        renderBuilderMovesModal();
        var again = $('builderMoveSearch');
        if (again) {
          again.focus();
          again.setSelectionRange(again.value.length, again.value.length);
        }
      });
    }
  }

  function renderBuilderRightPanel() {
    var right = $('builderRightCol');
    if (!right) return;
    var builder = ensureBuilderState();
    var slot = currentBuilderSlot();
    var panel = builder.panel || { kind: 'pool', field: '' };
    var poolMons = builderPoolPokemon();
    if (panel.kind === 'moves') {
      renderBuilderMovesModal();
      if ($('builderMovesModal')) $('builderMovesModal').hidden = false;
    }
    if (panel.kind === 'types') {
      var field = panel.field === 'type2' ? 'type2' : 'type1';
      right.innerHTML =
        '<div class="dex-builder-moves-top">' +
          '<button type="button" class="dex-type-pick' + (field === 'type1' ? ' is-active' : '') + '" data-builder-type-slot="type1">Slot 1</button>' +
          '<button type="button" class="dex-type-pick' + (field === 'type2' ? ' is-active' : '') + '" data-builder-type-slot="type2">Slot 2</button>' +
          (field === 'type2' ? '<button type="button" class="dex-type-pick" data-builder-type="">(Nenhum)</button>' : '') +
        '</div>' +
        '<div class="dex-builder-type-pool">' +
          (poolMons.length ? poolMons.map(function (pokemon) {
            var types = pokemon.types || [];
            return '<div class="dex-builder-type-row">' +
              '<img src="' + escapeHtml(pokemon.sprite || fallbackSrc('pokemon')) + '" alt="" />' +
              types.filter(Boolean).map(function (type) {
                return '<button type="button" class="type-badge type-' + escapeHtml(type) + '" data-builder-type="' + escapeHtml(type) + '" data-builder-type-from="' + escapeHtml(pokemon.name) + '">' + escapeHtml(type) + '</button>';
              }).join('') +
            '</div>';
          }).join('') : '<div class="dex-builder-empty">Pool vazia.</div>') +
        '</div>' +
        '<section class="dex-builder-defenses"><h3>Tipos Defensivos</h3>' + builderDefenseHtml(slot.type1, slot.type2) + '</section>';
      return;
    }
    if (panel.kind === 'ability') {
      var rows = [];
      poolMons.forEach(function (pokemon) {
        (pokemon.abilities || []).forEach(function (ability) {
          if (!ability || !ability.name) return;
          var meta = findBuilderAbility(ability.name);
          rows.push(
            '<button type="button" class="dex-builder-ability-row" data-builder-ability="' + escapeHtml(ability.name) + '" data-builder-ability-from="' + escapeHtml(pokemon.name) + '">' +
              '<img src="' + escapeHtml(pokemon.sprite || fallbackSrc('pokemon')) + '" alt="" />' +
              '<span><span class="dex-builder-ability-head"><strong>' + escapeHtml(ability.name) + '</strong><em>(' + escapeHtml(pokemon.name) + ')</em></span><small>' + escapeHtml((meta && meta.desc) || 'Sem descrição.') + '</small></span>' +
            '</button>'
          );
        });
      });
      right.innerHTML =
        '<h2>Ability</h2>' +
        '<div class="dex-builder-ability-list">' + (rows.length ? rows.join('') : '<div class="dex-builder-empty">Pool vazia.</div>') + '</div>';
      return;
    }
    if (panel.kind === 'stats') {
      var statKey = panel.field || 'hp';
      var statMeta = BUILDER_STATS.filter(function (stat) { return stat.key === statKey; })[0] || BUILDER_STATS[0];
      var ranked = poolMons.slice().sort(function (a, b) {
        var av = a.stats && a.stats[statKey] != null ? Number(a.stats[statKey]) : -1;
        var bv = b.stats && b.stats[statKey] != null ? Number(b.stats[statKey]) : -1;
        return bv - av;
      });
      right.innerHTML =
        '<h2>' + escapeHtml(statMeta.label) + '</h2>' +
        '<div class="dex-builder-stat-list">' +
          (ranked.length ? ranked.map(function (pokemon) {
            var value = pokemon.stats && pokemon.stats[statKey] != null ? pokemon.stats[statKey] : '—';
            return '<button type="button" class="dex-builder-stat-row" data-builder-stat-value="' + escapeHtml(value) + '" data-builder-stat-from="' + escapeHtml(pokemon.name) + '">' +
              '<img src="' + escapeHtml(pokemon.sprite || fallbackSrc('pokemon')) + '" alt="" />' +
              '<span><span class="dex-builder-stat-main"><strong>' + escapeHtml(value) + '</strong><small>' + escapeHtml(statMeta.label) + '</small></span><em class="dex-builder-ellipsis">' + escapeHtml(pokemon.name) + '</em></span>' +
            '</button>';
          }).join('') : '<div class="dex-builder-empty">Pool vazia.</div>') +
        '</div>';
      return;
    }

        if (panel.kind === 'items') {
      var query = (builder.panel && builder.panel.query) || '';
      var items = builderItemsPool(query).slice(0, 80);
      var itemRows = items.map(function (item) {
        var iconSrc = (item.iconCandidates && item.iconCandidates[0]) || item.icon || fallbackSrc('item');
        var candidatesAttr = ((item.iconCandidates && item.iconCandidates.length) ? item.iconCandidates : [item.icon || '']).join('|');
        return (
          '<button type="button" class="dex-builder-ability-row dex-builder-item-row" data-builder-item="' + escapeHtml(item.name) + '">' +
            '<img class="dex-item-icon" src="' + escapeHtml(iconSrc) + '" alt="" data-fallback="item" data-spritenum="' + escapeHtml(item.spritenum == null ? '' : String(item.spritenum)) + '" data-candidates="' + escapeHtml(candidatesAttr) + '" />' +
            '<span>' +
              '<span class="dex-builder-ability-head"><strong>' + escapeHtml(item.name) + '</strong><em>' + escapeHtml(formatUsage(item.usage)) + '</em></span>' +
              '<small>' + escapeHtml(item.desc || 'Sem descrição.') + '</small>' +
            '</span>' +
          '</button>'
        );
      });
      right.innerHTML =
        '<h2>Item</h2>' +
        '<div class="dex-builder-pool-add">' +
          '<button type="button" class="dex-btn" data-builder-item="">Sem item</button>' +
          '<input type="search" id="builderItemSearch" placeholder="Pesquisar item ou efeito" value="' + escapeHtml(query) + '" autocomplete="off" />' +
        '</div>' +
        '<div class="dex-builder-ability-list" id="builderItemList">' +
          (itemRows.length ? itemRows.join('') : '<div class="dex-empty">Nenhum item encontrado.</div>') +
        '</div>';
      Array.prototype.forEach.call(right.querySelectorAll('img[data-fallback="item"]'), function (img) {
        bindImageFallback(img, 'item');
      });
      if ($('builderItemSearch')) {
        $('builderItemSearch').addEventListener('input', function () {
          var val = this.value;
          ensureBuilderState().panel = { kind: 'items', field: 'item', query: val };
          renderBuilderRightPanel();
          var next = $('builderItemSearch');
          if (next) {
            next.focus();
            next.setSelectionRange(next.value.length, next.value.length);
          }
        });
      }
      return;
    }

    right.innerHTML =
      '<h2>Pool</h2>' +
      '<div class="dex-builder-pool-add">' +
        '<input type="search" id="builderPoolSearch" list="builderSpeciesList" placeholder="Adicionar Pokémon" autocomplete="off" />' +
        '<button type="button" class="dex-btn dex-btn-primary" id="builderPoolAddBtn">Adicionar</button>' +
      '</div>' +
      '<div class="dex-builder-pool-preview" id="builderPoolPreview"></div>';
    renderBuilderPoolViews();
  }

  function builderToHex(value) {
    var n = Math.max(1, Math.min(255, Number(value) || 1));
    return n.toString(16).padStart(2, '0');
  }

  function builderSlotFusionLabel(slot) {
    if (!slot || !slot.species) return '';
    var main = findBuilderPokemon(slot.species);
    var mainName = (main && main.name) || slot.species;
    var mainId = main && main.id ? main.id : (global.DexData && global.DexData.toId ? global.DexData.toId(slot.species) : String(slot.species || '').toLowerCase());
    var partnerId = (slot.pool || []).filter(function (id) { return id && id !== mainId; })[0];
    var partner = partnerId ? findBuilderPokemon(partnerId) : null;
    return partner && partner.name ? (mainName + '+' + partner.name) : mainName;
  }

  function builderSlotText(slot) {
    if (!slot || !slot.species) return '';
    var tCode = (BUILDER_TYPE_SHORT[slot.type1] || 'No') + (slot.type2 ? (BUILDER_TYPE_SHORT[slot.type2] || 'xx') : 'xx');
    var hexStats = BUILDER_STATS.map(function (stat) { return builderToHex(slot.stats[stat.key]); }).join('');
    var lines = ['z' + tCode + hexStats + ' (' + slot.species + ')'];
    lines.push('Level: 50');
    var itemName = (slot && (slot.item || slot.itemName)) || '';
    if (itemName) {
      lines.push('Item: ' + itemName);
    }

    var fusion = builderSlotFusionLabel(slot);
    if (fusion) lines.push('<!--TWF_FUSION:' + fusion + '-->');
    if (slot.ability) lines.push('Ability: ' + slot.ability);
    (slot.moves || []).filter(Boolean).forEach(function (move) { lines.push('- ' + move); });
    return lines.join('\n');
  }

  function showDexToast(message) {
    var toast = $('dexToast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    global.clearTimeout(showDexToast.timer);
    showDexToast.timer = global.setTimeout(function () { toast.hidden = true; }, 1800);
  }

  function copyBuilderText(text) {
    if (!text) return Promise.resolve(false);
    function done(ok) {
      if (ok) showDexToast('Copiado para a área de transferência');
      return ok;
    }
    function fallbackCopy() {
      var area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(area);
      return done(ok);
    }
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text).then(function () { return done(true); }).catch(function () { return fallbackCopy(); });
    }
    return Promise.resolve(fallbackCopy());
  }

  function addBuilderPoolEntry(name) {
    var pokemon = findBuilderPokemon(name);
    if (!pokemon) return false;
    var pool = currentBuilderPool();
    if (pool.indexOf(pokemon.id) === -1) pool.push(pokemon.id);
    persistBuilderState();
    renderBuilderPoolViews();
    renderBuilderRightPanel();
    return true;
  }

  function removeBuilderPoolEntry(id) {
    var slot = currentBuilderSlot();
    slot.pool = currentBuilderPool().filter(function (entryId) { return entryId !== id; });
    persistBuilderState();
    renderBuilderPoolViews();
    renderBuilderRightPanel();
  }

  function builderPoolRowHtml(id, removable) {
    var pokemon = findBuilderPokemon(id) || { id: id, name: id, types: [], sprite: fallbackSrc('pokemon') };
    var types = pokemon.types || [];
    return '<div class="dex-builder-pool-row" data-pool-id="' + escapeHtml(pokemon.id || id) + '">' +
      (removable ? '<button type="button" class="dex-builder-pool-remove" data-pool-remove="' + escapeHtml(pokemon.id || id) + '" aria-label="Remover">X</button>' : '<span></span>') +
      '<img src="' + escapeHtml(pokemon.sprite || fallbackSrc('pokemon')) + '" alt="" />' +
      '<strong>' + escapeHtml(pokemon.name || id) + '</strong>' +
      typeBadge(types[0]) +
      typeBadge(types[1]) +
    '</div>';
  }

  function renderBuilderPoolViews() {
    var pool = currentBuilderPool();
    var preview = $('builderPoolPreview');
    var html = pool.length
      ? pool.map(function (id) { return builderPoolRowHtml(id, true); }).join('')
      : '<div class="dex-builder-empty">Pool vazia.</div>';
    if (preview) preview.innerHTML = html;
  }

  function builderSlotFaceHtml(pokemon, fallbackName) {
    var name = (pokemon && pokemon.name) || fallbackName || 'Vazio';
    var src = (pokemon && pokemon.sprite) || fallbackSrc('pokemon');
    return '<span class="dex-builder-slot-face"><img src="' + escapeHtml(src) + '" alt="" onerror="this.onerror=null;this.src=\'' + fallbackSrc('pokemon') + '\'" /><span class="dex-builder-ellipsis">' + escapeHtml(name) + '</span></span>';
  }

  function builderSlotFusionHtml(slot) {
    if (!slot || !slot.species) return '<span class="dex-builder-slot-pair">Vazio</span>';
    var main = findBuilderPokemon(slot.species);
    var mainId = main && main.id ? main.id : (global.DexData && global.DexData.toId ? global.DexData.toId(slot.species) : String(slot.species || '').toLowerCase());
    var partnerId = (slot.pool || []).filter(function (id) { return id && id !== mainId; })[0];
    var partner = partnerId ? findBuilderPokemon(partnerId) : null;
    var html = '<span class="dex-builder-slot-pair">' + builderSlotFaceHtml(main, slot.species);
    if (partner) html += '<span class="dex-builder-slot-plus">+</span>' + builderSlotFaceHtml(partner, partner.name);
    return html + '</span>';
  }

  var TEAMBUILDER_PRIMARY_KEY = 'customFusionTeamV3';
var TEAMBUILDER_FALLBACK_KEY = 'customFusionTeamV4';
var TEAMBUILDER_ACTIVE_KEY = 'customFusionActiveSlot';

function emptyTeambuilderSlot() {
  return {
    species: '', nickname: '', type1: 'Normal', type2: '', level: 50,
    tera: 'Normal', nature: 'Hardy', shiny: false,
    stats: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    ability: '', item: '', moves: ['', '', '', ''], fusion: null
  };
}

function builderSlotToTeambuilderSlot(slot) {
  var base = emptyTeambuilderSlot();
  if (!slot || !slot.species) return base;
  var main = findBuilderPokemon(slot.species);
  var mainId = main && main.id ? main.id : (global.DexData && global.DexData.toId ? global.DexData.toId(slot.species) : '');
  var partnerId = (slot.pool || []).filter(function (id) { return id && id !== mainId; })[0];
  var partner = partnerId ? findBuilderPokemon(partnerId) : null;
  var t1 = slot.type1 || (main && main.types && main.types[0]) || 'Normal';
  var stats = {};
  BUILDER_STATS.forEach(function (stat) {
    var val = slot.stats && slot.stats[stat.key] !== '' ? Number(slot.stats[stat.key]) : 0;
    stats[stat.key] = Number.isFinite(val) ? val : 0;
  });
  return {
    species: (main && main.name) || slot.species, nickname: '', type1: t1, type2: slot.type2 || '',
    level: 50, tera: t1, nature: 'Hardy', shiny: false, stats: stats,
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    ability: slot.ability || '', item: slot.item || '',
    moves: [0, 1, 2, 3].map(function (i) { return (slot.moves && slot.moves[i]) || ''; }),
    fusion: partner ? { species: partner.name, id: partner.id } : null
  };
}

function readTeambuilderSlots() {
  var raw = readBuilderStore(TEAMBUILDER_PRIMARY_KEY, null);
  if (!Array.isArray(raw)) raw = readBuilderStore(TEAMBUILDER_FALLBACK_KEY, null);
  var list = Array.isArray(raw) ? raw.slice(0, 10) : [];
  while (list.length < 10) list.push(emptyTeambuilderSlot());
  return list;
}

function writeTeambuilderSlots(slots) {
  var current = readTeambuilderSlots();
  var normalized = slots.slice(0, 10).map(function (entry, idx) {
    var prev = current[idx] || emptyTeambuilderSlot();
    return Object.assign({}, emptyTeambuilderSlot(), prev, entry || {});
  });
  writeBuilderStore(TEAMBUILDER_PRIMARY_KEY, normalized);
  writeBuilderStore(TEAMBUILDER_FALLBACK_KEY, normalized);
}


function getTeambuilderActiveIndex() {
  var idx = Number(readBuilderStore(TEAMBUILDER_ACTIVE_KEY, 0));
  return Number.isFinite(idx) && idx >= 0 && idx < 10 ? idx : 0;
}

function getBuilderTeambuilderTarget() {
  var builder = ensureBuilderState();
  if (typeof builder.teambuilderTarget !== 'number') {
    builder.teambuilderTarget = getTeambuilderActiveIndex();
  }
  return builder.teambuilderTarget;
}

function renderTeambuilderSidePanel() {
  var modal = $('builderSlotsModal');
  if (!modal) return;
  var body = modal.querySelector('.dex-modal-body');
  if (!body) return;
  var side = $('builderTeambuilderPanel');
  if (!side) {
    side = document.createElement('aside');
    side.id = 'builderTeambuilderPanel';
    side.className = 'dex-tb-side-panel';
    body.insertBefore(side, body.firstChild);
  }
  var targetIdx = getBuilderTeambuilderTarget();
  var team = readTeambuilderSlots();
  side.innerHTML =
    '<div class="dex-tb-side-head"><strong>Teambuilder</strong><span>Destino: Slot ' + (targetIdx + 1) + '</span></div>' +
    '<div class="dex-tb-side-list">' +
    team.map(function (entry, idx) {
      var active = idx === targetIdx ? ' is-target' : '';
      var hasSpecies = Boolean(entry && entry.species);
      var poke = hasSpecies ? findBuilderPokemon(entry.species) : null;
      var spriteSrc = (poke && poke.sprite) || fallbackSrc('pokemon');
      var types = [
        (entry && entry.type1) || (poke && poke.types && poke.types[0]) || '',
        (entry && entry.type2) || (poke && poke.types && poke.types[1]) || ''
      ].filter(Boolean);
      var bstValue = (poke && poke.bst != null) ? poke.bst : null;
      if (bstValue == null && entry && entry.stats) {
        var sum = BUILDER_STATS.reduce(function (acc, st) {
          var n = Number(entry.stats[st.key]);
          return acc + (Number.isFinite(n) ? n : 0);
        }, 0);
        if (sum > 0) bstValue = sum;
      }
      var fusionName = entry && entry.fusion && entry.fusion.species ? ' + ' + entry.fusion.species : '';
      var badgesHtml = types.map(function (t) { return typeBadge(t); }).join('');
      return '<button type="button" class="dex-tb-side-slot' + active + '" data-tb-target-slot="' + idx + '">' +
        '<span class="dex-tb-slot-num">' + (idx + 1) + '</span>' +
        (hasSpecies
          ? '<img class="dex-tb-slot-sprite" src="' + escapeHtml(spriteSrc) + '" alt="" onerror="this.onerror=null;this.src=\'' + fallbackSrc('pokemon') + '\'" />' +
            '<span class="dex-tb-slot-info">' +
              '<span class="dex-tb-slot-name">' + escapeHtml(entry.species + fusionName) + '</span>' +
              (badgesHtml ? '<span class="dex-tb-slot-types">' + badgesHtml + '</span>' : '') +
              (bstValue != null ? '<span class="dex-tb-slot-bst">BST ' + escapeHtml(String(bstValue)) + '</span>' : '') +
            '</span>'
          : '<span class="dex-tb-slot-name">Vazio</span>') +
      '</button>';
    }).join('') +
    '</div>';
}


function sendBuilderSlotToTeambuilder(slotIndex) {
  var builder = ensureBuilderState();
  var src = builder.slots[slotIndex];
  if (!src) return;
  var targetIdx = getBuilderTeambuilderTarget();
  var label = src.species ? (src.species + ' (Slot ' + (slotIndex + 1) + ')') : ('Slot ' + (slotIndex + 1) + ' vazio');
  if (!global.confirm('Enviar ' + label + ' para o Slot ' + (targetIdx + 1) + ' do Teambuilder?')) return;
  var team = readTeambuilderSlots();
  team[targetIdx] = builderSlotToTeambuilderSlot(src);
  writeTeambuilderSlots(team);
  renderTeambuilderSidePanel();
  showDexToast('Slot ' + (slotIndex + 1) + ' enviado ao Teambuilder (Slot ' + (targetIdx + 1) + ')');
}

function sendAllBuilderSlotsToTeambuilder() {
  var builder = ensureBuilderState();
  if (!global.confirm('Enviar todos os 10 slots do Builder para o Teambuilder? Isso substituirá o time atual do Teambuilder.')) return;
  writeTeambuilderSlots(builder.slots.slice(0, 10).map(builderSlotToTeambuilderSlot));
  renderTeambuilderSidePanel();
  showDexToast('Todos os 10 slots enviados ao Teambuilder');
}

  function renderBuilderSlotGrid() {
  var wrap = $('builderSlotGrid');
  if (!wrap) return;
  var builder = ensureBuilderState();
  wrap.innerHTML = builder.slots.map(function (slot, index) {
    var activeClass = index === builder.active ? ' is-active' : '';
    return (
      '<div class="dex-builder-slot-card' + activeClass + '">' +
        '<div class="dex-builder-slot-head">' +
          '<button type="button" class="dex-builder-slot-select" data-builder-slot="' + index + '">Slot ' + (index + 1) + '</button>' +
          '<button type="button" class="dex-builder-slot-send-btn" data-send-teambuilder-slot="' + index + '" title="Enviar para o Teambuilder" aria-label="Enviar Slot ' + (index + 1) + ' para o Teambuilder">↑</button>' +
        '</div>' +
        '<button type="button" class="dex-builder-slot-select" data-builder-slot="' + index + '">' + builderSlotFusionHtml(slot) + '</button>' +
      '</div>'
    );
  }).join('');
  renderTeambuilderSidePanel();
}


  function syncBuilderForm() {
    var slot = currentBuilderSlot();
    var pokemon = findBuilderPokemon(slot.species);
    if ($('builderSpecies')) $('builderSpecies').value = slot.species || '';
    if ($('builderType1')) $('builderType1').innerHTML = slot.type1 ? typeBadge(slot.type1) : '—';
    if ($('builderType2')) $('builderType2').innerHTML = slot.type2 ? typeBadge(slot.type2) : '—';
    if ($('builderAbility')) $('builderAbility').innerHTML = '<span class="dex-builder-ellipsis">' + escapeHtml(builderFilledLabel(slot.ability, slot.abilityFrom)) + '</span>';
        if ($('builderItemSlot')) {
      var itemEntry = slot.item ? findBuilderItem(slot.item) : null;
      var itemIcon = itemEntry && ((itemEntry.iconCandidates && itemEntry.iconCandidates[0]) || itemEntry.icon);
      $('builderItemSlot').innerHTML =
        (itemIcon ? '<img class="dex-item-icon" src="' + escapeHtml(itemIcon) + '" alt="" data-fallback="item" data-spritenum="' + escapeHtml(itemEntry.spritenum == null ? '' : String(itemEntry.spritenum)) + '" />' : '') +
        '<span class="dex-builder-ellipsis">' + escapeHtml(slot.item || 'Sem item') + '</span>';
      var slotImg = $('builderItemSlot').querySelector('img[data-fallback="item"]');
      if (slotImg) bindImageFallback(slotImg, 'item');
    }
    BUILDER_STATS.forEach(function (stat) {
      if ($('builderStat-' + stat.key)) {
        var from = slot.statFrom && slot.statFrom[stat.key];
        $('builderStat-' + stat.key).innerHTML = '<span>' + escapeHtml(stat.label) + '</span><span class="dex-builder-stat-from dex-builder-ellipsis">' + escapeHtml(from ? '(' + from + ')' : '') + '</span><strong>' + escapeHtml(slot.stats[stat.key] === '' ? '—' : slot.stats[stat.key]) + '</strong>';
      }
    });
    [0, 1, 2, 3].forEach(function (idx) {
      var btn = $('builderMove' + (idx + 1));
      if (!btn) return;
      var move = builderMoveEntry(slot.moves[idx]);
      var moveType = move ? ((move.types && move.types[0]) || move.type || '') : '';
      btn.className = 'dex-builder-pick dex-builder-move-pick' + (moveType ? ' type-outline-' + moveType : '');
      btn.innerHTML = '<span class="dex-builder-ellipsis">' + escapeHtml(slot.moves[idx] || '—') + '</span>';
    });
    if ($('builderSprite')) {
      $('builderSprite').src = (pokemon && pokemon.sprite) || fallbackSrc('pokemon');
      $('builderSprite').alt = slot.species || '';
    }
    ensureMainPokemonInPool();
    renderBuilderRightPanel();
  }

  function readBuilderForm() {
    var slot = currentBuilderSlot();
    slot.species = $('builderSpecies') ? $('builderSpecies').value.trim() : slot.species;
    persistBuilderState();
  }

  function mountBuilder(panel) {
    ensureBuilderState();
    panel.innerHTML =
      '<div class="dex-builder-split">' +
        '<section class="dex-builder-col" id="builderLeftCol">' +
          '<div class="dex-builder-toolbar">' +
            '<button type="button" class="dex-builder-icon-btn" id="builderSlotsBtn" title="Trocar slot">⇄</button>' +
            '<button type="button" class="dex-builder-icon-btn" id="builderResetSlotBtn" title="Resetar slot atual">↻</button>' +
            '<button type="button" class="dex-builder-icon-btn" id="builderPoolBtn" title="Pool">...</button>' +
          '</div>' +
          '<div class="dex-builder-identity">' +
            '<img id="builderSprite" alt="" />' +
            '<input type="search" id="builderSpecies" list="builderSpeciesList" placeholder="Nome base" autocomplete="off" />' +
          '</div>' +
          '<div class="dex-builder-fields">' +
            '<div class="dex-builder-types">' +
            '<button type="button" class="dex-builder-pick" id="builderType1" data-builder-panel="types" data-builder-field="type1">—</button>' +
            '<button type="button" class="dex-builder-pick" id="builderType2" data-builder-panel="types" data-builder-field="type2">—</button>' +
            '</div>' +
            '<button type="button" class="dex-builder-pick" id="builderAbility" data-builder-panel="ability" data-builder-field="ability">—</button>' +
            '<button type="button" class="dex-item-slot" id="builderItemSlot" data-item-slot="active">Sem item</button>' +
          '</div>' +
          '<div class="dex-builder-stats">' +
            BUILDER_STATS.map(function (stat) {
              return '<button type="button" class="dex-builder-pick" id="builderStat-' + stat.key + '" data-builder-panel="stats" data-builder-field="' + stat.key + '"><span>' + stat.label + '</span> —</button>';
            }).join('') +
          '</div>' +
          '<div class="dex-builder-moves">' +
            [0, 1, 2, 3].map(function (idx) {
              return '<button type="button" class="dex-builder-pick dex-builder-move-pick" id="builderMove' + (idx + 1) + '" data-builder-panel="moves" data-builder-field="' + idx + '">—</button>';
            }).join('') +
          '</div>' +
        '</section>' +
        '<section class="dex-builder-col" id="builderRightCol"></section>' +
      '</div>';
    fillBuilderDatalist('builderSpeciesList', (global.DexData.getPokemon() || []).map(function (entry) { return entry && entry.name; }).filter(Boolean).sort());
    persistBuilderState();
    syncBuilderForm();
    renderBuilderPoolViews();
    renderBuilderSlotGrid();
    panel.onclick = function (ev) {
      var filterBtn = ev.target.closest('[data-builder-move-filters]');
      if (filterBtn) {
        if (!appState.builderMoveFilters) appState.builderMoveFilters = global.DexFilters.defaultMoveFilters();
        writeMoveModal(appState.builderMoveFilters);
        $('moveFilterModal').hidden = false;
        return;
      }
      var moveSlotBtn = ev.target.closest('[data-builder-move-slot]');
      if (moveSlotBtn) {
        ensureBuilderState().panel = { kind: 'moves', field: moveSlotBtn.getAttribute('data-builder-move-slot') || '0' };
        renderBuilderRightPanel();
        renderBuilderMovesModal();
        return;
      }
      var moveBtn = ev.target.closest('[data-builder-move]');
      if (moveBtn) {
        var moveIndex = Number((ensureBuilderState().panel && ensureBuilderState().panel.field) || 0);
        if (!Number.isFinite(moveIndex) || moveIndex < 0 || moveIndex > 3) moveIndex = 0;
        var slotFromMove = currentBuilderSlot();
        slotFromMove.moves[moveIndex] = moveBtn.getAttribute('data-builder-move') || '';
        slotFromMove.moveFrom[moveIndex] = moveBtn.getAttribute('data-builder-move-from') || '';
        persistBuilderState();
        syncBuilderForm();
        return;
      }
      var typeSlotBtn = ev.target.closest('[data-builder-type-slot]');
      if (typeSlotBtn) {
        ensureBuilderState().panel = { kind: 'types', field: typeSlotBtn.getAttribute('data-builder-type-slot') || 'type1' };
        renderBuilderRightPanel();
        return;
      }
      var pick = ev.target.closest('[data-builder-panel]');
      if (pick) {
        var builder = ensureBuilderState();
        builder.panel = { kind: pick.getAttribute('data-builder-panel'), field: pick.getAttribute('data-builder-field') || '' };
        renderBuilderRightPanel();
        return;
      }
      var typeBtn = ev.target.closest('[data-builder-type]');
      if (typeBtn) {
        var chosenType = typeBtn.getAttribute('data-builder-type') || '';
        var chosenField = (ensureBuilderState().panel && ensureBuilderState().panel.field) === 'type2' ? 'type2' : 'type1';
        var slotFromType = currentBuilderSlot();
        slotFromType[chosenField] = chosenType;
        slotFromType[chosenField + 'From'] = typeBtn.getAttribute('data-builder-type-from') || '';
        persistBuilderState();
        syncBuilderForm();
        return;
      }
      var abilityBtn = ev.target.closest('[data-builder-ability]');
      if (abilityBtn) {
        var slotFromAbility = currentBuilderSlot();
        slotFromAbility.ability = abilityBtn.getAttribute('data-builder-ability') || '';
        slotFromAbility.abilityFrom = abilityBtn.getAttribute('data-builder-ability-from') || '';
        persistBuilderState();
        syncBuilderForm();
        return;
      }
      var statBtn = ev.target.closest('[data-builder-stat-value]');
      if (statBtn) {
        var statField = (ensureBuilderState().panel && ensureBuilderState().panel.field) || 'hp';
        var slotFromStat = currentBuilderSlot();
        slotFromStat.stats[statField] = statBtn.getAttribute('data-builder-stat-value') || '';
        slotFromStat.statFrom[statField] = statBtn.getAttribute('data-builder-stat-from') || '';
        persistBuilderState();
        syncBuilderForm();
        return;
      }
      var poolAddBtn = ev.target.closest('#builderPoolAddBtn');
      if (poolAddBtn) {
        var poolInput = $('builderPoolSearch');
        if (poolInput && addBuilderPoolEntry(poolInput.value)) poolInput.value = '';
        return;
      }
      var removeBtn = ev.target.closest('[data-pool-remove]');
      if (removeBtn) {
        removeBuilderPoolEntry(removeBtn.getAttribute('data-pool-remove'));
        return;
      }
            var itemBtn = ev.target.closest('[data-builder-item]');
      if (itemBtn) {
        var slotFromItem = currentBuilderSlot();
        slotFromItem.item = itemBtn.getAttribute('data-builder-item') || '';
        persistBuilderState();
        ensureBuilderState().panel = { kind: 'pool', field: '' };
        syncBuilderForm();
        return;
      }
      var itemSlotBtn = ev.target.closest('[data-item-slot]');
      if (itemSlotBtn) {
        ensureBuilderState().panel = { kind: 'items', field: 'item', query: '' };
        renderBuilderRightPanel();
        return;
      }



    };
    
    panel.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' || !ev.target || ev.target.id !== 'builderPoolSearch') return;
      ev.preventDefault();
      if (addBuilderPoolEntry(ev.target.value)) ev.target.value = '';
    });
        if ($('builderSlotsBtn')) $('builderSlotsBtn').addEventListener('click', function () {
      readBuilderForm();
      renderBuilderSlotGrid();
      if ($('builderSlotsModal')) $('builderSlotsModal').hidden = false;
    });
    if ($('builderResetSlotBtn')) $('builderResetSlotBtn').addEventListener('click', function () {
      if (!global.confirm('Resetar o slot atual?')) return;
      var builder = ensureBuilderState();
      builder.slots[builder.active] = emptyBuilderSlot();
      persistBuilderState();
      builder.panel = { kind: 'pool', field: '' };
      syncBuilderForm();
      renderBuilderPoolViews();
    });
    if ($('builderSprite')) $('builderSprite').addEventListener('click', function () {
      readBuilderForm();
      addBuilderPoolEntry(currentBuilderSlot().species);
    });
    if ($('builderPoolBtn')) $('builderPoolBtn').addEventListener('click', function () {
      ensureBuilderState().panel = { kind: 'pool', field: '' };
      renderBuilderRightPanel();
    });
    function onBuilderSpeciesPick() {
      var slot = currentBuilderSlot();
      var pokemon = findBuilderPokemon(this.value);
      if (pokemon) {
        applySpeciesToSlot(slot, pokemon);
        if (currentBuilderPool().indexOf(pokemon.id) === -1) currentBuilderPool().push(pokemon.id);
      } else slot.species = this.value.trim();
      persistBuilderState();
      if (pokemon) syncBuilderForm();
    }
    if ($('builderSpecies')) {
      $('builderSpecies').addEventListener('change', onBuilderSpeciesPick);
      $('builderSpecies').addEventListener('input', onBuilderSpeciesPick);
    }
  }

  var MOUNTERS = {
    pokemon: mountPokemon,
    moves: mountMoves,
    abilities: mountAbilities,
    items: mountItems,
    builder: mountBuilder
  };

  function mountTab(tab, force) {
    var panel = $('panel-' + tab);
    if (!panel) return;
    if (appState.mounted[tab] && !force) return;
    try {
      if (!global.DexData || !global.DexFilters) throw new Error('Namespaces DexData/DexFilters indisponíveis.');
      MOUNTERS[tab](panel);
      appState.mounted[tab] = true;
    } catch (err) {
      appState.mounted[tab] = false;
      panel.innerHTML = errorCard(tab, err);
    }
  }

  function activateTab(tab, updateHash) {
    var next = TABS.indexOf(tab) !== -1 ? tab : 'builder';
    appState.tab = next;
    showPanel(next);
    if (updateHash !== false) setHash(next);
    mountTab(next, false);
  }

  function bindHud() {
    var hud = $('dexHud');
    if (!hud) return;
    hud.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.dex-hud-btn[data-tab]');
      if (!btn) return;
      activateTab(btn.getAttribute('data-tab'), true);
    });
    document.addEventListener('click', function (ev) {
      var retry = ev.target.closest('[data-retry-tab]');
      if (!retry) return;
      var tab = retry.getAttribute('data-retry-tab');
      appState.mounted[tab] = false;
      mountTab(tab, true);
    });
    global.addEventListener('hashchange', function () {
      activateTab(parseHash(), false);
    });
  }

  function bindModals() {
    document.addEventListener('click', function (ev) {
      var closer = ev.target.closest('[data-close-modal]');
      if (!closer) return;
      var which = closer.getAttribute('data-close-modal');
      if (which === 'pokemon') $('pokemonFilterModal').hidden = true;
      if (which === 'moves') $('moveFilterModal').hidden = true;
      if (which === 'detail') closePokemonDetail();
      if (which === 'builder-slots' && $('builderSlotsModal')) $('builderSlotsModal').hidden = true;
      if (which === 'builder-moves' && $('builderMovesModal')) {
        $('builderMovesModal').hidden = true;
        if (appState.builder) appState.builder.panel = { kind: 'pool', field: '' };
        if (appState.mounted.builder) renderBuilderRightPanel();
      }
    });
      if ($('pokemonDetailBackBtn')) $('pokemonDetailBackBtn').addEventListener('click', function () {
      var prev = appState.detailHistory.pop();
      if (prev) openPokemonDetail(prev, false);
    });
        if ($('pokemonDetailBody')) $('pokemonDetailBody').addEventListener('click', function (ev) {
      var formeBtn = ev.target.closest('[data-forme-id]');
      if (formeBtn) {
        openPokemonDetail(formeBtn.getAttribute('data-forme-id'), false);
        return;
      }
      var evoBtn = ev.target.closest('[data-evo-id]');
      if (!evoBtn) return;
      var nextId = evoBtn.getAttribute('data-evo-id');
      if (nextId && nextId !== appState.detailCurrentId) {
        appState.detailHistory.push(appState.detailCurrentId);
        openPokemonDetail(nextId, false);
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if ($('pokemonDetailModal') && !$('pokemonDetailModal').hidden) {
        closePokemonDetail();
        return;
      }
      if ($('pokemonFilterModal') && !$('pokemonFilterModal').hidden) $('pokemonFilterModal').hidden = true;
      if ($('moveFilterModal') && !$('moveFilterModal').hidden) $('moveFilterModal').hidden = true;
      if ($('builderSlotsModal') && !$('builderSlotsModal').hidden) $('builderSlotsModal').hidden = true;
      if ($('builderMovesModal') && !$('builderMovesModal').hidden) {
        $('builderMovesModal').hidden = true;
        if (appState.builder) appState.builder.panel = { kind: 'pool', field: '' };
      }
    });
    
    if ($('builderSlotsModal')) {
      $('builderSlotsModal').addEventListener('click', function (ev) {
        var targetBtn = ev.target.closest('[data-tb-target-slot]');
        if (!targetBtn) return;
        var builder = ensureBuilderState();
        builder.teambuilderTarget = Number(targetBtn.getAttribute('data-tb-target-slot')) || 0;
        renderTeambuilderSidePanel();
      });
    }

    if ($('builderSlotGrid')) {
      $('builderSlotGrid').addEventListener('click', function (ev) {
              var sendBtn = ev.target.closest('[data-send-teambuilder-slot]');
      if (sendBtn) {
        sendBuilderSlotToTeambuilder(Number(sendBtn.getAttribute('data-send-teambuilder-slot')) || 0);
        return;
      }
        var btn = ev.target.closest('[data-builder-slot]');
        if (!btn) return;
        var builder = ensureBuilderState();
        builder.active = Number(btn.getAttribute('data-builder-slot')) || 0;
        persistBuilderState();
        ensureBuilderState().panel = { kind: 'pool', field: '' };
        syncBuilderForm();
        renderBuilderSlotGrid();
        $('builderSlotsModal').hidden = true;
      });
    }
    
    if ($('builderExportTeamBtn')) {
      $('builderExportTeamBtn').addEventListener('click', function () {
        sendAllBuilderSlotsToTeambuilder();
      });
    }

    if ($('builderResetAllBtn')) {
      $('builderResetAllBtn').addEventListener('click', function () {
        if (!global.confirm('Resetar todos os 10 slots?')) return;
        var builder = ensureBuilderState();
        builder.slots = builder.slots.map(function () { return emptyBuilderSlot(); });
        persistBuilderState();
        if (appState.mounted.builder) {
          syncBuilderForm();
          renderBuilderPoolViews();
        }
        renderBuilderSlotGrid();
      });
    }
    if ($('builderMovesModal')) {
      $('builderMovesModal').addEventListener('click', function (ev) {
        var filterBtn = ev.target.closest('[data-builder-move-filters]');
        if (filterBtn) {
          if (!appState.builderMoveFilters) appState.builderMoveFilters = global.DexFilters.defaultMoveFilters();
          writeMoveModal(appState.builderMoveFilters);
          $('moveFilterModal').hidden = false;
          return;
        }
        var moveSlotBtn = ev.target.closest('[data-builder-move-slot]');
        if (moveSlotBtn) {
          ensureBuilderState().panel = { kind: 'moves', field: moveSlotBtn.getAttribute('data-builder-move-slot') || '0' };
          renderBuilderMovesModal();
          return;
        }
        var moveBtn = ev.target.closest('[data-builder-move]');
        if (!moveBtn) return;
        var moveIndex = Number((ensureBuilderState().panel && ensureBuilderState().panel.field) || 0);
        if (!Number.isFinite(moveIndex) || moveIndex < 0 || moveIndex > 3) moveIndex = 0;
        var slotFromMove = currentBuilderSlot();
        slotFromMove.moves[moveIndex] = moveBtn.getAttribute('data-builder-move') || '';
        slotFromMove.moveFrom[moveIndex] = moveBtn.getAttribute('data-builder-move-from') || '';
        persistBuilderState();
        syncBuilderForm();
      });
    }
        if ($('pokemonFilterApplyBtn')) $('pokemonFilterApplyBtn').addEventListener('click', function () {
      var query = appState.pokemonFilters.query;
      var sort = appState.pokemonFilters.sort;
      appState.pokemonFilters = readPokemonModal();
      appState.pokemonFilters.query = query;
      appState.pokemonFilters.sort = sort;
      appState.visibleCount.pokemon = CHUNK_SIZE;
      if ($('pokemonFilterModal')) $('pokemonFilterModal').hidden = true;
      if (appState.mounted.pokemon) renderPokemonList();
    });
    if ($('pokemonFilterClearBtn')) $('pokemonFilterClearBtn').addEventListener('click', function () {
      var query = appState.pokemonFilters.query;
      var sort = appState.pokemonFilters.sort;
      appState.pokemonFilters = global.DexFilters.defaultPokemonFilters();
      appState.pokemonFilters.query = query;
      appState.pokemonFilters.sort = sort;
      writePokemonModal(appState.pokemonFilters);
    });
    if ($('moveFilterApplyBtn')) $('moveFilterApplyBtn').addEventListener('click', function () {
      var builderMovesOpen = appState.tab === 'builder' && appState.builder && appState.builder.panel && appState.builder.panel.kind === 'moves';
      if (builderMovesOpen) {
        appState.builderMoveFilters = readMoveModal();
        if ($('moveFilterModal')) $('moveFilterModal').hidden = true;
        renderBuilderMovesModal();
        return;
      }
      var query = appState.moveFilters.query;
      appState.moveFilters = readMoveModal();
      appState.moveFilters.query = query;
      appState.visibleCount.moves = CHUNK_SIZE;
      if ($('moveFilterModal')) $('moveFilterModal').hidden = true;
      if (appState.mounted.moves) renderMoveList();
    });
    if ($('moveFilterClearBtn')) $('moveFilterClearBtn').addEventListener('click', function () {
      var builderMovesOpen = appState.tab === 'builder' && appState.builder && appState.builder.panel && appState.builder.panel.kind === 'moves';
      if (builderMovesOpen) {
        appState.builderMoveFilters = global.DexFilters.defaultMoveFilters();
        writeMoveModal(appState.builderMoveFilters);
        renderBuilderMovesModal();
        return;
      }
      var query = appState.moveFilters.query;
      appState.moveFilters = global.DexFilters.defaultMoveFilters();
      appState.moveFilters.query = query;
      writeMoveModal(appState.moveFilters);
    });
    if ($('moveTypePicks')) $('moveTypePicks').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-move-type]');
      if (!btn) return;
      btn.classList.toggle('is-active');
    });
        if (global.DexData && typeof global.DexData.loadItemUsage === 'function') {
      global.DexData.loadItemUsage({ format: 'gen9ou', rating: '1695' }).then(function () {
        if (appState.mounted.builder && appState.builder && appState.builder.panel && appState.builder.panel.kind === 'items') {
          renderBuilderRightPanel();
        }
      }).catch(function () {});
    }

  }

  function bindBuilderLiveSync() {
  global.addEventListener('storage', function (ev) {
    if (!ev || !ev.key) return;

    if (
      ev.key === TEAMBUILDER_PRIMARY_KEY ||
      ev.key === TEAMBUILDER_FALLBACK_KEY ||
      ev.key === TEAMBUILDER_ACTIVE_KEY
    ) {
      if (ev.key === TEAMBUILDER_ACTIVE_KEY && appState.builder) {
        appState.builder.teambuilderTarget = getTeambuilderActiveIndex();
      }
      var modal = $('builderSlotsModal');
      if (modal && !modal.hidden) {
        renderTeambuilderSidePanel();
      }
      return;
    }

    if (ev.key === BUILDER_SLOTS_KEY || ev.key === BUILDER_ACTIVE_KEY) {
      var slots = readBuilderStore(BUILDER_SLOTS_KEY, null);
      var active = Number(readBuilderStore(BUILDER_ACTIVE_KEY, 0));
      if (Array.isArray(slots) && slots.length === 10 && appState.builder) {
        appState.builder.slots = slots;
        if (Number.isFinite(active) && active >= 0 && active <= 9) {
          appState.builder.active = active;
          appState.builder.pool = (slots[active] && slots[active].pool) || [];
        }
        if (appState.mounted.builder) {
          syncBuilderForm();
          renderBuilderPoolViews();
        }
        renderBuilderSlotGrid();
      }
    }
  });
}

    function bootUi() {
    appState.pokemonFilters = global.DexFilters.defaultPokemonFilters();
    appState.moveFilters = global.DexFilters.defaultMoveFilters();
    appState.abilityFilters = global.DexFilters.defaultAbilityFilters();
    appState.itemFilters = global.DexFilters.defaultItemFilters();
    appState.builderMoveFilters = global.DexFilters.defaultMoveFilters();
    fillTypeSelect($('pokeType1'), true);
    fillTypeSelect($('pokeType2'), true);
    fillMoveTypePicks();
    fillAbilityChecks();
    bindHud();
    bindModals();
    bindBuilderLiveSync();
    var banner = $('dexDemoBanner');
    if (banner) banner.classList.toggle('is-visible', Boolean(global.DexData && global.DexData.isDemoMode()));
    if (!global.location.hash) setHash('builder');
    activateTab(parseHash(), true);
    appState.booted = true;
  }

  function mount() {
    var main = $('dexMain');
    if (main) {
      TABS.forEach(function (tab) {
        var panel = $('panel-' + tab);
        if (panel && !panel.innerHTML) panel.innerHTML = '<div class="dex-loading">Carregando dados...</div>';
      });
    }
    if (!global.DexData || typeof global.DexData.load !== 'function') {
      TABS.forEach(function (tab) {
        var panel = $('panel-' + tab);
        if (panel) panel.innerHTML = errorCard(tab, new Error('Loader DexData não encontrado.'));
      });
      return Promise.resolve(false);
    }
    return global.DexData.load().then(function () {
      try {
        lineageMembersCache = null;
        bootUi();
        return true;
      } catch (err) {
        var panel = $('panel-' + parseHash());
        if (panel) panel.innerHTML = errorCard(parseHash(), err);
        return false;
      }
    }).catch(function (err) {
      TABS.forEach(function (tab) {
        var panel = $('panel-' + tab);
        if (panel) panel.innerHTML = errorCard(tab, err);
      });
      return false;
    });
  }

  global.DexApp = {
    mount: mount,
    activateTab: activateTab,
    getState: function () { return appState; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mount(); });
  } else {
    mount();
  }
})(window);
