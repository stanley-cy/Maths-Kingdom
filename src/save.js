/**
 * Multi-Slot Player Save & Progression System (3 Save Slots in localStorage)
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
      gold: 120,
      gems: 150,
      xpCandy: 5,
      inventory: {
        hpPotion: 2,
        shieldCharm: 1,
      },
      relicsOwned: [],
      equippedRelics: {}, // critterId -> relicId
      achievements: {}, // achId -> true
      towerBestFloor: 0,
      roster: {
        flame_pup: { level: 1, stars: 1, shards: 0 },
        aqua_turtle: { level: 1, stars: 1, shards: 0 },
        leaf_sprout: { level: 1, stars: 1, shards: 0 },
      },
      squad: ['flame_pup', 'aqua_turtle', 'leaf_sprout'],
      clearedStages: {},
      mistakes: [], // { id, prompt, answer, hint, topicKey, topicLabel, type, choices, visual }
      topicStats: {}, // topicLabel -> { answered, correct }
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
        inventory: { ...defaults.inventory, ...(parsed.inventory || {}) },
        stats: { ...defaults.stats, ...(parsed.stats || {}) },
        topicStats: parsed.topicStats || {},
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        relicsOwned: Array.isArray(parsed.relicsOwned) ? parsed.relicsOwned : [],
        equippedRelics: parsed.equippedRelics || {},
        achievements: parsed.achievements || {},
        towerBestFloor: parsed.towerBestFloor || 0,
      };
      // Reset daily quests if new day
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
    getActiveSlotId,
    setActiveSlotId,
    loadSave,
    writeSave,
    resetSave,
    listSlotSummaries,
  };
})(window);
