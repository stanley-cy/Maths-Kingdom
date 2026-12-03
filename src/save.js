/**
 * Multi-Slot Player Save & Progression System (3 Save Slots + Export/Import Backup)
 */
(function (global) {
  const MathRPG = (global.MathRPG = global.MathRPG || {});
  const ACTIVE_SLOT_KEY = 'math_critters_active_slot';
  const SLOT_PREFIX = 'math_critters_rpg_v2_';
  const SLOTS = ['slot_1', 'slot_2', 'slot_3'];

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function createDefaultDaily() {
    return {
      date: getTodayKey(),
      correct: 0,
      bestStreak: 0,
      wins: 0,
      reviewed: 0,
      claimed: {},
    };
  }

  function createDefaultSave(slotId = 'slot_1') {
    const num = slotId.split('_')[1] || '1';
    return {
      slotId,
      playerName: `Hero ${num}`,
      gold: 50,
      gems: 60,
      xpCandy: 2,
      universalShards: 0,
      pity: { epic: 0, mythic: 0 },
      milestonesClaimed: {},
      checkIn: { streak: 0, dayIndex: 0, lastClaimDate: null },
      camp: { lastCollectMs: Date.now() },
      inventory: {
        hpPotion: 1,
        shieldCharm: 1,
      },
      relicsOwned: [],
      equippedRelics: {},
      achievements: {},
      towerBestFloor: 0,
      roster: {
        flame_pup: { level: 1, stars: 1, shards: 0, shiny: false },
        aqua_turtle: { level: 1, stars: 1, shards: 0, shiny: false },
        leaf_sprout: { level: 1, stars: 1, shards: 0, shiny: false },
      },
      squad: ['flame_pup', 'aqua_turtle', 'leaf_sprout'],
      clearedStages: {},
      mistakes: [],
      topicStats: {},
      daily: createDefaultDaily(),
      stats: {
        answered: 0,
        correct: 0,
        bestStreak: 0,
      },
    };
  }

  function getActiveSlotId() {
    try {
      const s = global.localStorage.getItem(ACTIVE_SLOT_KEY);
      return SLOTS.includes(s) ? s : 'slot_1';
    } catch {
      return 'slot_1';
    }
  }

  function setActiveSlotId(slotId) {
    if (!SLOTS.includes(slotId)) return;
    try {
      global.localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
    } catch {}
  }

  function loadSave(slotId = getActiveSlotId()) {
    const defaults = createDefaultSave(slotId);
    try {
      const raw = global.localStorage.getItem(SLOT_PREFIX + slotId);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const merged = {
        ...defaults,
        ...parsed,
        slotId,
        pity: { ...defaults.pity, ...(parsed.pity || {}) },
        checkIn: { ...defaults.checkIn, ...(parsed.checkIn || {}) },
        camp: { ...defaults.camp, ...(parsed.camp || {}) },
        milestonesClaimed: parsed.milestonesClaimed || {},
        universalShards: parsed.universalShards || 0,
        inventory: { ...defaults.inventory, ...(parsed.inventory || {}) },
        stats: { ...defaults.stats, ...(parsed.stats || {}) },
        topicStats: parsed.topicStats || {},
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        relicsOwned: Array.isArray(parsed.relicsOwned) ? parsed.relicsOwned : [],
        equippedRelics: parsed.equippedRelics || {},
        achievements: parsed.achievements || {},
        towerBestFloor: parsed.towerBestFloor || 0,
      };
      if (!merged.daily || merged.daily.date !== getTodayKey()) {
        merged.daily = createDefaultDaily();
      }
      return merged;
    } catch {
      return defaults;
    }
  }

  function writeSave(save) {
    const slotId = save.slotId || getActiveSlotId();
    try {
      global.localStorage.setItem(SLOT_PREFIX + slotId, JSON.stringify(save));
    } catch {}
  }

  function resetSave(slotId = getActiveSlotId()) {
    const fresh = createDefaultSave(slotId);
    writeSave(fresh);
    return fresh;
  }

  function exportSaveJson(save) {
    return JSON.stringify(save, null, 2);
  }

  function importSaveJson(rawStr, slotId = getActiveSlotId()) {
    const parsed = JSON.parse(rawStr);
    if (!parsed || typeof parsed !== 'object' || !parsed.roster || !Array.isArray(parsed.squad)) {
      throw new Error('Invalid Critter Quest save file.');
    }
    parsed.slotId = slotId;
    writeSave(parsed);
    return loadSave(slotId);
  }

  function listSlotSummaries() {
    return SLOTS.map((slotId) => {
      const s = loadSave(slotId);
      return {
        slotId,
        playerName: s.playerName,
        critterCount: Object.keys(s.roster).length,
        stagesCleared: Object.keys(s.clearedStages).length,
        answered: s.stats.answered,
      };
    });
  }

  MathRPG.Save = {
    SLOTS,
    getTodayKey,
    getActiveSlotId,
    setActiveSlotId,
    loadSave,
    writeSave,
    resetSave,
    exportSaveJson,
    importSaveJson,
    listSlotSummaries,
  };
})(window);
