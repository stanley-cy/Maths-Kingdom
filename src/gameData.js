/**
 * Game Data: 26 Critters (Common–Mythic), Relics, Synergies, Achievements, and 25-Stage World Map
 */
(function (global) {
  const MathRPG = (global.MathRPG = global.MathRPG || {});

  const ELEMENTS = {
    fire: { label: 'Fire', color: '#ff6b2b', beats: 'nature', weakTo: 'water' },
    water: { label: 'Water', color: '#38bdf8', beats: 'fire', weakTo: 'nature' },
    nature: { label: 'Nature', color: '#4ade80', beats: 'water', weakTo: 'fire' },
    star: { label: 'Star', color: '#facc15', beats: null, weakTo: null },
  };

  const RARITY_STYLES = {
    Common: { color: '#94a3b8', weight: 48 },
    Rare: { color: '#38bdf8', weight: 30 },
    Epic: { color: '#c084fc', weight: 15 },
    Legendary: { color: '#facc15', weight: 5 },
    Mythic: { color: '#f43f5e', weight: 2 },
  };

  function getElementMultiplier(atkEl, defEl) {
    const info = ELEMENTS[atkEl];
    if (!info) return 1;
    if (info.beats === defEl) return 1.35;
    if (info.weakTo === defEl) return 0.75;
    return 1;
  }

  const CRITTERS = {
    // Common (6)
    flame_pup: { id: 'flame_pup', name: 'Ignipup', rarity: 'Common', element: 'fire', role: 'Striker', baseHp: 95, baseAtk: 24, skillName: 'Ember Bark', skillDesc: '1.5x Fire damage to one enemy.', skillType: 'dmg_single', skillPower: 1.5, cooldown: 2 },
    aqua_turtle: { id: 'aqua_turtle', name: 'Shellby', rarity: 'Common', element: 'water', role: 'Tank', baseHp: 135, baseAtk: 17, skillName: 'Bubble Guard', skillDesc: 'Shields whole squad & splashes an enemy.', skillType: 'shield_all', skillPower: 1.1, cooldown: 2 },
    leaf_sprout: { id: 'leaf_sprout', name: 'Sproutling', rarity: 'Common', element: 'nature', role: 'Healer', baseHp: 105, baseAtk: 16, skillName: 'Sunny Leaf', skillDesc: 'Heals all squad critters.', skillType: 'heal_all', skillPower: 1.35, cooldown: 2 },
    moss_bear: { id: 'moss_bear', name: 'Mossbear', rarity: 'Common', element: 'nature', role: 'Tank', baseHp: 140, baseAtk: 18, skillName: 'Forest Wall', skillDesc: 'Grants squad shield & bonks target.', skillType: 'shield_all', skillPower: 1.15, cooldown: 2 },
    sun_cat: { id: 'sun_cat', name: 'Sunkitty', rarity: 'Common', element: 'star', role: 'Striker', baseHp: 92, baseAtk: 25, skillName: 'Solar Pounce', skillDesc: '1.55x Star damage to one enemy.', skillType: 'dmg_single', skillPower: 1.55, cooldown: 2 },
    cloud_sheep: { id: 'cloud_sheep', name: 'Nimbusheep', rarity: 'Common', element: 'star', role: 'Healer', baseHp: 112, baseAtk: 17, skillName: 'Fluffy Wool', skillDesc: 'Heals all allies with soft starlight.', skillType: 'heal_all', skillPower: 1.4, cooldown: 2 },

    // Rare (8)
    star_owl: { id: 'star_owl', name: 'Lumowl', rarity: 'Rare', element: 'star', role: 'Striker', baseHp: 105, baseAtk: 26, skillName: 'Starlight Nova', skillDesc: 'Hits ALL enemies with Starlight.', skillType: 'dmg_all', skillPower: 1.2, cooldown: 3 },
    frost_slime: { id: 'frost_slime', name: 'Dewdrop', rarity: 'Rare', element: 'water', role: 'Healer', baseHp: 120, baseAtk: 20, skillName: 'Aqua Dew', skillDesc: 'Strong squad heal + small shield.', skillType: 'heal_all', skillPower: 1.55, cooldown: 2 },
    ember_drake: { id: 'ember_drake', name: 'Cinderwing', rarity: 'Rare', element: 'fire', role: 'Striker', baseHp: 112, baseAtk: 28, skillName: 'Flame Breath', skillDesc: 'Scorches ALL enemies with Fire.', skillType: 'dmg_all', skillPower: 1.25, cooldown: 3 },
    coral_knight: { id: 'coral_knight', name: 'Coralkin', rarity: 'Rare', element: 'water', role: 'Tank', baseHp: 150, baseAtk: 21, skillName: 'Tide Aegis', skillDesc: 'Heavy squad shield + Water strike.', skillType: 'shield_all', skillPower: 1.25, cooldown: 2 },
    bloom_fairy: { id: 'bloom_fairy', name: 'Petalia', rarity: 'Rare', element: 'nature', role: 'Healer', baseHp: 115, baseAtk: 22, skillName: 'Petal Shower', skillDesc: 'Big squad heal for all allies.', skillType: 'heal_all', skillPower: 1.65, cooldown: 2 },
    thorn_dino: { id: 'thorn_dino', name: 'Spikodon', rarity: 'Rare', element: 'nature', role: 'Striker', baseHp: 124, baseAtk: 27, skillName: 'Vine Chomp', skillDesc: '1.65x Nature bite to one enemy.', skillType: 'dmg_single', skillPower: 1.65, cooldown: 2 },
    lava_crab: { id: 'lava_crab', name: 'Pyroclaw', rarity: 'Rare', element: 'fire', role: 'Tank', baseHp: 152, baseAtk: 22, skillName: 'Magma Shell', skillDesc: 'Squad shield + fiery pincer hit.', skillType: 'shield_all', skillPower: 1.25, cooldown: 2 },
    sand_fox: { id: 'sand_fox', name: 'Dunefox', rarity: 'Rare', element: 'nature', role: 'Striker', baseHp: 114, baseAtk: 28, skillName: 'Sand Whirl', skillDesc: '1.6x Nature strike to one enemy.', skillType: 'dmg_single', skillPower: 1.6, cooldown: 2 },

    // Epic (7)
    spark_fox: { id: 'spark_fox', name: 'Voltkit', rarity: 'Epic', element: 'fire', role: 'Striker', baseHp: 118, baseAtk: 32, skillName: 'Blaze Dash', skillDesc: 'Massive 1.85x Fire strike.', skillType: 'dmg_single', skillPower: 1.85, cooldown: 3 },
    magma_golem: { id: 'magma_golem', name: 'Magmarok', rarity: 'Epic', element: 'fire', role: 'Tank', baseHp: 168, baseAtk: 25, skillName: 'Lava Armor', skillDesc: 'Huge squad shield + fiery slam.', skillType: 'shield_all', skillPower: 1.35, cooldown: 2 },
    tide_whale: { id: 'tide_whale', name: 'Splashfin', rarity: 'Epic', element: 'water', role: 'Striker', baseHp: 145, baseAtk: 29, skillName: 'Tidal Wave', skillDesc: 'Crashes ALL enemies with Water.', skillType: 'dmg_all', skillPower: 1.38, cooldown: 3 },
    frost_wolf: { id: 'frost_wolf', name: 'Glacifang', rarity: 'Epic', element: 'water', role: 'Striker', baseHp: 126, baseAtk: 33, skillName: 'Ice Fang', skillDesc: '1.9x Water strike to one enemy.', skillType: 'dmg_single', skillPower: 1.9, cooldown: 3 },
    thunder_bird: { id: 'thunder_bird', name: 'Zapwing', rarity: 'Epic', element: 'star', role: 'Striker', baseHp: 122, baseAtk: 31, skillName: 'Storm Gale', skillDesc: 'Strikes ALL enemies with Star lightning.', skillType: 'dmg_all', skillPower: 1.4, cooldown: 3 },
    star_moth: { id: 'star_moth', name: 'Lunalux', rarity: 'Epic', element: 'star', role: 'Healer', baseHp: 132, baseAtk: 27, skillName: 'Moonbeam', skillDesc: 'Big squad heal + Starlight pulse.', skillType: 'heal_all', skillPower: 1.75, cooldown: 2 },
    shadow_cat: { id: 'shadow_cat', name: 'Nyxkit', rarity: 'Epic', element: 'star', role: 'Striker', baseHp: 120, baseAtk: 34, skillName: 'Night Claw', skillDesc: '1.95x Star ambush to one enemy.', skillType: 'dmg_single', skillPower: 1.95, cooldown: 3 },

    // Legendary (3)
    celest_dragon: { id: 'celest_dragon', name: 'Astromaw', rarity: 'Legendary', element: 'star', role: 'Striker', baseHp: 155, baseAtk: 37, skillName: 'Galaxy Roar', skillDesc: 'Devastating 1.55x Star blast to ALL enemies!', skillType: 'dmg_all', skillPower: 1.55, cooldown: 3 },
    phoenix_king: { id: 'phoenix_king', name: 'Solarix', rarity: 'Legendary', element: 'fire', role: 'Healer', baseHp: 150, baseAtk: 34, skillName: 'Rebirth Flame', skillDesc: 'Massive squad heal + 1.3x Fire burn to all!', skillType: 'heal_and_dmg', skillPower: 1.5, cooldown: 3 },
    gaia_titan: { id: 'gaia_titan', name: 'Verdantus', rarity: 'Legendary', element: 'nature', role: 'Tank', baseHp: 205, baseAtk: 30, skillName: 'World Tree', skillDesc: 'Giant squad shield + 1.45x Nature slam!', skillType: 'shield_all', skillPower: 1.45, cooldown: 2 },

    // Mythic (4)
    chrono_owl: { id: 'chrono_owl', name: 'Chronowl', rarity: 'Mythic', element: 'star', role: 'Healer', baseHp: 175, baseAtk: 38, skillName: 'Time Mending', skillDesc: 'Heals squad + blasts ALL enemies with Starlight!', skillType: 'heal_and_dmg', skillPower: 1.65, cooldown: 2 },
    omega_drake: { id: 'omega_drake', name: 'Omnidrake', rarity: 'Mythic', element: 'fire', role: 'Striker', baseHp: 170, baseAtk: 44, skillName: 'Supernova', skillDesc: 'Colossal 1.75x Fire meteor on ALL enemies!', skillType: 'dmg_all', skillPower: 1.75, cooldown: 3 },
    void_dragon: { id: 'void_dragon', name: 'Voidwyrm', rarity: 'Mythic', element: 'star', role: 'Striker', baseHp: 180, baseAtk: 45, skillName: 'Eclipse Beam', skillDesc: '1.8x Star nova on ALL enemies!', skillType: 'dmg_all', skillPower: 1.8, cooldown: 3 },
    frost_phoenix: { id: 'frost_phoenix', name: 'Cryonix', rarity: 'Mythic', element: 'water', role: 'Healer', baseHp: 185, baseAtk: 39, skillName: 'Glacial Rebirth', skillDesc: 'Heals squad + freezes ALL enemies!', skillType: 'heal_and_dmg', skillPower: 1.7, cooldown: 2 },

    // 12 Additional Elemental & Royal Variants (Total 40 Critters!)
    shadow_pup: { id: 'shadow_pup', name: 'Umbrapup', rarity: 'Common', element: 'star', role: 'Striker', baseHp: 96, baseAtk: 25, skillName: 'Shadow Bite', skillDesc: '1.55x Star strike to one enemy.', skillType: 'dmg_single', skillPower: 1.55, cooldown: 2 },
    glacier_turtle: { id: 'glacier_turtle', name: 'Frostshell', rarity: 'Common', element: 'water', role: 'Tank', baseHp: 142, baseAtk: 17, skillName: 'Ice Fortress', skillDesc: 'Squad shield + chilly splash.', skillType: 'shield_all', skillPower: 1.15, cooldown: 2 },
    golden_owl: { id: 'golden_owl', name: 'Aurumowl', rarity: 'Rare', element: 'star', role: 'Striker', baseHp: 108, baseAtk: 27, skillName: 'Gold Gleam', skillDesc: 'Hits ALL enemies with golden light.', skillType: 'dmg_all', skillPower: 1.25, cooldown: 3 },
    crystal_slime: { id: 'crystal_slime', name: 'Gemdrop', rarity: 'Rare', element: 'star', role: 'Healer', baseHp: 122, baseAtk: 21, skillName: 'Prism Heal', skillDesc: 'Heals all squad critters.', skillType: 'heal_all', skillPower: 1.6, cooldown: 2 },
    inferno_bear: { id: 'inferno_bear', name: 'Pyrobear', rarity: 'Rare', element: 'fire', role: 'Tank', baseHp: 155, baseAtk: 22, skillName: 'Ember Wall', skillDesc: 'Squad shield + fiery paw.', skillType: 'shield_all', skillPower: 1.25, cooldown: 2 },
    cyber_cat: { id: 'cyber_cat', name: 'Pixelkat', rarity: 'Rare', element: 'water', role: 'Striker', baseHp: 106, baseAtk: 28, skillName: 'Laser Claw', skillDesc: '1.65x Water slash to one enemy.', skillType: 'dmg_single', skillPower: 1.65, cooldown: 2 },
    emerald_drake: { id: 'emerald_drake', name: 'Jadedrake', rarity: 'Epic', element: 'nature', role: 'Striker', baseHp: 130, baseAtk: 32, skillName: 'Leaf Storm', skillDesc: 'Hits ALL enemies with Nature wind.', skillType: 'dmg_all', skillPower: 1.4, cooldown: 3 },
    solar_wolf: { id: 'solar_wolf', name: 'Heliofang', rarity: 'Epic', element: 'fire', role: 'Striker', baseHp: 128, baseAtk: 34, skillName: 'Sun Fang', skillDesc: '1.9x Fire bite to one enemy.', skillType: 'dmg_single', skillPower: 1.9, cooldown: 3 },
    starlight_fairy: { id: 'starlight_fairy', name: 'Astralia', rarity: 'Epic', element: 'star', role: 'Healer', baseHp: 134, baseAtk: 28, skillName: 'Wish Dust', skillDesc: 'Huge squad heal!', skillType: 'heal_all', skillPower: 1.8, cooldown: 2 },
    obsidian_golem: { id: 'obsidian_golem', name: 'Obsidirok', rarity: 'Epic', element: 'star', role: 'Tank', baseHp: 178, baseAtk: 26, skillName: 'Dark Bastion', skillDesc: 'Massive squad shield + slam.', skillType: 'shield_all', skillPower: 1.38, cooldown: 2 },
    prism_fox: { id: 'prism_fox', name: 'Prismkit', rarity: 'Legendary', element: 'star', role: 'Striker', baseHp: 148, baseAtk: 38, skillName: 'Rainbow Dash', skillDesc: '2.0x Star strike to one enemy!', skillType: 'dmg_single', skillPower: 2.0, cooldown: 3 },
    coral_dino: { id: 'coral_dino', name: 'Reefodon', rarity: 'Legendary', element: 'water', role: 'Tank', baseHp: 198, baseAtk: 31, skillName: 'Abyssal Guard', skillDesc: 'Giant squad shield + tidal chomp.', skillType: 'shield_all', skillPower: 1.45, cooldown: 2 },
  };

  // Generate 160 additional themed critters (20 silhouettes x 8 themes = 160 -> 200 Total!)
  (function generateExtraCritters() {
    const baseIds = [
      'flame_pup', 'aqua_turtle', 'leaf_sprout', 'star_owl', 'spark_fox',
      'frost_slime', 'ember_drake', 'coral_knight', 'moss_bear', 'sun_cat',
      'magma_golem', 'tide_whale', 'bloom_fairy', 'celest_dragon', 'phoenix_king',
      'cloud_sheep', 'thorn_dino', 'lava_crab', 'frost_wolf', 'thunder_bird',
    ];
    const themes = [
      { key: 'crimson', label: 'Crimson', element: 'fire', bonusHp: 4, bonusAtk: 3, rarityShift: 0 },
      { key: 'azure', label: 'Azure', element: 'water', bonusHp: 8, bonusAtk: 1, rarityShift: 0 },
      { key: 'verdant', label: 'Verdant', element: 'nature', bonusHp: 6, bonusAtk: 2, rarityShift: 0 },
      { key: 'solar', label: 'Solar', element: 'star', bonusHp: 2, bonusAtk: 4, rarityShift: 1 },
      { key: 'shadow', label: 'Shadow', element: 'star', bonusHp: 0, bonusAtk: 5, rarityShift: 1 },
      { key: 'crystal', label: 'Crystal', element: 'water', bonusHp: 10, bonusAtk: 3, rarityShift: 1 },
      { key: 'storm', label: 'Storm', element: 'fire', bonusHp: 5, bonusAtk: 5, rarityShift: 2 },
      { key: 'royal', label: 'Royal', element: 'star', bonusHp: 14, bonusAtk: 6, rarityShift: 2 },
    ];
    const rarityOrder = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];

    let variantIdx = 0;
    themes.forEach((t) => {
      baseIds.forEach((bId) => {
        const base = CRITTERS[bId];
        const newId = `${t.key}_${bId}`;
        const baseRIdx = rarityOrder.indexOf(base.rarity);
        const newRarity = rarityOrder[Math.min(4, baseRIdx + (t.rarityShift > 1 ? 1 : 0))];
        CRITTERS[newId] = {
          id: newId,
          name: `${t.label} ${base.name}`,
          rarity: newRarity,
          element: t.element,
          role: base.role,
          baseHp: base.baseHp + t.bonusHp,
          baseAtk: base.baseAtk + t.bonusAtk,
          skillName: `${t.label} ${base.skillName}`,
          skillDesc: base.skillDesc,
          skillType: base.skillType,
          skillPower: base.skillPower,
          cooldown: base.cooldown,
        };
        if (global.MathRPG.Sprites && global.MathRPG.Sprites.registerVariant) {
          global.MathRPG.Sprites.registerVariant(newId, bId, t.key, variantIdx++);
        }
      });
    });
  })();

  function rollSummonCritter(minRarity = null) {
    const allowedRarities = minRarity === 'Rare'
      ? ['Rare', 'Epic', 'Legendary', 'Mythic']
      : ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];

    let totalWeight = 0;
    allowedRarities.forEach((r) => (totalWeight += RARITY_STYLES[r].weight));

    let roll = Math.random() * totalWeight;
    let chosenRarity = allowedRarities[0];
    for (const r of allowedRarities) {
      roll -= RARITY_STYLES[r].weight;
      if (roll <= 0) {
        chosenRarity = r;
        break;
      }
    }

    const candidates = Object.values(CRITTERS).filter((c) => c.rarity === chosenRarity);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  const RELICS = {
    relic_hat: { id: 'relic_hat', name: 'Wisdom Hat', cost: 110, hpBonus: 15, atkBonus: 6, desc: '+15 HP & +6 ATK to equipped critter.' },
    relic_ring: { id: 'relic_ring', name: 'Flame Ring', cost: 130, hpBonus: 0, atkBonus: 12, desc: '+12 ATK to equipped critter.' },
    relic_shell: { id: 'relic_shell', name: 'Aegis Shell', cost: 120, hpBonus: 35, atkBonus: 2, desc: '+35 HP & +2 ATK to equipped critter.' },
    relic_clover: { id: 'relic_clover', name: 'Lucky Clover', cost: 140, hpBonus: 20, atkBonus: 8, desc: '+20 HP & +8 ATK to equipped critter.' },
  };

  function computeSquadSynergies(squadIds) {
    const members = squadIds.map((id) => CRITTERS[id]).filter(Boolean);
    const roles = new Set(members.map((m) => m.role));
    const elCounts = {};
    members.forEach((m) => { elCounts[m.element] = (elCounts[m.element] || 0) + 1; });

    let hpMult = 1;
    let atkMult = 1;
    const labels = [];

    if (roles.has('Tank') && roles.has('Striker') && roles.has('Healer')) {
      hpMult += 0.15;
      labels.push('Balanced Trio (+15% HP)');
    }
    const maxEl = Math.max(0, ...Object.values(elCounts));
    if (maxEl >= 3) {
      atkMult += 0.25;
      labels.push('Triple Element (+25% ATK)');
    } else if (maxEl === 2) {
      atkMult += 0.12;
      labels.push('Element Duo (+12% ATK)');
    }

    return { hpMult, atkMult, labels };
  }

  const SHOP_ITEMS = [
    { id: 'xp_candy', name: 'XP Candy', spriteKey: 'item_candy', cost: 45, desc: 'Level up any critter by +1 Lv.', type: 'candy', amount: 1 },
    { id: 'hp_potion', name: 'HP Potion', spriteKey: 'item_potion', cost: 40, desc: 'Use in battle to heal squad +45 HP.', type: 'item', itemKey: 'hpPotion', amount: 1 },
    { id: 'shield_charm', name: 'Shield Charm', spriteKey: 'item_charm', cost: 50, desc: 'Use in battle to shield squad +35.', type: 'item', itemKey: 'shieldCharm', amount: 1 },
    { id: 'shard_pack', name: 'Mystery Shards', spriteKey: 'item_shards', cost: 80, desc: '+5 Shards for a random owned critter.', type: 'shards', amount: 5 },
    { id: 'relic_hat', name: 'Wisdom Hat', spriteKey: 'relic_hat', cost: 110, desc: 'Relic: +15 HP & +6 ATK.', type: 'relic', relicId: 'relic_hat' },
    { id: 'relic_ring', name: 'Flame Ring', spriteKey: 'relic_ring', cost: 130, desc: 'Relic: +12 ATK.', type: 'relic', relicId: 'relic_ring' },
    { id: 'relic_shell', name: 'Aegis Shell', spriteKey: 'relic_shell', cost: 120, desc: 'Relic: +35 HP & +2 ATK.', type: 'relic', relicId: 'relic_shell' },
    { id: 'relic_clover', name: 'Lucky Clover', spriteKey: 'relic_clover', cost: 140, desc: 'Relic: +20 HP & +8 ATK.', type: 'relic', relicId: 'relic_clover' },
  ];

  const DAILY_QUESTS = [
    { id: 'q_solve_5', title: 'Warm-Up Wiz', desc: 'Answer 5 math questions correctly', goal: 5, metric: 'correct', rewardGems: 35, rewardGold: 40 },
    { id: 'q_streak_3', title: 'Combo Master', desc: 'Reach a 3-answer combo streak', goal: 3, metric: 'bestStreak', rewardGems: 40, rewardGold: 50 },
    { id: 'q_win_1', title: 'Dungeon Explorer', desc: 'Win 1 battle stage', goal: 1, metric: 'wins', rewardGems: 50, rewardGold: 60 },
    { id: 'q_review_1', title: 'Bounce Back', desc: 'Fix 1 question in Mistake Journal', goal: 1, metric: 'reviewed', rewardGems: 45, rewardGold: 45 },
  ];

  const ACHIEVEMENTS = [
    { id: 'ach_first_win', title: 'First Victory', desc: 'Clear your first stage', rewardGems: 40, check: (s) => Object.keys(s.clearedStages).length >= 1 },
    { id: 'ach_combo_8', title: 'Combo Wizard', desc: 'Reach an 8-answer streak', rewardGems: 60, check: (s) => s.stats.bestStreak >= 8 },
    { id: 'ach_collect_10', title: 'Critter Tamer', desc: 'Collect 10 unique critters', rewardGems: 75, check: (s) => Object.keys(s.roster).length >= 10 },
    { id: 'ach_high_rarity', title: 'Mythic Hunter', desc: 'Own a Legendary or Mythic critter', rewardGems: 100, check: (s) => Object.keys(s.roster).some((id) => ['Legendary', 'Mythic'].includes(CRITTERS[id]?.rarity)) },
    { id: 'ach_boss_slayer', title: 'Boss Slayer', desc: 'Defeat Lord Algebra in Citadel Stage 50', rewardGems: 150, check: (s) => (s.clearedStages.citadel_50 || 0) > 0 },
    { id: 'ach_tower_5', title: 'Tower Climber', desc: 'Reach Floor 5 in Endless Math Tower', rewardGems: 80, check: (s) => (s.towerBestFloor || 0) >= 5 },
  ];

  const ENEMIES = {
    slime_green: { id: 'slime_green', name: 'Gloop', element: 'nature', hp: 56, atk: 10 },
    acorn_gob: { id: 'acorn_gob', name: 'Nutkin', element: 'nature', hp: 72, atk: 13 },
    crab_pinch: { id: 'crab_pinch', name: 'Snippy', element: 'water', hp: 86, atk: 15 },
    bat_shadow: { id: 'bat_shadow', name: 'Swoop', element: 'star', hp: 96, atk: 18 },
    lava_imp: { id: 'lava_imp', name: 'Pyro Imp', element: 'fire', hp: 112, atk: 21 },
    ice_wisp: { id: 'ice_wisp', name: 'Frost Wisp', element: 'water', hp: 108, atk: 20 },
    skeleton_knight: { id: 'skeleton_knight', name: 'Bone Knight', element: 'star', hp: 104, atk: 19 },
    venom_spider: { id: 'venom_spider', name: 'Venomfang', element: 'nature', hp: 98, atk: 19 },
    thunder_harpy: { id: 'thunder_harpy', name: 'Storm Harpy', element: 'star', hp: 110, atk: 22 },
    magma_wyrm: { id: 'magma_wyrm', name: 'Magma Wyrm', element: 'fire', hp: 126, atk: 24 },
    boss_golem: { id: 'boss_golem', name: 'King Calculor', element: 'nature', hp: 195, atk: 23, isBoss: true, bossShield: 2 },
    boss_treant: { id: 'boss_treant', name: 'Elder Thornbark', element: 'nature', hp: 215, atk: 25, isBoss: true, bossShield: 2 },
    boss_kraken: { id: 'boss_kraken', name: 'Frac-Kraken', element: 'water', hp: 245, atk: 27, isBoss: true, bossShield: 2 },
    boss_titan: { id: 'boss_titan', name: 'Magma Titan', element: 'fire', hp: 275, atk: 29, isBoss: true, bossShield: 3 },
    boss_overlord: { id: 'boss_overlord', name: 'Lord Algebra', element: 'star', hp: 320, atk: 32, isBoss: true, bossShield: 3 },
  };

  // 250 Stages (50 slow-paced progressive stages per region)
  function buildRegionStages(cfg) {
    const stages = [];
    for (let i = 1; i <= 50; i++) {
      const arcIdx = Math.min(cfg.arcs.length - 1, Math.floor((i - 1) / 5));
      const arc = cfg.arcs[arcIdx];
      const isFinalBoss = i === 50;
      const isMiniBoss = !isFinalBoss && i % 10 === 0;
      const isBoss = isFinalBoss || isMiniBoss;

      // Slower, gentler difficulty curve across 50 stages
      const enemyScale = Number((0.72 + ((i - 1) / 49) * 0.78).toFixed(2));
      const tier = i <= 15 ? 1 : i <= 35 ? 2 : 3;
      const e1 = cfg.pool[(i - 1) % cfg.pool.length];
      const e2 = cfg.pool[i % cfg.pool.length];
      const enemies = isFinalBoss
        ? [e1, cfg.bossId]
        : isMiniBoss
          ? [e1, cfg.miniBossId]
          : i <= 5
            ? [e1]
            : [e1, e2];

      stages.push({
        id: `${cfg.id}_${i}`,
        name: isFinalBoss ? `50. ${cfg.bossTitle}` : isMiniBoss ? `${i}. ${arc.label} (Mini-Boss)` : `${i}. ${arc.label}`,
        isBoss,
        bossSprite: isFinalBoss ? cfg.bossId : isMiniBoss ? cfg.miniBossId : null,
        bossBanter: isFinalBoss ? cfg.bossBanter : isMiniBoss ? `Stage ${i} Checkpoint! Show me what you learned in ${arc.label}!` : null,
        topics: arc.topics,
        tier,
        enemyScale,
        enemies,
        rewards: {
          gold: Math.round((cfg.baseGold + i * 2.5) * (isBoss ? 1.5 : 1)),
          gems: Math.round((cfg.baseGems + Math.floor(i * 0.8)) * (isBoss ? 1.6 : 1)),
          xpCandy: isFinalBoss ? 10 : isMiniBoss ? 5 : (i % 5 === 0 ? 3 : 2),
        },
      });
    }
    return stages;
  }

  const REGIONS = [
    {
      id: 'meadow',
      name: 'Number Meadow',
      gradeLabel: 'Grades 1–2',
      mapX: 22,
      mapY: 70,
      bossSprite: 'boss_golem',
      stages: buildRegionStages({
        id: 'meadow',
        pool: ['slime_green', 'acorn_gob', 'crab_pinch'],
        miniBossId: 'acorn_gob',
        bossId: 'boss_golem',
        bossTitle: 'King Calculor',
        bossBanter: 'Halt! After 50 meadow stages, prove your addition and subtraction mastery!',
        baseGold: 30,
        baseGems: 20,
        arcs: [
          { label: 'Counting & +10', topics: ['add_basic'] },
          { label: 'Sunny Sums +10', topics: ['add_basic'] },
          { label: 'Addition to 20', topics: ['add_basic'] },
          { label: 'Subtraction to 12', topics: ['sub_basic'] },
          { label: 'Subtraction to 25', topics: ['sub_basic'] },
          { label: 'Add & Sub Mix', topics: ['add_basic', 'sub_basic'] },
          { label: 'Coin Counting', topics: ['money_count'] },
          { label: 'Pixel Clocks', topics: ['tell_time'] },
          { label: 'Time & Money', topics: ['money_count', 'tell_time'] },
          { label: 'Meadow Mastery', topics: ['add_basic', 'sub_basic', 'tell_time', 'money_count'] },
        ],
      }),
    },
    {
      id: 'forest',
      name: 'Times Table Forest',
      gradeLabel: 'Grades 2–3',
      mapX: 22,
      mapY: 28,
      bossSprite: 'boss_treant',
      stages: buildRegionStages({
        id: 'forest',
        pool: ['acorn_gob', 'venom_spider', 'bat_shadow'],
        miniBossId: 'venom_spider',
        bossId: 'boss_treant',
        bossTitle: 'Elder Thornbark',
        bossBanter: 'Grrr! Let us see if your times tables can chop through my ancient bark!',
        baseGold: 55,
        baseGems: 25,
        arcs: [
          { label: '2x–5x Glade', topics: ['mul_tables'] },
          { label: '2x–5x Practice', topics: ['mul_tables'] },
          { label: '4x–9x Woods', topics: ['mul_tables'] },
          { label: '4x–9x Deep Woods', topics: ['mul_tables'] },
          { label: '10x–12x Canopy', topics: ['mul_tables'] },
          { label: 'Division Basics', topics: ['div_basic'] },
          { label: 'Division Hollow', topics: ['div_basic'] },
          { label: 'Missing Numbers', topics: ['missing_num'] },
          { label: 'Mul & Div Mix', topics: ['mul_tables', 'div_basic'] },
          { label: 'Forest Mastery', topics: ['mul_tables', 'div_basic', 'missing_num'] },
        ],
      }),
    },
    {
      id: 'cove',
      name: 'Fraction Cove',
      gradeLabel: 'Grades 3–4',
      mapX: 56,
      mapY: 74,
      bossSprite: 'boss_kraken',
      stages: buildRegionStages({
        id: 'cove',
        pool: ['crab_pinch', 'ice_wisp', 'bat_shadow'],
        miniBossId: 'crab_pinch',
        bossId: 'boss_kraken',
        bossTitle: 'Kraken Reef',
        bossBanter: 'Blub! My eight tentacles love tricky fractions! Ready to sink?',
        baseGold: 80,
        baseGems: 32,
        arcs: [
          { label: 'Pizza Fractions', topics: ['fraction_compare'] },
          { label: 'Comparing Slices', topics: ['fraction_compare'] },
          { label: 'Halves & Quarters', topics: ['fraction_of_num'] },
          { label: 'Parts of Numbers', topics: ['fraction_of_num'] },
          { label: 'Fraction Mix', topics: ['fraction_compare', 'fraction_of_num'] },
          { label: 'Clock Pier', topics: ['tell_time'] },
          { label: 'Treasure Coins', topics: ['money_count'] },
          { label: 'Sea Stories', topics: ['word_problem'] },
          { label: 'Tidal Gauntlet', topics: ['fraction_compare', 'fraction_of_num', 'tell_time'] },
          { label: 'Cove Mastery', topics: ['fraction_compare', 'fraction_of_num', 'mul_tables'] },
        ],
      }),
    },
    {
      id: 'mountain',
      name: 'Measure Mountain',
      gradeLabel: 'Grades 4–5',
      mapX: 80,
      mapY: 49,
      bossSprite: 'boss_titan',
      stages: buildRegionStages({
        id: 'mountain',
        pool: ['ice_wisp', 'thunder_harpy', 'magma_wyrm', 'skeleton_knight'],
        miniBossId: 'magma_wyrm',
        bossId: 'boss_titan',
        bossTitle: 'Magma Titan',
        bossBanter: 'ROAR! You climbed all 50 mountain trails! Face my volcanic fury!',
        baseGold: 105,
        baseGems: 40,
        arcs: [
          { label: 'Small Perimeter', topics: ['perimeter_rect'] },
          { label: 'Ridge Perimeter', topics: ['perimeter_rect'] },
          { label: 'Small Area', topics: ['area_rect'] },
          { label: 'Cliff Area', topics: ['area_rect'] },
          { label: 'Perimeter & Area', topics: ['perimeter_rect', 'area_rect'] },
          { label: 'Multi-Digit Easy', topics: ['multi_ops'] },
          { label: 'Multi-Digit Pro', topics: ['multi_ops'] },
          { label: 'Critter Stories', topics: ['word_problem'] },
          { label: 'Alpine Mix', topics: ['perimeter_rect', 'area_rect', 'multi_ops'] },
          { label: 'Mountain Mastery', topics: ['perimeter_rect', 'area_rect', 'word_problem'] },
        ],
      }),
    },
    {
      id: 'citadel',
      name: 'Citadel of Mastery',
      gradeLabel: 'Grades 5–6',
      mapX: 83,
      mapY: 22,
      bossSprite: 'boss_overlord',
      stages: buildRegionStages({
        id: 'citadel',
        pool: ['lava_imp', 'ice_wisp', 'bat_shadow'],
        miniBossId: 'boss_kraken',
        bossId: 'boss_overlord',
        bossTitle: 'Lord Algebra',
        bossBanter: 'Welcome to Stage 250, hero! Solve my toughest challenges if you dare!',
        baseGold: 135,
        baseGems: 50,
        arcs: [
          { label: 'Percent Basics', topics: ['percent_basic'] },
          { label: 'Percent Mastery', topics: ['percent_basic'] },
          { label: 'Order of Ops I', topics: ['order_ops'] },
          { label: 'Order of Ops II', topics: ['order_ops'] },
          { label: 'Percent & Ops', topics: ['percent_basic', 'order_ops'] },
          { label: 'Story Vault', topics: ['word_problem'] },
          { label: 'Geometry & %', topics: ['area_rect', 'percent_basic'] },
          { label: 'Dark Hallway', topics: ['multi_ops', 'order_ops'] },
          { label: 'Grand Gauntlet', topics: ['percent_basic', 'order_ops', 'word_problem'] },
          { label: 'Citadel Mastery', topics: ['percent_basic', 'order_ops', 'area_rect', 'word_problem'] },
        ],
      }),
    },
  ];

  function getCritterStats(critterId, level = 1, stars = 1, relicId = null, synergy = null) {
    const base = CRITTERS[critterId];
    if (!base) return null;
    const lvlScale = 1 + (level - 1) * 0.14;
    const starScale = 1 + (stars - 1) * 0.22;
    const relic = relicId ? RELICS[relicId] : null;
    const hpMult = synergy ? synergy.hpMult : 1;
    const atkMult = synergy ? synergy.atkMult : 1;

    return {
      ...base,
      level,
      stars,
      evolved: stars >= 3,
      relicId,
      maxHp: Math.round((base.baseHp * lvlScale * starScale + (relic ? relic.hpBonus : 0)) * hpMult),
      atk: Math.round((base.baseAtk * lvlScale * starScale + (relic ? relic.atkBonus : 0)) * atkMult),
    };
  }

  MathRPG.Data = {
    ELEMENTS,
    RARITY_STYLES,
    CRITTERS,
    RELICS,
    SHOP_ITEMS,
    DAILY_QUESTS,
    ACHIEVEMENTS,
    ENEMIES,
    REGIONS,
    getElementMultiplier,
    getCritterStats,
    computeSquadSynergies,
    rollSummonCritter,
  };
})(window);
