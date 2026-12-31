(function (global) {
  'use strict';

  var TYPES = ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'];
  var STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  var TAG_ALIASES = {
    legendary: ['Legendary', 'Restricted Legendary', 'Sub-Legendary', 'Sub Legendary'],
    mythical: ['Mythical'],
    ultraBeast: ['Ultra Beast', 'UltraBeast'],
    paradox: ['Paradox']
  };

  var ASSUMED_WINDOW_KEYS = {
    pokemon: ['BattlePokedex', 'Pokedex', 'Dex', 'POKEDEX', 'pokedexData', 'TWF_DEX_DATA.pokemon', 'TWF_DEX_DATA.pokedex', 'DexDataBundle.pokemon'],
    moves: ['BattleMovedex', 'MoveDex', 'Movedex', 'Moves', 'TWF_DEX_DATA.moves', 'TWF_DEX_DATA.movedex', 'DexDataBundle.moves'],
    abilities: ['BattleAbilities', 'AbilityDex', 'Abilities', 'TWF_DEX_DATA.abilities', 'DexDataBundle.abilities'],
    items: ['BattleItems', 'ItemDex', 'Items', 'TWF_DEX_DATA.items', 'DexDataBundle.items'],
    texts: ['MovesText', 'BattleMovedexText', 'AbilitiesText', 'ItemsText', 'PokedexText', 'Descriptions']
  };

  var ASSUMED_RELATIVE_FILES = {
    pokemon: ['pokedex.js', 'pokedex.json', 'data/pokedex.js', 'data/pokedex.json', 'dist/data/pokedex.js', 'twf-dex-data.json', 'dex-data.json'],
    moves: ['moves.js', 'moves.json', 'data/moves.js', 'data/moves.json', 'dist/data/moves.js', 'twf-dex-data.json', 'dex-data.json'],
    abilities: ['abilities.js', 'abilities.json', 'data/abilities.js', 'data/abilities.json', 'dist/data/abilities.js', 'twf-dex-data.json', 'dex-data.json'],
    items: ['items.js', 'items.json', 'data/items.js', 'data/items.json', 'dist/data/items.js', 'twf-dex-data.json', 'dex-data.json'],
    texts: ['descriptions.js', 'text/moves.js', 'dist/data/text/moves.js', 'text/abilities.js', 'dist/data/text/abilities.js', 'text/items.js', 'dist/data/text/items.js', 'text.js'],
    typechart: ['typechart.js', 'data/typechart.js', 'dist/data/typechart.js', 'typechart.json']
  };

  var ASSUMED_LOCAL_SCRIPTS = [
    'pokedex.js', 'moves.js', 'abilities.js', 'items.js', 'learnsets.js', 'descriptions.js', 'typechart.js',
    'data/pokedex.js', 'data/moves.js', 'data/abilities.js', 'data/items.js', 'data/learnsets.js', 'data/typechart.js',
    'dist/data/pokedex.js', 'dist/data/moves.js', 'dist/data/abilities.js', 'dist/data/items.js', 'dist/data/learnsets.js', 'dist/data/typechart.js',
    'text/abilities.js', 'text/items.js', 'text/moves.js', 'dist/data/text/abilities.js', 'dist/data/text/items.js', 'dist/data/text/moves.js'
  ];

  var CDN_DATA_SCRIPTS = [
    'https://play.pokemonshowdown.com/data/pokedex.js',
    'https://play.pokemonshowdown.com/data/abilities.js',
    'https://play.pokemonshowdown.com/data/moves.js',
    'https://play.pokemonshowdown.com/data/items.js',
    'https://play.pokemonshowdown.com/data/learnsets.js',
    'https://play.pokemonshowdown.com/data/typechart.js',
    'https://play.pokemonshowdown.com/data/text/abilities.js',
    'https://play.pokemonshowdown.com/data/text/items.js',
    'https://play.pokemonshowdown.com/data/text/moves.js'
  ];

  var ASSUMED_FIELDS = {
    pokemon: ['num', 'id', 'name', 'species', 'types', 'type1', 'type2', 'baseStats', 'stats', 'hp', 'atk', 'def', 'spa', 'spd', 'spe', 'bst', 'gen', 'generation', 'tags', 'isLegendary', 'isMythical', 'isUltraBeast', 'isParadox', 'sprite', 'spriteid', 'forme', 'baseSpecies', 'abilities', 'evos', 'prevo', 'otherFormes', 'formeOrder', 'evoLevel', 'evoType'],
    moves: ['num', 'id', 'name', 'type', 'types', 'category', 'basePower', 'bp', 'power', 'accuracy', 'acc', 'pp', 'desc', 'shortDesc', 'description', 'flags', 'secondary', 'recoil', 'hasCrashDamage', 'drain', 'mindBlownRecoil', 'sheerForce', 'bite', 'punch', 'pulse', 'bullet'],
    abilities: ['num', 'id', 'name', 'desc', 'shortDesc', 'description', 'rating', 'gen'],
    items: ['num', 'id', 'name', 'desc', 'shortDesc', 'description', 'spritenum', 'icon', 'sprite', 'gen']
  };

  var ABILITY_MOVE_INTERACTIONS = {
    sheerforce: {
      id: 'sheerforce',
      name: 'Sheer Force',
      abilityIds: ['sheerforce'],
      abilityNames: ['Sheer Force'],
      datasetFlags: ['sheerforce', 'sheerForce', 'secondary'],
      match: 'sheerforce',
      fallbackIds: ['airslash', 'ancientpower', 'blizzard', 'body slam', 'bodyslam', 'chargebeam', 'crunch', 'darkpulse', 'dragonrush', 'earthpower', 'energyball', 'fireblast', 'firefang', 'firepunch', 'flamethrower', 'flashcannon', 'focusblast', 'icebeam', 'icefang', 'icepunch', 'ironhead', 'iron tail', 'irontail', 'lavaplume', 'moonblast', 'muddywater', 'playrough', 'poisonjab', 'poweruppunch', 'psychic', 'rockslide', 'shadowball', 'sludgebomb', 'thunder', 'thunderbolt', 'thunderfang', 'thunderpunch', 'waterfall', 'zenheadbutt'],
      fallbackNames: ['Air Slash', 'Ancient Power', 'Blizzard', 'Body Slam', 'Charge Beam', 'Crunch', 'Dark Pulse', 'Dragon Rush', 'Earth Power', 'Energy Ball', 'Fire Blast', 'Fire Fang', 'Fire Punch', 'Flamethrower', 'Flash Cannon', 'Focus Blast', 'Ice Beam', 'Ice Fang', 'Ice Punch', 'Iron Head', 'Iron Tail', 'Lava Plume', 'Moonblast', 'Muddy Water', 'Play Rough', 'Poison Jab', 'Power-Up Punch', 'Psychic', 'Rock Slide', 'Shadow Ball', 'Sludge Bomb', 'Thunder', 'Thunderbolt', 'Thunder Fang', 'Thunder Punch', 'Waterfall', 'Zen Headbutt']
    },
    strongjaw: {
      id: 'strongjaw',
      name: 'Strong Jaw',
      abilityIds: ['strongjaw'],
      abilityNames: ['Strong Jaw'],
      datasetFlags: ['bite'],
      match: 'flag',
      fallbackIds: ['bite', 'crunch', 'firefang', 'icefang', 'thunderfang', 'poisonfang', 'psychicfangs', 'hyperfang', 'jawlock', 'fishiousrend'],
      fallbackNames: ['Bite', 'Crunch', 'Fire Fang', 'Ice Fang', 'Thunder Fang', 'Poison Fang', 'Psychic Fangs', 'Hyper Fang', 'Jaw Lock', 'Fishious Rend']
    },
    ironfist: {
      id: 'ironfist',
      name: 'Iron Fist',
      abilityIds: ['ironfist'],
      abilityNames: ['Iron Fist'],
      datasetFlags: ['punch'],
      match: 'flag',
      fallbackIds: ['bulletpunch', 'cometpunch', 'dizzypunch', 'drainpunch', 'dynamicpunch', 'firepunch', 'focuspunch', 'hammerarm', 'icehammer', 'icepunch', 'machpunch', 'megapunch', 'meteormash', 'poweruppunch', 'shadowpunch', 'skyuppercut', 'thunderpunch', 'surgingstrikes', 'wickedblow', 'jetpunch', 'ragefist'],
      fallbackNames: ['Bullet Punch', 'Comet Punch', 'Dizzy Punch', 'Drain Punch', 'Dynamic Punch', 'Fire Punch', 'Focus Punch', 'Hammer Arm', 'Ice Hammer', 'Ice Punch', 'Mach Punch', 'Mega Punch', 'Meteor Mash', 'Power-Up Punch', 'Shadow Punch', 'Sky Uppercut', 'Thunder Punch', 'Surging Strikes', 'Wicked Blow', 'Jet Punch', 'Rage Fist']
    },
    technician: {
      id: 'technician',
      name: 'Technician',
      abilityIds: ['technician'],
      abilityNames: ['Technician'],
      datasetFlags: ['technician'],
      match: 'technician',
      fallbackIds: ['aerialace', 'bulletpunch', 'machpunch', 'quickattack', 'shadowsneak', 'vacuumwave', 'watershuriken', 'bulletseed', 'rockblast', 'pinmissile', 'tailslap', 'dualwingbeat', 'tripleaxel'],
      fallbackNames: ['Aerial Ace', 'Bullet Punch', 'Mach Punch', 'Quick Attack', 'Shadow Sneak', 'Vacuum Wave', 'Water Shuriken', 'Bullet Seed', 'Rock Blast', 'Pin Missile', 'Tail Slap', 'Dual Wingbeat', 'Triple Axel']
    },
    megalauncher: {
      id: 'megalauncher',
      name: 'Mega Launcher',
      abilityIds: ['megalauncher'],
      abilityNames: ['Mega Launcher'],
      datasetFlags: ['pulse'],
      match: 'flag',
      fallbackIds: ['aurasphere', 'darkpulse', 'dragonpulse', 'healpulse', 'originpulse', 'terrainpulse', 'waterpulse'],
      fallbackNames: ['Aura Sphere', 'Dark Pulse', 'Dragon Pulse', 'Heal Pulse', 'Origin Pulse', 'Terrain Pulse', 'Water Pulse']
    },
    reckless: {
      id: 'reckless',
      name: 'Reckless',
      abilityIds: ['reckless'],
      abilityNames: ['Reckless'],
      datasetFlags: ['recoil', 'crash', 'mindblown'],
      match: 'reckless',
      fallbackIds: ['bravebird', 'doubleedge', 'flareblitz', 'headcharge', 'headsmash', 'highjumpkick', 'jumpkick', 'submission', 'takedown', 'volttackle', 'wavecrash', 'wildcharge', 'woodhammer', 'lightrugby', 'supercellslam'],
      fallbackNames: ['Brave Bird', 'Double-Edge', 'Flare Blitz', 'Head Charge', 'Head Smash', 'High Jump Kick', 'Jump Kick', 'Submission', 'Take Down', 'Volt Tackle', 'Wave Crash', 'Wild Charge', 'Wood Hammer', 'Light of Ruin', 'Supercell Slam']
    },
    sharpness: {
      id: 'sharpness',
      name: 'Sharpness',
      abilityIds: ['sharpness'],
      abilityNames: ['Sharpness'],
      datasetFlags: ['slicing', 'slice'],
      match: 'flag',
      fallbackIds: ['aerialace', 'aircutter', 'airslash', 'aquacutter', 'behemothblade', 'bitterblade', 'ceaselessedge', 'crosspoison', 'cut', 'furycutter', 'kowtowcleave', 'leafblade', 'mightycleave', 'nightslash', 'psychocut', 'razorleaf', 'razorshell', 'sacredsword', 'secretsword', 'slash', 'solarblade', 'stoneaxe', 'tachyoncutter', 'xscissor'],
      fallbackNames: ['Aerial Ace', 'Air Cutter', 'Air Slash', 'Aqua Cutter', 'Behemoth Blade', 'Bitter Blade', 'Ceaseless Edge', 'Cross Poison', 'Cut', 'Fury Cutter', 'Kowtow Cleave', 'Leaf Blade', 'Mighty Cleave', 'Night Slash', 'Psycho Cut', 'Razor Leaf', 'Razor Shell', 'Sacred Sword', 'Secret Sword', 'Slash', 'Solar Blade', 'Stone Axe', 'Tachyon Cutter', 'X-Scissor']
    },
    toughclaws: {
      id: 'toughclaws',
      name: 'Tough Claws',
      abilityIds: ['toughclaws'],
      abilityNames: ['Tough Claws'],
      datasetFlags: ['contact'],
      match: 'flag',
      fallbackIds: ['bite', 'bodyslam', 'closecombat', 'crunch', 'doubleedge', 'drainpunch', 'firepunch', 'flareblitz', 'icepunch', 'ironhead', 'knockoff', 'machpunch', 'playrough', 'quickattack', 'suckerpunch', 'thunderpunch', 'uturn', 'wildcharge'],
      fallbackNames: ['Bite', 'Body Slam', 'Close Combat', 'Crunch', 'Double-Edge', 'Drain Punch', 'Fire Punch', 'Flare Blitz', 'Ice Punch', 'Iron Head', 'Knock Off', 'Mach Punch', 'Play Rough', 'Quick Attack', 'Sucker Punch', 'Thunder Punch', 'U-turn', 'Wild Charge']
    },
    punkrock: {
      id: 'punkrock',
      name: 'Punk Rock',
      abilityIds: ['punkrock'],
      abilityNames: ['Punk Rock'],
      datasetFlags: ['sound'],
      match: 'flag',
      fallbackIds: ['boomburst', 'bugbuzz', 'chatter', 'clangingscales', 'clangoroussoul', 'disarmingvoice', 'echoedvoice', 'eeriespell', 'growl', 'hypervoice', 'metalsound', 'overdrive', 'partingshot', 'perishsong', 'psychicnoise', 'relicsong', 'roar', 'round', 'screech', 'sing', 'snarl', 'snore', 'sparklingaria', 'supersonic', 'torchsong', 'uproar'],
      fallbackNames: ['Boomburst', 'Bug Buzz', 'Chatter', 'Clanging Scales', 'Clangorous Soul', 'Disarming Voice', 'Echoed Voice', 'Eerie Spell', 'Growl', 'Hyper Voice', 'Metal Sound', 'Overdrive', 'Parting Shot', 'Perish Song', 'Psychic Noise', 'Relic Song', 'Roar', 'Round', 'Screech', 'Sing', 'Snarl', 'Snore', 'Sparkling Aria', 'Supersonic', 'Torch Song', 'Uproar']
    },
    skilllink: {
      id: 'skilllink',
      name: 'Skill Link',
      abilityIds: ['skilllink'],
      abilityNames: ['Skill Link'],
      datasetFlags: ['multihit'],
      match: 'skilllink',
      fallbackIds: ['armthrust', 'barrage', 'bonerush', 'bulletseed', 'cometpunch', 'doubleslap', 'dualwingbeat', 'furyattack', 'furyswipes', 'iciclespear', 'pinmissile', 'populationbomb', 'rockblast', 'scaleshot', 'spikecannon', 'tailslap', 'tripleaxel', 'triplekick', 'watershuriken'],
      fallbackNames: ['Arm Thrust', 'Barrage', 'Bone Rush', 'Bullet Seed', 'Comet Punch', 'Double Slap', 'Dual Wingbeat', 'Fury Attack', 'Fury Swipes', 'Icicle Spear', 'Pin Missile', 'Population Bomb', 'Rock Blast', 'Scale Shot', 'Spike Cannon', 'Tail Slap', 'Triple Axel', 'Triple Kick', 'Water Shuriken']
    },
    triage: {
      id: 'triage',
      name: 'Triage',
      abilityIds: ['triage'],
      abilityNames: ['Triage'],
      datasetFlags: ['heal'],
      match: 'triage',
      fallbackIds: ['absorb', 'aquaring', 'bitterblade', 'drainingkiss', 'drainpunch', 'dreameater', 'floralhealing', 'gigadrain', 'healorder', 'healpulse', 'healingwish', 'hornleech', 'ingrain', 'junglehealing', 'leechlife', 'leechseed', 'matchagotcha', 'milkdrink', 'moonlight', 'morningsun', 'oblivionwing', 'painsplit', 'paraboliccharge', 'recover', 'rest', 'roost', 'shoreup', 'slackoff', 'softboiled', 'strengthsap', 'synthesis', 'wish'],
      fallbackNames: ['Absorb', 'Aqua Ring', 'Bitter Blade', 'Draining Kiss', 'Drain Punch', 'Dream Eater', 'Floral Healing', 'Giga Drain', 'Heal Order', 'Heal Pulse', 'Healing Wish', 'Horn Leech', 'Ingrain', 'Jungle Healing', 'Leech Life', 'Leech Seed', 'Matcha Gotcha', 'Milk Drink', 'Moonlight', 'Morning Sun', 'Oblivion Wing', 'Pain Split', 'Parabolic Charge', 'Recover', 'Rest', 'Roost', 'Shore Up', 'Slack Off', 'Soft-Boiled', 'Strength Sap', 'Synthesis', 'Wish']
    },
    dancer: {
      id: 'dancer',
      name: 'Dancer',
      abilityIds: ['dancer'],
      abilityNames: ['Dancer'],
      datasetFlags: ['dance'],
      match: 'flag',
      fallbackIds: ['aquastep', 'clangoroussoul', 'dragondance', 'featherdance', 'fierydance', 'lunardance', 'petaldance', 'quiverdance', 'revelationdance', 'swordsdance', 'teeterdance', 'victorydance'],
      fallbackNames: ['Aqua Step', 'Clangorous Soul', 'Dragon Dance', 'Feather Dance', 'Fiery Dance', 'Lunar Dance', 'Petal Dance', 'Quiver Dance', 'Revelation Dance', 'Swords Dance', 'Teeter Dance', 'Victory Dance']
    },
    contrary: {
      id: 'contrary',
      name: 'Contrary',
      abilityIds: ['contrary'],
      abilityNames: ['Contrary'],
      datasetFlags: ['self', 'selfBoost'],
      match: 'contrary',
      fallbackIds: ['armorcannon', 'clangingscales', 'closecombat', 'dracometeor', 'dragonascent', 'fleurcannon', 'hammerarm', 'headlongrush', 'hyperspacefury', 'icehammer', 'leafstorm', 'makeitrain', 'overheat', 'psychoboost', 'scaleshot', 'spinout', 'superpower', 'vcreate'],
      fallbackNames: ['Armor Cannon', 'Clanging Scales', 'Close Combat', 'Draco Meteor', 'Dragon Ascent', 'Fleur Cannon', 'Hammer Arm', 'Headlong Rush', 'Hyperspace Fury', 'Ice Hammer', 'Leaf Storm', 'Make It Rain', 'Overheat', 'Psycho Boost', 'Scale Shot', 'Spin Out', 'Superpower', 'V-create']
    }
  };

      var HAZARD_MOVE_FILTERS = {
    hazards_all: { id: 'hazards_all', name: 'Hazards (Todos)' },
    hazard_setters: { id: 'hazard_setters', name: 'Colocam Hazard' },
    hazard_removers: { id: 'hazard_removers', name: 'Removem Hazard' },
    hazard_swap: { id: 'hazard_swap', name: 'Trocam Hazard (Court Change)' }
  };

  var HAZARD_SETTER_IDS = [
    'stealthrock', 'spikes', 'toxicspikes', 'stickyweb',
    'ceaselessedge', 'stoneaxe', 'gmaxsteelsurge', 'gmaxstonesurge'
  ];

  var HAZARD_REMOVER_IDS = [
    'rapidspin', 'defog', 'tidyup', 'mortalspin', 'gmaxwindrage'
  ];

  var HAZARD_SWAP_IDS = ['courtchange'];

    var ITEM_USAGE_LIST = [
    { id: 'heavydutyboots', name: 'Heavy-Duty Boots', usage: 28.4 },
    { id: 'leftovers', name: 'Leftovers', usage: 21.7 },
    { id: 'choicescarf', name: 'Choice Scarf', usage: 14.2 },
    { id: 'choiceband', name: 'Choice Band', usage: 11.5 },
    { id: 'choicespecs', name: 'Choice Specs', usage: 10.8 },
    { id: 'assaultvest', name: 'Assault Vest', usage: 9.6 },
    { id: 'focussash', name: 'Focus Sash', usage: 8.9 },
    { id: 'lifeorb', name: 'Life Orb', usage: 7.4 },
    { id: 'airballoon', name: 'Air Balloon', usage: 5.1 },
    { id: 'rockyhelmet', name: 'Rocky Helmet', usage: 4.8 },
    { id: 'covertcloak', name: 'Covert Cloak', usage: 4.3 },
    { id: 'boosterenergy', name: 'Booster Energy', usage: 3.9 }
  ];

  function searchItemsByUsage(query) {
    var q = String(query || '').trim().toLowerCase();
    var list = ITEM_USAGE_LIST.slice().sort(function (a, b) {
      return b.usage - a.usage;
    });
    if (!q) return list;
    return list.filter(function (item) {
      return item.name.toLowerCase().indexOf(q) !== -1 || item.id.indexOf(q) !== -1;
    });
  }

  function moveMatchesHazard(move, hazardMode) {
    if (!hazardMode || !move) return true;
    var id = toId(move.id || move.name);
    var isSetter = HAZARD_SETTER_IDS.indexOf(id) !== -1;
    var isRemover = HAZARD_REMOVER_IDS.indexOf(id) !== -1;
    var isSwap = HAZARD_SWAP_IDS.indexOf(id) !== -1;
    if (hazardMode === 'hazard_setters') return isSetter;
    if (hazardMode === 'hazard_removers') return isRemover;
    if (hazardMode === 'hazard_swap') return isSwap;
    if (hazardMode === 'hazards_all') return isSetter || isRemover || isSwap;
    return true;
  }

  var TEXT_CDN_URLS = {
    moves: [
      'https://cdn.jsdelivr.net/npm/pokemon-showdown/dist/data/text/moves.js',
      'https://unpkg.com/pokemon-showdown/dist/data/text/moves.js'
    ],
    abilities: [
      'https://cdn.jsdelivr.net/npm/pokemon-showdown/dist/data/text/abilities.js',
      'https://unpkg.com/pokemon-showdown/dist/data/text/abilities.js'
    ],
    items: [
      'https://cdn.jsdelivr.net/npm/pokemon-showdown/dist/data/text/items.js',
      'https://unpkg.com/pokemon-showdown/dist/data/text/items.js'
    ]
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

  var state = {
    ready: false,
    demoMode: false,
    source: 'none',
    pokemon: [],
    moves: [],
    abilities: [],
    items: [],
    loadNotes: [],
    errors: [],
    byId: {},
    typeChart: {},
    connected: [],
    missing: [],
    itemUsage: {
      status: 'idle',
      format: 'gen9ou',
      rating: '1695',
      month: '',
      source: '',
      url: '',
      warning: '',
      matched: 0,
      unmatched: 0,
      map: {}
    }
  };

  var USAGE_FORMATS = [
    { id: 'gen9ou', label: 'gen9ou' },
    { id: 'gen9uu', label: 'gen9uu' },
    { id: 'gen9ru', label: 'gen9ru' },
    { id: 'gen9nu', label: 'gen9nu' },
    { id: 'gen9pu', label: 'gen9pu' },
    { id: 'gen9ubers', label: 'gen9ubers' },
    { id: 'gen9nationaldex', label: 'gen9nationaldex' },
    { id: 'gen9doublesou', label: 'gen9doublesou' },
    { id: 'gen9vgc2026', label: 'gen9vgc2026' }
  ];
  var USAGE_RATINGS = ['0', '1500', '1630', '1695', '1760', '1825'];
  var USAGE_CACHE_PREFIX = 'twf-dex-item-usage:';
  var USAGE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  var usageMemoryCache = {};
  var usageLoadToken = 0;

  function safeString(value, fallback) {
    if (value == null) return fallback == null ? '' : String(fallback);
    return String(value);
  }

  function safeNumber(value, fallback) {
    var n = Number(value);
    return Number.isFinite(n) ? n : (fallback == null ? null : fallback);
  }

  function safeArray(value) {
    if (Array.isArray(value)) return value.slice();
    if (value == null || value === '') return [];
    return [value];
  }

  function toId(text) {
    return safeString(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  }

  function usageId(text) {
    return toId(text);
  }

  function normalizeSearch(text) {
    return safeString(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }

  function isPlainObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  function objectSize(value) {
    if (!value || typeof value !== 'object') return 0;
    try { return Object.keys(value).length; } catch (e) { return 0; }
  }

  function pickText() {
    for (var i = 0; i < arguments.length; i += 1) {
      var value = arguments[i];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
    return '';
  }

  function stripHtml(value) {
    return safeString(value)
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/?[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&quot;/gi, '"')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function lookupTextTable(tables, id, name) {
    var keys = [id, toId(name)];
    for (var t = 0; t < tables.length; t += 1) {
      var table = tables[t];
      if (!isPlainObject(table)) continue;
      for (var k = 0; k < keys.length; k += 1) {
        var entry = table[keys[k]];
        if (!entry) continue;
        if (typeof entry === 'string') return entry;
        var desc = stripHtml(pickText(entry.shortDesc, entry.desc, entry.description, entry.flavorText, entry.effect, entry.text, entry.short, entry.longDesc));
        if (desc) return desc;
      }
    }
    return '';
  }

  function textTables() {
    return [
      global.MovesText,
      global.BattleMovedexText,
      global.AbilitiesText,
      global.ItemsText,
      global.PokedexText,
      global.Descriptions
    ];
  }

  function readPath(root, path) {
    try {
      var parts = String(path).split('.');
      var current = root;
      for (var i = 0; i < parts.length; i += 1) {
        if (current == null) return null;
        current = current[parts[i]];
      }
      return current;
    } catch (e) {
      return null;
    }
  }

  function firstWindowTable(paths) {
    for (var i = 0; i < paths.length; i += 1) {
      var value = readPath(global, paths[i]);
      if (objectSize(value) > 0) return { key: paths[i], value: value };
    }
    return null;
  }

  function valuesOf(table) {
    if (!table) return [];
    if (Array.isArray(table)) return table.filter(Boolean);
    if (isPlainObject(table)) {
      return Object.keys(table).map(function (key) {
        var entry = table[key];
        if (!isPlainObject(entry) && typeof entry !== 'string') return null;
        if (typeof entry === 'string') return { id: key, name: key, desc: entry };
        if (!entry.id) entry = Object.assign({ id: key }, entry);
        return entry;
      }).filter(Boolean);
    }
    return [];
  }

  function unwrapBundle(payload, kind) {
    if (!payload) return null;
    if (Array.isArray(payload)) return payload;
    if (!isPlainObject(payload)) return null;
    var aliases = {
      pokemon: ['pokemon', 'pokedex', 'BattlePokedex', 'Pokedex'],
      moves: ['moves', 'movedex', 'BattleMovedex', 'MoveDex'],
      abilities: ['abilities', 'BattleAbilities', 'AbilityDex'],
      items: ['items', 'BattleItems', 'ItemDex']
    };
    var keys = aliases[kind] || [];
    for (var i = 0; i < keys.length; i += 1) {
      if (objectSize(payload[keys[i]]) > 0) return payload[keys[i]];
    }
    if (payload.BattlePokedex || payload.BattleMovedex || payload.BattleAbilities || payload.BattleItems) return null;
    return payload;
  }

  function readStats(raw) {
    var src = {};
    if (isPlainObject(raw && raw.baseStats)) src = raw.baseStats;
    else if (isPlainObject(raw && raw.stats)) src = raw.stats;
    else if (isPlainObject(raw)) src = raw;
    var stats = { hp: null, atk: null, def: null, spa: null, spd: null, spe: null };
    STAT_KEYS.forEach(function (key) {
      var aliases = {
        hp: ['hp', 'HP', 'hitpoints'],
        atk: ['atk', 'atk.', 'attack', 'Attack'],
        def: ['def', 'def.', 'defense', 'Defense'],
        spa: ['spa', 'spa.', 'spatk', 'spAtk', 'specialAttack'],
        spd: ['spd', 'spd.', 'spdef', 'spDef', 'specialDefense'],
        spe: ['spe', 'spe.', 'speed', 'Speed']
      };
      var found = null;
      aliases[key].forEach(function (alias) {
        if (found != null) return;
        if (src[alias] != null) found = safeNumber(src[alias], null);
      });
      stats[key] = found;
    });
    return stats;
  }

  function computeBst(stats, explicit) {
    var given = safeNumber(explicit, null);
    if (given != null) return given;
    var total = 0;
    var any = false;
    STAT_KEYS.forEach(function (key) {
      if (stats[key] != null) {
        total += stats[key];
        any = true;
      }
    });
    return any ? total : null;
  }

  function normalizeTypes(raw) {
    var list = [];
    if (Array.isArray(raw && raw.types)) list = raw.types;
    else if (raw && (raw.type1 || raw.type2)) list = [raw.type1, raw.type2];
    else if (raw && raw.type) list = [raw.type];
    return list.map(function (type) { return safeString(type).trim(); }).filter(Boolean);
  }

  function collectTags(raw) {
    var tags = safeArray(raw && raw.tags).map(function (tag) { return safeString(tag).trim(); }).filter(Boolean);
    if (raw && (raw.isLegendary || raw.legendary)) tags.push('Legendary');
    if (raw && (raw.isMythical || raw.mythical)) tags.push('Mythical');
    if (raw && (raw.isUltraBeast || raw.ultraBeast)) tags.push('Ultra Beast');
    if (raw && (raw.isParadox || raw.paradox)) tags.push('Paradox');
    var unique = [];
    tags.forEach(function (tag) {
      if (unique.indexOf(tag) === -1) unique.push(tag);
    });
    return unique;
  }

  function hasTagGroup(tags, group) {
    var aliases = TAG_ALIASES[group] || [];
    return tags.some(function (tag) {
      var n = normalizeSearch(tag);
      return aliases.some(function (alias) { return n === normalizeSearch(alias); });
    });
  }

  function spriteUrlForPokemon(raw, name) {
    var explicit = pickText(raw && raw.sprite, raw && raw.spriteUrl, raw && raw.icon);
    if (explicit) return explicit;
    var spriteId = pickText(raw && raw.spriteid, raw && raw.spriteId);
    if (!spriteId) spriteId = safeString(name).toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!spriteId) return '';
    return 'https://play.pokemonshowdown.com/sprites/gen5/' + spriteId + '.png';
  }

  function itemSlug(name) {
    return safeString(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function itemIconCandidates(raw, name) {
    var slug = itemSlug(pickText(raw && raw.name, name));
    var id = toId(pickText(raw && raw.id, name));
    var list = [];
    function push(url) {
      if (url && list.indexOf(url) === -1) list.push(url);
    }
    push(pickText(raw && raw.icon, raw && raw.sprite, raw && raw.image));
    if (slug) {
      push('https://play.pokemonshowdown.com/sprites/itemicons/' + slug + '.png');
      push('sprites/itemicons/' + slug + '.png');
      push('itemicons/' + slug + '.png');
      push('sprites/items/' + slug + '.png');
    }
    if (id && id !== slug) {
      push('https://play.pokemonshowdown.com/sprites/itemicons/' + id + '.png');
      push('sprites/itemicons/' + id + '.png');
    }
    return list;
  }

  function iconUrlForItem(raw, name) {
    var candidates = itemIconCandidates(raw, name);
    return candidates[0] || '';
  }

  function firstDescription(src, tables, id, name) {
    var candidates = [];
    function pushValue(value) {
      if (typeof value === 'string') candidates.push(value);
      else if (isPlainObject(value)) {
        ['shortDesc', 'desc', 'description', 'flavorText', 'effect', 'text', 'short', 'longDesc'].forEach(function (key) {
          if (typeof value[key] === 'string') candidates.push(value[key]);
        });
      }
    }
    if (isPlainObject(src)) {
      ['shortDesc', 'desc', 'description', 'flavorText', 'effect', 'text'].forEach(function (key) {
        pushValue(src[key]);
      });
      ['gen9', 'gen8', 'gen7'].forEach(function (genKey) {
        if (isPlainObject(src[genKey])) pushValue(src[genKey]);
      });
    }
    if (tables && tables.length) candidates.push(lookupTextTable(tables, id, name));
    for (var i = 0; i < candidates.length; i += 1) {
      var clean = stripHtml(candidates[i]);
      if (clean) return clean;
    }
    return '';
  }

  function adaptPokemon(raw) {
    var src = isPlainObject(raw) ? raw : {};
    var name = pickText(src.name, src.species, src.id);
    var stats = readStats(src);
    var types = normalizeTypes(src);
    var tags = collectTags(src);
    var num = safeNumber(src.num, safeNumber(src.dex, safeNumber(src.id, null)));
    return {
      id: toId(pickText(src.id, name)),
      num: num,
      name: name,
      types: types,
      stats: stats,
      bst: computeBst(stats, src.bst),
      gen: safeNumber(src.gen, safeNumber(src.generation, null)),
      tags: tags,
      legendary: hasTagGroup(tags, 'legendary'),
      mythical: hasTagGroup(tags, 'mythical'),
      ultraBeast: hasTagGroup(tags, 'ultraBeast'),
      paradox: hasTagGroup(tags, 'paradox'),
      category: pickText(src.category, src.forme),
      bp: null,
      acc: null,
      pp: null,
      desc: pickText(src.desc, src.shortDesc, src.description, lookupTextTable(textTables(), toId(name), name)),
      sprite: spriteUrlForPokemon(src, name),
      icon: spriteUrlForPokemon(src, name),
      forme: pickText(src.forme),
      baseSpecies: pickText(src.baseSpecies, name),
      abilities: readAbilities(src),
      evos: safeArray(src.evos).map(function (item) { return safeString(item).trim(); }).filter(Boolean),
      prevo: pickText(src.prevo),
      otherFormes: safeArray(src.otherFormes).map(function (item) { return safeString(item).trim(); }).filter(Boolean),
      formeOrder: safeArray(src.formeOrder).map(function (item) { return safeString(item).trim(); }).filter(Boolean),
      evoLevel: safeNumber(src.evoLevel, null),
      evoType: pickText(src.evoType),
      evoItem: pickText(src.evoItem),
      evoCondition: pickText(src.evoCondition),
      defaultForm: isDefaultForm(src, name),
      raw: src
    };
  }

  function isDefaultForm(src, name) {
    if (!src) return true;
    if (src.battleOnly) return false;
    var forme = pickText(src.forme);
    if (!forme) return true;
    var base = pickText(src.baseSpecies, name);
    return toId(base) === toId(name);
  }

  function readAbilities(src) {
    var list = [];
    var raw = src && src.abilities;
    if (Array.isArray(raw)) {
      raw.forEach(function (item, index) {
        if (!item) return;
        if (typeof item === 'string') list.push({ slot: String(index + 1), name: item, hidden: false });
        else if (item.name) list.push({ slot: safeString(item.slot, String(index + 1)), name: item.name, hidden: Boolean(item.hidden || item.slot === 'H') });
      });
      return list;
    }
    if (isPlainObject(raw)) {
      ['0', '1', 'H', 'S'].forEach(function (slot) {
        if (!raw[slot]) return;
        list.push({
          slot: slot === '0' ? '1' : (slot === '1' ? '2' : slot),
          name: safeString(raw[slot]),
          hidden: slot === 'H'
        });
      });
    }
    return list;
  }

  function moveFlags(raw) {
    var flags = {};
    var srcFlags = isPlainObject(raw && raw.flags) ? raw.flags : {};
    Object.keys(srcFlags).forEach(function (key) {
      flags[key] = srcFlags[key];
    });
    ['bite', 'punch', 'pulse', 'bullet', 'sound', 'contact', 'slicing', 'slice', 'wind', 'powder', 'dance', 'heal', 'secondary', 'sheerforce', 'sheerForce', 'technician', 'recoil', 'crash', 'multihit'].forEach(function (key) {
      if (raw && raw[key]) flags[key] = raw[key];
    });
    if (raw && raw.secondary) flags.secondary = raw.secondary;
    if (raw && (raw.recoil || raw.hasCrashDamage || raw.mindBlownRecoil)) flags.recoil = true;
    if (raw && raw.multihit) flags.multihit = raw.multihit;
    if (raw && raw.drain) flags.heal = flags.heal || true;
    if (flags.slice && !flags.slicing) flags.slicing = flags.slice;
    return flags;
  }

  function adaptMove(raw) {
    var src = isPlainObject(raw) ? raw : {};
    var name = pickText(src.name, src.id);
    var types = normalizeTypes(src);
    var bp = safeNumber(src.basePower, safeNumber(src.bp, safeNumber(src.power, null)));
    var accRaw = src.accuracy != null ? src.accuracy : src.acc;
    var acc = accRaw === true ? null : safeNumber(accRaw, null);
    var desc = firstDescription(src, [global.MovesText, global.BattleMovedexText, global.Descriptions], toId(name), name);
    return {
      id: toId(pickText(src.id, name)),
      num: safeNumber(src.num, null),
      name: name,
      types: types,
      stats: { hp: null, atk: null, def: null, spa: null, spd: null, spe: null },
      bst: null,
      gen: safeNumber(src.gen, null),
      tags: safeArray(src.tags),
      category: pickText(src.category, 'Status'),
      bp: bp,
      acc: acc,
      accAlways: accRaw === true,
      pp: safeNumber(src.pp, null),
      desc: desc,
      sprite: '',
      icon: '',
      flags: moveFlags(src),
      isNonstandard: pickText(src.isNonstandard),
      raw: src
    };
  }

  function adaptAbility(raw) {
    var src = isPlainObject(raw) ? raw : {};
    var name = pickText(src.name, src.id);
    var desc = firstDescription(src, [global.AbilitiesText, global.Descriptions], toId(name), name);
    return {
      id: toId(pickText(src.id, name)),
      num: safeNumber(src.num, null),
      name: name,
      types: [],
      stats: { hp: null, atk: null, def: null, spa: null, spd: null, spe: null },
      bst: null,
      gen: safeNumber(src.gen, null),
      tags: safeArray(src.tags),
      category: 'ability',
      bp: null,
      acc: null,
      pp: null,
      desc: desc,
      sprite: '',
      icon: '',
      rating: safeNumber(src.rating, null),
      raw: src
    };
  }

  function adaptItem(raw) {
    var src = isPlainObject(raw) ? raw : {};
    var name = pickText(src.name, src.id);
    var desc = firstDescription(src, [global.ItemsText, global.Descriptions], toId(name), name);
    return {
      id: toId(pickText(src.id, name)),
      num: safeNumber(src.num, null),
      name: name,
      types: [],
      stats: { hp: null, atk: null, def: null, spa: null, spd: null, spe: null },
      bst: null,
      gen: safeNumber(src.gen, null),
      tags: safeArray(src.tags),
      category: 'item',
      bp: null,
      acc: null,
      pp: null,
      desc: desc,
      sprite: iconUrlForItem(src, name),
      icon: iconUrlForItem(src, name),
      iconCandidates: itemIconCandidates(src, name),
      spritenum: safeNumber(src.spritenum, null),
      usage: lookupItemUsage(toId(pickText(src.id, name)), name),
      raw: src
    };
  }

  function isUsablePokemon(entry) {
    return Boolean(entry && entry.name && (entry.num == null || entry.num > 0));
  }

  function isUsableNamed(entry) {
    return Boolean(entry && entry.name);
  }

  function normalizeList(table, adapter, predicate) {
    return valuesOf(table).map(function (entry) {
      try { return adapter(entry); } catch (e) { return null; }
    }).filter(function (entry) {
      try { return predicate(entry); } catch (e) { return false; }
    });
  }

  function demoSeed() {
    return {
      pokemon: [
        { num: 1, name: 'Bulbasaur', types: ['Grass', 'Poison'], baseStats: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 }, gen: 1, tags: [], abilities: { 0: 'Overgrow', H: 'Chlorophyll' }, evos: ['Ivysaur'] },
        { num: 4, name: 'Charmander', types: ['Fire'], baseStats: { hp: 39, atk: 52, def: 43, spa: 60, spd: 50, spe: 65 }, gen: 1, tags: [], abilities: { 0: 'Blaze', H: 'Solar Power' }, evos: ['Charmeleon'] },
        { num: 5, name: 'Charmeleon', types: ['Fire'], baseStats: { hp: 58, atk: 64, def: 58, spa: 80, spd: 65, spe: 80 }, gen: 1, tags: [], abilities: { 0: 'Blaze', H: 'Solar Power' }, prevo: 'Charmander', evos: ['Charizard'], evoLevel: 16 },
        { num: 6, name: 'Charizard', types: ['Fire', 'Flying'], baseStats: { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100 }, gen: 1, tags: [], abilities: { 0: 'Blaze', H: 'Solar Power' }, prevo: 'Charmeleon', evoLevel: 36, otherFormes: ['Charizard-Mega-X', 'Charizard-Mega-Y'], formeOrder: ['Charizard', 'Charizard-Mega-X', 'Charizard-Mega-Y'] },
        { num: 6, name: 'Charizard-Mega-X', baseSpecies: 'Charizard', forme: 'Mega-X', types: ['Fire', 'Dragon'], baseStats: { hp: 78, atk: 130, def: 111, spa: 130, spd: 85, spe: 100 }, gen: 6, tags: [], abilities: { 0: 'Tough Claws' } },
        { num: 6, name: 'Charizard-Mega-Y', baseSpecies: 'Charizard', forme: 'Mega-Y', types: ['Fire', 'Flying'], baseStats: { hp: 78, atk: 104, def: 78, spa: 159, spd: 115, spe: 100 }, gen: 6, tags: [], abilities: { 0: 'Drought' } },
        { num: 16, name: 'Pidgey', types: ['Normal', 'Flying'], baseStats: { hp: 40, atk: 45, def: 40, spa: 35, spd: 35, spe: 56 }, gen: 1, tags: [], abilities: { 0: 'Keen Eye', 1: 'Tangled Feet', H: 'Big Pecks' }, evos: ['Pidgeotto'] },
        { num: 17, name: 'Pidgeotto', types: ['Normal', 'Flying'], baseStats: { hp: 63, atk: 60, def: 55, spa: 50, spd: 50, spe: 71 }, gen: 1, tags: [], abilities: { 0: 'Keen Eye', 1: 'Tangled Feet', H: 'Big Pecks' }, prevo: 'Pidgey', evos: ['Pidgeot'], evoLevel: 18 },
        { num: 18, name: 'Pidgeot', types: ['Normal', 'Flying'], baseStats: { hp: 83, atk: 80, def: 75, spa: 70, spd: 70, spe: 101 }, gen: 1, tags: [], abilities: { 0: 'Keen Eye', 1: 'Tangled Feet', H: 'Big Pecks' }, prevo: 'Pidgeotto', evoLevel: 36, otherFormes: ['Pidgeot-Mega'], formeOrder: ['Pidgeot', 'Pidgeot-Mega'] },
        { num: 18, name: 'Pidgeot-Mega', baseSpecies: 'Pidgeot', forme: 'Mega', types: ['Normal', 'Flying'], baseStats: { hp: 83, atk: 80, def: 80, spa: 135, spd: 80, spe: 121 }, gen: 6, tags: [], abilities: { 0: 'No Guard' } },
        { num: 7, name: 'Squirtle', types: ['Water'], baseStats: { hp: 44, atk: 48, def: 65, spa: 50, spd: 64, spe: 43 }, gen: 1, tags: [] },
        { num: 25, name: 'Pikachu', types: ['Electric'], baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 }, gen: 1, tags: [] },
        { num: 94, name: 'Gengar', types: ['Ghost', 'Poison'], baseStats: { hp: 60, atk: 65, def: 60, spa: 130, spd: 75, spe: 110 }, gen: 1, tags: [] },
        { num: 130, name: 'Gyarados', types: ['Water', 'Flying'], baseStats: { hp: 95, atk: 125, def: 79, spa: 60, spd: 100, spe: 81 }, gen: 1, tags: [] },
        { num: 150, name: 'Mewtwo', types: ['Psychic'], baseStats: { hp: 106, atk: 110, def: 90, spa: 154, spd: 90, spe: 130 }, gen: 1, tags: ['Restricted Legendary'] },
        { num: 151, name: 'Mew', types: ['Psychic'], baseStats: { hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 100 }, gen: 1, tags: ['Mythical'] },
        { num: 248, name: 'Tyranitar', types: ['Rock', 'Dark'], baseStats: { hp: 100, atk: 134, def: 110, spa: 95, spd: 100, spe: 61 }, gen: 2, tags: [] },
        { num: 282, name: 'Gardevoir', types: ['Psychic', 'Fairy'], baseStats: { hp: 68, atk: 65, def: 65, spa: 125, spd: 115, spe: 80 }, gen: 3, tags: [] },
        { num: 376, name: 'Metagross', types: ['Steel', 'Psychic'], baseStats: { hp: 80, atk: 135, def: 130, spa: 95, spd: 90, spe: 70 }, gen: 3, tags: [] },
        { num: 445, name: 'Garchomp', types: ['Dragon', 'Ground'], baseStats: { hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102 }, gen: 4, tags: [] },
        { num: 448, name: 'Lucario', types: ['Fighting', 'Steel'], baseStats: { hp: 70, atk: 110, def: 70, spa: 115, spd: 70, spe: 90 }, gen: 4, tags: [] },
        { num: 658, name: 'Greninja', types: ['Water', 'Dark'], baseStats: { hp: 72, atk: 95, def: 67, spa: 103, spd: 71, spe: 122 }, gen: 6, tags: [] },
        { num: 778, name: 'Mimikyu', types: ['Ghost', 'Fairy'], baseStats: { hp: 55, atk: 90, def: 80, spa: 50, spd: 105, spe: 96 }, gen: 7, tags: [] },
        { num: 793, name: 'Nihilego', types: ['Rock', 'Poison'], baseStats: { hp: 109, atk: 53, def: 47, spa: 127, spd: 131, spe: 103 }, gen: 7, tags: ['Ultra Beast'] },
        { num: 887, name: 'Dragapult', types: ['Dragon', 'Ghost'], baseStats: { hp: 88, atk: 120, def: 75, spa: 100, spd: 75, spe: 142 }, gen: 8, tags: [] },
        { num: 1006, name: 'Iron Valiant', types: ['Fairy', 'Fighting'], baseStats: { hp: 74, atk: 130, def: 90, spa: 120, spd: 60, spe: 116 }, gen: 9, tags: ['Paradox'] },
        { num: 987, name: 'Flutter Mane', types: ['Ghost', 'Fairy'], baseStats: { hp: 55, atk: 55, def: 55, spa: 135, spd: 135, spe: 135 }, gen: 9, tags: ['Paradox'] },
        { num: 1008, name: 'Miraidon', types: ['Electric', 'Dragon'], baseStats: { hp: 100, atk: 85, def: 100, spa: 135, spd: 115, spe: 135 }, gen: 9, tags: ['Restricted Legendary'] }
      ],
      moves: [
        { name: 'Aura Sphere', type: 'Fighting', category: 'Special', basePower: 80, accuracy: true, pp: 20, flags: { pulse: 1, bullet: 1 }, desc: 'The user looses a blast of aura power. This move never misses.' },
        { name: 'Bite', type: 'Dark', category: 'Physical', basePower: 60, accuracy: 100, pp: 25, flags: { bite: 1, contact: 1 }, secondary: { chance: 30, volatileStatus: 'flinch' }, desc: 'The target is bitten with viciously sharp fangs. This may also make the target flinch.' },
        { name: 'Bullet Punch', type: 'Steel', category: 'Physical', basePower: 40, accuracy: 100, pp: 30, flags: { punch: 1, contact: 1 }, desc: 'The user strikes the target with tough punches as fast as bullets. This move always goes first.' },
        { name: 'Crunch', type: 'Dark', category: 'Physical', basePower: 80, accuracy: 100, pp: 15, flags: { bite: 1, contact: 1 }, secondary: { chance: 20, boosts: { def: -1 } }, desc: 'The user crunches up the target with sharp fangs. This may also lower the target Defense.' },
        { name: 'Dark Pulse', type: 'Dark', category: 'Special', basePower: 80, accuracy: 100, pp: 15, flags: { pulse: 1 }, secondary: { chance: 20, volatileStatus: 'flinch' }, desc: 'The user releases a horrible aura imbued with dark thoughts. This may also make the target flinch.' },
        { name: 'Double-Edge', type: 'Normal', category: 'Physical', basePower: 120, accuracy: 100, pp: 15, flags: { contact: 1 }, recoil: [33, 100], desc: 'A reckless life-risking tackle. This also damages the user quite a lot.' },
        { name: 'Earthquake', type: 'Ground', category: 'Physical', basePower: 100, accuracy: 100, pp: 10, flags: {}, desc: 'The user sets off an earthquake that strikes every Pokemon around it.' },
        { name: 'Fire Punch', type: 'Fire', category: 'Physical', basePower: 75, accuracy: 100, pp: 15, flags: { punch: 1, contact: 1 }, secondary: { chance: 10, status: 'brn' }, desc: 'The target is punched with a fiery fist. This may also leave the target with a burn.' },
        { name: 'Flamethrower', type: 'Fire', category: 'Special', basePower: 90, accuracy: 100, pp: 15, flags: {}, secondary: { chance: 10, status: 'brn' }, desc: 'The target is scorched with an intense blast of fire. This may also leave the target with a burn.' },
        { name: 'Hydro Pump', type: 'Water', category: 'Special', basePower: 110, accuracy: 80, pp: 5, flags: {}, desc: 'The target is blasted by a huge volume of water launched under great pressure.' },
        { name: 'Ice Beam', type: 'Ice', category: 'Special', basePower: 90, accuracy: 100, pp: 10, flags: {}, secondary: { chance: 10, status: 'frz' }, desc: 'The target is struck with an icy-cold beam of energy. This may also leave the target frozen.' },
        { name: 'Mach Punch', type: 'Fighting', category: 'Physical', basePower: 40, accuracy: 100, pp: 30, flags: { punch: 1, contact: 1 }, desc: 'The user throws a punch at blinding speed. This move always goes first.' },
        { name: 'Moonblast', type: 'Fairy', category: 'Special', basePower: 95, accuracy: 100, pp: 15, flags: {}, secondary: { chance: 30, boosts: { spa: -1 } }, desc: 'Borrowing the power of the moon, the user attacks the target. This may also lower the target Sp. Atk.' },
        { name: 'Recover', type: 'Normal', category: 'Status', basePower: 0, accuracy: true, pp: 5, flags: {}, desc: 'Restoring its own cells, the user restores its HP by half of its max HP.' },
        { name: 'Shadow Ball', type: 'Ghost', category: 'Special', basePower: 80, accuracy: 100, pp: 15, flags: { bullet: 1 }, secondary: { chance: 20, boosts: { spd: -1 } }, desc: 'The user hurls a shadowy blob at the target. This may also lower the target Sp. Def.' },
        { name: 'Swords Dance', type: 'Normal', category: 'Status', basePower: 0, accuracy: true, pp: 20, flags: {}, desc: 'A frenetic dance to uplift the fighting spirit. This sharply raises the user Attack.' },
        { name: 'Thunder Punch', type: 'Electric', category: 'Physical', basePower: 75, accuracy: 100, pp: 15, flags: { punch: 1, contact: 1 }, secondary: { chance: 10, status: 'par' }, desc: 'The target is punched with an electrified fist. This may also leave the target with paralysis.' },
        { name: 'Thunderbolt', type: 'Electric', category: 'Special', basePower: 90, accuracy: 100, pp: 15, flags: {}, secondary: { chance: 10, status: 'par' }, desc: 'A strong electric blast crashes down on the target. This may also leave the target with paralysis.' },
        { name: 'U-turn', type: 'Bug', category: 'Physical', basePower: 70, accuracy: 100, pp: 20, flags: { contact: 1 }, desc: 'After making its attack, the user rushes back to switch places with a party Pokemon in waiting.' },
        { name: 'Water Pulse', type: 'Water', category: 'Special', basePower: 60, accuracy: 100, pp: 20, flags: { pulse: 1 }, secondary: { chance: 20, volatileStatus: 'confusion' }, desc: 'The user attacks the target with a pulsing blast of water. This may also confuse the target.' }
      ],
      abilities: [
        { name: 'Sheer Force', desc: 'This Pokemon\'s attacks with secondary effects have 1.3x power; nullifies the effects.' },
        { name: 'Strong Jaw', desc: 'This Pokemon\'s bite-based attacks have 1.5x power. Includes Bite, Crunch, and Fang moves.' },
        { name: 'Iron Fist', desc: 'This Pokemon\'s punch-based attacks have 1.2x power.' },
        { name: 'Technician', desc: 'This Pokemon\'s moves of 60 power or less have 1.5x power, including Struggle.' },
        { name: 'Mega Launcher', desc: 'This Pokemon\'s pulse moves have 1.5x power. Heal Pulse heals 75% HP.' },
        { name: 'Reckless', desc: 'This Pokemon\'s attacks with recoil or crash damage have 1.2x power; not Struggle.' },
        { name: 'Water Absorb', desc: 'This Pokemon heals 1/4 of its max HP when hit by Water moves; Water immunity.' },
        { name: 'Intimidate', desc: 'On switch-in, this Pokemon lowers the Attack of opponents by 1 stage.' },
        { name: 'Levitate', desc: 'This Pokemon is immune to Ground-type moves and hazards unless Gravity is active.' },
        { name: 'Protean', desc: 'This Pokemon\'s type changes to the type of the move it is about to use, once per switch-in.' }
      ],
      items: [
        { name: 'Choice Specs', desc: 'Holder\'s Sp. Atk is 1.5x, but it can only select the first move it executes.' },
        { name: 'Choice Scarf', desc: 'Holder\'s Speed is 1.5x, but it can only select the first move it executes.' },
        { name: 'Choice Band', desc: 'Holder\'s Attack is 1.5x, but it can only select the first move it executes.' },
        { name: 'Leftovers', desc: 'At the end of every turn, holder restores 1/16 of its max HP.' },
        { name: 'Life Orb', desc: 'Holder\'s attacks do 1.3x damage, and it loses 1/10 of its max HP after the attack.' },
        { name: 'Focus Sash', desc: 'If holder is at full HP, it survives one hit with at least 1 HP. Single use.' },
        { name: 'Assault Vest', desc: 'Holder\'s Sp. Def is 1.5x, but it can only select damaging moves.' },
        { name: 'Rocky Helmet', desc: 'If holder is hit by a contact move, the attacker loses 1/6 of its max HP.' }
      ]
    };
  }

  function injectLocalScript(src) {
    return new Promise(function (resolve) {
      try {
        global.exports = global;
        var script = document.createElement('script');
        script.src = src;
        script.async = false;
        script.onload = function () { resolve(true); };
        script.onerror = function () { resolve(false); };
        document.head.appendChild(script);
      } catch (e) {
        resolve(false);
      }
    });
  }

  function evalCommonJs(src) {
    try {
      var module = { exports: {} };
      var runner = new Function('module', 'exports', 'require', src + '\nreturn module.exports;');
      return runner(module, module.exports, function () { return {}; }) || module.exports || {};
    } catch (e) {
      return null;
    }
  }

  function ingestExported(exported) {
    if (!isPlainObject(exported)) return;
    var map = {
      BattlePokedex: exported.BattlePokedex || exported.Pokedex,
      BattleMovedex: exported.BattleMovedex || exported.Movedex || exported.Moves,
      BattleAbilities: exported.BattleAbilities || exported.Abilities,
      BattleItems: exported.BattleItems || exported.Items,
      BattleTypeChart: exported.BattleTypeChart || exported.TypeChart,
      MovesText: exported.MovesText || exported.BattleMovedexText,
      AbilitiesText: exported.AbilitiesText,
      ItemsText: exported.ItemsText,
      PokedexText: exported.PokedexText
    };
    Object.keys(map).forEach(function (key) {
      if (objectSize(map[key]) > 0 && objectSize(global[key]) === 0) global[key] = map[key];
    });
  }

  function parsePayload(text, kind) {
    var trimmed = safeString(text).trim();
    if (!trimmed || trimmed.charAt(0) === '<') return null;
    if (trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[') {
      try { return unwrapBundle(JSON.parse(trimmed), kind); } catch (e) {}
    }
    var exported = evalCommonJs(trimmed);
    ingestExported(exported);
    if (exported) {
      var bundled = unwrapBundle(exported, kind);
      if (objectSize(bundled) > 0) return bundled;
    }
    return null;
  }

  function fetchRelative(path) {
    return fetch(path, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) return '';
      return res.text();
    }).catch(function () { return ''; });
  }

  function collectFromWindow() {
    var found = {
      pokemon: firstWindowTable(ASSUMED_WINDOW_KEYS.pokemon),
      moves: firstWindowTable(ASSUMED_WINDOW_KEYS.moves),
      abilities: firstWindowTable(ASSUMED_WINDOW_KEYS.abilities),
      items: firstWindowTable(ASSUMED_WINDOW_KEYS.items)
    };
    if (!found.pokemon && isPlainObject(global.TWF_DEX_DATA)) found.pokemon = firstWindowTable(['TWF_DEX_DATA']);
    return found;
  }

  function hasAnyReal(found) {
    return Boolean(
      (found.pokemon && objectSize(found.pokemon.value) > 0) ||
      (found.moves && objectSize(found.moves.value) > 0) ||
      (found.abilities && objectSize(found.abilities.value) > 0) ||
      (found.items && objectSize(found.items.value) > 0)
    );
  }

  function applyTables(found, sourceLabel) {
    var pokemon = found.pokemon ? normalizeList(found.pokemon.value, adaptPokemon, isUsablePokemon) : [];
    var moves = found.moves ? normalizeList(found.moves.value, adaptMove, isUsableNamed) : [];
    var abilities = found.abilities ? normalizeList(found.abilities.value, adaptAbility, function (entry) {
      return isUsableNamed(entry) && entry.name !== 'No Ability';
    }) : [];
    var items = found.items ? normalizeList(found.items.value, adaptItem, isUsableNamed) : [];
    if (!pokemon.length && !moves.length && !abilities.length && !items.length) return false;
    state.pokemon = pokemon;
    state.moves = moves;
    state.abilities = abilities;
    state.items = items;
    state.source = sourceLabel;
    state.demoMode = pokemon.length === 0;
    indexPokemon();
    ingestTypeChart();
    return pokemon.length > 0 || moves.length > 0 || abilities.length > 0 || items.length > 0;
  }

  function indexPokemon() {
    state.byId = {};
    state.pokemon.forEach(function (entry) {
      if (entry && entry.id) state.byId[entry.id] = entry;
      if (entry && entry.name) state.byId[toId(entry.name)] = entry;
    });
  }

  function fallbackTypeChart() {
    var raw = {
      Normal: { Rock: 2, Ghost: 3, Steel: 2 },
      Fire: { Fire: 2, Water: 2, Grass: 1, Ice: 1, Bug: 1, Rock: 2, Dragon: 2, Steel: 1 },
      Water: { Fire: 1, Water: 2, Grass: 2, Ground: 1, Rock: 1, Dragon: 2 },
      Electric: { Water: 1, Electric: 2, Grass: 2, Ground: 3, Flying: 1, Dragon: 2 },
      Grass: { Fire: 2, Water: 1, Grass: 2, Poison: 2, Ground: 1, Flying: 2, Bug: 2, Rock: 1, Dragon: 2, Steel: 2 },
      Ice: { Fire: 2, Water: 2, Grass: 1, Ice: 2, Ground: 1, Flying: 1, Dragon: 1, Steel: 2 },
      Fighting: { Normal: 1, Ice: 1, Poison: 2, Flying: 2, Psychic: 2, Bug: 2, Rock: 1, Ghost: 3, Dark: 1, Steel: 1, Fairy: 2 },
      Poison: { Grass: 1, Poison: 2, Ground: 2, Rock: 2, Ghost: 2, Steel: 3, Fairy: 1 },
      Ground: { Fire: 1, Electric: 1, Grass: 2, Poison: 1, Flying: 3, Bug: 2, Rock: 1, Steel: 1 },
      Flying: { Electric: 2, Grass: 1, Fighting: 1, Bug: 1, Rock: 2, Steel: 2 },
      Psychic: { Fighting: 1, Poison: 1, Psychic: 2, Dark: 3, Steel: 2 },
      Bug: { Fire: 2, Grass: 1, Fighting: 2, Poison: 2, Flying: 2, Psychic: 1, Ghost: 2, Dark: 1, Steel: 2, Fairy: 2 },
      Rock: { Fire: 1, Ice: 1, Fighting: 2, Ground: 2, Flying: 1, Bug: 1, Steel: 2 },
      Ghost: { Normal: 3, Psychic: 1, Ghost: 1, Dark: 2 },
      Dragon: { Dragon: 1, Steel: 2, Fairy: 3 },
      Dark: { Fighting: 2, Psychic: 1, Ghost: 1, Dark: 2, Fairy: 2 },
      Steel: { Fire: 2, Water: 2, Electric: 2, Ice: 1, Rock: 1, Steel: 2, Fairy: 1 },
      Fairy: { Fire: 2, Fighting: 1, Poison: 2, Dragon: 1, Dark: 1, Steel: 2 }
    };
    var chart = {};
    TYPES.forEach(function (atk) {
      chart[atk] = {};
      TYPES.forEach(function (def) {
        var code = raw[atk] && raw[atk][def];
        chart[atk][def] = code === 1 ? 2 : (code === 2 ? 0.5 : (code === 3 ? 0 : 1));
      });
    });
    return chart;
  }

  function chartCodeToMultiplier(code) {
    if (code === 1) return 2;
    if (code === 2) return 0.5;
    if (code === 3) return 0;
    if (code === 0 || code == null) return 1;
    var n = Number(code);
    return Number.isFinite(n) ? n : 1;
  }

  function ingestTypeChart() {
    var source = global.BattleTypeChart || global.TypeChart || null;
    var chart = {};
    if (isPlainObject(source) && objectSize(source) > 0) {
      TYPES.forEach(function (atk) {
        chart[atk] = {};
        TYPES.forEach(function (def) {
          var row = source[toId(def)] || source[def];
          var taken = row && row.damageTaken ? (row.damageTaken[atk] != null ? row.damageTaken[atk] : row.damageTaken[toId(atk)]) : null;
          if (taken == null && source[atk] && typeof source[atk][def] === 'number') taken = source[atk][def];
          chart[atk][def] = chartCodeToMultiplier(taken);
        });
      });
      state.typeChart = chart;
      state.connected.push('typechart');
      return;
    }
    state.typeChart = fallbackTypeChart();
  }

  function getTypeDefenses(types) {
    var defend = (types || []).filter(Boolean);
    if (!objectSize(state.typeChart)) ingestTypeChart();
    return TYPES.map(function (atk) {
      var mult = 1;
      defend.forEach(function (def) {
        var row = state.typeChart[atk] || {};
        mult *= row[def] != null ? row[def] : 1;
      });
      return { type: atk, multiplier: mult };
    });
  }

  function findPokemon(nameOrId) {
    if (!nameOrId) return null;
    var id = toId(nameOrId);
    if (state.byId[id]) return state.byId[id];
    return state.pokemon.find(function (entry) { return entry && (entry.id === id || toId(entry.name) === id); }) || null;
  }

  function findMove(nameOrId) {
    if (!nameOrId) return null;
    var id = toId(nameOrId);
    return state.moves.find(function (entry) { return entry && (entry.id === id || toId(entry.name) === id); }) || null;
  }

  function learnsetRoot() {
    return global.BattleLearnsets || global.Learnsets || {};
  }

  function resolveLearnset(pokemon) {
    if (!pokemon) return null;
    var table = learnsetRoot();
    var ids = [toId(pokemon.id), toId(pokemon.name), toId(pokemon.baseSpecies)];
    if (pokemon.raw && pokemon.raw.changesFrom) ids.push(toId(pokemon.raw.changesFrom));
    if (pokemon.raw && pokemon.raw.baseSpecies) ids.push(toId(pokemon.raw.baseSpecies));
    for (var i = 0; i < ids.length; i += 1) {
      if (ids[i] && table[ids[i]] && table[ids[i]].learnset) return table[ids[i]];
    }
    return null;
  }

  function parseLearnSource(code) {
    var match = String(code || '').match(/^(\d+)([A-Za-z])(.*)$/);
    if (!match) return null;
    var method = match[2].toUpperCase();
    var extra = match[3] || '';
    var group = 'other';
    if (method === 'L') group = 'level';
    else if (method === 'M') group = 'tm';
    else if (method === 'E') group = 'egg';
    else if (method === 'T') group = 'tutor';
    else if (method === 'S') group = 'event';
    return {
      gen: Number(match[1]),
      method: method,
      group: group,
      level: method === 'L' ? safeNumber(extra, null) : null,
      code: String(code)
    };
  }

  function getLearnset(pokemon, options) {
    var opts = options || {};
    var resolved = typeof pokemon === 'string' ? findPokemon(pokemon) : pokemon;
    var entry = resolveLearnset(resolved);
    var mergedLearnset = {};
  function mergeFromEntry(learnEntry) {
    if (!learnEntry || !learnEntry.learnset) return;
    Object.keys(learnEntry.learnset).forEach(function (moveId) {
      var incoming = safeArray(learnEntry.learnset[moveId]);
      if (!mergedLearnset[moveId]) {
        mergedLearnset[moveId] = incoming.slice();
      } else {
        incoming.forEach(function (code) {
          if (mergedLearnset[moveId].indexOf(code) === -1) mergedLearnset[moveId].push(code);
        });
      }
    });
  }

  mergeFromEntry(entry);
  var prevoCursor = resolved && resolved.prevo ? resolved.prevo : '';
  var prevoGuard = 0;
  while (prevoCursor && prevoGuard < 6) {
    var prevoPokemon = findPokemon(prevoCursor) || prevoCursor;
    var prevoEntry = resolveLearnset(prevoPokemon);
    mergeFromEntry(prevoEntry);
    prevoCursor = prevoPokemon && prevoPokemon.prevo ? prevoPokemon.prevo : '';
    prevoGuard += 1;
  }



    var empty = { gen: null, methods: [], moves: [], available: false };
      var hasOwnLearnset = Boolean(entry && entry.learnset);
  var hasPrevoLearnset = Boolean(prevoEntry && prevoEntry.learnset);
  if (!hasOwnLearnset && !hasPrevoLearnset) return empty;

    var maxGen = 0;
    Object.keys(mergedLearnset).forEach(function (moveId) {
      safeArray(mergedLearnset[moveId]).forEach(function (code) {
        var parsed = parseLearnSource(code);
        if (parsed && parsed.gen > maxGen) maxGen = parsed.gen;
      });
    });
    var genFilter = opts.allGens ? null : (opts.gen != null ? Number(opts.gen) : maxGen);
    var methodFilter = safeString(opts.method);
    var query = toId(opts.query);
    var queryText = normalizeSearch(opts.query);
    var rows = [];
    var methods = [];
    

    Object.keys(mergedLearnset).forEach(function (moveId) {
      var sources = safeArray(mergedLearnset[moveId]).map(parseLearnSource).filter(Boolean);
      if (genFilter) sources = sources.filter(function (src) { return src.gen === genFilter; });
      if (!sources.length) return;
      sources.forEach(function (src) {
        if (methods.indexOf(src.group) === -1) methods.push(src.group);
      });
      if (methodFilter) sources = sources.filter(function (src) { return src.group === methodFilter; });
      if (!sources.length) return;
      var move = findMove(moveId) || { id: toId(moveId), name: moveId, types: [], category: '', bp: null, acc: null, pp: null };
      if (query || queryText) {
        var hit = toId(move.name).indexOf(query) !== -1 || toId(move.id).indexOf(query) !== -1 || normalizeSearch(move.name).indexOf(queryText) !== -1;
        if (!hit) return;
      }
      var levelSrc = sources.filter(function (src) { return src.group === 'level' && src.level != null; })[0];
      rows.push({
        id: move.id,
        name: move.name,
        types: move.types || [],
        category: move.category || '',
        bp: move.bp,
        acc: move.acc,
        accAlways: move.accAlways,
        pp: move.pp,
        isNonstandard: move.isNonstandard || '',
        methods: sources.map(function (src) { return src.group; }).filter(function (group, index, list) { return list.indexOf(group) === index; }),
        level: levelSrc ? levelSrc.level : null,
        sources: sources
      });
    });
    rows.sort(function (a, b) {
      if (a.level != null && b.level != null && a.level !== b.level) return a.level - b.level;
      if (a.level != null && b.level == null) return -1;
      if (a.level == null && b.level != null) return 1;
      return normalizeSearch(a.name).localeCompare(normalizeSearch(b.name));
    });
    return { gen: maxGen, methods: methods, moves: rows, available: true };
  }

  function getForms(entry) {
    if (!entry) return [];
    var names = [];
    var baseName = entry.baseSpecies || entry.name;
    var base = findPokemon(baseName) || entry;
    if (base.formeOrder && base.formeOrder.length) names = base.formeOrder.slice();
    else {
      names.push(base.name);
      (base.otherFormes || []).forEach(function (name) { names.push(name); });
    }
    state.pokemon.forEach(function (item) {
      if (!item) return;
      if (toId(item.baseSpecies) === toId(baseName) || toId(item.name) === toId(baseName)) {
        if (names.indexOf(item.name) === -1) names.push(item.name);
      }
    });
    return names.map(findPokemon).filter(Boolean);
  }

  function getEvolutionLine(entry) {
    if (!entry) return [];
    var current = findPokemon(entry.baseSpecies || entry.name) || entry;
    var guard = 0;
    while (current && current.prevo && guard < 12) {
      var prev = findPokemon(current.prevo);
      if (!prev) break;
      current = findPokemon(prev.baseSpecies || prev.name) || prev;
      guard += 1;
    }
    var stages = [];
    var queue = [current];
    var seen = {};
    while (queue.length) {
      var node = queue.shift();
      if (!node || seen[node.id]) continue;
      seen[node.id] = true;
      var stageIndex = 0;
      var walker = node;
      var depthGuard = 0;
      while (walker && walker.prevo && depthGuard < 12) {
        stageIndex += 1;
        walker = findPokemon(walker.prevo);
        depthGuard += 1;
      }
      if (!stages[stageIndex]) stages[stageIndex] = [];
      stages[stageIndex].push(node);
      (node.evos || []).forEach(function (evoName) {
        var evo = findPokemon(evoName);
        if (evo) queue.push(findPokemon(evo.baseSpecies || evo.name) || evo);
      });
    }
    return stages.filter(function (stage) { return stage && stage.length; });
  }

  function applyDemo() {
    var seed = demoSeed();
    state.pokemon = normalizeList(seed.pokemon, adaptPokemon, isUsablePokemon);
    state.moves = normalizeList(seed.moves, adaptMove, isUsableNamed);
    state.abilities = normalizeList(seed.abilities, adaptAbility, isUsableNamed);
    state.items = normalizeList(seed.items, adaptItem, isUsableNamed);
    state.source = 'embedded-demo-seed';
    state.demoMode = true;
    indexPokemon();
    ingestTypeChart();
  }

  function injectScript(src) {
    return injectLocalScript(src);
  }

  function recordCatalogStatus() {
    state.connected = [];
    state.missing = [];
    [
      ['BattlePokedex', state.pokemon.length],
      ['BattleMovedex', state.moves.length],
      ['BattleAbilities', state.abilities.length],
      ['BattleItems', state.items.length],
      ['BattleTypeChart', objectSize(global.BattleTypeChart || global.TypeChart)]
    ].forEach(function (pair) {
      if (pair[1] > 0 && !state.demoMode) state.connected.push(pair[0]);
      else if (!pair[1]) state.missing.push(pair[0]);
    });
    ['pokedex.js', 'moves.js', 'abilities.js', 'items.js', 'descriptions.js', 'typechart.js'].forEach(function (file) {
      if (state.loadNotes.some(function (note) { return note.indexOf(file) !== -1; })) state.connected.push(file);
    });
  }

  function loadFromCdnScripts() {
    var chain = Promise.resolve();
    CDN_DATA_SCRIPTS.forEach(function (src) {
      chain = chain.then(function () { return injectScript(src); });
    });
    return chain.then(function () {
      var found = collectFromWindow();
      if (hasAnyReal(found) && applyTables(found, 'showdown-cdn-scripts')) {
        state.loadNotes.push('cdn scripts carregados');
        return true;
      }
      state.loadNotes.push('cdn scripts indisponiveis');
      return false;
    }).catch(function (err) {
      state.errors.push('cdn: ' + safeString(err && err.message, err));
      return false;
    });
  }

  function loadFromFetch() {
    if (global.location && global.location.protocol === 'file:') {
      state.loadNotes.push('fetch relativo ignorado em file://');
      return Promise.resolve(false);
    }
    var kinds = ['pokemon', 'moves', 'abilities', 'items'];
    var collected = { pokemon: null, moves: null, abilities: null, items: null };

    function tryKind(kind) {
      var files = ASSUMED_RELATIVE_FILES[kind] || [];
      var index = 0;
      function next() {
        if (index >= files.length) return Promise.resolve(null);
        var path = files[index];
        index += 1;
        return fetchRelative(path).then(function (text) {
          if (!text) {
            state.missing.push(path);
            return next();
          }
          var parsed = parsePayload(text, kind);
          if (objectSize(parsed) > 0) {
            state.loadNotes.push('fetch ok: ' + path + ' (' + kind + ')');
            state.connected.push(path);
            return parsed;
          }
          return next();
        });
      }
      return next();
    }

    function tryTexts() {
      var files = ASSUMED_RELATIVE_FILES.texts || [];
      var chain = Promise.resolve();
      files.forEach(function (path) {
        chain = chain.then(function () {
          return fetchRelative(path).then(function (text) {
            if (text) parsePayload(text, 'moves');
          });
        });
      });
      return chain;
    }

    return tryTexts().then(function () {
      return kinds.reduce(function (promise, kind) {
        return promise.then(function () {
          return tryKind(kind).then(function (table) {
            if (table) collected[kind] = { key: 'fetch:' + kind, value: table };
          });
        });
      }, Promise.resolve());
    }).then(function () {
      return applyTables(collected, 'relative-fetch');
    }).catch(function (err) {
      state.errors.push('fetch: ' + safeString(err && err.message, err));
      return false;
    });
  }

  function loadFromLocalScripts() {
    var chain = Promise.resolve();
    ASSUMED_LOCAL_SCRIPTS.forEach(function (src) {
      chain = chain.then(function () { return injectLocalScript(src); });
    });
    return chain.then(function () {
      var found = collectFromWindow();
      if (hasAnyReal(found)) return applyTables(found, 'local-script-inject');
      return false;
    }).catch(function (err) {
      state.errors.push('script-inject: ' + safeString(err && err.message, err));
      return false;
    });
  }

  function boostsHaveNegative(boosts) {
    if (!isPlainObject(boosts)) return false;
    return Object.keys(boosts).some(function (stat) { return Number(boosts[stat]) < 0; });
  }

  function moveHasNegativeSelfBoosts(move) {
    var raw = (move && move.raw) || move || {};
    if (boostsHaveNegative(raw.self && raw.self.boosts)) return true;
    if (boostsHaveNegative(raw.selfBoost && raw.selfBoost.boosts)) return true;
    if (boostsHaveNegative(move && move.self && move.self.boosts)) return true;
    if (boostsHaveNegative(move && move.selfBoost && move.selfBoost.boosts)) return true;
    return false;
  }

  function moveHasFlag(move, flagName) {
    if (!move || !flagName) return false;
    var flags = move.flags || {};
    if (flags[flagName]) return true;
    var raw = move.raw || {};
    if (raw[flagName]) return true;
    if (isPlainObject(raw.flags) && raw.flags[flagName]) return true;
    return false;
  }

  function listHasMove(interaction, move) {
    var id = toId(move && (move.id || move.name));
    var name = normalizeSearch(move && move.name);
    var ids = (interaction.fallbackIds || []).map(toId);
    var names = (interaction.fallbackNames || []).map(normalizeSearch);
    return ids.indexOf(id) !== -1 || names.indexOf(name) !== -1;
  }

  function moveMatchesInteraction(move, interactionId) {
    var interaction = ABILITY_MOVE_INTERACTIONS[toId(interactionId)] || ABILITY_MOVE_INTERACTIONS[interactionId];
    if (!interaction || !move) return false;
    var flags = interaction.datasetFlags || [];
    var i;
    if (interaction.match === 'sheerforce') {
      if (moveHasFlag(move, 'sheerforce') || moveHasFlag(move, 'sheerForce')) return true;
      if (move.raw && move.raw.secondary) return true;
      if (move.flags && move.flags.secondary) return true;
      return listHasMove(interaction, move);
    }
    if (interaction.match === 'technician') {
      if (moveHasFlag(move, 'technician')) return true;
      if (move.bp != null && move.bp > 0 && move.bp <= 60) return true;
      return listHasMove(interaction, move);
    }
    if (interaction.match === 'reckless') {
      if (moveHasFlag(move, 'recoil') || moveHasFlag(move, 'crash')) return true;
      if (move.raw && (move.raw.recoil || move.raw.hasCrashDamage || move.raw.mindBlownRecoil)) return true;
      return listHasMove(interaction, move);
    }
    if (interaction.match === 'skilllink') {
      if (moveHasFlag(move, 'multihit')) return true;
      if (move.raw && move.raw.multihit) return true;
      return listHasMove(interaction, move);
    }
    if (interaction.match === 'triage') {
      if (moveHasFlag(move, 'heal')) return true;
      if (move.raw && (move.raw.drain || move.raw.heal)) return true;
      return listHasMove(interaction, move);
    }
    if (interaction.match === 'contrary') {
      if (moveHasNegativeSelfBoosts(move)) return true;
      return listHasMove(interaction, move);
    }
    for (i = 0; i < flags.length; i += 1) {
      if (moveHasFlag(move, flags[i])) return true;
    }
    return listHasMove(interaction, move);
  }

  function loadTextTables() {
    function loadKind(kind) {
      var urls = (TEXT_CDN_URLS[kind] || []).slice();
      var local = (ASSUMED_RELATIVE_FILES.texts || []).filter(function (path) {
        return path.indexOf(kind) !== -1 || path === 'descriptions.js' || path === 'text.js';
      });
      var queue = (global.location && global.location.protocol === 'file:' ? [] : local).concat(urls);
      var index = 0;
      function next() {
        if (index >= queue.length) return Promise.resolve(false);
        var url = queue[index];
        index += 1;
        return fetchRelative(url).then(function (text) {
          if (!text) return next();
          var exported = parsePayload(text, kind);
          if (objectSize(global.MovesText) || objectSize(global.AbilitiesText) || objectSize(global.ItemsText) || objectSize(exported)) {
            state.loadNotes.push('text ok: ' + url);
            state.connected.push(url);
            return true;
          }
          return next();
        });
      }
      return next();
    }
    return loadKind('moves').then(function () {
      return loadKind('abilities');
    }).then(function () {
      return loadKind('items');
    }).then(function () {
      refreshDescriptions();
    }).catch(function (err) {
      state.errors.push('text: ' + safeString(err && err.message, err));
    });
  }

  function refreshDescriptions() {
    if (state.moves.length) {
      state.moves = state.moves.map(function (entry) {
        try { return adaptMove(entry && entry.raw ? entry.raw : entry); } catch (e) { return entry; }
      }).filter(isUsableNamed);
    }
    if (state.abilities.length) {
      state.abilities = state.abilities.map(function (entry) {
        try { return adaptAbility(entry && entry.raw ? entry.raw : entry); } catch (e) { return entry; }
      }).filter(function (entry) { return isUsableNamed(entry) && entry.name !== 'No Ability'; });
    }
    if (state.items.length) {
      state.items = state.items.map(function (entry) {
        try { return adaptItem(entry && entry.raw ? entry.raw : entry); } catch (e) { return entry; }
      }).filter(isUsableNamed);
      applyUsageMapToItems(state.itemUsage.map);
    }
  }

  function lookupItemUsage(id, name) {
    var map = state.itemUsage && state.itemUsage.map ? state.itemUsage.map : {};
    var keys = [usageId(id), usageId(name)];
    for (var i = 0; i < keys.length; i += 1) {
      if (keys[i] && Object.prototype.hasOwnProperty.call(map, keys[i])) return map[keys[i]];
    }
    return null;
  }

  function applyUsageMapToItems(map) {
    var nextMap = isPlainObject(map) ? map : {};
    var matched = 0;
    state.items = (state.items || []).map(function (entry) {
      if (!entry) return entry;
      var usage = null;
      var keys = [usageId(entry.id), usageId(entry.name)];
      for (var i = 0; i < keys.length; i += 1) {
        if (keys[i] && Object.prototype.hasOwnProperty.call(nextMap, keys[i])) {
          usage = nextMap[keys[i]];
          break;
        }
      }
      if (usage != null) matched += 1;
      return Object.assign({}, entry, { usage: usage });
    });
    state.itemUsage.matched = matched;
    state.itemUsage.unmatched = Math.max(0, state.items.length - matched);
    state.itemUsage.map = nextMap;
  }

  function recentStatMonths(count) {
    var months = [];
    var date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - 1);
    for (var i = 0; i < count; i += 1) {
      months.push(date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0'));
      date.setMonth(date.getMonth() - 1);
    }
    return months;
  }

  function usageCacheKey(format, rating) {
    return USAGE_CACHE_PREFIX + format + ':' + rating;
  }

  function readUsageCache(format, rating) {
    var key = usageCacheKey(format, rating);
    if (usageMemoryCache[key] && usageMemoryCache[key].map) return usageMemoryCache[key];
    try {
      var raw = global.localStorage && global.localStorage.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !isPlainObject(parsed.map)) return null;
      if (parsed.savedAt && (Date.now() - parsed.savedAt) > USAGE_CACHE_TTL_MS) return null;
      usageMemoryCache[key] = parsed;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function writeUsageCache(format, rating, payload) {
    var key = usageCacheKey(format, rating);
    var stored = {
      savedAt: Date.now(),
      format: format,
      rating: rating,
      month: payload.month || '',
      source: payload.source || '',
      url: payload.url || '',
      warning: payload.warning || '',
      map: payload.map || {}
    };
    usageMemoryCache[key] = stored;
    try {
      if (global.localStorage) global.localStorage.setItem(key, JSON.stringify(stored));
    } catch (e) {}
  }

  function fetchWithTimeout(url, timeoutMs, asJson) {
    var ms = timeoutMs || 15000;
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = null;
    var request = fetch(url, {
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error('http ' + res.status);
      return asJson ? res.json() : res.text();
    });
    var timeout = new Promise(function (_, reject) {
      timer = setTimeout(function () {
        if (controller) controller.abort();
        reject(new Error('timeout'));
      }, ms);
    });
    return Promise.race([request, timeout]).then(function (value) {
      if (timer) clearTimeout(timer);
      return value;
    }).catch(function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function usageMapFromWeights(weights, total) {
    var map = {};
    if (!total) return map;
    Object.keys(weights).forEach(function (id) {
      if (!id || id === 'nothing') return;
      var pct = (Number(weights[id]) || 0) * 100 / total;
      if (Number.isFinite(pct)) map[id] = Math.round(pct * 1000) / 1000;
    });
    return map;
  }

  function usageMapFromChaos(payload) {
    var data = payload && payload.data;
    if (!isPlainObject(data)) return null;
    var weights = {};
    var total = 0;
    Object.keys(data).forEach(function (pokemonName) {
      var items = data[pokemonName] && data[pokemonName].Items;
      if (!isPlainObject(items)) return;
      Object.keys(items).forEach(function (itemName) {
        var id = usageId(itemName);
        var weight = Number(items[itemName]) || 0;
        if (!id || weight <= 0) return;
        total += weight;
        if (id !== 'nothing') weights[id] = (weights[id] || 0) + weight;
      });
    });
    var map = usageMapFromWeights(weights, total);
    return objectSize(map) ? map : null;
  }

  function usageMapFromPkmn(payload) {
    var pokemon = payload && payload.pokemon;
    if (!isPlainObject(pokemon)) return null;
    var weights = {};
    var total = 0;
    Object.keys(pokemon).forEach(function (pokemonName) {
      var row = pokemon[pokemonName] || {};
      var usage = 0;
      if (row.usage && typeof row.usage === 'object') usage = Number(row.usage.weighted);
      else usage = Number(row.usage);
      if (!Number.isFinite(usage) || usage < 0) usage = 0;
      var items = row.items;
      if (!isPlainObject(items)) return;
      Object.keys(items).forEach(function (itemName) {
        var id = usageId(itemName);
        var share = Number(items[itemName]) || 0;
        var weight = usage * share;
        if (!id || weight <= 0) return;
        total += weight;
        if (id !== 'nothing') weights[id] = (weights[id] || 0) + weight;
      });
    });
    var map = usageMapFromWeights(weights, total);
    return objectSize(map) ? map : null;
  }

  function tryChaosMonths(format, rating, months, index) {
    if (index >= months.length) return Promise.resolve(null);
    var month = months[index];
    var url = 'https://www.smogon.com/stats/' + month + '/chaos/' + format + '-' + rating + '.json';
    return fetchWithTimeout(url, 20000, true).then(function (payload) {
      var map = usageMapFromChaos(payload);
      if (!map) return tryChaosMonths(format, rating, months, index + 1);
      return {
        map: map,
        month: month,
        source: 'smogon-chaos',
        url: url,
        warning: ''
      };
    }).catch(function () {
      return tryChaosMonths(format, rating, months, index + 1);
    });
  }

  function tryPkmnFormat(format, rating) {
    var urls = [
      'https://data.pkmn.cc/stats/' + format + '.json',
      'https://pkmn.github.io/smogon/data/stats/' + format + '.json'
    ];
    function next(index) {
      if (index >= urls.length) return Promise.resolve(null);
      var url = urls[index];
      return fetchWithTimeout(url, 20000, true).then(function (payload) {
        var map = usageMapFromPkmn(payload);
        if (!map) return next(index + 1);
        return {
          map: map,
          month: '',
          source: 'pkmn-smogon-stats',
          url: url,
          warning: 'Fallback data.pkmn.cc ativo.'
        };
      }).catch(function () {
        return next(index + 1);
      });
    }
    return next(0);
  }

  function setUsageState(partial) {
    state.itemUsage = Object.assign({}, state.itemUsage, partial || {});
  }

  function loadItemUsage(options) {
    var opts = options || {};
    var format = safeString(opts.format, 'gen9ou') || 'gen9ou';
    var rating = safeString(opts.rating, '1695') || '1695';
    var token = ++usageLoadToken;
    var protocol = global.location && global.location.protocol;
    setUsageState({
      status: 'loading',
      format: format,
      rating: rating,
      warning: '',
      source: '',
      url: '',
      month: ''
    });

    function finish(result, fromCache) {
      if (token !== usageLoadToken) return getItemUsageReport();
      if (result && result.map && objectSize(result.map)) {
        applyUsageMapToItems(result.map);
        setUsageState({
          status: 'ready',
          format: format,
          rating: rating,
          month: result.month || '',
          source: result.source || '',
          url: result.url || '',
          warning: result.warning || ''
        });
        if (!fromCache) writeUsageCache(format, rating, result);
        return getItemUsageReport();
      }
      applyUsageMapToItems({});
      setUsageState({
        status: 'unavailable',
        format: format,
        rating: rating,
        month: '',
        source: '',
        url: '',
        warning: protocol === 'file:'
          ? 'Usage indisponível em file:// ou sem rede. Catálogo mantido.'
          : 'Usage indisponível (rede, CORS ou timeout). Catálogo mantido.'
      });
      return getItemUsageReport();
    }

    try {
      var cached = readUsageCache(format, rating);
      if (cached && cached.map && objectSize(cached.map)) {
        return Promise.resolve(finish(cached, true));
      }
    } catch (e) {}

    return tryChaosMonths(format, rating, recentStatMonths(4), 0).then(function (chaos) {
      if (chaos) return finish(chaos, false);
      return tryPkmnFormat(format, rating).then(function (fallback) {
        return finish(fallback, false);
      });
    }).catch(function (err) {
      state.errors.push('usage: ' + safeString(err && err.message, err));
      return finish(null, false);
    });
  }

  function getItemUsageReport() {
    return {
      status: state.itemUsage.status,
      format: state.itemUsage.format,
      rating: state.itemUsage.rating,
      month: state.itemUsage.month,
      source: state.itemUsage.source,
      url: state.itemUsage.url,
      warning: state.itemUsage.warning,
      matched: state.itemUsage.matched,
      unmatched: state.itemUsage.unmatched,
      total: state.items.length
    };
  }

  function ensureLearnsets() {
    if (objectSize(global.BattleLearnsets) > 0) return Promise.resolve(true);
    if (objectSize(global.Learnsets) > 0) {
      global.BattleLearnsets = global.Learnsets;
      return Promise.resolve(true);
    }
    var queue = [
      'learnsets.js',
      'data/learnsets.js',
      'dist/data/learnsets.js',
      'https://play.pokemonshowdown.com/data/learnsets.js',
      'https://cdn.jsdelivr.net/npm/pokemon-showdown/dist/data/learnsets.js'
    ];
    function next(index) {
      if (index >= queue.length) {
        state.loadNotes.push('learnsets indisponiveis');
        return Promise.resolve(false);
      }
      return injectLocalScript(queue[index]).then(function () {
        if (objectSize(global.BattleLearnsets) > 0 || objectSize(global.Learnsets) > 0) {
          if (!global.BattleLearnsets && global.Learnsets) global.BattleLearnsets = global.Learnsets;
          state.loadNotes.push('learnsets ok: ' + queue[index]);
          state.connected.push('BattleLearnsets');
          return true;
        }
        return next(index + 1);
      }).catch(function () {
        return next(index + 1);
      });
    }
    return next(0);
  }

  function finishLoad() {
    if (!state.pokemon.length) {
      try { applyDemo(); } catch (e) {
        state.errors.push('demo: ' + safeString(e && e.message, e));
        state.demoMode = true;
      }
    } else {
      state.demoMode = false;
      indexPokemon();
      ingestTypeChart();
    }
    recordCatalogStatus();
    state.ready = true;
    return getSnapshot();
  }

  function load() {
    state.ready = false;
    state.loadNotes = [];
    state.errors = [];
    state.connected = [];
    state.missing = [];
    var found = { pokemon: null, moves: null, abilities: null, items: null };
    try {
      found = collectFromWindow();
      if (found.pokemon && objectSize(found.pokemon.value) > 0 && applyTables(found, 'window-globals')) {
        return loadTextTables().then(function () { return ensureLearnsets().then(function () { return finishLoad(); }); });
      }
    } catch (e) {
      state.errors.push('window: ' + safeString(e && e.message, e));
    }

    return loadFromLocalScripts().then(function (ok) {
      if (ok && state.pokemon.length) return loadTextTables().then(function () { return ensureLearnsets().then(function () { return finishLoad(); }); });
      return loadFromFetch().then(function (fetched) {
        if (fetched && state.pokemon.length) return loadTextTables().then(function () { return ensureLearnsets().then(function () { return finishLoad(); }); });
        return loadFromCdnScripts().then(function () {
          return loadTextTables().then(function () { return ensureLearnsets().then(function () { return finishLoad(); }); });
        });
      });
    }).catch(function (err) {
      state.errors.push('load: ' + safeString(err && err.message, err));
      return loadTextTables().then(function () { return ensureLearnsets().then(function () { return finishLoad(); }); });
    });
  }

  function getSnapshot() {
    return {
      ready: state.ready,
      demoMode: state.demoMode,
      source: state.source,
      pokemon: state.pokemon.slice(),
      moves: state.moves.slice(),
      abilities: state.abilities.slice(),
      items: state.items.slice(),
      loadNotes: state.loadNotes.slice(),
      errors: state.errors.slice()
    };
  }

  function getAssumptionsReport() {
    return {
      windowKeys: ASSUMED_WINDOW_KEYS,
      relativeFiles: ASSUMED_RELATIVE_FILES,
      localScripts: ASSUMED_LOCAL_SCRIPTS.slice(),
      fields: ASSUMED_FIELDS,
      adapters: ['num', 'name', 'types', 'stats', 'bst', 'gen', 'tags', 'category', 'bp', 'acc', 'pp', 'desc', 'sprite', 'icon'],
      abilityMoveInteractions: Object.keys(ABILITY_MOVE_INTERACTIONS),
      notes: [
        'Campos ausentes viram null, [] ou "".',
        'accuracy === true e tratado como ACC sempre acerta (null + accAlways).',
        'Tags Showdown Restricted Legendary / Sub-Legendary mapeiam para Lendario.',
        'Sprites de Pokemon usam sprite/spriteid ou URL gen5 pelo nome.',
        'Icones de item usam icon/sprite ou itemicons/{id}.png.',
        'fetch relativo so ocorre quando protocol !== file:.',
        'Em file:// o loader injeta scripts locais classicos se existirem na pasta.'
      ],
      runtime: {
        source: state.source,
        demoMode: state.demoMode,
        counts: {
          pokemon: state.pokemon.length,
          moves: state.moves.length,
          abilities: state.abilities.length,
          items: state.items.length
        },
        connected: state.connected.slice(),
        missing: state.missing.slice(),
        loadNotes: state.loadNotes.slice(),
        errors: state.errors.slice()
      }
    };
  }

  function getConnectionReport() {
    return {
      source: state.source,
      demoMode: state.demoMode,
      connected: state.connected.slice(),
      missing: state.missing.slice(),
      localFilesTried: ASSUMED_LOCAL_SCRIPTS.concat(['pokedex.json', 'moves.json', 'abilities.json', 'items.json']),
      windowKeys: ASSUMED_WINDOW_KEYS,
      counts: {
        pokemon: state.pokemon.length,
        moves: state.moves.length,
        abilities: state.abilities.length,
        items: state.items.length
      },
      loadNotes: state.loadNotes.slice()
    };
  }

  global.DexData = {
    TYPES: TYPES.slice(),
    STAT_KEYS: STAT_KEYS.slice(),
    ABILITY_MOVE_INTERACTIONS: ABILITY_MOVE_INTERACTIONS,
    HAZARD_MOVE_FILTERS: HAZARD_MOVE_FILTERS,
    moveMatchesHazard: moveMatchesHazard,
    ITEM_USAGE_LIST: ITEM_USAGE_LIST,
    searchItemsByUsage: searchItemsByUsage,

    MOVE_FLAG_TAGS: MOVE_FLAG_TAGS,
    load: load,
    getSnapshot: getSnapshot,
    getPokemon: function () { return state.pokemon.slice(); },
    getMoves: function () { return state.moves.slice(); },
    getAbilities: function () { return state.abilities.slice(); },
    getItems: function () { return state.items.slice(); },
    loadItemUsage: loadItemUsage,
    getItemUsageReport: getItemUsageReport,
    USAGE_FORMATS: USAGE_FORMATS.slice(),
    USAGE_RATINGS: USAGE_RATINGS.slice(),
    isDemoMode: function () { return state.demoMode; },
    getSource: function () { return state.source; },
    getAssumptionsReport: getAssumptionsReport,
    getConnectionReport: getConnectionReport,
    getPokemonById: findPokemon,
    getMoveById: findMove,
    getLearnset: getLearnset,
    getForms: getForms,
    getEvolutionLine: getEvolutionLine,
    getTypeDefenses: getTypeDefenses,
    listDefaultForms: function () {
      return state.pokemon.filter(function (entry) { return entry && entry.defaultForm !== false; });
    },
    moveMatchesInteraction: moveMatchesInteraction,
    normalizeSearch: normalizeSearch,
    toId: toId,
    adaptPokemon: adaptPokemon,
    adaptMove: adaptMove,
    adaptAbility: adaptAbility,
    adaptItem: adaptItem
  };
})(window);
