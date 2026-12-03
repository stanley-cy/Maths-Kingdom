/**
 * 16x16 Pixel Art Sprite & Backdrop Engine
 * Renders ASCII pixel-grid matrices + 3-star evolved crowns/auras + pixel region backdrops.
 */
(function (global) {
  const MathRPG = (global.MathRPG = global.MathRPG || {});
  const spriteCache = {};
  const backdropCache = {};

  const PALETTES = {
    flame_pup: { '.': null, K: '#1f1624', O: '#ff6b2b', L: '#ff9f43', Y: '#ffd93d', W: '#fff5e4', R: '#d63031' },
    aqua_turtle: { '.': null, K: '#132036', B: '#38bdf8', D: '#0284c7', G: '#10b981', T: '#047857', Y: '#fde047', W: '#ffffff' },
    leaf_sprout: { '.': null, K: '#14261c', G: '#4ade80', D: '#16a34a', L: '#bbf7d0', B: '#854d0e', P: '#f472b6', W: '#ffffff' },
    star_owl: { '.': null, K: '#1e1633', P: '#a855f7', D: '#7e22ce', Y: '#facc15', L: '#fef08a', W: '#ffffff' },
    spark_fox: { '.': null, K: '#261812', Y: '#fbbf24', O: '#f59e0b', W: '#fffbeb', R: '#ef4444', B: '#38bdf8' },
    frost_slime: { '.': null, K: '#13283d', C: '#67e8f9', B: '#06b6d4', D: '#0e7490', W: '#ffffff' },
    ember_drake: { '.': null, K: '#241010', R: '#ef4444', D: '#991b1b', O: '#f97316', Y: '#fde047', W: '#ffffff' },
    coral_knight: { '.': null, K: '#122130', B: '#0ea5e9', D: '#0369a1', P: '#fb7185', S: '#cbd5e1', W: '#ffffff' },
    moss_bear: { '.': null, K: '#1a2416', B: '#92400e', D: '#78350f', G: '#22c55e', L: '#86efac', W: '#ffffff' },
    sun_cat: { '.': null, K: '#291c0b', Y: '#facc15', O: '#f59e0b', L: '#fef08a', P: '#f472b6', W: '#ffffff' },
    magma_golem: { '.': null, K: '#1c1210', S: '#57534e', D: '#292524', O: '#f97316', Y: '#fde047', R: '#dc2626' },
    tide_whale: { '.': null, K: '#0c1d33', B: '#3b82f6', D: '#1d4ed8', C: '#7dd3fc', W: '#ffffff' },
    bloom_fairy: { '.': null, K: '#1c1526', P: '#f472b6', L: '#fbcfe8', G: '#4ade80', Y: '#fde047', W: '#ffffff' },
    celest_dragon: { '.': null, K: '#160d29', P: '#c084fc', D: '#7e22ce', Y: '#facc15', C: '#67e8f9', W: '#ffffff' },
    phoenix_king: { '.': null, K: '#290d0d', R: '#f43f5e', O: '#fb923c', Y: '#facc15', L: '#fef08a', W: '#ffffff' },
    cloud_sheep: { '.': null, K: '#1e293b', W: '#ffffff', L: '#e2e8f0', P: '#fbcfe8', B: '#94a3b8', Y: '#fde047' },
    thorn_dino: { '.': null, K: '#14261c', G: '#22c55e', D: '#15803d', Y: '#fde047', O: '#f97316', W: '#ffffff' },
    lava_crab: { '.': null, K: '#260e0e', R: '#dc2626', O: '#f97316', Y: '#fde047', D: '#7f1d1d', W: '#ffffff' },
    frost_wolf: { '.': null, K: '#0f172a', C: '#67e8f9', B: '#38bdf8', D: '#0284c7', W: '#ffffff' },
    thunder_bird: { '.': null, K: '#1f160a', Y: '#facc15', O: '#f59e0b', L: '#fef08a', B: '#38bdf8', W: '#ffffff' },
    gaia_titan: { '.': null, K: '#122114', G: '#16a34a', L: '#86efac', B: '#78350f', Y: '#fde047', W: '#ffffff' },

    // Enemies & Bosses
    slime_green: { '.': null, K: '#142b1c', G: '#84cc16', D: '#4d7c0f', L: '#d9f99d', W: '#ffffff', R: '#ef4444' },
    acorn_gob: { '.': null, K: '#231710', B: '#a16207', D: '#713f12', G: '#65a30d', Y: '#fde047', W: '#ffffff', R: '#dc2626' },
    crab_pinch: { '.': null, K: '#2b1215', R: '#f43f5e', D: '#be123c', O: '#fb923c', W: '#ffffff' },
    bat_shadow: { '.': null, K: '#110d1c', P: '#6366f1', D: '#3730a3', L: '#a5b4fc', R: '#f43f5e', W: '#ffffff' },
    lava_imp: { '.': null, K: '#240b0b', R: '#ef4444', D: '#991b1b', O: '#fb923c', Y: '#fde047', W: '#ffffff' },
    ice_wisp: { '.': null, K: '#0c1c2e', C: '#a5f3fc', B: '#38bdf8', D: '#0369a1', W: '#ffffff' },
    boss_golem: { '.': null, K: '#1c1917', S: '#78716c', D: '#44403c', L: '#a8a29e', Y: '#facc15', G: '#22c55e', R: '#ef4444' },
    boss_treant: { '.': null, K: '#140c06', B: '#78350f', D: '#451a03', G: '#16a34a', L: '#4ade80', Y: '#facc15', R: '#f97316', W: '#ffffff' },
    boss_kraken: { '.': null, K: '#18102b', P: '#ec4899', D: '#9d174d', L: '#f9a8d4', Y: '#fde047', W: '#ffffff', R: '#ef4444' },
    boss_titan: { '.': null, K: '#1c0a06', S: '#44403c', D: '#292524', O: '#f97316', R: '#dc2626', Y: '#fde047', W: '#ffffff' },
    boss_overlord: { '.': null, K: '#0f071c', P: '#9333ea', D: '#581c87', Y: '#facc15', R: '#ef4444', W: '#ffffff', L: '#c084fc' },
    skeleton_knight: { '.': null, K: '#111827', W: '#f8fafc', L: '#cbd5e1', S: '#64748b', R: '#ef4444', Y: '#facc15' },
    venom_spider: { '.': null, K: '#140c1c', P: '#7e22ce', D: '#4c1d95', G: '#84cc16', R: '#f43f5e', W: '#ffffff' },
    thunder_harpy: { '.': null, K: '#1c1608', Y: '#facc15', O: '#f59e0b', B: '#38bdf8', L: '#fef08a', R: '#ef4444', W: '#ffffff' },
    magma_wyrm: { '.': null, K: '#240b06', R: '#dc2626', D: '#7f1d1d', O: '#f97316', Y: '#fde047', W: '#ffffff' },

    // Pixel Items
    item_candy: { '.': null, K: '#1f1024', P: '#f472b6', L: '#fbcfe8', Y: '#fde047', W: '#ffffff' },
    item_potion: { '.': null, K: '#1c1218', R: '#f43f5e', L: '#fda4af', G: '#cbd5e1', B: '#92400e', W: '#ffffff' },
    item_charm: { '.': null, K: '#0f1c2e', B: '#38bdf8', D: '#0284c7', Y: '#facc15', W: '#ffffff' },
    item_shards: { '.': null, K: '#1a102e', P: '#c084fc', C: '#67e8f9', Y: '#fde047', W: '#ffffff' },
    item_gold: { '.': null, K: '#291a03', Y: '#facc15', O: '#d97706', L: '#fef08a', W: '#ffffff' },
    item_gem: { '.': null, K: '#0c1e30', B: '#38bdf8', D: '#0284c7', C: '#bae6fd', W: '#ffffff' },

    // 5 New Critters (including Mythic!)
    sand_fox: { '.': null, K: '#261a0e', Y: '#fcd34d', O: '#d97706', L: '#fef3c7', B: '#38bdf8', W: '#ffffff' },
    star_moth: { '.': null, K: '#1a102b', P: '#e879f9', L: '#fae8ff', Y: '#facc15', D: '#86198f', W: '#ffffff' },
    shadow_cat: { '.': null, K: '#090712', P: '#6366f1', D: '#312e81', Y: '#fde047', R: '#f43f5e', W: '#ffffff' },
    chrono_owl: { '.': null, K: '#1e102e', Y: '#facc15', C: '#67e8f9', P: '#c084fc', L: '#fef08a', W: '#ffffff' },
    omega_drake: { '.': null, K: '#1f0808', R: '#f43f5e', Y: '#facc15', O: '#fb923c', C: '#67e8f9', W: '#ffffff' },

    // Equippable Pixel Relics
    relic_hat: { '.': null, K: '#161129', P: '#7c3aed', L: '#a78bfa', Y: '#facc15', W: '#ffffff' },
    relic_ring: { '.': null, K: '#291506', Y: '#facc15', O: '#f97316', R: '#ef4444', W: '#ffffff' },
    relic_shell: { '.': null, K: '#0d211c', G: '#10b981', L: '#6ee7b7', Y: '#fde047', W: '#ffffff' },
    relic_clover: { '.': null, K: '#0e2412', G: '#22c55e', L: '#86efac', D: '#15803d', Y: '#fde047' },

    // 14 Additional Critter Variant Palettes (Total 40 Critters!)
    shadow_pup: { '.': null, K: '#090712', O: '#6366f1', L: '#a5b4fc', Y: '#facc15', W: '#ffffff', R: '#f43f5e' },
    glacier_turtle: { '.': null, K: '#0c1e30', B: '#e0f2fe', D: '#0284c7', G: '#38bdf8', T: '#0369a1', Y: '#ffffff', W: '#ffffff' },
    golden_owl: { '.': null, K: '#261704', P: '#facc15', D: '#d97706', Y: '#fef08a', L: '#ffffff', W: '#ffffff' },
    crystal_slime: { '.': null, K: '#1e102e', C: '#f472b6', B: '#c084fc', D: '#7e22ce', W: '#ffffff' },
    inferno_bear: { '.': null, K: '#260c0c', B: '#dc2626', D: '#7f1d1d', G: '#f97316', L: '#fde047', W: '#ffffff' },
    cyber_cat: { '.': null, K: '#081c24', Y: '#22d3ee', O: '#0891b2', L: '#cffafe', P: '#f43f5e', W: '#ffffff' },
    void_dragon: { '.': null, K: '#090514', P: '#4c1d95', D: '#1e1b4b', Y: '#f43f5e', C: '#a855f7', W: '#ffffff' },
    emerald_drake: { '.': null, K: '#0d2114', R: '#22c55e', D: '#15803d', O: '#86efac', Y: '#fde047', W: '#ffffff' },
    solar_wolf: { '.': null, K: '#261306', C: '#fde047', B: '#f59e0b', D: '#d97706', W: '#ffffff' },
    starlight_fairy: { '.': null, K: '#19102e', P: '#67e8f9', L: '#e0f2fe', G: '#facc15', Y: '#fde047', W: '#ffffff' },
    obsidian_golem: { '.': null, K: '#09090b', S: '#27272a', D: '#18181b', O: '#a855f7', Y: '#e879f9', R: '#c084fc' },
    frost_phoenix: { '.': null, K: '#0b1e2e', R: '#38bdf8', O: '#7dd3fc', Y: '#e0f2fe', L: '#ffffff', W: '#ffffff' },
    prism_fox: { '.': null, K: '#1e0f2b', Y: '#f472b6', O: '#c084fc', L: '#67e8f9', B: '#facc15', W: '#ffffff' },
    coral_dino: { '.': null, K: '#0c1f2e', G: '#06b6d4', D: '#0e7490', Y: '#f472b6', O: '#fbcfe8', W: '#ffffff' },
  };

  const GRID_ALIAS = {
    shadow_pup: 'crit_bunny',
    glacier_turtle: 'crit_penguin',
    golden_owl: 'crit_griffin',
    crystal_slime: 'crit_ghost',
    inferno_bear: 'crit_beetle',
    cyber_cat: 'crit_frog',
    void_dragon: 'crit_octopus',
    emerald_drake: 'crit_unicorn',
  };

  const GRIDS = {
    flame_pup: [
      '....KK....KK....',
      '...KLLK..KLLK...',
      '...KORKKKKROK...',
      '..KOOOOOOOOOOK..',
      '..KOOWKOOOWKOK..',
      '..KOOOKKKKOOOK..',
      '..KOOYYYYYYOOK..',
      '...KKYYYYYYKK...',
      '..KOOYYYYYYOOK.K',
      '.KOOOYKYYKYOOOKY',
      '.KOOOKYYYYKOOORY',
      '..KK.KOOOOOKKOY.',
      '.....KO..OK..K..',
      '.....KO..OK.....',
      '....KKK..KKK....',
      '................',
    ],
    aqua_turtle: [
      '................',
      '.....KKKKKK.....',
      '...KKGGGGGGKK...',
      '..KGGTTTTTTGGK..',
      '.KGGTTGGGGTTGGK.',
      '.KGTGGGGGGGGTGK.',
      'KBBKTTTTTTTTKBBK',
      'KBWKGGGGGGGGKBBK',
      'KBBKYYYYYYYYKBBK',
      '.KKKYYYYYYYYKKK.',
      '..KBBBBBBBBBBK..',
      '..KBK.KBBK.KBK..',
      '..KKK.KDDK.KKK..',
      '......KKKK......',
      '................',
      '................',
    ],
    leaf_sprout: [
      '......KKKK......',
      '....KKLLLLKK....',
      '...KGGDDDDGGK...',
      '....KKKBBKKK....',
      '......KBBK......',
      '....KKGGGGKK....',
      '...KGGGGGGGGK...',
      '..KGGWKGGKWGKK..',
      '..KGGPKGGKPGGK..',
      '..KGGGGKKGGGGK..',
      '...KGGGGGGGGK...',
      '...KGGDDDDGGK...',
      '....KGG..GGK....',
      '....KDD..DDK....',
      '....KKK..KKK....',
      '................',
    ],
    star_owl: [
      '...KK......KK...',
      '..KYYK....KYYK..',
      '..KPPKKKKKKPPK..',
      '.KPPPPPPPPPPPPK.',
      '.KPWWKPPPPKWWPK.',
      '.KPWKKPYYPKKWPK.',
      '.KPPPPKYYKPPPPK.',
      '..KPPPLLLLPPPK..',
      '..KPPYYYYYYPPK..',
      '.KDDPYYYYYYPDDK.',
      '.KDDPPPPPPPPDDK.',
      '..KKKPPPPPPKKK..',
      '....KYY..YYK....',
      '....KKK..KKK....',
      '................',
      '................',
    ],
    spark_fox: [
      '..KK........KK..',
      '.KYYK......KYYK.',
      '.KOYKK....KKYOK.',
      '..KYYYYYYYYYYK..',
      '..KYWKYYYYKWYK..',
      '..KYYYKYYKYYYK..',
      '...KYYWWWWYYK...',
      '..KOOYYYYYYOOKK.',
      '.KOOOYWWWWYOOYKK',
      '.KOOOKYYYYKOOYYK',
      '..KK.KYYYYK.KKK.',
      '.....KY..YK.....',
      '.....KO..OK.....',
      '....KKK..KKK....',
      '................',
      '................',
    ],
    frost_slime: [
      '................',
      '......KKKK......',
      '....KKCCCCKK....',
      '...KCCWWWWCCK...',
      '..KCCCCCCCCCCK..',
      '..KCCBBBBBBCCK..',
      '.KCBWKBBBBKWBCK.',
      '.KCBBKBBBBKBBCK.',
      '.KBBBBBBBBBBBBK.',
      '.KBBBDDDDDDBBBK.',
      '.KDDDDDDDDDDDDK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
      '................',
      '................',
    ],
    ember_drake: [
      '...KK......KK...',
      '..KYYK....KYYK..',
      '..KRRKKKKKKRRK..',
      '.KRRRRRRRRRRRRK.',
      '.KRRWKRRRRKWRRK.',
      '.KRRRRKYYKRRRRK.',
      'KDRRRYYYYYYRRRDK',
      'KDDKRRYYYYRRKDDK',
      '.KK.KRRRRRRK.KK.',
      '....KROOOORK..KY',
      '....KRYYYYRK.KOY',
      '....KRRRRRRKKRK.',
      '.....KR..RK..K..',
      '....KKK..KKK....',
      '................',
      '................',
    ],
    coral_knight: [
      '.....KKKKKK.....',
      '....KPPPPPPK....',
      '...KKSSSSSSKK...',
      '..KSSSSSSSSSSK..',
      '..KSSKBBBBKSSK..',
      '..KSSBWKKWBSSK..',
      '...KKBBBBBBKK...',
      '.KPKKSSSSSSKKPK.',
      'KPPKSSBBBBSSKPPK',
      '.KKKSSBBBBSSKKK.',
      '....KSSSSSSK....',
      '....KDD..DDK....',
      '....KBB..BBK....',
      '...KKKK..KKKK...',
      '................',
      '................',
    ],
    moss_bear: [
      '..KKK......KKK..',
      '.KGGGK....KGGGK.',
      '.KBBBKLLLLKBBBK.',
      '..KBBBBBBBBBBK..',
      '..KBBWKBBKWBBK..',
      '..KBBBBKKBBBBK..',
      '..KBBDDDDDDBBK..',
      '.KGBBDDDDDDBBGK.',
      '.KGBBBBBBBBBBGK.',
      '.KBBBBBBBBBBBBK.',
      '..KBBBBBBBBBBK..',
      '...KBB....BBK...',
      '...KDD....DDK...',
      '...KKK....KKK...',
      '................',
      '................',
    ],
    sun_cat: [
      '..KK........KK..',
      '.KYYK......KYYK.',
      '.KYYKKLLLLKKYYK.',
      '..KYYYYYYYYYYK..',
      '..KYYWKYYKWYYK..',
      '..KYYPKYYKPYYK..',
      '...KKYYYYYYKK...',
      '..KOOYYYYYYOOK..',
      '..KOOLLLLLLOOK.K',
      '...KKYYYYYYKK.KY',
      '.....KY..YK..KO.',
      '.....KY..YK..K..',
      '....KKK..KKK....',
      '................',
      '................',
      '................',
    ],
    magma_golem: [
      '....KKKKKKKK....',
      '...KSSSSSSSSK...',
      '..KSSOOOOOOSSK..',
      '.KSSOYYYYYYOSSK.',
      '.KSSKRKSSKRKSSK.',
      '.KSSSSKSSKSSSSK.',
      'KKSSSOOOOOOSSSKK',
      'KDDKSSYYYYSSKDDK',
      'KDDKSSOOOOSSKDDK',
      '.KK.KSSSSSSK.KK.',
      '....KDD..DDK....',
      '....KSS..SSK....',
      '...KKKK..KKKK...',
      '................',
      '................',
      '................',
    ],
    tide_whale: [
      '................',
      '.....KKKKKK.....',
      '...KKBBBBBBKK...',
      '..KBBBBBBBBBBK..',
      '.KBBCCBBBBBBBBK.',
      '.KBBWWKBBBBBBBK.',
      'KBBBBBBBBBBBBBBK',
      'KBBBBBBBBBBBBBBK',
      '.KCCCCCCCCCCCCK.',
      '..KCCCCCCCCCCK..',
      '...KKDDDDDDKK...',
      '.....KDD..KK....',
      '....KK..........',
      '................',
      '................',
      '................',
    ],
    bloom_fairy: [
      '.....KKKKKK.....',
      '...KKPPPPPPKK...',
      '..KPPPLLLLPPPK..',
      '..KPPWKPPKWPPK..',
      '.KLLKPPPPPPKLLK.',
      'KLLLKPPYYPPKLLLK',
      '.KLLKGGGGGGKLLK.',
      '..KKKGGGGGGKKK..',
      '....KGGYYGGK....',
      '...KGGGGGGGGK...',
      '....KGG..GGK....',
      '....KKK..KKK....',
      '................',
      '................',
      '................',
      '................',
    ],
    celest_dragon: [
      '..KK........KK..',
      '.KYYK.KKKK.KYYK.',
      '..KPPKCCCCKPPK..',
      '.KPPPPPPPPPPPPK.',
      'KCCKPPWKKWPPKCCK',
      'KCCKPPPPPPPPKCCK',
      '.KKKPPYYYYPPKKK.',
      '..KDDPYYYYPDDK..',
      '.KDDKPPPPPPKDDK.',
      '.KK..KPPPPK..KK.',
      '....KPC..CPK..KY',
      '....KPP..PPKKPK.',
      '...KKKK..KKKK...',
      '................',
      '................',
      '................',
    ],
    phoenix_king: [
      '......KKKK......',
      '....KKYYYYKK....',
      '..KKOORRRROOKK..',
      '.KYYORRRRRROYYK.',
      'KYYKRRWKKWRRKYYK',
      'KOOKRRRRRRRRKOOK',
      '.KRRKROYYORKRRK.',
      '..KKKRYYYYRKKK..',
      '....KROOOORK....',
      '...KRRYYYYRRK...',
      '..KYYKRRRRKYYK..',
      '..KK..KYYK..KK..',
      '......KKKK......',
      '................',
      '................',
      '................',
    ],
    slime_green: [
      '................',
      '.....KKKKKK.....',
      '...KKLLLLLLKK...',
      '..KLLGGGGGGLLK..',
      '.KGGGGGGGGGGGGK.',
      '.KGGWKGGGGKWGGK.',
      '.KGGRKGGGGKRGGK.',
      '.KGGGGGGGGGGGGK.',
      '.KGGDDDDDDDDGGK.',
      '.KDDDDDDDDDDDDK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    acorn_gob: [
      '......KKKK......',
      '.....KDDDDK.....',
      '...KKDDDDDDKK...',
      '..KBBBBBBBBBBK..',
      '..KKKKKKKKKKKK..',
      '...KGGGGGGGGK...',
      '..KGGWKGGKWGGK..',
      '..KGGRKGGKRGGK..',
      '..KGGGGKKGGGGK..',
      '...KGGYYYYGGK...',
      '...KGGGGGGGGK...',
      '....KGG..GGK....',
      '....KDD..DDK....',
      '....KKK..KKK....',
      '................',
      '................',
    ],
    crab_pinch: [
      '.KK..........KK.',
      'KRRK........KRRK',
      'KROK..KKKK..KORK',
      '.KRKKRRRRRRKKRK.',
      '..KKRRRRRRRRKK..',
      '..KRRWKRRKWRRK..',
      '..KRRRRRRRRRRK..',
      '.KRRROOOOOORRRK.',
      '.KDRROOOOOORRDK.',
      '..KKRRRRRRRRKK..',
      '..KRK.KRRK.KRK..',
      '.KDK..KDK..KDK..',
      '.KK...KKK...KK..',
      '................',
      '................',
      '................',
    ],
    bat_shadow: [
      '................',
      '...KK......KK...',
      '..KPPK....KPPK..',
      '.KPPPPKKKKPPPPK.',
      'KDDPPPPPPPPPPDDK',
      'KDDKPPWKPPWKPPDK',
      'KDK.KPPRKPRK.KDK',
      'KK..KPPPPPPK..KK',
      '....KPPWWPPK....',
      '.....KPPPPK.....',
      '.....KDDDDK.....',
      '....KK....KK....',
      '................',
      '................',
      '................',
      '................',
    ],
    // 8 New Distinct 16x16 Critter Silhouettes
    crit_penguin: [
      '.....KKKKKK.....',
      '....KOOOOOOK....',
      '...KOOWKKWOOK...',
      '...KOOYYYYOOK...',
      '..KOOOWWWWOOOK..',
      '.KDOOWWWWWWOODK.',
      '.KDOOWWWWWWOODK.',
      '.KDOOWWWWWWOODK.',
      '..KKOWWWWWWORK..',
      '....KOOOOOOK....',
      '....KYK..KYK....',
      '...KYYK..KYYK...',
      '................',
      '................',
      '................',
      '................',
    ],
    crit_frog: [
      '..KKK......KKK..',
      '.KOWOK....KOWOK.',
      '.KOGOKKKKKKOGOK.',
      '..KOOOOOOOOOOK..',
      '.KOOORRRRRROOOK.',
      'KOOOOKKKKKKOOOOK',
      'KOOLLLLLLLLLLOOK',
      '.KOOLLLLLLLLLOOK',
      '.KDDKOOOOOOKDDK.',
      'KDDK.KOOOOOK.KDD',
      'KKK..KDD.DDK..KK',
      '.....KKK.KKK....',
      '................',
      '................',
      '................',
      '................',
    ],
    crit_unicorn: [
      '.......KYK......',
      '......KYYK......',
      '...KKKYYYYKK....',
      '..KLLLLLLLLLK...',
      '.KLOWKLLLLLLLK..',
      '.KLLLLLLLLLLLK..',
      '..KKKLLLLLLLLK..',
      '....KOOOOOOLLK..',
      '...KOOOOOOOOOK..',
      '...KOOOOOOKDDK..',
      '....KO..OK......',
      '....KO..OK......',
      '....KK..KK......',
      '................',
      '................',
      '................',
    ],
    crit_beetle: [
      '..KK........KK..',
      '...KK.KKKK.KK...',
      '...KKOOOOOOKK...',
      '..KOOOOOOOOOOK..',
      '..KOWKOOOOKWOK..',
      '.KDDDDDDDDDDDDK.',
      '.KDOYOOOOOOYODK.',
      '.KDOOOOOOOOODDK.',
      '.KDDDDDDDDDDDDK.',
      'KDK.KDDDDDDK.KDK',
      '.K..KDK..KDK..K.',
      '....KK....KK....',
      '................',
      '................',
      '................',
      '................',
    ],
    crit_bunny: [
      '...KK......KK...',
      '...KLK....KLK...',
      '...KLK....KLK...',
      '...KOK....KOK...',
      '..KOOOKKKKOOOK..',
      '..KOOWKOOOWKOK..',
      '..KOOOPKKPOOK...',
      '...KOOLLLLOOOK..',
      '..KOOLLLLLLLOOK.',
      '..KOOOOOOOOOOOK.',
      '...KKOOOOOOKK...',
      '....KO....OK....',
      '...KKK....KKK...',
      '................',
      '................',
      '................',
    ],
    crit_griffin: [
      '..KK........KK..',
      '.KYYK......KYYK.',
      '..KYYKKKKKKYYK..',
      '.KYYYYWKKWYYYYK.',
      '.KYYYYKYYKYYYYK.',
      'KLLKKYYYYYYKKLLK',
      'KLLLKOOOOOOKLLLK',
      '.KKKOOOOOOOOOKKK',
      '...KOOOOOOOOOK..',
      '....KOO..OOK....',
      '....KYK..KYK....',
      '...KKK....KKK...',
      '................',
      '................',
      '................',
      '................',
    ],
    crit_octopus: [
      '....KKKKKKKK....',
      '..KKOOOOOOOOOK..',
      '.KOOLLLLLLLLLOOK',
      '.KOOOOOOOOOOOOOK',
      '.KOOWKOOOOOKWOOK',
      '.KOOOOOOOOOOOOOK',
      '..KKOOOOOOOOOKK.',
      '..KOKOKKKKOKOK..',
      '.KOK.KOKKOK.KOK.',
      '.KK..KK..KK..KK.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    crit_ghost: [
      '.....KKKKKK.....',
      '...KKLLLLLLKK...',
      '..KLLLLLLLLLLK..',
      '.KLLWKKLLKKWLLK.',
      '.KLLRKKLLKKRLLK.',
      '.KLLLLLLLLLLLLK.',
      '.KLLLLPPPPPLLLK.',
      '.KLLLLLLLLLLLLK.',
      '.KLLKKKKKKKKLLK.',
      '.KLK.KLLK.KLK...',
      '.KK...KK...KK...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],

    // 4 New Fierce 16x16 Monsters
    skeleton_knight: [
      '....KKKKKKKK....',
      '...KWWWWWWWWK...',
      '..KWWKRKKRKWWK..',
      '..KWWWWWWWWWWK..',
      '...KKWKKKKWKK...',
      '..KSSSSSSSSSSK..',
      '.KSSYYYYYYYYSSK.',
      'KSSKSSSSSSSSKSSK',
      'KWK.KSSSSSSK.KWK',
      '.K..KSS..SSK..K.',
      '....KWW..WWK....',
      '...KKKK..KKKK...',
      '................',
      '................',
      '................',
      '................',
    ],
    venom_spider: [
      '....KKKKKKKK....',
      '..KKPPPPPPPPKK..',
      '.KPPGGGGGGGGPPK.',
      '.KPGGRKPPKRGGPK.',
      'KKPPPPPPPPPPPPKK',
      'KPKKPPDDDDPPKKPK',
      'KP.KDDDDDDDDK.PK',
      'K..KDK.KK.KDK..K',
      '...KK......KK...',
      '..KK........KK..',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    thunder_harpy: [
      '..KK........KK..',
      '.KYYK.KKKK.KYYK.',
      'KLLKKYYYYYYKKLLK',
      'KLLKYRKYYKRYKLLK',
      '.KK.KYYYYYYK.KK.',
      '...KYYBBBBYYK...',
      '..KYYBBBBBBYYK..',
      '..KYYKYYYYKYYK..',
      '...KK.KYYK.KK...',
      '.....KY..YK.....',
      '....KK....KK....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    magma_wyrm: [
      '..KK........KK..',
      '.KYYK......KYYK.',
      '..KRRKKKKKKRRK..',
      '.KRRRRRRRRRRRRK.',
      'KDRRWKRRRRKWRRDK',
      'KDRRRRYYYYRRRRDK',
      '.KKRROOOOOORRRK.',
      '..KDRROOOORRDK..',
      '...KKRRRRRRKK...',
      '....KROOOORK..KY',
      '....KRYYYYRK.KOY',
      '....KK....KK.KK.',
      '................',
      '................',
      '................',
      '................',
    ],

    // 5 Massive Fierce 24x24 Bosses
    boss_golem: [
      '......KKKKKKKKKKKK......',
      '....KKYYYYYYYYYYYYKK....',
      '....KYGYKYYYYYYKYGYK....',
      '...KKKKKKKKKKKKKKKKKK...',
      '..KLLLLLLLLLLLLLLLLLLK..',
      '.KLLSSSSSSSSSSSSSSSSLLK.',
      '.KLSSSRRKSSSSSSKRRSSSLK.',
      '.KLSSSRRKSSSSSSKRRSSSLK.',
      '.KLSSSSSSSSSSSSSSSSSSLK.',
      'KKLSSSDDDDDDDDDDDDSSLKK.',
      'KSSSDDDGGGGGGGGGGDDDSSSK',
      'KSSSDDGGGGGGGGGGGGDDSSSK',
      'KSSSDDDDDDDDDDDDDDDDSSSK',
      'KDDKSSSDDDDDDDDDDSSSKDDK',
      'KDDKSSSDDYYYYYYDDSSSKDDK',
      '.KK.KSSSDDDDDDDDSSSK.KK.',
      '....KSSSSSSSSSSSSSSK....',
      '....KDDDDK....KDDDDK....',
      '...KSSSSK......KSSSSK...',
      '...KDDDDK......KDDDDK...',
      '..KKKKKKK......KKKKKKK..',
      '........................',
      '........................',
      '........................',
    ],
    boss_treant: [
      '..KK....KKKKKKKK....KK..',
      '.KGGK.KKGGGGGGGGKK.KGGK.',
      'KGGGGKGGLLLLLLLLGGKGGGGK',
      '.KKGGGGGGGGGGGGGGGGGGKK.',
      '...KKBBBBBBBBBBBBBBKK...',
      '..KBBBBBBBBBBBBBBBBBBK..',
      '..KBBBRRKBBBBBBKRRBBBK..',
      '..KBBBRRKBBBBBBKRRBBBK..',
      '..KBBBBBBYYYYYYBBBBBBK..',
      '.KDBBBBBKWKKKKWKBBBBBDK.',
      'KDDKBBBBBBBBBBBBBBBBKDDK',
      'KGGKBBBBDDDDDDDDBBBBKGGK',
      '.KK.KBBBDDDDDDDDBBBK.KK.',
      '....KBBBBBBBBBBBBBBK....',
      '....KBBBDDBBBBBDDBBK....',
      '...KBBBBK......KBBBBK...',
      '..KDDDDK........KDDDDK..',
      '..KKKKKK........KKKKKK..',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
    boss_kraken: [
      '......KKKKKKKKKKKK......',
      '....KKYYYYYYYYYYYYKK....',
      '...KKPPPPPPPPPPPPPPKK...',
      '..KPPPPLLLLLLLLLLPPPPK..',
      '.KPPPPPPPPPPPPPPPPPPPPK.',
      '.KPPPWWKPPPPPPPPKWWPPPK.',
      '.KPPPWRKPPPPPPPPKRWPPPK.',
      '.KPPPPPPPPPPPPPPPPPPPPK.',
      '..KPPPPPPYYYYYYPPPPPPK..',
      '..KKPPPPPDDDDDDPPPPPKK..',
      '.KPPKPPPPPPPPPPPPPPKPPK.',
      'KPPK.KPPKPPKKPPKPPK.KPPK',
      'KPK..KPPKPPKKPPKPPK..KPK',
      'KDK..KDK.KPKKPK.KDK..KDK',
      '.KK..KK..KDK.KD..KK..KK.',
      '.........KK..KK.........',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
    boss_titan: [
      '.KK...KKKKKKKKKKKK...KK.',
      'KYYK.KSSSSSSSSSSSSK.KYYK',
      '.KSSKSSOOOOOOOOOOSSKSSK.',
      '..KSSSOYYYYYYYYYYOSSSK..',
      '..KSSSRRKSSSSSSKRRSSSK..',
      '..KSSSRRKSSSSSSKRRSSSK..',
      '..KSSSSSSOOOOOOSSSSSSK..',
      'KKSSSSOOOOOOOOOOOOSSSSKK',
      'KDDKSSOOYYYYYYYYOOSSKDDK',
      'KDDKSSOOOOOOOOOOOOSSKDDK',
      'KDDKSSSOOOOOOOOOOSSSKDDK',
      '.KK.KSSSSSSSSSSSSSSK.KK.',
      '....KSSSSK....KSSSSK....',
      '....KOOOK......KOOOK....',
      '...KDDDDK......KDDDDK...',
      '..KKKKKKK......KKKKKKK..',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
    boss_overlord: [
      'KK....KKKKKKKKKKKK....KK',
      'KYYKKKYYYYYYYYYYYYKKKYYK',
      '.KKKKKKKKKKKKKKKKKKKKKK.',
      '..KPPPPPPPPPPPPPPPPPPK..',
      '.KDPPPWRRKKPPKKRRWPPPDK.',
      '.KDPPPWRRKKPPKKRRWPPPDK.',
      '.KDPPPPPPPYYYYPPPPPPPDK.',
      '..KKPPPPPPKKKKPPPPPPKK..',
      'KYYKPPPPYYYYYYYYPPPPKYYK',
      'KPPKPPPPYYYYYYYYPPPPKPPK',
      'KDPKPPPPPPPPPPPPPPPPKPDK',
      '.KKKDDDDPPPPPPPPDDDDKKK.',
      '...KDDDDPPPPPPPPDDDDK...',
      '...KDDDDK......KDDDDK...',
      '..KPPPPK........KPPPPK..',
      '..KKKKKK........KKKKKK..',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
    cloud_sheep: [
      '....KKKKKKKK....',
      '..KKWWWWWWWWKK..',
      '.KWWWWWWWWWWWWK.',
      'KWWWKPPPPPPKWWWK',
      'KWWKPPWKPKWPKWWK',
      'KWWKPPPPPPPPKWWK',
      '.KWWKKKKKKKKWWK.',
      '.KWWWWLLLLWWWWK.',
      '..KWWWWWWWWWWK..',
      '...KKWWWWWWKK...',
      '....KBB..BBK....',
      '....KKK..KKK....',
      '................',
      '................',
      '................',
      '................',
    ],
    thorn_dino: [
      '....KK.KK.......',
      '...KYYKYYK......',
      '..KGGGGGGGKK....',
      '.KGGGGGGGGGGK...',
      '.KGGWKGGGGGGK...',
      '.KGGGGGGGGGGK...',
      '..KKKGGGGGGGK...',
      '..KYYKGGGGGGKK..',
      '.KYYKGGGGGGGGGK.',
      '..KK.KGGGGGGGDK.',
      '.....KGGDDDDGGK.',
      '.....KGG....GGK.',
      '....KKK....KKK..',
      '................',
      '................',
      '................',
    ],
    lava_crab: [
      '.KK..........KK.',
      'KYYK........KYYK',
      'KOOK..KKKK..KOOK',
      '.KRKKRRRRRRKKRK.',
      '..KKRRRRRRRRKK..',
      '..KRRWKRRKWRRK..',
      '..KRRRRRRRRRRK..',
      '.KRRROOOOOORRRK.',
      '.KDRRYYYYYYRRDK.',
      '..KKRRRRRRRRKK..',
      '..KRK.KRRK.KRK..',
      '.KDK..KDK..KDK..',
      '.KK...KKK...KK..',
      '................',
      '................',
      '................',
    ],
    frost_wolf: [
      '..KK........KK..',
      '.KCCK......KCCK.',
      '.KCWKK....KKWCK.',
      '..KCCCCCCCCCCK..',
      '..KCWKCCCCKWCK..',
      '..KCCCKWWKCCCK..',
      '...KCCWWWWCCK...',
      '..KBBBBBBBBBBKK.',
      '.KBBBBWWWWBBBBWK',
      '.KBBBKBBBBKBBBWK',
      '..KK.KBBBBK.KKK.',
      '.....KB..BK.....',
      '.....KD..DK.....',
      '....KKK..KKK....',
      '................',
      '................',
    ],
    thunder_bird: [
      '......KKKK......',
      '....KKYYYYKK....',
      '..KKYYYYYYYYKK..',
      '.KLLKYYWKYYKLLK.',
      'KLLLKYYYYYYKLLLK',
      'KYYKYYYOOYYYKYYK',
      '.KK.KYYYYYYK.KK.',
      '....KYYBBYYK....',
      '...KYYBBBBYYK...',
      '..KYYKYYYYKYYK..',
      '..KK..KYYK..KK..',
      '......KOOOK.....',
      '.....KK..KK.....',
      '................',
      '................',
      '................',
    ],
    gaia_titan: [
      '...KKKKKKKKKK...',
      '..KLLLLLLLLLLK..',
      '.KLGGGGGGGGGGGK.',
      '.KGGBBBBBBBBGGK.',
      '.KGBWKBBBBKWBKG.',
      '.KGBBBBBBBBBBKG.',
      'KKGBBYYYYYYBBGKK',
      'KBBGGGGGGGGGGGBK',
      'KBBGGGGGGGGGGGBK',
      '.KKKBBBBBBBBKKK.',
      '....KBB..BBK....',
      '....KBB..BBK....',
      '...KKKK..KKKK...',
      '................',
      '................',
      '................',
    ],
    lava_imp: [
      '..KK........KK..',
      '.KYYK......KYYK.',
      '..KRRKKKKKKRRK..',
      '..KRRRRRRRRRRK..',
      '..KRWKRRRRKWRK..',
      '..KRRRKYYKRRRK..',
      '...KKROOOORKK...',
      '..KDDKRRRRKDDK..',
      '.KDD.KRRRRK.DDK.',
      '.....KR..RK.....',
      '....KDK..KDK....',
      '....KK....KK....',
      '................',
      '................',
      '................',
      '................',
    ],
    ice_wisp: [
      '......KKKK......',
      '....KKCCCCKK....',
      '...KCCWWWWCCK...',
      '..KCCCCCCCCCCK..',
      '..KCCWKCCKWCCK..',
      '..KCCCCCCCCCCK..',
      '..KCCBBBBBBCCK..',
      '...KBBBBBBBBK...',
      '....KBBDDDBK....',
      '.....KB..BK.....',
      '....KK....KK....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    boss_overlord: [
      '..KK..KKKK..KK..',
      '.KYYKKYYYYKKYYK.',
      '..KKKKKKKKKKKK..',
      '.KPPPPPPPPPPPPK.',
      'KDPPPWRKKRWPPPDK',
      'KDPPPPKYYKPPPPDK',
      '.KKPPPPPPPPPPKK.',
      'KYYKPPYYYYPPKYYK',
      'KPPKPPYYYYPPKPPK',
      '.KKKPPPPPPPPKKK.',
      '...KDDPPPPDDK...',
      '...KDD....DDK...',
      '..KKKK....KKKK..',
      '................',
      '................',
      '................',
    ],
    item_candy: [
      '................',
      '.........KK.....',
      '........KLLK....',
      '......KKPPPK....',
      '....KKPPPPPK....',
      '...KPPWPPPPPK...',
      '..KPPWPPYYPPK...',
      '..KPPPPYYYYPK...',
      '..KPPPPPPPPK....',
      '..KLLKKKKKK.....',
      '.KLLK...........',
      '..KK............',
      '................',
      '................',
      '................',
      '................',
    ],
    item_potion: [
      '.....KKKKKK.....',
      '.....KBBBBK.....',
      '.....KGGGGK.....',
      '......KGGK......',
      '....KKGGGGKK....',
      '...KGGLLLLGGK...',
      '..KGRRRRRRRRGK..',
      '..KGRRWRRRRRGK..',
      '..KGRRRRRRRRGK..',
      '..KGRRRRRRRRGK..',
      '...KRRRRRRRRK...',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
      '................',
    ],
    item_charm: [
      '....KKKKKKKK....',
      '...KYYYYYYYYK...',
      '..KYBBBBBBBBYK..',
      '..KYBBWWWWBBYK..',
      '..KYBWWWWWWBYK..',
      '..KYBWWBBWWBYK..',
      '..KYBBBBBBBBYK..',
      '...KYBBBBBByK...',
      '....KYBBBBYK....',
      '.....KYBBYK.....',
      '......KYYK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
    ],
    item_shards: [
      '.......KK.......',
      '......KCCK......',
      '.....KCWWCK.....',
      '....KCCCCCCK....',
      '..KKCCCCCCCCKK..',
      '.KPPKCCCCCCKYYK.',
      'KPPPKCCCCCCKYYYK',
      '.KPPKCCCCCCKYYK.',
      '..KKCCCCCCCCKK..',
      '....KCCCCCCK....',
      '.....KCCCCK.....',
      '......KCCK......',
      '.......KK.......',
      '................',
      '................',
      '................',
    ],
    item_gold: [
      '.....KKKKKK.....',
      '...KKYYYYYYKK...',
      '..KYYLLLLLLYYK..',
      '.KYYLWWWWWWLYYK.',
      '.KYYLWWYYWWLYYK.',
      '.KYYLWWYYWWLYYK.',
      '.KYYLWWYYWWLYYK.',
      '.KYYLWWWWWWLYYK.',
      '..KYYOOOOOOYYK..',
      '...KKYYYYYYKK...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    item_gem: [
      '....KKKKKKKK....',
      '..KKCCCCCCCCKK..',
      '.KCCWWWWWWWWCCK.',
      'KCCWWBBBBBBWWCCK',
      'KBBBBBBBBBBBBBBK',
      '.KBBDDDDDDDDBBK.',
      '..KBBDDDDDDBBK..',
      '...KBBDDDDBBK...',
      '....KBBDDDBK....',
      '.....KBDDDK.....',
      '......KDDK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
    ],
    sand_fox: [
      '..KK........KK..',
      '.KYYK......KYYK.',
      '.KOYKK....KKYOK.',
      '..KYYYYYYYYYYK..',
      '..KYWKYYYYKWYK..',
      '..KYYYKBBKYYYK..',
      '...KYYLLLLYYK...',
      '..KOOYYYYYYOOKK.',
      '.KOOOYLLLLYOOYYK',
      '.KOOOKYYYYKOOLLK',
      '..KK.KYYYYK.KKK.',
      '.....KY..YK.....',
      '.....KO..OK.....',
      '....KKK..KKK....',
      '................',
      '................',
    ],
    star_moth: [
      '..KK........KK..',
      '.KYYK......KYYK.',
      'KPPPKK....KKPPPK',
      'KPLPPPKKKKPPPLPK',
      'KPPPPPYYYYPPPPPK',
      '.KPPPWKPPKWPPPK.',
      '.KDDPPYYYYPPDDK.',
      '..KKDPPPPPPDKK..',
      '...KPPYYYYPPK...',
      '..KLLPPPPPPPLK..',
      '...KKPPPPPPKK...',
      '.....KP..PK.....',
      '.....KK..KK.....',
      '................',
      '................',
      '................',
    ],
    shadow_cat: [
      '..KK........KK..',
      '.KPPK......KPPK.',
      '.KPPKKDDDDKKPPK.',
      '..KDDDDDDDDDDK..',
      '..KDYKDDDDKYDK..',
      '..KDDDKRRKDDDK..',
      '...KKDDDDDDKK...',
      '..KPPDDDDDDPPK..',
      '..KPPDDDDDDPPK.K',
      '...KKDDDDDDKK.KY',
      '.....KD..DK..KP.',
      '.....KD..DK..K..',
      '....KKK..KKK....',
      '................',
      '................',
      '................',
    ],
    chrono_owl: [
      '..KK.KKKKKK.KK..',
      '.KYYKCCCCCCKYYK.',
      '..KPPKKKKKKPPK..',
      '.KPPPPPPPPPPPPK.',
      '.KPWWKPPPPKWWPK.',
      '.KPCKKPYYPKKCPK.',
      '.KPPPPKYYKPPPPK.',
      '..KPPPLLLLPPPK..',
      '.KYPPYYYYYYPPYK.',
      'KYYKPYYYYYYPKYYK',
      '.KK.KPPPPPPK.KK.',
      '....KYY..YYK....',
      '....KKK..KKK....',
      '................',
      '................',
      '................',
    ],
    omega_drake: [
      '.KK...KKKK...KK.',
      'KYYK.KCCCCK.KYYK',
      '.KRRKKKKKKKKRRK.',
      'KRRRRRRRRRRRRRRK',
      'KRRWWKRRRRKWWWRK',
      'KRRRRRKYYKRRRRRK',
      'KDRRRYYYYYYRRRDK',
      '.KDDKRRYYRRKDDK.',
      '..KKKROYYORKKK..',
      '..KYYRRRRRRYYK..',
      '...KRRRRRRRRK...',
      '....KRK..KRK....',
      '....KKK..KKK....',
      '................',
      '................',
      '................',
    ],
    relic_hat: [
      '......KKKK......',
      '.....KPPPPK.....',
      '....KPPWWPPK....',
      '....KPPPPPPK....',
      '...KPPYYYYPPK...',
      '...KPPPPPPPPK...',
      '..KPPPPPPPPPPK..',
      '.KKYYYYYYYYYYKK.',
      'KPPPPPPPPPPPPPPK',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    relic_ring: [
      '.....KKKKKK.....',
      '....KRRRRRRK....',
      '...KRRWWWWWRK...',
      '...KRRRRRRRRK...',
      '....KKYYYYKK....',
      '...KYYOOOOYYK...',
      '..KYYK....KYYK..',
      '..KYK......KYK..',
      '..KYK......KYK..',
      '..KYYK....KYYK..',
      '...KYYOOOOYYK...',
      '....KKYYYYKK....',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
    ],
    relic_shell: [
      '....KKKKKKKK....',
      '..KKGGGGGGGGKK..',
      '.KGGLLLLLLLLGGK.',
      'KGGLLGGGGGGLLGGK',
      'KGGGGYYYYYYGGGGK',
      'KGGGYYGGGGYYGGGK',
      'KGGGGGGGGGGGGGGK',
      '.KGGGGGGGGGGGGK.',
      '..KKGGGGGGGGKK..',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    relic_clover: [
      '...KKKK..KKKK...',
      '..KLLLLKKLLLLK..',
      '.KLGGGGLKGGGGLK.',
      '.KGGGGGGGGGGGGK.',
      '..KKGGGYYGGGKK..',
      '.KGGGYYYYYYGGGK.',
      'KGGGGGGGGGGGGGGK',
      '.KDDDDGGGGDDDDK.',
      '..KKKK.KDK.KKKK.',
      '.......KDK......',
      '.......KDK......',
      '......KKK.......',
      '................',
      '................',
      '................',
      '................',
    ],
  };

  const THEME_PALETTES = {
    crimson: { '.': null, K: '#240a0a', O: '#ef4444', R: '#dc2626', L: '#fca5a5', Y: '#fde047', G: '#fb923c', T: '#991b1b', B: '#f87171', D: '#7f1d1d', P: '#f43f5e', C: '#fed7aa', S: '#7f1d1d', W: '#ffffff' },
    azure:   { '.': null, K: '#0a1829', O: '#38bdf8', R: '#0284c7', L: '#bae6fd', Y: '#fef08a', G: '#22d3ee', T: '#0369a1', B: '#60a5fa', D: '#1e3a8a', P: '#818cf8', C: '#a5f3fc', S: '#334155', W: '#ffffff' },
    verdant: { '.': null, K: '#0d2114', O: '#22c55e', R: '#16a34a', L: '#bbf7d0', Y: '#fde047', G: '#4ade80', T: '#15803d', B: '#84cc16', D: '#14532d', P: '#a3e635', C: '#d9f99d', S: '#3f6212', W: '#ffffff' },
    solar:   { '.': null, K: '#261704', O: '#facc15', R: '#f59e0b', L: '#fef9c3', Y: '#fffbeb', G: '#fbbf24', T: '#d97706', B: '#fb923c', D: '#b45309', P: '#fde047', C: '#fef08a', S: '#78350f', W: '#ffffff' },
    shadow:  { '.': null, K: '#07050f', O: '#6366f1', R: '#4338ca', L: '#c7d2fe', Y: '#f43f5e', G: '#4f46e5', T: '#312e81', B: '#818cf8', D: '#1e1b4b', P: '#a855f7', C: '#e879f9', S: '#27272a', W: '#ffffff' },
    crystal: { '.': null, K: '#180e29', O: '#e879f9', R: '#c084fc', L: '#fae8ff', Y: '#67e8f9', G: '#f472b6', T: '#9333ea', B: '#a855f7', D: '#6b21a8', P: '#fbcfe8', C: '#a5f3fc', S: '#581c87', W: '#ffffff' },
    storm:   { '.': null, K: '#0f172a', O: '#22d3ee', R: '#06b6d4', L: '#cffafe', Y: '#facc15', G: '#38bdf8', T: '#0e7490', B: '#0ea5e9', D: '#164e63', P: '#7dd3fc', C: '#fef08a', S: '#475569', W: '#ffffff' },
    royal:   { '.': null, K: '#1c0f24', O: '#a855f7', R: '#7e22ce', L: '#f3e8ff', Y: '#facc15', G: '#c084fc', T: '#581c87', B: '#facc15', D: '#3b0764', P: '#f472b6', C: '#fde047', S: '#4c1d95', W: '#ffffff' },
  };

  const VARIANT_THEME = {};
  function makeRng(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return () => {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Custom 16x16 Pixel UI Icons
  Object.assign(PALETTES, {
    ui_map:    { '.': null, K: '#1e1624', P: '#fde68a', D: '#d97706', G: '#22c55e', B: '#38bdf8', R: '#ef4444' },
    ui_squad:  { '.': null, K: '#1e1624', O: '#fb923c', Y: '#fde047', P: '#f472b6', W: '#ffffff' },
    ui_camp:   { '.': null, K: '#1e1624', R: '#ef4444', O: '#f97316', Y: '#fde047', B: '#92400e', G: '#22c55e' },
    ui_summon: { '.': null, K: '#1a102e', P: '#c084fc', C: '#67e8f9', Y: '#fde047', W: '#ffffff' },
    ui_shop:   { '.': null, K: '#1e1624', R: '#ef4444', W: '#ffffff', Y: '#facc15', B: '#92400e' },
    ui_quests: { '.': null, K: '#1e1624', P: '#fef3c7', D: '#b45309', Y: '#facc15', R: '#ef4444' },
    ui_gear:   { '.': null, K: '#111827', S: '#cbd5e1', D: '#64748b', W: '#ffffff' },
    ui_sword:  { '.': null, K: '#111827', S: '#e2e8f0', W: '#ffffff', Y: '#facc15', B: '#92400e' },
    ui_wand:   { '.': null, K: '#1a102e', B: '#92400e', Y: '#facc15', C: '#67e8f9', W: '#ffffff' },
  });

  Object.assign(GRIDS, {
    ui_map: [
      '................',
      '..KKKKK..KKKKK..',
      '.KPPPPPKKPPPPPK.',
      '.KPGPPPKKPPBPPK.',
      '.KPGGPPKKPBBPPK.',
      '.KPPPPPRRPPBPPK.',
      '.KPPDPPKKPPPPPK.',
      '.KPPDPPKKPGGPPK.',
      '.KPPPPPKKPGGPPK.',
      '.KDDDDDKKDDDDDK.',
      '..KKKKK..KKKKK..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    ui_squad: [
      '................',
      '...KK......KK...',
      '..KOOK....KOOK..',
      '..KOOK....KOOK..',
      '.KOOOO....OOOOK.',
      '..KKKK....KKKK..',
      '.....KKKKKK.....',
      '...KKOOOOOOKK...',
      '..KOOOOOOOOOOK..',
      '..KOOYYYYYYOOK..',
      '..KOOYYYYYYOOK..',
      '...KKOOOOOOKK...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
    ],
    ui_camp: [
      '................',
      '.......KK.......',
      '......KRRK......',
      '.....KRRRRK.....',
      '....KRRYYRRK....',
      '...KRRRYYRRRK...',
      '..KRRRRYYRRRRK..',
      '.KRRRRRKKRRRRRK.',
      '.KRRRRKBBKRRRRK.',
      '.KRRRRKBBKRRRRK.',
      'KGGGGGGGGGGGGGGK',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................',
      '................',
    ],
    ui_summon: [
      '.......KK.......',
      '......KYYK......',
      '.....KYYYYK.....',
      '....KYYWWYYK....',
      '..KKKYYWWYYKKK..',
      '.KYYYYWWWWYYYYK.',
      'KYYYWWWWWWWWYYYK',
      '.KYYYYWWWWYYYYK.',
      '..KKKYYWWYYKKK..',
      '....KYYWWYYK....',
      '.....KYYYYK.....',
      '......KYYK......',
      '.......KK.......',
      '................',
      '................',
      '................',
    ],
    ui_shop: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KRRWWRRWWRRWWK.',
      'KRRWWRRWWRRWWWRK',
      '.KKKKKKKKKKKKKK.',
      '..KBBBBBBBBBBK..',
      '..KBYYYYYYYYBK..',
      '..KBYBBBBBBYBK..',
      '..KBBBBBBBBBBK..',
      '..KBBBBBBBBBBK..',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    ui_quests: [
      '...KKKKKKKKKK...',
      '..KDDDDDDDDDDK..',
      '..KPPPPPPPPPPK..',
      '..KPDDPPPPPPPK..',
      '..KPPPPDDDDPPK..',
      '..KPDDPPPPPPPK..',
      '..KPPPPDDDDPPK..',
      '..KPPPPPYYPPPK..',
      '..KPPPPYYYYPPK..',
      '..KDDDDDDDDDDK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    ui_gear: [
      '......KKKK......',
      '......KSSK......',
      '..KK.KSSSSK.KK..',
      '.KSSKKSSSSKKSSK.',
      '..KSSSSSSSSSSK..',
      '...KSSKKKKSSK...',
      '.KKSSK....KSSKK.',
      '.KSSSK....KSSSK.',
      '.KKSSK....KSSKK.',
      '...KSSKKKKSSK...',
      '..KSSSSSSSSSSK..',
      '.KSSKKSSSSKKSSK.',
      '..KK.KSSSSK.KK..',
      '......KSSK......',
      '......KKKK......',
      '................',
    ],
    ui_sword: [
      '............KK..',
      '...........KWWK.',
      '..........KWSSK.',
      '.........KWSSK..',
      '........KWSSK...',
      '.......KWSSK....',
      '......KWSSK.....',
      '....KKWSSK......',
      '...KYYSSK.......',
      '....KYYK........',
      '...KBBKYYK......',
      '..KBBK..KK......',
      '.KYYK...........',
      '..KK............',
      '................',
      '................',
    ],
    ui_wand: [
      '..........KK....',
      '.........KYYK...',
      '.......KKYWWYKK.',
      '........KWWWWK..',
      '.........KYYK...',
      '........KBBK....',
      '.......KBBK.....',
      '......KBBK......',
      '.....KBBK.......',
      '....KBBK........',
      '...KBBK.........',
      '..KBBK..........',
      '..KKK...........',
      '................',
      '................',
      '................',
    ],
  });

  function generateProceduralCritterGrid(id, idx) {
    // Upgraded 24x24 Modular Pixel Creature Generator (Eyes, Hats, Wings, Tails & Tiny Gear)
    const rng = makeRng(`${id}_${idx}`);
    const S = 24;
    const g = Array.from({ length: S }, () => Array(S).fill('.'));
    const setSym = (x, y, ch) => {
      if (x < 1 || x > 11 || y < 1 || y > S - 2) return;
      g[y][x] = ch;
      g[y][S - 1 - x] = ch;
    };
    const setPx = (x, y, ch) => {
      if (x < 1 || x >= S - 1 || y < 1 || y >= S - 1) return;
      g[y][x] = ch;
    };

    const archetype = idx % 6; // 0:biped, 1:blob, 2:winged, 3:horned, 4:long-ear, 5:crawler
    const eyeStyle = Math.floor(rng() * 4); // 0:cute, 1:fierce, 2:happy, 3:starry
    const hatStyle = Math.floor(rng() * 5); // 0:none, 1:wizard, 2:horns, 3:ears, 4:leaf
    const gearStyle = Math.floor(rng() * 4); // 0:none, 1:staff, 2:shield, 3:sword

    // Core Head & Body (x=6..11 mirrored)
    const headTop = archetype === 1 ? 7 : 5;
    const bodyBottom = archetype === 5 ? 16 : 17;
    for (let y = headTop; y <= bodyBottom; y++) {
      const minX = archetype === 1 ? 5 : (y <= 11 ? 6 : 7);
      for (let x = minX; x <= 11; x++) {
        const edgeProb = x === minX ? 0.52 : 0.9;
        if (rng() < edgeProb || (x >= 8 && y >= 7 && y <= 15)) {
          setSym(x, y, y <= headTop + 2 ? 'L' : 'O');
        }
      }
    }

    // Archetype Limbs / Wings / Feet
    if (archetype === 0 || archetype === 4) {
      setSym(8, 18, 'O'); setSym(9, 18, 'O');
      setSym(8, 19, 'D'); setSym(9, 19, 'D');
      setSym(5, 13, 'O'); setSym(6, 13, 'O');
    } else if (archetype === 1) {
      for (let y = 11; y <= 17; y++) setSym(4, y, 'O');
      setSym(6, 18, 'D'); setSym(9, 18, 'D');
    } else if (archetype === 2) {
      // Wide Pixel Wings
      for (let y = 8; y <= 13; y++) {
        setSym(3, y, y <= 10 ? 'L' : 'P');
        setSym(4, y, 'L');
        setSym(5, y, 'O');
      }
      setSym(8, 18, 'Y'); setSym(9, 18, 'Y');
    } else if (archetype === 3) {
      // Beast shoulders + claws
      setSym(5, 11, 'D'); setSym(5, 12, 'D');
      setSym(8, 18, 'O'); setSym(8, 19, 'D');
      setSym(9, 18, 'O'); setSym(9, 19, 'D');
    } else if (archetype === 5) {
      // Crawler multi-legs
      setSym(3, 14, 'D'); setSym(4, 13, 'O');
      setSym(3, 17, 'D'); setSym(4, 16, 'O');
      setSym(7, 17, 'D'); setSym(8, 17, 'D');
    }

    // Headgear / Ears / Horns
    if (hatStyle === 1) {
      // Wizard Hat
      for (let x = 6; x <= 11; x++) setSym(x, 5, 'P');
      for (let x = 8; x <= 11; x++) setSym(x, 4, 'P');
      for (let x = 9; x <= 11; x++) setSym(x, 3, 'Y');
      setSym(10, 2, 'P'); setSym(11, 2, 'P');
    } else if (hatStyle === 2 || archetype === 3) {
      setSym(5, 2, 'Y'); setSym(6, 3, 'Y'); setSym(7, 4, 'Y');
    } else if (hatStyle === 3 || archetype === 4) {
      const topY = archetype === 4 ? 1 : 2;
      for (let y = topY; y <= 5; y++) { setSym(6, y, 'L'); setSym(7, y, 'O'); }
    } else if (hatStyle === 4) {
      setSym(10, 3, 'G'); setSym(11, 4, 'G'); setSym(9, 2, 'L');
    }

    // Chest / Belly Accent
    for (let y = 12; y <= 16; y++) {
      if (g[y][9] !== '.') setSym(9, y, 'Y');
      if (g[y][10] !== '.') setSym(10, y, 'Y');
      if (g[y][11] !== '.') setSym(11, y, 'Y');
    }

    // Modular Expressive Eyes
    const eyeY = archetype === 1 ? 11 : 9;
    if (eyeStyle === 0) {
      setSym(8, eyeY, 'W'); setSym(9, eyeY, 'K');
      setSym(8, eyeY + 1, 'K'); setSym(9, eyeY + 1, 'K');
    } else if (eyeStyle === 1) {
      setSym(8, eyeY, 'R'); setSym(9, eyeY + 1, 'K');
      setSym(8, eyeY + 1, 'W');
    } else if (eyeStyle === 2) {
      setSym(8, eyeY, 'K'); setSym(9, eyeY - 1, 'K');
      setSym(8, eyeY + 1, 'P');
    } else {
      setSym(8, eyeY, 'Y'); setSym(9, eyeY, 'W');
      setSym(9, eyeY + 1, 'K');
    }

    // Tiny Held RPG Gear (asymmetric right-hand side x=19..22)
    if (gearStyle === 1) {
      for (let y = 8; y <= 19; y++) setPx(20, y, 'D');
      setPx(20, 6, 'Y'); setPx(19, 7, 'C'); setPx(21, 7, 'C'); setPx(20, 7, 'W');
    } else if (gearStyle === 2) {
      for (let y = 11; y <= 16; y++) { setPx(19, y, 'Y'); setPx(20, y, 'B'); setPx(21, y, 'Y'); }
    } else if (gearStyle === 3) {
      for (let y = 7; y <= 14; y++) setPx(20, y, 'W');
      setPx(19, 15, 'Y'); setPx(20, 15, 'Y'); setPx(21, 15, 'Y');
      setPx(20, 16, 'D'); setPx(20, 17, 'D');
    }

    // Automatic 1px dark outline ('K')
    const out = g.map((r) => r.slice());
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        if (g[y][x] !== '.') continue;
        const adj = [
          [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1],
        ].some(([nx, ny]) => nx >= 0 && nx < S && ny >= 0 && ny < S && g[ny][nx] !== '.');
        if (adj) out[y][x] = 'K';
      }
    }

    return out.map((r) => r.join(''));
  }

  function registerVariant(id, baseKey, themeKey, idx = 0) {
    GRIDS[id] = generateProceduralCritterGrid(id, idx);
    VARIANT_THEME[id] = themeKey;
    if (THEME_PALETTES[themeKey]) {
      PALETTES[id] = THEME_PALETTES[themeKey];
    }
  }

  /**
   * Renders a sprite with:
   * - evoTier: 0 (base), 1 (3★-4★ Hero Crown+Cape), 2 (5★ Ascended Radiant Halo+Orbs)
   * - shiny: rainbow-sparkle aura
   * - frame: 0 | 1 (true 2-frame animation!)
   */
  function getSpriteDataUrl(key, scale = 6, evoTier = 0, shiny = false, frame = 0) {
    const evo = evoTier === true ? 1 : (Number(evoTier) || 0);
    const fr = frame ? 1 : 0;
    const cacheKey = `${key}_${scale}_e${evo}_${shiny ? 's' : 'n'}_f${fr}`;
    if (spriteCache[cacheKey]) return spriteCache[cacheKey];

    if (!GRIDS[key] && !GRID_ALIAS[key] && PALETTES[key]) {
      GRIDS[key] = generateProceduralCritterGrid(key, key.length);
    }
    const grid = GRIDS[key] || GRIDS[GRID_ALIAS[key]] || GRIDS.slime_green;
    const palette = PALETTES[key] || PALETTES.slime_green;
    const size = grid.length;

    const canvas = document.createElement('canvas');
    canvas.width = size * scale;
    canvas.height = size * scale;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // 5★ Ascended radiant backdrop aura
    if (evo >= 2) {
      const grad = ctx.createRadialGradient(
        (size * scale) / 2, (size * scale) / 2, scale * 2,
        (size * scale) / 2, (size * scale) / 2, (size * scale) / 2
      );
      grad.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
      grad.addColorStop(0.6, 'rgba(192, 132, 252, 0.35)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size * scale, size * scale);
    } else if (evo === 1) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.fillRect(2 * scale, 2 * scale, (size - 4) * scale, (size - 4) * scale);
    }

    // Shiny rainbow-sparkle pixel aura
    if (shiny) {
      const grad = ctx.createLinearGradient(0, 0, size * scale, size * scale);
      grad.addColorStop(0, 'rgba(244, 114, 182, 0.42)');
      grad.addColorStop(0.5, 'rgba(103, 232, 249, 0.42)');
      grad.addColorStop(1, 'rgba(250, 204, 21, 0.42)');
      ctx.fillStyle = grad;
      ctx.fillRect(scale, scale, (size - 2) * scale, (size - 2) * scale);
    }

    // Draw sprite grid (frame 1 adds subtle 1px bounce on upper half for live 2-frame animation!)
    for (let y = 0; y < size; y++) {
      const row = grid[y] || '';
      const dy = fr === 1 && y < size * 0.72 ? 1 : 0;
      for (let x = 0; x < size; x++) {
        const ch = row[x];
        const color = palette[ch];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x * scale, Math.min(size - 1, y + dy) * scale, scale, scale);
        }
      }
    }

    // 3★-4★ Hero Crown & Sparkles
    const mid = Math.floor(size / 2);
    if (evo >= 1) {
      const cy = fr === 1 ? 1 : 0;
      const crown = [
        [mid - 2, cy, '#facc15'], [mid, cy, '#facc15'], [mid + 2, cy, '#facc15'],
        [mid - 2, cy + 1, '#facc15'], [mid - 1, cy + 1, '#f59e0b'], [mid, cy + 1, '#facc15'],
        [mid + 1, cy + 1, '#f59e0b'], [mid + 2, cy + 1, '#facc15'],
      ];
      crown.forEach(([x, y, col]) => {
        ctx.fillStyle = col;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      });
    }

    // 5★ Ascended Orbiting Elemental Orbs
    if (evo >= 2) {
      const orbY1 = fr === 1 ? 4 : 6;
      const orbY2 = fr === 1 ? 10 : 8;
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(scale, orbY1 * scale, 2 * scale, 2 * scale);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect((size - 3) * scale, orbY2 * scale, 2 * scale, 2 * scale);
    }

    // Shiny twinkling corner stars (shift slightly on frame 1)
    if (shiny) {
      const shift = fr === 1 ? 1 : 0;
      const stars = [
        [1 + shift, 1, '#67e8f9'], [size - 2 - shift, 1, '#f472b6'],
        [1, size - 2 - shift, '#fde047'], [size - 2, size - 2, '#ffffff'],
      ];
      stars.forEach(([sx, sy, col]) => {
        ctx.fillStyle = col;
        ctx.fillRect(sx * scale, sy * scale, scale, scale);
      });
    }

    const url = canvas.toDataURL('image/png');
    spriteCache[cacheKey] = url;
    return url;
  }

  /**
   * Procedural 16-bit Pixel Art Region Backdrops (rendered to crisp 160x72 canvas)
   */
  function getRegionBackdrop(regionId) {
    if (backdropCache[regionId]) return backdropCache[regionId];

    const W = 160;
    const H = 72;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };

    if (regionId === 'meadow') {
      px(0, 0, W, 42, '#60a5fa');
      px(0, 26, W, 16, '#93c5fd');
      // Pixel clouds
      [[14, 8], [66, 6], [118, 11]].forEach(([cx, cy]) => {
        px(cx, cy, 18, 5, '#ffffff');
        px(cx + 3, cy - 3, 10, 4, '#ffffff');
      });
      // Rolling pixel hills
      px(0, 38, W, 34, '#22c55e');
      px(0, 48, W, 24, '#16a34a');
      // Pixel trees
      [18, 52, 112, 140].forEach((tx) => {
        px(tx + 3, 36, 4, 8, '#78350f');
        px(tx, 26, 10, 10, '#15803d');
        px(tx + 2, 23, 6, 4, '#4ade80');
      });
      // Flowers
      for (let i = 6; i < W; i += 19) {
        px(i, 54 + (i % 7), 2, 2, i % 2 === 0 ? '#fde047' : '#f472b6');
      }
    } else if (regionId === 'forest') {
      px(0, 0, W, 40, '#1e1b4b');
      px(0, 24, W, 16, '#312e81');
      // Stars
      for (let i = 5; i < W; i += 13) px(i, (i * 7) % 22, 1, 1, '#fef08a');
      // Pine silhouettes
      for (let x = 0; x < W; x += 14) {
        px(x + 5, 22, 4, 24, '#0f3d21');
        px(x + 2, 28, 10, 14, '#14532d');
        px(x, 35, 14, 10, '#166534');
      }
      px(0, 44, W, 28, '#14532d');
      px(0, 54, W, 18, '#0f3d21');
    } else if (regionId === 'cove') {
      px(0, 0, W, 34, '#38bdf8');
      px(124, 6, 12, 12, '#fde047'); // sun
      px(0, 34, W, 20, '#0284c7'); // ocean
      for (let x = 4; x < W; x += 16) {
        px(x, 39, 8, 2, '#bae6fd');
        px(x + 6, 46, 7, 2, '#7dd3fc');
      }
      px(0, 52, W, 20, '#fde68a'); // sandy beach
      px(0, 62, W, 10, '#fcd34d');
    } else if (regionId === 'mountain') {
      px(0, 0, W, 42, '#475569');
      px(0, 22, W, 20, '#64748b');
      // Jagged pixel mountains
      [[10, 24], [55, 16], [105, 20]].forEach(([mx, my]) => {
        for (let r = 0; r < 26; r += 2) {
          px(mx + 22 - r, my + r, r * 2, 2, r < 8 ? '#e2e8f0' : '#334155');
        }
      });
      px(0, 44, W, 28, '#44403c');
      px(0, 54, W, 18, '#292524');
    } else {
      // Citadel of Mastery
      px(0, 0, W, 42, '#1e1b4b');
      px(0, 18, W, 24, '#3b0764');
      // Castle spires
      [12, 68, 126].forEach((cx) => {
        px(cx, 18, 22, 28, '#312e81');
        px(cx + 4, 10, 14, 8, '#4c1d95');
        px(cx + 8, 26, 4, 6, '#facc15'); // lit window
      });
      // Stone floor bricks
      px(0, 44, W, 28, '#1e293b');
      for (let y = 46; y < H; y += 6) {
        for (let x = (y % 12 === 0 ? 0 : 8); x < W; x += 16) {
          px(x, y, 14, 4, '#334155');
        }
      }
    }

    const url = canvas.toDataURL('image/png');
    backdropCache[regionId] = url;
    return url;
  }

  /**
   * 16-bit Pixel RPG Overworld Map (400x225) with richer biomes & terrain
   */
  function getWorldMapBackdrop() {
    if (backdropCache._worldMap) return backdropCache._worldMap;

    const W = 400;
    const H = 225;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    // Deep Ocean + Shallows
    px(0, 0, W, H, '#0369a1');
    px(8, 8, W - 16, H - 16, '#0284c7');
    for (let y = 12; y < H; y += 18) {
      for (let x = (y % 36 === 0 ? 10 : 24); x < W; x += 32) {
        px(x, y, 12, 2, '#38bdf8');
      }
    }

    // Western Continent (Meadow + Forest) with sandy coastline
    px(10, 12, 166, 200, '#fde68a');
    px(14, 16, 158, 192, '#22c55e');
    px(20, 22, 146, 180, '#4ade80');

    // Times Table Forest (Top-Left)
    px(14, 16, 152, 92, '#15803d');
    px(20, 22, 140, 80, '#166534');
    [[26, 26], [52, 22], [82, 28], [114, 24], [142, 30], [34, 58], [68, 62], [104, 54], [134, 66]].forEach(([tx, ty]) => {
      px(tx + 4, ty + 10, 4, 6, '#78350f');
      px(tx + 1, ty + 4, 10, 7, '#22c55e');
      px(tx + 3, ty, 6, 5, '#4ade80');
    });

    // Meadow Flowers & Pond (Bottom-Left)
    px(100, 178, 32, 18, '#38bdf8');
    px(104, 182, 24, 10, '#0284c7');
    [[30, 140], [64, 168], [92, 150], [134, 160], [46, 188]].forEach(([fx, fy]) => {
      px(fx, fy, 4, 4, '#fde047');
      px(fx + 6, fy + 5, 4, 4, '#f472b6');
    });

    // Southern Archipelago (Fraction Cove)
    px(166, 132, 126, 78, '#7dd3fc');
    px(172, 138, 114, 66, '#fde68a');
    px(178, 144, 102, 54, '#fcd34d');
    [[188, 148], [258, 152], [220, 180]].forEach(([tx, ty]) => {
      px(tx + 2, ty + 6, 3, 9, '#92400e');
      px(tx - 3, ty + 2, 12, 4, '#22c55e');
    });

    // Eastern Continent (Measure Mountain + Citadel)
    px(252, 12, 138, 132, '#44403c');
    px(258, 18, 126, 120, '#78716c');
    // Lava fissures in Mountain
    px(270, 114, 34, 4, '#f97316');
    px(330, 122, 28, 4, '#ef4444');
    // Snowy Mountain Peaks
    [[272, 82], [332, 78], [304, 96]].forEach(([mx, my]) => {
      for (let r = 0; r < 18; r += 2) {
        px(mx + 16 - r, my + r, r * 2, 2, r < 6 ? '#f8fafc' : '#57534e');
      }
    });

    // Citadel Darklands (Top-Right)
    px(256, 16, 130, 68, '#3b0764');
    px(262, 20, 118, 60, '#4c1d95');
    // Castle Keep & Glowing Moat
    px(318, 22, 42, 32, '#1e1b4b');
    px(314, 16, 10, 14, '#312e81');
    px(354, 16, 10, 14, '#312e81');
    px(334, 34, 10, 14, '#facc15');

    // Winding Pixel Cobble Path connecting all 5 regions
    const pathPoints = [
      [36, 178], [72, 170], [108, 158], [136, 140], [150, 120], // Meadow
      [44, 82], [74, 68], [104, 54], [132, 42], [154, 30],      // Forest
      [192, 158], [220, 174], [248, 162], [272, 176], [282, 148], // Cove
      [278, 116], [308, 108], [338, 114], [364, 102], [352, 84],  // Mountain
      [284, 64], [312, 54], [340, 44], [364, 34], [340, 24],      // Citadel
    ];
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    pathPoints.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    const url = canvas.toDataURL('image/png');
    backdropCache._worldMap = url;
    return url;
  }

  /**
   * Rich 16-bit Pixel Art Vertical Biome Section (320x1550 -> rendered 2x crisp at 3100px)
   */
  function getBiomeMapSection(regionId) {
    const cacheKey = `_biomeMap_${regionId}`;
    if (backdropCache[cacheKey]) return backdropCache[cacheKey];

    const W = 320;
    const H = 1550;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    const drawTree = (tx, ty, dark, mid, light) => {
      px(tx + 5, ty + 14, 6, 8, '#78350f');
      px(tx + 1, ty + 6, 14, 9, dark);
      px(tx + 3, ty + 2, 10, 6, mid);
      px(tx + 5, ty, 6, 4, light);
    };

    const drawCottage = (cx, cy, roofCol) => {
      px(cx, cy + 8, 24, 15, '#fef3c7');
      px(cx - 2, cy + 4, 28, 6, roofCol);
      px(cx + 2, cy, 20, 5, roofCol);
      px(cx + 9, cy + 14, 6, 9, '#92400e');
      px(cx + 3, cy + 12, 4, 4, '#38bdf8');
    };

    const drawWindmill = (wx, wy) => {
      px(wx + 6, wy + 8, 12, 22, '#fde68a');
      px(wx + 4, wy + 4, 16, 6, '#dc2626');
      px(wx + 2, wy + 2, 20, 3, '#fff');
      px(wx + 11, wy - 4, 3, 20, '#fff');
    };

    const drawLighthouse = (lx, ly) => {
      px(lx + 4, ly + 4, 14, 30, '#f8fafc');
      px(lx + 4, ly + 10, 14, 5, '#ef4444');
      px(lx + 4, ly + 22, 14, 5, '#ef4444');
      px(lx + 6, ly, 10, 5, '#fde047');
    };

    const drawShip = (sx, sy) => {
      px(sx, sy + 14, 32, 8, '#78350f');
      px(sx + 4, sy + 22, 24, 4, '#451a03');
      px(sx + 14, sy, 3, 14, '#92400e');
      px(sx + 8, sy + 2, 16, 9, '#f8fafc');
      px(sx + 14, sy - 3, 7, 3, '#ef4444');
    };

    if (regionId === 'meadow') {
      px(0, 0, W, H, '#22c55e');
      for (let y = 0; y < H; y += 46) {
        px((y * 3) % 240, y + 6, 70, 26, '#4ade80');
        px((y * 5 + 80) % 250, y + 22, 48, 18, '#16a34a');
      }
      // Two brooks with wooden bridges
      [520, 1060].forEach((by) => {
        px(0, by, W, 28, '#38bdf8');
        px(0, by + 7, W, 14, '#0284c7');
        px(132, by - 6, 56, 40, '#b45309');
        px(138, by - 2, 44, 32, '#d97706');
      });
      // Landmarks: Cottages & Windmills
      drawCottage(20, 1340, '#ef4444');
      drawWindmill(260, 1180);
      drawCottage(256, 760, '#f59e0b');
      drawWindmill(22, 340);
      drawCottage(250, 120, '#ec4899');
      for (let y = 30; y < H - 40; y += 72) {
        drawTree(14 + ((y * 7) % 30), y, '#15803d', '#16a34a', '#4ade80');
        drawTree(274 - ((y * 3) % 30), y + 26, '#15803d', '#16a34a', '#4ade80');
        px(54 + ((y * 11) % 210), y + 12, 4, 4, y % 144 === 30 ? '#fde047' : '#f472b6');
      }
    } else if (regionId === 'forest') {
      px(0, 0, W, H, '#14532d');
      for (let y = 0; y < H; y += 52) {
        px((y * 4) % 230, y + 8, 76, 30, '#166534');
        px((y * 7 + 40) % 240, y + 24, 52, 18, '#0f3d21');
      }
      // Fairy Shrines & Log Cabins
      [340, 880, 1300].forEach((sy, idx) => {
        const sx = idx % 2 === 0 ? 22 : 254;
        px(sx, sy, 32, 24, '#312e81');
        px(sx + 6, sy + 6, 20, 12, '#a855f7');
        px(sx + 12, sy + 9, 8, 6, '#fef08a');
      });
      for (let y = 24; y < H - 30; y += 58) {
        drawTree(12 + ((y * 5) % 26), y, '#052e16', '#15803d', '#22c55e');
        drawTree(278 - ((y * 7) % 26), y + 18, '#052e16', '#15803d', '#22c55e');
        px(48 + ((y * 9) % 220), y + 20, 6, 4, '#c084fc');
        px(50 + ((y * 9) % 220), y + 24, 2, 3, '#fef3c7');
      }
    } else if (regionId === 'cove') {
      px(0, 0, W, H, '#0284c7');
      for (let y = 18; y < H; y += 30) {
        px((y * 5) % 260, y, 24, 3, '#38bdf8');
        px((y * 9 + 100) % 260, y + 12, 16, 2, '#bae6fd');
      }
      // Sandy islands + Lighthouses & Pirate Ships
      for (let y = 40; y < H - 60; y += 170) {
        const ix = y % 340 === 40 ? 32 : 96;
        px(ix, y, 188, 90, '#7dd3fc');
        px(ix + 8, y + 6, 172, 78, '#fde68a');
        px(ix + 16, y + 12, 156, 66, '#fcd34d');
        px(ix + 18, y + 22, 4, 14, '#92400e');
        px(ix + 10, y + 16, 20, 6, '#22c55e');
      }
      drawLighthouse(264, 380);
      drawShip(18, 720);
      drawLighthouse(22, 1140);
      drawShip(254, 1360);
    } else if (regionId === 'mountain') {
      px(0, 0, W, H, '#44403c');
      for (let y = 0; y < H; y += 64) {
        px((y * 3) % 220, y + 8, 94, 36, '#57534e');
      }
      // Two Lava Rivers + Stone Bridges + Crystal Caves
      [480, 1040].forEach((ly) => {
        px(0, ly, W, 22, '#dc2626');
        px(0, ly + 5, W, 12, '#f97316');
        px(132, ly - 8, 56, 38, '#78716c');
        px(138, ly - 4, 44, 30, '#a8a29e');
      });
      [260, 780, 1320].forEach((cy, idx) => {
        const cx = idx % 2 === 0 ? 18 : 262;
        px(cx, cy, 34, 24, '#1c1917');
        px(cx + 8, cy + 6, 6, 10, '#38bdf8');
        px(cx + 18, cy + 8, 6, 8, '#c084fc');
      });
      for (let y = 24; y < H - 40; y += 92) {
        [12, 268].forEach((mx) => {
          for (let r = 0; r < 22; r += 2) {
            px(mx + 20 - r, y + r, r * 2, 2, r < 7 ? '#f8fafc' : '#292524');
          }
        });
      }
    } else {
      // Citadel of Mastery
      px(0, 0, W, H, '#1e1b4b');
      for (let y = 0; y < H; y += 26) {
        for (let x = (y % 52 === 0 ? 0 : 16); x < W; x += 32) {
          px(x, y, 28, 22, '#312e81');
        }
      }
      px(124, 0, 72, H, '#4c1d95');
      px(132, 0, 56, H, '#6b21a8');
      // Arcane Obelisks & Torches
      for (let y = 36; y < H; y += 84) {
        px(20, y, 10, 16, '#78350f');
        px(20, y - 7, 10, 7, '#facc15');
        px(290, y, 10, 16, '#78350f');
        px(290, y - 7, 10, 7, '#facc15');
      }
    }

    // Dithered Pixel Transition Border at top & bottom of biome
    for (let x = 0; x < W; x += 8) {
      px(x, 0, 4, 4, 'rgba(0,0,0,0.28)');
      px(x + 4, H - 4, 4, 4, 'rgba(0,0,0,0.28)');
    }

    // Winding Pixel Cobble Road matching 50 nodes
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < 50; i++) {
      const y = H - 36 - (i / 49) * (H - 92);
      const x = 160 + Math.sin(i * 0.72) * 84;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 14;
    ctx.setLineDash([8, 6]);
    ctx.stroke();

    const url = canvas.toDataURL('image/png');
    backdropCache[cacheKey] = url;
    return url;
  }

  /**
   * 16-bit Pixel Sanctuary / Critter Camp Backdrop (240x130)
   */
  function getCampBackdrop() {
    if (backdropCache._camp) return backdropCache._camp;

    const W = 240;
    const H = 130;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

    // Sunny sky + fluffy clouds
    px(0, 0, W, 52, '#60a5fa');
    px(0, 34, W, 18, '#93c5fd');
    [[18, 10], [105, 7], [185, 13]].forEach(([cx, cy]) => {
      px(cx, cy, 22, 6, '#ffffff');
      px(cx + 4, cy - 3, 12, 4, '#ffffff');
    });

    // Rolling village hills & grassy camp yard
    px(0, 48, W, 82, '#22c55e');
    px(0, 62, W, 68, '#4ade80');
    // Cobble courtyard path
    px(80, 74, 80, 42, '#fde68a');
    px(86, 78, 68, 34, '#fcd34d');

    // Bakery cottage (left)
    px(16, 42, 34, 24, '#fef3c7');
    px(12, 36, 42, 8, '#f43f5e');
    px(18, 31, 30, 6, '#e11d48');
    px(28, 52, 9, 14, '#92400e');
    px(20, 48, 6, 6, '#38bdf8');

    // Gem Fountain (center-back)
    px(108, 48, 24, 14, '#cbd5e1');
    px(112, 50, 16, 8, '#38bdf8');
    px(118, 42, 4, 10, '#67e8f9');

    // Gold Mine entrance (right)
    px(184, 40, 40, 26, '#57534e');
    px(192, 48, 24, 18, '#1c1917');
    px(190, 44, 28, 4, '#92400e');
    px(196, 56, 5, 5, '#facc15');
    px(204, 58, 5, 4, '#facc15');

    // Wooden fence & flowers
    for (let x = 6; x < W; x += 14) {
      px(x, 118, 4, 10, '#92400e');
      px(x - 2, 121, 14, 2, '#b45309');
    }
    [[58, 92], [166, 88], [32, 104], [202, 100]].forEach(([fx, fy]) => {
      px(fx, fy, 3, 3, '#fde047');
      px(fx + 5, fy + 3, 3, 3, '#f472b6');
    });

    const url = canvas.toDataURL('image/png');
    backdropCache._camp = url;
    return url;
  }

  MathRPG.Sprites = {
    getSpriteDataUrl,
    getRegionBackdrop,
    getWorldMapBackdrop,
    getBiomeMapSection,
    getCampBackdrop,
    registerVariant,
  };
})(window);
