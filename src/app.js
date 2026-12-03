/**
 * Critter Quest: Math Kingdom — Main Game Controller
 */
(function (global) {
  const { Sprites, Audio: SFX, MathEngine, Data, Save } = global.MathRPG;

  let save = Save.loadSave();
  let battle = null;
  let activeReviewId = null;

  const $ = (id) => document.getElementById(id);

  function getEvoTier(stars = 1) {
    return stars >= 5 ? 2 : stars >= 3 ? 1 : 0;
  }

  function initPixelUiIcons() {
    const map = {
      map: 'ui_map',
      squad: 'ui_squad',
      camp: 'ui_camp',
      summon: 'ui_summon',
      shop: 'ui_shop',
      quests: 'ui_quests',
    };
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      const iconKey = map[btn.dataset.tab];
      const ico = btn.querySelector('.nav-ico');
      if (iconKey && ico) {
        ico.innerHTML = `<img class="ui-px-ico" src="${Sprites.getSpriteDataUrl(iconKey, 2)}" alt="${btn.dataset.tab}" />`;
      }
    });
    const gearBtn = $('btn-settings');
    if (gearBtn) gearBtn.innerHTML = `<img class="ui-px-ico-sm" src="${Sprites.getSpriteDataUrl('ui_gear', 2)}" alt="Settings" />`;
  }

  let animFrame = 0;
  function startSpriteAnimLoop() {
    setInterval(() => {
      animFrame = animFrame === 0 ? 1 : 0;
      document.querySelectorAll('img[data-anim-key]').forEach((img) => {
        const k = img.dataset.animKey;
        const sc = Number(img.dataset.animScale) || 4;
        const evo = Number(img.dataset.animEvo) || 0;
        const sh = img.dataset.animShiny === '1';
        img.src = Sprites.getSpriteDataUrl(k, sc, evo, sh, animFrame);
      });
    }, 550);
  }

  function spawnEmote(unitUid, emoji) {
    const el = $(unitUid);
    if (!el) return;
    const span = document.createElement('span');
    span.className = 'dq-emote';
    span.textContent = emoji;
    el.appendChild(span);
    setTimeout(() => span.remove(), 900);
  }

  function init() {
    bindEvents();
    initPixelUiIcons();
    startSpriteAnimLoop();
    renderHud();
    renderMap();
    renderSquad();
  }

  function bindEvents() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.click();
        SFX.playMusic('map');
        switchTab(btn.dataset.tab);
      });
    });

    $('btn-music').addEventListener('click', () => {
      const next = !SFX.isMusicMuted();
      SFX.setMusicMuted(next);
      $('btn-music').textContent = next ? '🔇🎵' : '🎵';
      if (!next) SFX.playMusic(battle ? (battle.stage.isBoss ? 'boss' : 'battle') : 'map');
    });

    $('btn-mute').addEventListener('click', () => {
      const next = !SFX.isMuted();
      SFX.setMuted(next);
      $('btn-mute').textContent = next ? '🔇' : '🔊';
      if (!next) SFX.click();
    });

    $('btn-guide').addEventListener('click', () => {
      SFX.click();
      $('guide-modal').classList.remove('hidden');
    });
    $('btn-close-guide').addEventListener('click', () => {
      SFX.click();
      $('guide-modal').classList.add('hidden');
    });

    $('btn-settings').addEventListener('click', () => {
      SFX.click();
      switchTab('report');
    });
    $('btn-close-report').addEventListener('click', () => {
      SFX.click();
      switchTab('map');
    });

    // Summon / Fusion sub-tabs
    $('subtab-portal').addEventListener('click', () => {
      SFX.click();
      $('subtab-portal').classList.add('active');
      $('subtab-fusion').classList.remove('active');
      $('panel-portal').classList.remove('hidden');
      $('panel-fusion').classList.add('hidden');
      renderSummonState();
    });
    $('subtab-fusion').addEventListener('click', () => {
      SFX.click();
      $('subtab-fusion').classList.add('active');
      $('subtab-portal').classList.remove('active');
      $('panel-fusion').classList.remove('hidden');
      $('panel-portal').classList.add('hidden');
      renderFusionLab();
    });
    $('btn-recycle-shards').addEventListener('click', handleRecycleShards);

    // Camp Collect
    $('btn-camp-collect').addEventListener('click', collectCampResources);

    // Daily Check-In
    $('btn-claim-checkin').addEventListener('click', claimDailyCheckIn);

    // Save Backup Export / Copy / Import
    $('btn-export-save').addEventListener('click', handleExportDownload);
    $('btn-copy-save').addEventListener('click', handleCopySaveCode);
    $('btn-import-save').addEventListener('click', handleImportSaveCode);

    // Pre-Answer Hint & Finger Scratchpad
    $('btn-math-hint').addEventListener('click', () => {
      if (!battle || !battle.question) return;
      SFX.click();
      battle.usedHint = true;
      $('math-hint').textContent = `💡 Hint: ${battle.question.hint} (No Crit bonus this turn)`;
      $('math-hint').classList.remove('hidden');
    });
    $('btn-scratchpad').addEventListener('click', openScratchpad);
    $('btn-close-pad').addEventListener('click', () => {
      SFX.click();
      $('scratchpad-modal').classList.add('hidden');
    });
    initScratchpadCanvas();

    $('btn-summon-one').addEventListener('click', () => handleSummon(1));
    $('btn-summon-ten').addEventListener('click', () => handleSummon(10));

    $('btn-attack').addEventListener('click', () => openMathChallenge('attack'));
    $('btn-skill').addEventListener('click', () => openMathChallenge('skill'));
    $('btn-use-potion').addEventListener('click', usePotionInBattle);
    $('btn-use-charm').addEventListener('click', useCharmInBattle);
    $('btn-flee').addEventListener('click', () => {
      SFX.click();
      endBattle(false, true);
    });

    document.querySelectorAll('.num-key').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.click();
        const key = btn.dataset.key;
        const input = $('math-input');
        if (key === 'clear') input.value = '';
        else if (key === 'back') input.value = input.value.slice(0, -1);
        else if (input.value.length < 6) input.value += key;
      });
    });

    $('btn-submit-answer').addEventListener('click', () => {
      submitMathAnswer($('math-input').value.trim());
    });

    global.addEventListener('keydown', (e) => {
      if (!battle || battle.phase !== 'math' || !battle.question) return;
      if (battle.question.type !== 'number') return;

      const input = $('math-input');
      if (e.key >= '0' && e.key <= '9') {
        if (input.value.length < 6) input.value += e.key;
      } else if (e.key === 'Backspace') {
        input.value = input.value.slice(0, -1);
      } else if (e.key === 'Enter') {
        submitMathAnswer(input.value.trim());
      }
    });

    $('btn-result-ok').addEventListener('click', () => {
      SFX.click();
      $('result-modal').classList.add('hidden');
      switchTab('map');
    });
  }

  function switchTab(tab) {
    const inBattle = tab === 'battle';
    $('main-nav').classList.toggle('hidden', inBattle);

    document.querySelectorAll('.nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });

    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    $(`view-${tab}`).classList.add('active');

    if (tab === 'map') renderMap();
    if (tab === 'squad') renderSquad();
    if (tab === 'camp') renderCamp();
    else stopCampLoop();
    if (tab === 'summon') {
      renderSummonState();
      renderFusionLab();
    }
    if (tab === 'shop') renderShop();
    if (tab === 'quests') renderQuestsAndJournal();
    if (tab === 'report') renderReportAndSlots();
  }

  function renderHud() {
    $('hud-hero-name').textContent = save.playerName || 'Hero';
    $('hud-gold').textContent = save.gold;
    $('hud-gems').textContent = save.gems;
    $('hud-candy').textContent = save.xpCandy;
    $('icon-gold').src = Sprites.getSpriteDataUrl('item_gold', 2);
    $('icon-gem').src = Sprites.getSpriteDataUrl('item_gem', 2);
    $('icon-candy').src = Sprites.getSpriteDataUrl('item_candy', 2);

    const acc = save.stats.answered > 0
      ? Math.round((save.stats.correct / save.stats.answered) * 100)
      : 0;
    $('hud-acc').textContent = `${acc}% Acc`;
    $('stat-acc').textContent = `${acc}%`;
    $('stat-streak').textContent = save.stats.bestStreak;

    $('badge-summon').classList.toggle('hidden', save.gems < 60);
    const hasClaimableQuest = Data.DAILY_QUESTS.some(
      (q) => (save.daily[q.metric] || 0) >= q.goal && !save.daily.claimed[q.id]
    );
    const canCheckIn = save.checkIn.lastClaimDate !== Save.getTodayKey();
    $('badge-quests').classList.toggle('hidden', !(hasClaimableQuest || canCheckIn));

    const campPending = getCampPending();
    $('badge-camp').classList.toggle('hidden', campPending.gold < 10 && campPending.candy < 1 && campPending.gems < 1);
  }

  // ==================== WORLD MAP & SEQUENTIAL UNLOCKING ====================

  let selectedMapStage = { regionId: 'meadow', stageId: 'meadow_1' };

  function isStageUnlocked(region, idx) {
    if (idx === 0) return true;
    const prevStage = region.stages[idx - 1];
    return (save.clearedStages[prevStage.id] || 0) > 0;
  }

  function getNextUnlockedStage(region) {
    for (let i = 0; i < region.stages.length; i++) {
      if (isStageUnlocked(region, i) && !(save.clearedStages[region.stages[i].id] > 0)) {
        return region.stages[i];
      }
    }
    return region.stages[region.stages.length - 1];
  }

  function renderMap() {
    const jumpBar = $('region-jump-bar');
    jumpBar.innerHTML = '';

    const board = $('world-map-board');
    board.innerHTML = '';

    // Endless Math Tower Banner at top of scrollable world
    const towerBanner = document.createElement('div');
    towerBanner.className = 'tower-scroll-banner';
    towerBanner.innerHTML = `
      <div>
        <strong>🗼 Endless Math Tower</strong>
        <span style="margin-left:8px;">Best Floor: ${save.towerBestFloor || 0}</span>
      </div>
      <button id="btn-map-tower" class="pixel-btn btn-gold btn-small">Climb!</button>
    `;
    towerBanner.querySelector('#btn-map-tower').addEventListener('click', () => {
      SFX.click();
      startTowerBattle(1);
    });
    board.appendChild(towerBanner);

    // Quick Region Jump Pills
    Data.REGIONS.forEach((reg) => {
      const pill = document.createElement('button');
      pill.className = `pixel-btn btn-small ${selectedMapStage.regionId === reg.id ? 'active' : ''}`;
      pill.textContent = reg.name.split(' ')[0];
      pill.addEventListener('click', () => {
        SFX.click();
        const nextSt = getNextUnlockedStage(reg);
        selectedMapStage = { regionId: reg.id, stageId: nextSt.id };
        renderMap();
      });
      jumpBar.appendChild(pill);
    });

    // Render all 5 Biome Sections from Citadel (top) down to Meadow (bottom)
    let activeNodeEl = null;
    const regionsTopDown = Data.REGIONS.slice().reverse();
    const SECTION_H = 3100; // Spacious ~60px per stage so nodes never crowd or overlap!

    regionsTopDown.forEach((region) => {
      const clearedCount = region.stages.filter((s) => (save.clearedStages[s.id] || 0) > 0).length;
      const section = document.createElement('div');
      section.id = `biome_${region.id}`;
      section.className = 'biome-section';
      section.style.height = `${SECTION_H}px`;
      section.style.backgroundImage = `url(${Sprites.getBiomeMapSection(region.id)})`;

      // Region Banner Header
      const header = document.createElement('div');
      header.className = 'biome-header';
      header.innerHTML = `<span>${region.name} (${region.gradeLabel})</span><span>${clearedCount}/50 ★</span>`;
      section.appendChild(header);

      // Lay out all 50 stages along the winding pixel road (bottom-to-top)
      region.stages.forEach((st, idx) => {
        const unlocked = isStageUnlocked(region, idx);
        const stars = save.clearedStages[st.id] || 0;
        const isSelected = selectedMapStage.stageId === st.id;

        const yPx = SECTION_H - 72 - (idx / 49) * (SECTION_H - 184);
        const xPct = 50 + Math.sin(idx * 0.72) * 26.25;

        const node = document.createElement('button');
        node.className = `scroll-stage-node biome-${region.id} ${stars > 0 ? 'cleared' : ''} ${st.isBoss ? 'boss-node' : ''} ${isSelected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
        node.style.left = `${xPct}%`;
        node.style.top = `${yPx}px`;
        node.disabled = !unlocked;
        node.title = `${region.name} — ${st.name}`;

        if (!unlocked) {
          node.innerHTML = `<span class="node-num">🔒</span>`;
        } else if (st.isBoss && st.bossSprite) {
          node.innerHTML = `
            <img class="pixel-sprite map-boss-sprite" src="${Sprites.getSpriteDataUrl(st.bossSprite, 3)}" alt="Boss" />
            <span class="scroll-node-stars">${stars > 0 ? '★'.repeat(stars) : `Boss ${idx + 1}`}</span>
          `;
        } else {
          node.innerHTML = `
            <span class="node-num">${idx + 1}</span>
            <span class="scroll-node-stars">${stars > 0 ? '★'.repeat(stars) : ''}</span>
          `;
        }

        if (unlocked) {
          node.addEventListener('click', () => {
            SFX.click();
            if (isSelected) {
              launchStageWithIntro(region, st);
            } else {
              selectedMapStage = { regionId: region.id, stageId: st.id };
              renderMap();
            }
          });
        }

        section.appendChild(node);

        if (isSelected) {
          activeNodeEl = node;
          const leadId = save.squad[0] || 'flame_pup';
          const leadOwned = save.roster[leadId];
          const evo = leadOwned ? getEvoTier(leadOwned.stars) : 0;
          const sh = leadOwned ? !!leadOwned.shiny : false;
          const heroPin = document.createElement('img');
          heroPin.className = 'pixel-sprite map-hero-pin';
          heroPin.dataset.animKey = leadId;
          heroPin.dataset.animScale = '4';
          heroPin.dataset.animEvo = String(evo);
          heroPin.dataset.animShiny = sh ? '1' : '0';
          heroPin.src = Sprites.getSpriteDataUrl(leadId, 4, evo, sh, animFrame);
          heroPin.style.left = `${xPct}%`;
          heroPin.style.top = `${yPx}px`;
          section.appendChild(heroPin);
        }
      });

      board.appendChild(section);
    });

    // Clean Single Stage Action Bar below Map
    const region = Data.REGIONS.find((r) => r.id === selectedMapStage.regionId) || Data.REGIONS[0];
    let stageIdx = region.stages.findIndex((s) => s.id === selectedMapStage.stageId);
    if (stageIdx < 0 || !isStageUnlocked(region, stageIdx)) {
      const nextSt = getNextUnlockedStage(region);
      stageIdx = region.stages.indexOf(nextSt);
      selectedMapStage.stageId = nextSt.id;
    }
    const stage = region.stages[stageIdx];
    const stars = save.clearedStages[stage.id] || 0;
    const starText = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'New Stage!';

    const avgSquadLv = Math.round(
      save.squad.reduce((sum, id) => sum + ((save.roster[id] && save.roster[id].level) || 1), 0) / Math.max(1, save.squad.length)
    );
    const recLv = stage.recLevel || 1;
    const lvColor = avgSquadLv >= recLv ? '#4ade80' : '#fb923c';
    const waveTag = stage.waves > 1 ? ' • 2 Waves' : '';

    const bar = $('selected-stage-bar');
    bar.innerHTML = `
      <div class="selected-stage-info">
        <h3>${region.name} — ${stage.name}</h3>
        <div class="muted">${region.gradeLabel} • <strong style="color:${lvColor}">Rec. Lv.${recLv}</strong>${waveTag} • ${starText} • ${stage.rewards.gold}● ${stage.rewards.gems}◆ ${stage.rewards.xpCandy}★</div>
      </div>
      <button id="btn-enter-stage" class="pixel-btn btn-primary btn-large">⚔️ Battle!</button>
    `;
    $('btn-enter-stage').addEventListener('click', () => {
      SFX.click();
      launchStageWithIntro(region, stage);
    });

    // Auto-scroll smoothly to current selected stage
    if (activeNodeEl) {
      setTimeout(() => {
        activeNodeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 30);
    }
  }

  function launchStageWithIntro(region, stage) {
    if (stage.conceptTip) {
      $('concept-tip-title').textContent = `💡 Math Trick: ${stage.conceptTip.title}`;
      $('concept-tip-text').textContent = stage.conceptTip.text;
      $('concept-tip-modal').classList.remove('hidden');
      $('btn-concept-tip-go').onclick = () => {
        SFX.click();
        $('concept-tip-modal').classList.add('hidden');
        if (stage.isBoss && stage.bossBanter) showBossBanter(region, stage);
        else startBattle(region, stage.id);
      };
    } else if (stage.isBoss && stage.bossBanter) {
      showBossBanter(region, stage);
    } else {
      startBattle(region, stage.id);
    }
  }

  function openStagePicker(region) {
    $('picker-region-title').textContent = `${region.name} (${region.gradeLabel})`;
    const selIdx = Math.max(0, region.stages.findIndex((s) => s.id === selectedMapStage.stageId));
    let chapterIdx = Math.floor(selIdx / 10);

    function renderPickerBody() {
      const chapBar = $('chapter-tabs');
      chapBar.innerHTML = '';
      for (let c = 0; c < 5; c++) {
        const btn = document.createElement('button');
        btn.className = `pixel-btn btn-small ${c === chapterIdx ? 'active' : ''}`;
        btn.textContent = `${c * 10 + 1}–${c * 10 + 10}`;
        btn.addEventListener('click', () => {
          SFX.click();
          chapterIdx = c;
          renderPickerBody();
        });
        chapBar.appendChild(btn);
      }

      const trail = $('region-stage-trail');
      trail.innerHTML = '';
      const slice = region.stages.slice(chapterIdx * 10, chapterIdx * 10 + 10);
      slice.forEach((st, offset) => {
        const globalIdx = chapterIdx * 10 + offset;
        const unlocked = isStageUnlocked(region, globalIdx);
        const stars = save.clearedStages[st.id] || 0;
        const isSelected = selectedMapStage.stageId === st.id;

        const btn = document.createElement('button');
        btn.className = `trail-node ${stars > 0 ? 'cleared' : ''} ${st.isBoss ? 'boss-trail' : ''} ${isSelected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
        btn.disabled = !unlocked;
        btn.innerHTML = `
          <span>${!unlocked ? '🔒' : st.isBoss ? '👑' : globalIdx + 1}</span>
          <span class="trail-stars">${!unlocked ? 'Locked' : stars > 0 ? '★'.repeat(stars) : 'Play'}</span>
        `;
        if (unlocked) {
          btn.addEventListener('click', () => {
            SFX.click();
            selectedMapStage = { regionId: region.id, stageId: st.id };
            $('stage-picker-modal').classList.add('hidden');
            renderMap();
          });
        }
        trail.appendChild(btn);
      });
    }

    renderPickerBody();
    $('stage-picker-modal').classList.remove('hidden');
  }

  function showBossBanter(region, stage) {
    $('banter-boss-img').src = Sprites.getSpriteDataUrl(stage.bossSprite || 'boss_golem', 5);
    $('banter-boss-name').textContent = stage.name;
    const textEl = $('banter-dialogue');
    textEl.textContent = '';
    $('boss-banter-modal').classList.remove('hidden');

    const fullText = stage.bossBanter;
    let i = 0;
    const timer = setInterval(() => {
      if (i < fullText.length) {
        textEl.textContent += fullText[i++];
      } else {
        clearInterval(timer);
      }
    }, 22);

    $('btn-banter-fight').onclick = () => {
      clearInterval(timer);
      SFX.click();
      $('boss-banter-modal').classList.add('hidden');
      startBattle(region, stage.id);
    };
  }

  // ==================== SQUAD & ROSTER ====================

  let rosterFilter = 'owned';

  function renderSquad() {
    const ownedCount = Object.keys(save.roster).length;
    const totalCount = Object.keys(Data.CRITTERS).length;
    $('roster-count-badge').textContent = `${ownedCount} / ${totalCount}`;

    // Collection Milestones Bar
    const mBar = $('milestones-bar');
    mBar.innerHTML = `<strong style="white-space:nowrap;font-size:12px;">🎁 Milestones:</strong>`;
    Data.COLLECTION_MILESTONES.forEach((m) => {
      const claimed = !!save.milestonesClaimed[m.count];
      const ready = !claimed && ownedCount >= m.count;
      const pill = document.createElement('button');
      pill.className = `milestone-pill ${ready ? 'ready' : ''} ${claimed ? 'claimed' : ''}`;
      pill.disabled = !ready;
      pill.textContent = claimed
        ? `${m.count} ✓`
        : ready
          ? `Claim ${m.count}! (+${m.rewardGems}◆)`
          : `${m.count} (${m.rewardGems}◆)`;
      if (ready) {
        pill.addEventListener('click', () => {
          SFX.victory();
          save.milestonesClaimed[m.count] = true;
          save.gems += m.rewardGems;
          save.gold += m.rewardGold;
          Save.writeSave(save);
          renderHud();
          renderSquad();
        });
      }
      mBar.appendChild(pill);
    });

    const synergy = Data.computeSquadSynergies(save.squad);
    const synBar = $('synergy-bar');
    synBar.innerHTML = synergy.labels.length > 0
      ? `<strong>Active Synergies:</strong> ${synergy.labels.map((l) => `<span class="synergy-pill">✨ ${l}</span>`).join('')}`
      : `<span class="muted">Tip: Mix Tank + Striker + Healer or same-element critters for Squad Synergy bonuses!</span>`;

    const squadBar = $('active-squad-bar');
    squadBar.innerHTML = save.squad
      .map((id) => {
        const owned = save.roster[id];
        const relicId = save.equippedRelics[id] || null;
        const stats = Data.getCritterStats(id, owned.level, owned.stars, relicId, synergy, owned.shiny);
        return `
          <div class="squad-slot">
            <img class="pixel-sprite critter-sprite-sm" src="${Sprites.getSpriteDataUrl(id, 4, stats.evolved, owned.shiny)}" alt="${stats.name}" />
            <div>
              <div class="critter-name">${stats.name}${owned.shiny ? ' ✨' : ''}</div>
              <div class="critter-stats">Lv.${stats.level} ${'★'.repeat(stats.stars)}</div>
            </div>
          </div>
        `;
      })
      .join('');

    const filterBar = $('roster-filter-bar');
    filterBar.innerHTML = '';
    const filters = [
      ['owned', `Owned (${ownedCount})`],
      ['all', `All (${totalCount})`],
      ['Common', 'Common'],
      ['Rare', 'Rare'],
      ['Epic', 'Epic'],
      ['Legendary', 'Legendary'],
      ['Mythic', 'Mythic'],
    ];
    filters.forEach(([key, label]) => {
      const btn = document.createElement('button');
      btn.className = `pixel-btn btn-small ${rosterFilter === key ? 'active' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        SFX.click();
        rosterFilter = key;
        renderSquad();
      });
      filterBar.appendChild(btn);
    });

    const grid = $('roster-grid');
    grid.innerHTML = '';

    const list = Object.values(Data.CRITTERS).filter((base) => {
      if (rosterFilter === 'owned') return !!save.roster[base.id];
      if (rosterFilter === 'all') return true;
      return base.rarity === rosterFilter;
    });

    list.forEach((base) => {
      const owned = save.roster[base.id];
      const inSquad = save.squad.includes(base.id);
      const el = Data.ELEMENTS[base.element];
      const rarityColor = Data.RARITY_STYLES[base.rarity].color;
      const card = document.createElement('div');
      card.className = `critter-card pixel-panel ${inSquad ? 'in-squad' : ''} ${owned ? '' : 'locked'}`;

      if (!owned) {
        card.innerHTML = `
          <div class="critter-top">
            <img class="pixel-sprite critter-sprite-sm" src="${Sprites.getSpriteDataUrl(base.id, 4, false)}" alt="${base.name}" />
            <div>
              <div class="critter-name">${base.name}</div>
              <div class="badge-row">
                <span class="el-badge" style="background:${el.color}">${el.label}</span>
                <span class="rarity-pill" style="background:${rarityColor}">${base.rarity}</span>
              </div>
            </div>
          </div>
          <div class="critter-stats">${base.role} • Unlock via Summon Portal!</div>
        `;
      } else {
        const equippedId = save.equippedRelics[base.id] || '';
        const stats = Data.getCritterStats(base.id, owned.level, owned.stars, equippedId || null, null, owned.shiny);
        const canStarUp = owned.shards >= 10 && owned.stars < 5;
        const lvlCost = Data.getLevelUpCost(owned.level);
        const canLevel = save.xpCandy >= lvlCost.candy && save.gold >= lvlCost.gold;
        const relicOptions = (save.relicsOwned || [])
          .map((rId) => `<option value="${rId}" ${equippedId === rId ? 'selected' : ''}>${Data.RELICS[rId].name}</option>`)
          .join('');
        card.innerHTML = `
          <div class="critter-top">
            <span class="portrait-frame portrait-${base.rarity} ${owned.shiny ? 'portrait-shiny' : ''}">
              <img class="pixel-sprite critter-sprite-sm" src="${Sprites.getSpriteDataUrl(base.id, 4, getEvoTier(owned.stars), owned.shiny, 0)}" alt="${base.name}" />
            </span>
            <div>
              <div class="critter-name">${base.name}${owned.stars >= 5 ? ' 🌟' : stats.evolved ? ' 👑' : ''}</div>
              <div class="badge-row">
                <span class="el-badge" style="background:${el.color}">${el.label}</span>
                <span class="rarity-pill" style="background:${rarityColor}">${base.rarity}</span>
                ${owned.shiny ? '<span class="shiny-badge">✨ SHINY</span>' : ''}
              </div>
            </div>
          </div>
          <div class="critter-stats">
            Lv.${owned.level} | ${'★'.repeat(owned.stars)} | Shards: ${owned.shards}/10<br/>
            HP ${stats.maxHp} | ATK ${stats.atk} • ${base.role}<br/>
            <em>${stats.skillName}</em>: ${stats.skillDesc}
          </div>
          ${(save.relicsOwned || []).length > 0 ? `
            <select class="relic-select" data-relic="${base.id}">
              <option value="">No Relic</option>
              ${relicOptions}
            </select>
          ` : ''}
          <div class="critter-actions">
            <button class="pixel-btn btn-small ${inSquad ? 'btn-danger' : 'btn-primary'}" data-toggle="${base.id}">
              ${inSquad ? 'Remove' : 'Add'}
            </button>
            <button class="pixel-btn btn-small btn-gold" data-feed="${base.id}" ${!canLevel ? 'disabled' : ''}>
              +1 Lv (${lvlCost.candy}★ ${lvlCost.gold}●)
            </button>
            <button class="pixel-btn btn-small btn-gold" data-feed5="${base.id}" ${!canLevel ? 'disabled' : ''}>
              +5 Lv
            </button>
            ${canStarUp ? `<button class="pixel-btn btn-small btn-primary" data-star="${base.id}">Star Up!</button>` : ''}
          </div>
        `;

        card.querySelector('[data-relic]')?.addEventListener('change', (e) => {
          SFX.click();
          const val = e.target.value;
          if (!val) delete save.equippedRelics[base.id];
          else save.equippedRelics[base.id] = val;
          Save.writeSave(save);
          renderSquad();
        });

        card.querySelector('[data-toggle]')?.addEventListener('click', () => {
          SFX.click();
          toggleSquadMember(base.id);
        });
        card.querySelector('[data-feed]')?.addEventListener('click', () => {
          const c = Data.getLevelUpCost(owned.level);
          if (save.xpCandy < c.candy || save.gold < c.gold) return;
          SFX.heal();
          save.xpCandy -= c.candy;
          save.gold -= c.gold;
          owned.level += 1;
          Save.writeSave(save);
          renderHud();
          renderSquad();
        });
        card.querySelector('[data-feed5]')?.addEventListener('click', () => {
          let leveled = 0;
          for (let step = 0; step < 5; step++) {
            const c = Data.getLevelUpCost(owned.level);
            if (save.xpCandy >= c.candy && save.gold >= c.gold) {
              save.xpCandy -= c.candy;
              save.gold -= c.gold;
              owned.level += 1;
              leveled++;
            } else break;
          }
          if (leveled > 0) {
            SFX.heal();
            Save.writeSave(save);
            renderHud();
            renderSquad();
          }
        });
        card.querySelector('[data-star]')?.addEventListener('click', () => {
          if (owned.shards < 10) return;
          SFX.summon();
          owned.shards -= 10;
          owned.stars += 1;
          Save.writeSave(save);
          renderSquad();
        });
      }

      grid.appendChild(card);
    });
  }

  function toggleSquadMember(id) {
    const idx = save.squad.indexOf(id);
    if (idx >= 0) {
      if (save.squad.length <= 1) return;
      save.squad.splice(idx, 1);
    } else {
      if (save.squad.length >= 3) save.squad.shift();
      save.squad.push(id);
    }
    Save.writeSave(save);
    renderSquad();
  }

  // ==================== CRITTER CAMP / PIXEL SANCTUARY ====================

  let campTimer = null;
  const CAMP_QUOTES = ['Let’s do math!', 'So sunny!', 'Yummy candy!', 'Ready to battle!', 'Math is fun!', 'Shiny hunting!'];

  function getCampPending() {
    const now = Date.now();
    const last = (save.camp && save.camp.lastCollectMs) || now;
    const mins = Math.max(0, Math.min(480, (now - last) / 60000)); // Cap at 8 hours
    const countBoost = 1 + Math.min(2, Object.keys(save.roster).length * 0.03);
    return {
      gold: Math.floor(mins * 0.6 * countBoost),
      candy: Math.floor((mins / 20) * countBoost),
      gems: Math.floor((mins / 30) * countBoost),
      mins: Math.floor(mins),
    };
  }

  function stopCampLoop() {
    if (campTimer) {
      clearInterval(campTimer);
      campTimer = null;
    }
  }

  function renderCamp() {
    stopCampLoop();
    const yard = $('camp-yard');
    yard.style.backgroundImage = `url(${Sprites.getCampBackdrop()})`;
    yard.innerHTML = '';

    const ownedIds = Object.keys(save.roster);
    const campers = ownedIds.slice(0, 5);

    const camperEls = campers.map((id, i) => {
      const owned = save.roster[id];
      const div = document.createElement('div');
      div.className = 'camp-critter';
      div.style.left = `${18 + i * 16}%`;
      div.style.top = `${66 + (i % 2) * 14}%`;
      div.innerHTML = `
        <span class="camp-bubble hidden"></span>
        <img class="pixel-sprite" data-anim-key="${id}" data-anim-scale="4" data-anim-evo="${getEvoTier(owned.stars)}" data-anim-shiny="${owned.shiny ? '1' : '0'}" src="${Sprites.getSpriteDataUrl(id, 4, getEvoTier(owned.stars), owned.shiny, animFrame)}" alt="${id}" />
      `;
      yard.appendChild(div);
      return div;
    });

    function wanderCampers() {
      camperEls.forEach((el) => {
        el.style.left = `${12 + Math.random() * 76}%`;
        el.style.top = `${56 + Math.random() * 34}%`;
        const b = el.querySelector('.camp-bubble');
        if (Math.random() < 0.35) {
          b.textContent = CAMP_QUOTES[Math.floor(Math.random() * CAMP_QUOTES.length)];
          b.classList.remove('hidden');
        } else {
          b.classList.add('hidden');
        }
      });
      updateCampStations();
    }

    function updateCampStations() {
      const p = getCampPending();
      $('camp-stations').innerHTML = `
        <div class="camp-station-card"><strong>⛏️ Gold Mine</strong><span>Ready: <strong>${p.gold} ●</strong></span></div>
        <div class="camp-station-card"><strong>🧁 Candy Bakery</strong><span>Ready: <strong>${p.candy} ★</strong></span></div>
        <div class="camp-station-card"><strong>⛲ Gem Fountain</strong><span>Ready: <strong>${p.gems} ◆</strong></span></div>
      `;
      $('btn-camp-collect').disabled = p.gold < 1 && p.candy < 1 && p.gems < 1;
    }

    updateCampStations();
    campTimer = setInterval(wanderCampers, 2600);
  }

  function collectCampResources() {
    const p = getCampPending();
    if (p.gold < 1 && p.candy < 1 && p.gems < 1) return;
    SFX.victory();
    save.gold += p.gold;
    save.xpCandy += p.candy;
    save.gems += p.gems;
    save.camp.lastCollectMs = Date.now();
    Save.writeSave(save);
    renderHud();
    renderCamp();
  }

  // ==================== SUMMON PORTAL (PITY + SHINY) & FUSION LAB ====================

  function renderSummonState() {
    $('btn-summon-one').disabled = save.gems < 60;
    $('btn-summon-ten').disabled = save.gems < 550;
    const p = save.pity || { epic: 0, mythic: 0 };
    $('pity-bar').innerHTML = `
      <span class="pity-pill">Epic+ Pity: ${p.epic}/10</span>
      <span class="pity-pill">Legendary/Mythic Pity: ${p.mythic}/50</span>
    `;
  }

  function grantSummonedCritter(picked, shinyChance = 0.05) {
    const isShiny = Math.random() < shinyChance;
    const isNew = !save.roster[picked.id];
    if (isNew) {
      save.roster[picked.id] = { level: 1, stars: 1, shards: 0, shiny: isShiny };
    } else {
      save.roster[picked.id].shards += 10;
      if (isShiny && !save.roster[picked.id].shiny) {
        save.roster[picked.id].shiny = true;
      }
    }
    return { picked, isNew, isShiny };
  }

  function handleSummon(count, forcedMinRarity = null, free = false) {
    const cost = free ? 0 : (count === 10 ? 550 : 60);
    if (save.gems < cost) return;
    save.gems -= cost;
    SFX.summon();

    const results = [];
    for (let i = 0; i < count; i++) {
      save.pity.epic = (save.pity.epic || 0) + 1;
      save.pity.mythic = (save.pity.mythic || 0) + 1;

      let minRarity = forcedMinRarity;
      if (save.pity.mythic >= 50) {
        minRarity = 'Legendary';
      } else if (save.pity.epic >= 10 || (count === 10 && i === 9)) {
        minRarity = minRarity || 'Epic';
      }

      const picked = Data.rollSummonCritter(minRarity);
      if (picked.rarity === 'Legendary' || picked.rarity === 'Mythic') {
        save.pity.mythic = 0;
        save.pity.epic = 0;
      } else if (picked.rarity === 'Epic') {
        save.pity.epic = 0;
      }

      results.push(grantSummonedCritter(picked, 0.05));
    }

    Save.writeSave(save);
    renderHud();
    renderSummonState();

    const showcase = $('summon-showcase');
    if (count === 1) {
      const { picked, isNew, isShiny } = results[0];
      const rColor = Data.RARITY_STYLES[picked.rarity].color;
      showcase.innerHTML = `
        <img class="pixel-sprite" style="width:84px;height:84px;animation:popIn 0.3s ease;" src="${Sprites.getSpriteDataUrl(picked.id, 6, false, isShiny)}" alt="${picked.name}" />
        <div class="critter-name">${picked.name} <span class="rarity-pill" style="background:${rColor}">${picked.rarity}</span> ${isShiny ? '<span class="shiny-badge">✨ SHINY!</span>' : ''}</div>
        <p>${isNew ? '🎉 NEW CRITTER UNLOCKED!' : '✨ Duplicate! +10 Shards gained!'}</p>
      `;
    } else {
      $('btn-summon-one').disabled = true;
      $('btn-summon-ten').disabled = true;
      showcase.innerHTML = `
        <div class="portal-orb" style="font-size:56px;">🌀</div>
        <p>Summoning 10 Critters from the Pixel Portal...</p>
      `;
      setTimeout(() => {
        showcase.innerHTML = `<div class="ten-pull-grid" id="ten-pull-grid"></div>`;
        const gridEl = $('ten-pull-grid');
        results.forEach(({ picked, isNew, isShiny }, idx) => {
          setTimeout(() => {
            if (picked.rarity === 'Mythic' || picked.rarity === 'Legendary' || picked.rarity === 'Epic' || isShiny) SFX.crit();
            else SFX.click();
            const tile = document.createElement('div');
            tile.className = `pull-tile rarity-${picked.rarity}`;
            tile.innerHTML = `
              <img class="pixel-sprite" style="width:48px;height:48px;" src="${Sprites.getSpriteDataUrl(picked.id, 4, false, isShiny)}" alt="${picked.name}" />
              <strong>${picked.name}${isShiny ? ' ✨' : ''}</strong>
              <span>${picked.rarity}</span>
              <span>${isNew ? '🎉 NEW!' : '+10 Shards'}</span>
            `;
            gridEl.appendChild(tile);
            if (idx === results.length - 1) renderSummonState();
          }, idx * 115);
        });
      }, 450);
    }
  }

  function renderFusionLab() {
    $('hud-ushards').textContent = save.universalShards || 0;
    const grid = $('fusion-recipes');
    grid.innerHTML = '';

    Data.FUSION_RECIPES.forEach((rec) => {
      const canFuse = (save.universalShards || 0) >= rec.shards && save.gold >= rec.gold;
      const card = document.createElement('div');
      card.className = 'fusion-card';
      card.innerHTML = `
        <strong>⚗️ ${rec.label}</strong>
        <span class="muted">Shiny Chance: ${Math.round(rec.shinyChance * 100)}%</span>
        <button class="pixel-btn btn-small btn-primary" ${!canFuse ? 'disabled' : ''}>
          Fuse (${rec.shards} ✨ + ${rec.gold} ●)
        </button>
      `;
      card.querySelector('button').addEventListener('click', () => handleFuse(rec));
      grid.appendChild(card);
    });
  }

  function handleRecycleShards() {
    let recycled = 0;
    Object.values(save.roster).forEach((entry) => {
      if (entry.shards >= 10) {
        const take = entry.shards;
        entry.shards = 0;
        recycled += take;
      }
    });
    if (recycled === 0) {
      $('fusion-result').innerHTML = `<p class="muted">No spare shards (10+) to recycle yet. Summon duplicates first!</p>`;
      return;
    }
    SFX.correct();
    save.universalShards = (save.universalShards || 0) + recycled;
    Save.writeSave(save);
    renderFusionLab();
    $('fusion-result').innerHTML = `<p>♻️ Recycled <strong>+${recycled} Universal Shards ✨</strong>!</p>`;
  }

  function handleFuse(rec) {
    if ((save.universalShards || 0) < rec.shards || save.gold < rec.gold) return;
    save.universalShards -= rec.shards;
    save.gold -= rec.gold;
    SFX.summon();

    const picked = Data.rollSummonCritter(rec.minRarity);
    const { isNew, isShiny } = grantSummonedCritter(picked, rec.shinyChance);
    Save.writeSave(save);
    renderHud();
    renderFusionLab();

    const rColor = Data.RARITY_STYLES[picked.rarity].color;
    $('fusion-result').innerHTML = `
      <img class="pixel-sprite" style="width:72px;height:72px;animation:popIn 0.3s ease;" src="${Sprites.getSpriteDataUrl(picked.id, 5, false, isShiny)}" alt="${picked.name}" />
      <div class="critter-name">${picked.name} <span class="rarity-pill" style="background:${rColor}">${picked.rarity}</span> ${isShiny ? '<span class="shiny-badge">✨ SHINY!</span>' : ''}</div>
      <p>${isNew ? '🎉 Fused a NEW Critter!' : '✨ Fused duplicate (+10 Shards)!'}</p>
    `;
  }

  // ==================== GOLD SHOP ====================

  function renderShop() {
    $('shop-bag-summary').textContent = `Bag: 🧪 ${save.inventory.hpPotion} | 🛡️ ${save.inventory.shieldCharm}`;
    const grid = $('shop-grid');
    grid.innerHTML = '';

    Data.SHOP_ITEMS.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'shop-card pixel-panel';
      card.innerHTML = `
        <div>
          <div class="shop-icon"><img class="pixel-sprite" style="width:48px;height:48px;" src="${Sprites.getSpriteDataUrl(item.spriteKey, 3)}" alt="${item.name}" /></div>
          <div class="critter-name">${item.name}</div>
          <p class="muted">${item.desc}</p>
        </div>
        <button class="pixel-btn btn-gold" data-buy="${item.id}" ${save.gold < item.cost ? 'disabled' : ''}>
          Buy (${item.cost} ●)
        </button>
      `;
      card.querySelector('[data-buy]').addEventListener('click', () => buyShopItem(item));
      grid.appendChild(card);
    });
  }

  function buyShopItem(item) {
    if (save.gold < item.cost) return;
    save.gold -= item.cost;
    SFX.correct();

    let msg = `Bought ${item.name}!`;
    if (item.type === 'candy') {
      save.xpCandy += item.amount;
    } else if (item.type === 'item') {
      save.inventory[item.itemKey] = (save.inventory[item.itemKey] || 0) + item.amount;
    } else if (item.type === 'shards') {
      const ownedIds = Object.keys(save.roster);
      const randId = ownedIds[Math.floor(Math.random() * ownedIds.length)];
      save.roster[randId].shards += item.amount;
      msg = `+${item.amount} Shards for ${Data.CRITTERS[randId].name}!`;
    } else if (item.type === 'relic') {
      if (!save.relicsOwned.includes(item.relicId)) {
        save.relicsOwned.push(item.relicId);
        msg = `Unlocked Relic: ${item.name}! Equip it in Critters tab!`;
      } else {
        save.xpCandy += 2;
        msg = `Already owned ${item.name} — converted to +2 ★ XP Candy!`;
      }
    }

    Save.writeSave(save);
    renderHud();
    renderShop();

    const toast = $('shop-toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 1800);
  }

  // ==================== 7-DAY CHECK-IN, QUESTS & MISTAKE JOURNAL ====================

  function renderCheckInCalendar() {
    const today = Save.getTodayKey();
    const ci = save.checkIn || { streak: 0, dayIndex: 0, lastClaimDate: null };
    const claimedToday = ci.lastClaimDate === today;

    $('checkin-streak').textContent = ci.streak || 0;
    const claimBtn = $('btn-claim-checkin');
    claimBtn.disabled = claimedToday;
    claimBtn.textContent = claimedToday ? 'Claimed Today ✓' : `Claim Day ${(ci.dayIndex % 7) + 1}!`;

    const grid = $('checkin-calendar');
    grid.innerHTML = Data.CHECKIN_REWARDS.map((r, idx) => {
      const currentIdx = ci.dayIndex % 7;
      const isPast = idx < currentIdx || (claimedToday && idx === currentIdx);
      const isToday = !claimedToday && idx === currentIdx;
      return `
        <div class="checkin-day ${isPast ? 'claimed' : ''} ${isToday ? 'today' : ''}">
          <strong>Day ${r.day}</strong>
          <span>${r.label}</span>
          <small>${isPast ? '✓' : isToday ? 'TODAY' : ''}</small>
        </div>
      `;
    }).join('');
  }

  function claimDailyCheckIn() {
    const today = Save.getTodayKey();
    const ci = save.checkIn || { streak: 0, dayIndex: 0, lastClaimDate: null };
    if (ci.lastClaimDate === today) return;

    const reward = Data.CHECKIN_REWARDS[ci.dayIndex % 7];
    SFX.victory();
    if (reward.gold) save.gold += reward.gold;
    if (reward.gems) save.gems += reward.gems;
    if (reward.xpCandy) save.xpCandy += reward.xpCandy;
    if (reward.hpPotion) save.inventory.hpPotion = (save.inventory.hpPotion || 0) + reward.hpPotion;
    if (reward.shieldCharm) save.inventory.shieldCharm = (save.inventory.shieldCharm || 0) + reward.shieldCharm;

    ci.streak = (ci.streak || 0) + 1;
    ci.dayIndex = (ci.dayIndex + 1) % 7;
    ci.lastClaimDate = today;
    save.checkIn = ci;
    Save.writeSave(save);
    renderHud();
    renderCheckInCalendar();

    if (reward.freeEpicPull) {
      switchTab('summon');
      handleSummon(1, 'Epic', true);
    }
  }

  function renderQuestsAndJournal() {
    renderCheckInCalendar();
    const qList = $('daily-quests-list');
    qList.innerHTML = '';

    Data.DAILY_QUESTS.forEach((q) => {
      const progress = Math.min(q.goal, save.daily[q.metric] || 0);
      const done = progress >= q.goal;
      const claimed = !!save.daily.claimed[q.id];
      const pct = Math.round((progress / q.goal) * 100);

      const row = document.createElement('div');
      row.className = 'quest-row';
      row.innerHTML = `
        <div>
          <strong>${q.title}</strong> — <span class="muted">${q.desc}</span>
          <div class="quest-bar-track"><div class="quest-bar-fill" style="width:${pct}%"></div></div>
          <small>${progress} / ${q.goal} • Reward: ${q.rewardGems}◆ ${q.rewardGold}●</small>
        </div>
        <button class="pixel-btn btn-small ${claimed ? '' : 'btn-primary'}" ${!done || claimed ? 'disabled' : ''}>
          ${claimed ? 'Claimed ✓' : done ? 'Claim!' : 'In Progress'}
        </button>
      `;

      if (done && !claimed) {
        row.querySelector('button').addEventListener('click', () => {
          SFX.victory();
          save.daily.claimed[q.id] = true;
          save.gems += q.rewardGems;
          save.gold += q.rewardGold;
          Save.writeSave(save);
          renderHud();
          renderQuestsAndJournal();
        });
      }
      qList.appendChild(row);
    });

    // Mistake Journal
    $('mistake-count-badge').textContent = `${save.mistakes.length} to review`;
    const mList = $('mistakes-list');
    const reviewBox = $('mistake-review-box');
    reviewBox.classList.add('hidden');
    mList.innerHTML = '';

    if (save.mistakes.length === 0) {
      mList.innerHTML = `<div class="pixel-panel muted">No mistakes logged! Great job!</div>`;
    } else {
      save.mistakes.forEach((m) => {
        const row = document.createElement('div');
        row.className = 'mistake-row';
        row.innerHTML = `
          <div>
            <span class="topic-pill">${m.topicLabel}</span>
            <strong style="margin-left:8px;">${m.prompt}</strong>
          </div>
          <button class="pixel-btn btn-small btn-gold">Practice (+8 ◆)</button>
        `;
        row.querySelector('button').addEventListener('click', () => openMistakeReview(m));
        mList.appendChild(row);
      });
    }

    renderAchievements();
  }

  function renderAchievements() {
    const achEl = $('achievements-list');
    achEl.innerHTML = '';
    let changed = false;

    Data.ACHIEVEMENTS.forEach((ach) => {
      const already = !!save.achievements[ach.id];
      const met = already || ach.check(save);
      if (met && !already) {
        save.achievements[ach.id] = true;
        save.gems += ach.rewardGems;
        changed = true;
      }

      const card = document.createElement('div');
      card.className = `ach-card ${met ? 'unlocked' : ''}`;
      card.innerHTML = `
        <strong>${met ? '🏆' : '🔒'} ${ach.title}</strong>
        <span class="muted">${ach.desc}</span>
        <small style="color:var(--accent-gold);">${met ? `Unlocked! (+${ach.rewardGems} ◆)` : `Reward: +${ach.rewardGems} ◆`}</small>
      `;
      achEl.appendChild(card);
    });

    if (changed) {
      Save.writeSave(save);
      renderHud();
    }
  }

  function openMistakeReview(m) {
    SFX.click();
    activeReviewId = m.id;
    const box = $('mistake-review-box');
    box.classList.remove('hidden');

    const visualHtml = MathEngine.renderVisualAidHtml(m.visual);
    if (m.type === 'choice' && m.choices) {
      const btns = m.choices.map((c) => `<button class="pixel-btn choice-btn" data-rev="${c}">${c}</button>`).join('');
      box.innerHTML = `
        <div class="math-challenge">
          <div class="math-prompt">${m.prompt}</div>
          ${visualHtml}
          <div class="math-hint">Tip: ${m.hint}</div>
          <div class="math-choice-ui">${btns}</div>
        </div>
      `;
      box.querySelectorAll('[data-rev]').forEach((b) => {
        b.addEventListener('click', () => checkMistakeReview(m, b.dataset.rev));
      });
    } else {
      box.innerHTML = `
        <div class="math-challenge">
          <div class="math-prompt">${m.prompt}</div>
          ${visualHtml}
          <div class="math-hint">Tip: ${m.hint}</div>
          <div class="answer-display-row">
            <input id="rev-input" class="review-input" type="text" inputmode="numeric" placeholder="?" />
            <button id="rev-submit" class="pixel-btn btn-primary">Check!</button>
          </div>
        </div>
      `;
      $('rev-submit').addEventListener('click', () => checkMistakeReview(m, $('rev-input').value.trim()));
    }
  }

  function checkMistakeReview(m, val) {
    if (!val) return;
    if (String(val).toLowerCase() === String(m.answer).toLowerCase()) {
      SFX.correct();
      save.mistakes = save.mistakes.filter((x) => x.id !== activeReviewId);
      save.gems += 8;
      save.daily.reviewed = (save.daily.reviewed || 0) + 1;
      Save.writeSave(save);
      renderHud();
      renderQuestsAndJournal();
    } else {
      SFX.wrong();
      alert(`Almost! Hint: ${m.hint}`);
    }
  }

  // ==================== SAVE SLOTS, BACKUP & PROGRESS REPORT ====================

  function handleExportDownload() {
    SFX.click();
    const json = Save.exportSaveJson(save);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `critter_quest_${save.slotId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    $('backup-status').textContent = '✅ Backup file downloaded!';
  }

  function handleCopySaveCode() {
    SFX.click();
    const json = Save.exportSaveJson(save);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(json).then(() => {
        $('backup-status').textContent = '✅ Save code copied to clipboard!';
      }).catch(() => {
        prompt('Copy your Save Code below:', json);
      });
    } else {
      prompt('Copy your Save Code below:', json);
    }
  }

  function handleImportSaveCode() {
    SFX.click();
    const raw = prompt('Paste your Critter Quest Save Code (JSON):');
    if (!raw || !raw.trim()) return;
    try {
      save = Save.importSaveJson(raw.trim(), Save.getActiveSlotId());
      renderHud();
      renderReportAndSlots();
      $('backup-status').textContent = '✅ Save imported successfully!';
      SFX.victory();
    } catch (err) {
      SFX.wrong();
      $('backup-status').textContent = '❌ Invalid save code. Please check and try again.';
    }
  }

  // ==================== FINGER SCRATCHPAD ====================

  let padMode = 'pen';

  function initScratchpadCanvas() {
    const canvas = $('scratchpad-canvas');
    const ctx = canvas.getContext('2d');
    let drawing = false;

    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * canvas.width,
        y: ((clientY - rect.top) / rect.height) * canvas.height,
      };
    };

    const startDraw = (e) => {
      e.preventDefault();
      drawing = true;
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    };
    const moveDraw = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.lineCap = 'round';
      ctx.lineWidth = padMode === 'erase' ? 18 : 4;
      ctx.strokeStyle = padMode === 'erase' ? '#fffbeb' : '#1e1b4b';
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };
    const endDraw = () => { drawing = false; };

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    canvas.addEventListener('touchend', endDraw);

    $('btn-pad-pen').addEventListener('click', () => {
      SFX.click();
      padMode = 'pen';
      $('btn-pad-pen').classList.add('btn-gold');
      $('btn-pad-erase').classList.remove('btn-gold');
    });
    $('btn-pad-erase').addEventListener('click', () => {
      SFX.click();
      padMode = 'erase';
      $('btn-pad-erase').classList.add('btn-gold');
      $('btn-pad-pen').classList.remove('btn-gold');
    });
    $('btn-pad-clear').addEventListener('click', () => {
      SFX.click();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    });
  }

  function openScratchpad() {
    SFX.click();
    if (battle && battle.question) {
      $('pad-question-preview').textContent = battle.question.prompt;
    }
    const canvas = $('scratchpad-canvas');
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    $('scratchpad-modal').classList.remove('hidden');
  }

  function renderReportAndSlots() {
    const slotsGrid = $('save-slots-grid');
    slotsGrid.innerHTML = '';
    const activeSlot = Save.getActiveSlotId();

    Save.listSlotSummaries().forEach((sum) => {
      const isActive = sum.slotId === activeSlot;
      const card = document.createElement('div');
      card.className = `slot-card pixel-panel ${isActive ? 'active-slot' : ''}`;
      card.innerHTML = `
        <div class="critter-name">${sum.playerName} ${isActive ? '(ACTIVE)' : ''}</div>
        <div class="muted">Critters: ${sum.critterCount}/200 • Cleared: ${sum.stagesCleared}/250 • Solved: ${sum.answered}</div>
        <div class="critter-actions">
          ${!isActive ? `<button class="pixel-btn btn-small btn-primary" data-load="${sum.slotId}">Switch</button>` : ''}
          <button class="pixel-btn btn-small" data-rename="${sum.slotId}">Rename</button>
          <button class="pixel-btn btn-small btn-danger" data-reset="${sum.slotId}">Reset</button>
        </div>
      `;

      card.querySelector('[data-load]')?.addEventListener('click', () => {
        SFX.click();
        Save.setActiveSlotId(sum.slotId);
        save = Save.loadSave(sum.slotId);
        renderHud();
        renderReportAndSlots();
      });

      card.querySelector('[data-rename]')?.addEventListener('click', () => {
        const name = prompt('Enter hero name:', sum.playerName);
        if (name && name.trim()) {
          const target = Save.loadSave(sum.slotId);
          target.playerName = name.trim().slice(0, 16);
          Save.writeSave(target);
          if (sum.slotId === activeSlot) save = target;
          renderHud();
          renderReportAndSlots();
        }
      });

      card.querySelector('[data-reset]')?.addEventListener('click', () => {
        if (confirm(`Reset ${sum.playerName}'s progress?`)) {
          const fresh = Save.resetSave(sum.slotId);
          if (sum.slotId === activeSlot) save = fresh;
          renderHud();
          renderReportAndSlots();
        }
      });

      slotsGrid.appendChild(card);
    });

    // Topic Report
    const reportEl = $('topic-report-list');
    const entries = Object.entries(save.topicStats || {});
    if (entries.length === 0) {
      reportEl.innerHTML = `<p class="muted">No math questions answered yet—play a stage to see your progress!</p>`;
      return;
    }

    reportEl.innerHTML = entries
      .map(([topic, st]) => {
        const pct = st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : 0;
        const barColor = pct >= 80 ? '#4ade80' : pct >= 50 ? '#facc15' : '#f43f5e';
        return `
          <div class="report-row">
            <strong>${topic}</strong>
            <div class="report-bar-track"><div class="report-bar-fill" style="width:${pct}%;background:${barColor}"></div></div>
            <span>${pct}% (${st.correct}/${st.answered})</span>
          </div>
        `;
      })
      .join('');
  }

  // ==================== BATTLE SYSTEM ====================

  function rollEnemyIntent(enemy, stageNum = 1) {
    const roll = Math.random();
    // Stages 16+ unlock Enemy Guard & Heal mechanics!
    if (stageNum >= 16 && !enemy.isBoss) {
      if (roll < 0.16) {
        const amt = Math.round(enemy.maxHp * 0.2);
        return { type: 'heal', amt, dmg: 0, label: `💚 Heal +${amt}` };
      }
      if (roll < 0.30) {
        const amt = Math.round(enemy.atk * 1.3);
        return { type: 'guard', amt, dmg: 0, label: `🛡️ Guard +${amt}` };
      }
    }
    const isHeavy = roll > 0.72;
    return {
      type: isHeavy ? 'heavy' : 'attack',
      dmg: isHeavy ? Math.round(enemy.atk * 1.45) : enemy.atk,
      label: isHeavy ? `⚠️ Heavy ${Math.round(enemy.atk * 1.45)}` : `⚔️ ${enemy.atk}`,
    };
  }

  function createEnemyUnits(enemyIds, scale, stageNum) {
    return enemyIds.map((eId, idx) => {
      const base = Data.ENEMIES[eId];
      const unit = {
        uid: `enemy_${idx}`,
        ...base,
        maxHp: Math.round(base.hp * scale),
        hp: Math.round(base.hp * scale),
        atk: Math.round(base.atk * scale),
        shield: 0,
        mathShield: base.bossShield || 0,
        status: { burn: 0, freeze: 0, defDown: 0 },
      };
      unit.intent = rollEnemyIntent(unit, stageNum);
      return unit;
    });
  }

  function startBattle(region, stageId, towerState = null) {
    const stage = towerState
      ? towerState.stage
      : region.stages.find((s) => s.id === stageId);
    if (!stage) return;

    const synergy = Data.computeSquadSynergies(save.squad);
    const allies = save.squad.map((id, idx) => {
      const owned = save.roster[id];
      const relicId = save.equippedRelics[id] || null;
      const stats = Data.getCritterStats(id, owned.level, owned.stars, relicId, synergy, owned.shiny);
      const prevAlly = towerState && towerState.allies ? towerState.allies[idx] : null;
      return {
        uid: `ally_${idx}`,
        ...stats,
        hp: prevAlly ? Math.min(stats.maxHp, Math.max(15, prevAlly.hp + 20)) : stats.maxHp,
        shield: 0,
        cd: 0,
        status: { atkUp: 0 },
      };
    });

    const scale = towerState ? 1 + (towerState.floor - 1) * 0.18 : (stage.enemyScale || 1);
    const stageNum = stage.stageNum || 1;
    const enemies = createEnemyUnits(stage.enemies, scale, stageNum);

    battle = {
      region,
      stage,
      scale,
      stageNum,
      wave: 1,
      totalWaves: stage.waves || 1,
      towerFloor: towerState ? towerState.floor : 0,
      allies,
      enemies,
      activeAllyIdx: 0,
      targetIdx: 0,
      combo: 0,
      misses: 0,
      usedHint: false,
      phase: 'pick',
      pendingMove: null,
      question: null,
      questionStartMs: 0,
    };

    SFX.playMusic(stage.isBoss ? 'boss' : 'battle');
    const arena = $('battle-arena');
    arena.style.backgroundImage = `url(${Sprites.getRegionBackdrop(region.id)})`;
    $('vfx-layer').innerHTML = '';
    const waveSuffix = battle.totalWaves > 1 ? ` (Wave 1/${battle.totalWaves})` : '';
    $('battle-stage-name').textContent = towerState
      ? `🗼 Math Tower — Floor ${towerState.floor}`
      : `${region.name} — ${stage.name}${waveSuffix}`;
    switchTab('battle');
    setBattleLog(towerState
      ? `Tower Floor ${towerState.floor}! ${allies[0].name}'s turn!`
      : `Wild monsters appeared! ${allies[0].name}'s turn!`);
    renderBattle();
  }

  function startTowerBattle(floor, prevAllies = null) {
    const allTopics = ['add_basic', 'sub_basic', 'mul_tables', 'div_basic', 'fraction_of_num', 'perimeter_rect', 'area_rect', 'percent_basic', 'order_ops', 'word_problem'];
    const isBoss = floor % 3 === 0;
    const enemyPool = ['slime_green', 'acorn_gob', 'crab_pinch', 'bat_shadow', 'lava_imp', 'ice_wisp'];
    const e1 = enemyPool[Math.floor(Math.random() * enemyPool.length)];
    const e2 = isBoss ? 'boss_golem' : enemyPool[Math.floor(Math.random() * enemyPool.length)];
    const region = Data.REGIONS[Math.min(4, Math.floor((floor - 1) / 2))];
    const stage = {
      id: `tower_${floor}`,
      name: `Floor ${floor}`,
      isBoss,
      topics: allTopics,
      tier: Math.min(3, 1 + Math.floor((floor - 1) / 3)),
      enemies: [e1, e2],
      rewards: { gold: 30 + floor * 12, gems: 20 + floor * 8, xpCandy: isBoss ? 3 : 1 },
    };
    startBattle(region, stage.id, { floor, stage, allies: prevAllies });
  }

  function setBattleLog(msg) {
    $('battle-log').textContent = msg;
  }

  function renderBattle() {
    if (!battle) return;
    $('battle-combo').textContent = `Combo: ${battle.combo}`;

    $('player-units').innerHTML = battle.allies
      .map((u, idx) => {
        const pct = Math.max(0, Math.round((u.hp / u.maxHp) * 100));
        const active = battle.phase !== 'anim' && idx === battle.activeAllyIdx && u.hp > 0;
        const statusHtml = u.status && u.status.atkUp > 0 ? `<div class="status-row"><span class="status-pill st-atkUp">⚔️+${u.status.atkUp}t</span></div>` : '';
        return `
          <div id="${u.uid}" class="dq-party-card ${active ? 'active-turn' : ''} ${u.hp <= 0 ? 'ko' : ''}">
            <span class="portrait-frame portrait-${u.rarity} ${u.shiny ? 'portrait-shiny' : ''}">
              <img class="pixel-sprite dq-party-sprite" data-anim-key="${u.id}" data-anim-scale="4" data-anim-evo="${getEvoTier(u.stars)}" data-anim-shiny="${u.shiny ? '1' : '0'}" src="${Sprites.getSpriteDataUrl(u.id, 4, getEvoTier(u.stars), u.shiny, animFrame)}" alt="${u.name}" />
            </span>
            <div class="unit-info">
              <div class="unit-name-row">
                <span>${u.name}</span>
                <span>${u.hp}/${u.maxHp}${u.shield > 0 ? ` (+${u.shield})` : ''}</span>
              </div>
              <div class="hp-bar-track"><div class="hp-bar-fill" style="width:${pct}%"></div></div>
              <div class="unit-sub">${Data.ELEMENTS[u.element].label} • ${u.cd > 0 ? `${u.cd}t wait` : 'Skill Ready!'}</div>
              ${statusHtml}
            </div>
          </div>
        `;
      })
      .join('');

    const eCol = $('enemy-units');
    eCol.innerHTML = battle.enemies
      .map((u, idx) => {
        const pct = Math.max(0, Math.round((u.hp / u.maxHp) * 100));
        const targeted = idx === battle.targetIdx && u.hp > 0;
        const intentBadge = u.hp > 0 ? `<span class="intent-pill">${u.status && u.status.freeze > 0 ? '❄️ Frozen' : u.intent.label}</span>` : '';
        const shieldBadge = u.mathShield > 0 && u.hp > 0 ? `<span class="boss-shield-pill">${u.mathShield}-Hit Shield</span>` : '';
        const stPills = [];
        if (u.status && u.status.burn > 0) stPills.push(`<span class="status-pill st-burn">🔥${u.status.burn}</span>`);
        if (u.status && u.status.freeze > 0) stPills.push(`<span class="status-pill st-freeze">❄️${u.status.freeze}</span>`);
        if (u.status && u.status.defDown > 0) stPills.push(`<span class="status-pill st-defDown">💔${u.status.defDown}</span>`);
        return `
          <div id="${u.uid}" class="dq-enemy-card ${u.isBoss ? 'is-boss' : ''} ${targeted ? 'targeted' : ''} ${u.hp <= 0 ? 'ko' : ''}" data-eidx="${idx}">
            <img class="pixel-sprite dq-enemy-sprite" src="${Sprites.getSpriteDataUrl(u.id, 6, false)}" alt="${u.name}" />
            <div class="dq-enemy-hud">
              <div class="unit-name-row">
                <span>${u.name}</span>
                <span>${u.hp}/${u.maxHp}${u.shield > 0 ? ` (+${u.shield})` : ''}</span>
              </div>
              <div class="hp-bar-track"><div class="hp-bar-fill" style="width:${pct}%"></div></div>
              <div class="unit-sub" style="justify-content:center;">
                ${intentBadge} ${shieldBadge}
              </div>
              ${stPills.length ? `<div class="status-row">${stPills.join('')}</div>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    eCol.querySelectorAll('[data-eidx]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.eidx);
        if (battle.enemies[idx].hp > 0 && battle.phase === 'pick') {
          SFX.click();
          battle.targetIdx = idx;
          renderBattle();
        }
      });
    });

    $('move-picker').classList.toggle('hidden', battle.phase !== 'pick');
    $('math-challenge').classList.toggle('hidden', battle.phase !== 'math');

    const active = battle.allies[battle.activeAllyIdx];
    const target = battle.enemies[battle.targetIdx];
    if (active && target) {
      $('active-critter-name').textContent = active.name;
      $('target-enemy-name').textContent = target.name;
      $('btn-attack').textContent = `⚔️ Attack (~${active.atk} DMG)`;
      const skillBtn = $('btn-skill');
      skillBtn.disabled = active.cd > 0;
      skillBtn.textContent = active.cd > 0 ? `✨ ${active.skillName} (${active.cd}t)` : `✨ ${active.skillName}`;
    }

    const potBtn = $('btn-use-potion');
    const charmBtn = $('btn-use-charm');
    potBtn.textContent = `🧪 HP Potion (${save.inventory.hpPotion || 0})`;
    potBtn.disabled = (save.inventory.hpPotion || 0) <= 0;
    charmBtn.textContent = `🛡️ Shield Charm (${save.inventory.shieldCharm || 0})`;
    charmBtn.disabled = (save.inventory.shieldCharm || 0) <= 0;
  }

  function usePotionInBattle() {
    if (!battle || battle.phase !== 'pick' || (save.inventory.hpPotion || 0) <= 0) return;
    save.inventory.hpPotion -= 1;
    Save.writeSave(save);
    renderHud();
    SFX.heal();
    battle.allies.forEach((a) => {
      if (a.hp > 0) {
        a.hp = Math.min(a.maxHp, a.hp + 45);
        spawnFloatText(a.uid, '+45', '#4ade80');
      }
    });
    setBattleLog('Used HP Potion! Whole squad healed +45 HP!');
    renderBattle();
  }

  function useCharmInBattle() {
    if (!battle || battle.phase !== 'pick' || (save.inventory.shieldCharm || 0) <= 0) return;
    save.inventory.shieldCharm -= 1;
    Save.writeSave(save);
    renderHud();
    SFX.heal();
    battle.allies.forEach((a) => {
      if (a.hp > 0) {
        a.shield += 35;
        spawnFloatText(a.uid, '+35 🛡️', '#38bdf8');
      }
    });
    setBattleLog('Used Shield Charm! Whole squad gained +35 Shield!');
    renderBattle();
  }

  function openMathChallenge(moveType) {
    SFX.click();
    battle.pendingMove = moveType;
    battle.phase = 'math';
    battle.usedHint = false;
    const adaptiveTier = MathEngine.getAdaptiveTier(battle.stage.tier, battle.combo, battle.misses);
    const gentleHelper = battle.misses >= 2;
    const qOpts = {
      trainingWheels: !!battle.stage.trainingWheels || gentleHelper,
      extraScaffold: !!battle.stage.trainingWheels || gentleHelper,
    };
    // Spiral Review stages pull missed questions from the student's Mistake Journal 35% of the time!
    if (battle.stage.isSpiralReview && save.mistakes.length > 0 && Math.random() < 0.35) {
      const m = save.mistakes[Math.floor(Math.random() * save.mistakes.length)];
      battle.question = { ...m, topicLabel: `Review: ${m.topicLabel}` };
    } else {
      battle.question = MathEngine.generateQuestion(battle.stage.topics, adaptiveTier, qOpts);
    }
    battle.questionStartMs = Date.now();

    const q = battle.question;
    $('math-topic-pill').textContent = q.topicLabel;
    $('math-move-label').textContent = moveType === 'skill' ? 'Charging Special Skill!' : 'Powering up Attack!';
    $('math-prompt').textContent = q.prompt;
    $('math-visual-aid').innerHTML = MathEngine.renderVisualAidHtml(q.visual);
    $('math-hint').classList.add('hidden');

    if (q.type === 'choice') {
      $('math-number-ui').classList.add('hidden');
      const choiceUi = $('math-choice-ui');
      choiceUi.classList.remove('hidden');
      choiceUi.innerHTML = q.choices
        .map((c) => `<button class="pixel-btn choice-btn" data-choice="${c}">${c}</button>`)
        .join('');
      choiceUi.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => submitMathAnswer(btn.dataset.choice));
      });
    } else {
      $('math-choice-ui').classList.add('hidden');
      $('math-number-ui').classList.remove('hidden');
      $('math-input').value = '';
    }

    renderBattle();
  }

  function submitMathAnswer(val) {
    if (!battle || battle.phase !== 'math' || !val) return;
    const q = battle.question;
    const isCorrect = String(val).toLowerCase() === String(q.answer).toLowerCase();
    const elapsedSec = (Date.now() - battle.questionStartMs) / 1000;

    save.stats.answered += 1;
    save.topicStats[q.topicLabel] = save.topicStats[q.topicLabel] || { answered: 0, correct: 0 };
    save.topicStats[q.topicLabel].answered += 1;

    if (isCorrect) {
      save.stats.correct += 1;
      save.topicStats[q.topicLabel].correct += 1;
      save.daily.correct = (save.daily.correct || 0) + 1;
      battle.combo += 1;
      if (battle.combo > save.stats.bestStreak) save.stats.bestStreak = battle.combo;
      if (battle.combo > (save.daily.bestStreak || 0)) save.daily.bestStreak = battle.combo;

      const isCrit = !battle.usedHint && (elapsedSec <= 4.5 || battle.combo >= 3);
      if (isCrit) SFX.crit();
      else SFX.correct();
      executePlayerMove(true, isCrit);
    } else {
      SFX.wrong();
      battle.combo = 0;
      battle.misses += 1;

      // Save to Mistake Journal (cap at 15)
      save.mistakes.unshift({
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        prompt: q.prompt,
        answer: q.answer,
        hint: q.hint,
        topicKey: q.topicKey,
        topicLabel: q.topicLabel,
        type: q.type,
        choices: q.choices || null,
        visual: q.visual || null,
      });
      if (save.mistakes.length > 15) save.mistakes.pop();

      $('math-hint').textContent = `Not quite! Answer: ${q.answer}. Tip: ${q.hint}`;
      $('math-hint').classList.remove('hidden');
      battle.phase = 'anim';
      setTimeout(() => executePlayerMove(false, false), 1400);
    }

    Save.writeSave(save);
    renderHud();
  }

  function spawnFloatText(unitUid, text, color) {
    const el = $(unitUid);
    if (!el) return;
    const span = document.createElement('span');
    span.className = 'float-dmg';
    span.style.color = color;
    span.textContent = text;
    el.appendChild(span);
    setTimeout(() => span.remove(), 850);
  }

  function spawnPixelVfx(targetUid, color) {
    const targetEl = $(targetUid);
    const arenaEl = $('battle-arena');
    const vfx = $('vfx-layer');
    if (!targetEl || !arenaEl || !vfx) return;

    const tRect = targetEl.getBoundingClientRect();
    const aRect = arenaEl.getBoundingClientRect();
    const cx = tRect.left - aRect.left + tRect.width / 2;
    const cy = tRect.top - aRect.top + tRect.height / 2;

    for (let i = 0; i < 8; i++) {
      const p = document.createElement('div');
      p.className = 'vfx-burst';
      p.style.background = color;
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      const angle = (Math.PI * 2 * i) / 8;
      p.style.setProperty('--dx', `${Math.round(Math.cos(angle) * 42)}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(angle) * 42)}px`);
      vfx.appendChild(p);
      setTimeout(() => p.remove(), 620);
    }
  }

  function spawnConfetti() {
    const vfx = $('vfx-layer');
    if (!vfx) return;
    const colors = ['#facc15', '#4ade80', '#38bdf8', '#f472b6', '#a855f7'];
    for (let i = 0; i < 24; i++) {
      const c = document.createElement('div');
      c.className = 'confetti-px';
      c.style.background = colors[i % colors.length];
      c.style.left = `${Math.random() * 95}%`;
      c.style.top = '0px';
      c.style.animationDelay = `${Math.random() * 0.35}s`;
      vfx.appendChild(c);
      setTimeout(() => c.remove(), 1700);
    }
  }

  function spawnSlashVfx(targetUid, color) {
    const targetEl = $(targetUid);
    const arenaEl = $('battle-arena');
    const vfx = $('vfx-layer');
    if (!targetEl || !arenaEl || !vfx) return;

    const tRect = targetEl.getBoundingClientRect();
    const aRect = arenaEl.getBoundingClientRect();
    const slash = document.createElement('div');
    slash.className = 'dq-slash-vfx';
    slash.style.left = `${tRect.left - aRect.left + tRect.width / 2}px`;
    slash.style.top = `${tRect.top - aRect.top + tRect.height * 0.4}px`;
    slash.style.boxShadow = `0 0 12px ${color}`;
    vfx.appendChild(slash);
    setTimeout(() => slash.remove(), 350);
  }

  function executePlayerMove(isCorrect, isCrit) {
    if (!battle) return;
    battle.phase = 'anim';
    const active = battle.allies[battle.activeAllyIdx];
    const target = battle.enemies[battle.targetIdx];
    const moveType = battle.pendingMove;

    // Wrong answers now MISS (0 damage) so players must solve math instead of guessing!
    if (!isCorrect) {
      renderBattle();
      spawnFloatText(target.uid, 'MISS!', '#94a3b8');
      spawnEmote(active.uid, '💦');
      setBattleLog(`${active.name} missed! Study the hint and get the next one!`);
      setTimeout(() => {
        if (!battle) return;
        advanceTurn();
      }, 750);
      return;
    }

    const atkBuffMult = active.status && active.status.atkUp > 0 ? 1.25 : 1.0;
    const qualityMult = (isCrit ? 1.4 : 1.0) * atkBuffMult;
    const prefix = isCrit ? 'CRIT! ' : '';
    const elColor = Data.ELEMENTS[active.element].color;

    // Critical hits interrupt an enemy's charged Heavy Attack!
    if (isCrit && target && target.intent && target.intent.type === 'heavy') {
      target.intent = { type: 'attack', dmg: target.atk, label: `⚔️ ${target.atk} (Interrupted!)` };
      spawnFloatText(target.uid, 'INTERRUPTED!', '#38bdf8');
    }

    const hitTargets = [];
    const healTargets = [];

    const tryApplySkillStatus = (enemy) => {
      if (!isCorrect || !enemy || enemy.hp <= 0) return;
      if (active.element === 'fire') {
        enemy.status.burn = 2;
      } else if (active.element === 'water' && Math.random() < 0.55) {
        enemy.status.freeze = 1;
      } else if (active.element === 'nature') {
        enemy.status.defDown = 2;
      }
    };

    if (moveType === 'skill') {
      active.cd = active.cooldown;
      if (active.element === 'star' || active.skillType === 'heal_all') {
        battle.allies.forEach((a) => { if (a.hp > 0) a.status.atkUp = 2; });
      }
      if (active.skillType === 'heal_all') {
        SFX.heal();
        const healAmt = Math.round((active.atk * active.skillPower + 14) * qualityMult);
        battle.allies.forEach((a) => {
          if (a.hp > 0) {
            a.hp = Math.min(a.maxHp, a.hp + healAmt);
            healTargets.push({ uid: a.uid, text: `+${healAmt} ⚔️+`, color: '#4ade80' });
          }
        });
        setBattleLog(`${prefix}${active.name} used ${active.skillName}! Healed +${healAmt} & boosted Squad ATK!`);
      } else if (active.skillType === 'shield_all') {
        SFX.heal();
        const shieldAmt = Math.round(24 * qualityMult);
        battle.allies.forEach((a) => {
          if (a.hp > 0) {
            a.shield += shieldAmt;
            healTargets.push({ uid: a.uid, text: `+${shieldAmt} 🛡️`, color: '#38bdf8' });
          }
        });
        const dmg = Math.round(active.atk * active.skillPower * qualityMult);
        const res = applyDamageToEnemy(target, active.element, dmg, isCorrect);
        tryApplySkillStatus(target);
        hitTargets.push({ uid: target.uid, dmg: res.dmg, shieldMsg: res.shieldMsg });
        setBattleLog(`${prefix}${active.name} shielded the squad (+${shieldAmt}) & hit ${target.name}!`);
      } else if (active.skillType === 'dmg_all') {
        SFX.hit();
        battle.enemies.forEach((e) => {
          if (e.hp > 0) {
            const dmg = Math.round(active.atk * active.skillPower * qualityMult);
            const res = applyDamageToEnemy(e, active.element, dmg, isCorrect);
            tryApplySkillStatus(e);
            hitTargets.push({ uid: e.uid, dmg: res.dmg, shieldMsg: res.shieldMsg });
          }
        });
        setBattleLog(`${prefix}${active.name} cast ${active.skillName} on ALL enemies!`);
      } else if (active.skillType === 'heal_and_dmg') {
        SFX.heal();
        const healAmt = Math.round((active.atk * 1.1 + 12) * qualityMult);
        battle.allies.forEach((a) => {
          if (a.hp > 0) {
            a.hp = Math.min(a.maxHp, a.hp + healAmt);
            healTargets.push({ uid: a.uid, text: `+${healAmt}`, color: '#4ade80' });
          }
        });
        battle.enemies.forEach((e) => {
          if (e.hp > 0) {
            const dmg = Math.round(active.atk * 1.3 * qualityMult);
            const res = applyDamageToEnemy(e, active.element, dmg, isCorrect);
            tryApplySkillStatus(e);
            hitTargets.push({ uid: e.uid, dmg: res.dmg, shieldMsg: res.shieldMsg });
          }
        });
        setBattleLog(`${prefix}${active.name} used ${active.skillName}! Healed squad & hit all enemies!`);
      } else {
        SFX.hit();
        const dmg = Math.round(active.atk * active.skillPower * qualityMult);
        const res = applyDamageToEnemy(target, active.element, dmg, isCorrect);
        tryApplySkillStatus(target);
        hitTargets.push({ uid: target.uid, dmg: res.dmg, shieldMsg: res.shieldMsg });
        setBattleLog(`${prefix}${active.name} used ${active.skillName} on ${target.name} for ${res.dmg}!`);
      }
    } else {
      SFX.hit();
      const dmg = Math.round(active.atk * qualityMult);
      const res = applyDamageToEnemy(target, active.element, dmg, isCorrect);
      hitTargets.push({ uid: target.uid, dmg: res.dmg, shieldMsg: res.shieldMsg });
      setBattleLog(`${prefix}${active.name} attacked ${target.name} for ${res.dmg}!`);
    }

    // Re-render updated HP/shields, then trigger animations cleanly!
    renderBattle();

    const activeEl = $(active.uid);
    if (activeEl) activeEl.classList.add('dq-party-act');

    healTargets.forEach((h) => {
      spawnFloatText(h.uid, h.text, h.color);
      spawnPixelVfx(h.uid, h.color);
      spawnEmote(h.uid, '❤️');
    });

    hitTargets.forEach((h) => {
      const el = $(h.uid);
      if (el) el.classList.add('dq-hit-recoil');
      spawnSlashVfx(h.uid, elColor);
      spawnPixelVfx(h.uid, elColor);
      spawnFloatText(h.uid, h.shieldMsg || `${prefix}-${h.dmg}`, '#facc15');
    });

    if (isCrit && isCorrect) {
      spawnEmote(active.uid, '✨');
      $('battle-arena').classList.add('shake');
      setTimeout(() => $('battle-arena').classList.remove('shake'), 320);
    }

    function handleWaveClearedOrWin() {
      if (battle.wave < battle.totalWaves && battle.stage.wave2Enemies) {
        battle.wave += 1;
        battle.enemies = createEnemyUnits(battle.stage.wave2Enemies, battle.scale, battle.stageNum);
        battle.targetIdx = 0;
        battle.activeAllyIdx = battle.allies.findIndex((a) => a.hp > 0);
        battle.phase = 'pick';
        // Breather heal (+15% maxHP) between waves
        battle.allies.forEach((a) => {
          if (a.hp > 0) {
            const heal = Math.round(a.maxHp * 0.15);
            a.hp = Math.min(a.maxHp, a.hp + heal);
          }
        });
        SFX.summon();
        $('battle-stage-name').textContent = `${battle.region.name} — ${battle.stage.name} (Wave ${battle.wave}/${battle.totalWaves})`;
        setBattleLog(`⚠️ Wave ${battle.wave}/${battle.totalWaves}! Reinforcements arrive! Squad recovered +15% HP!`);
        renderBattle();
        return;
      }
      spawnConfetti();
      setTimeout(() => endBattle(true, false), 650);
    }

    setTimeout(() => {
      if (!battle) return;
      if (battle.enemies.every((e) => e.hp <= 0)) {
        handleWaveClearedOrWin();
        return;
      }
      if (battle.enemies[battle.targetIdx].hp <= 0) {
        battle.targetIdx = battle.enemies.findIndex((e) => e.hp > 0);
      }
      advanceTurn();
    }, 850);
  }

  function applyDamageToEnemy(enemy, atkElement, rawDmg, isCorrect) {
    const mult = Data.getElementMultiplier(atkElement, enemy.element);
    const defMult = enemy.status && enemy.status.defDown > 0 ? 1.25 : 1.0;
    let dmg = Math.max(1, Math.round(rawDmg * mult * defMult));
    let shieldMsg = null;

    if (enemy.mathShield > 0) {
      if (isCorrect) {
        enemy.mathShield -= 1;
        shieldMsg = enemy.mathShield === 0 ? 'SHIELD BROKEN!' : 'SHIELD CRACK!';
      }
      dmg = Math.max(1, Math.round(dmg * 0.5));
    }

    if (enemy.shield > 0) {
      const absorbed = Math.min(enemy.shield, dmg);
      enemy.shield -= absorbed;
      dmg -= absorbed;
    }

    enemy.hp = Math.max(0, enemy.hp - dmg);
    return { dmg, shieldMsg };
  }

  function advanceTurn() {
    let nextIdx = -1;
    for (let i = battle.activeAllyIdx + 1; i < battle.allies.length; i++) {
      if (battle.allies[i].hp > 0) {
        nextIdx = i;
        break;
      }
    }

    if (nextIdx !== -1) {
      battle.activeAllyIdx = nextIdx;
      battle.phase = 'pick';
      setBattleLog(`${battle.allies[nextIdx].name}'s turn!`);
      renderBattle();
    } else {
      runEnemyTurn();
    }
  }

  function runEnemyTurn() {
    const aliveEnemies = battle.enemies.filter((e) => e.hp > 0);
    let idx = 0;

    function stepEnemy() {
      if (!battle) return;
      if (idx >= aliveEnemies.length) {
        battle.allies.forEach((a) => {
          if (a.cd > 0) a.cd -= 1;
          if (a.status && a.status.atkUp > 0) a.status.atkUp -= 1;
        });
        battle.enemies.forEach((e) => {
          if (e.hp > 0) {
            if (e.status && e.status.defDown > 0) e.status.defDown -= 1;
            e.intent = rollEnemyIntent(e, battle.stageNum);
          }
        });
        if (battle.enemies.every((e) => e.hp <= 0)) {
          if (battle.wave < battle.totalWaves && battle.stage.wave2Enemies) {
            battle.wave += 1;
            battle.enemies = createEnemyUnits(battle.stage.wave2Enemies, battle.scale, battle.stageNum);
            battle.targetIdx = 0;
            battle.activeAllyIdx = battle.allies.findIndex((a) => a.hp > 0);
            battle.phase = 'pick';
            SFX.summon();
            $('battle-stage-name').textContent = `${battle.region.name} — ${battle.stage.name} (Wave ${battle.wave}/${battle.totalWaves})`;
            setBattleLog(`⚠️ Wave ${battle.wave}/${battle.totalWaves}! Reinforcements arrive!`);
            renderBattle();
            return;
          }
          spawnConfetti();
          setTimeout(() => endBattle(true, false), 500);
          return;
        }
        const firstAlive = battle.allies.findIndex((a) => a.hp > 0);
        if (firstAlive === -1) {
          endBattle(false, false);
          return;
        }
        battle.activeAllyIdx = firstAlive;
        battle.phase = 'pick';
        setBattleLog(`New round! ${battle.allies[firstAlive].name}'s turn!`);
        renderBattle();
        return;
      }

      const enemy = aliveEnemies[idx++];
      if (enemy.hp <= 0) {
        stepEnemy();
        return;
      }

      // Burn DoT damage at start of enemy's turn
      if (enemy.status && enemy.status.burn > 0) {
        const burnDmg = Math.max(4, Math.round(enemy.maxHp * 0.12));
        enemy.hp = Math.max(0, enemy.hp - burnDmg);
        enemy.status.burn -= 1;
        spawnFloatText(enemy.uid, `🔥-${burnDmg}`, '#fb923c');
        if (enemy.hp <= 0) {
          setBattleLog(`${enemy.name} took ${burnDmg} Burn damage and fainted!`);
          renderBattle();
          setTimeout(stepEnemy, 550);
          return;
        }
      }

      // Freeze skips enemy turn!
      if (enemy.status && enemy.status.freeze > 0) {
        enemy.status.freeze -= 1;
        setBattleLog(`❄️ ${enemy.name} is Frozen and skips its turn!`);
        renderBattle();
        setTimeout(stepEnemy, 600);
        return;
      }
      const aliveAllies = battle.allies.filter((a) => a.hp > 0);
      if (aliveAllies.length === 0) {
        endBattle(false, false);
        return;
      }

      // Enemy Guard or Heal Intents (unlocked Stages 16+)
      if (enemy.intent && enemy.intent.type === 'guard') {
        enemy.shield = (enemy.shield || 0) + enemy.intent.amt;
        SFX.heal();
        setBattleLog(`🛡️ ${enemy.name} raises a Guard Shield (+${enemy.intent.amt})!`);
        renderBattle();
        spawnFloatText(enemy.uid, `+${enemy.intent.amt} 🛡️`, '#38bdf8');
        setTimeout(stepEnemy, 650);
        return;
      }
      if (enemy.intent && enemy.intent.type === 'heal') {
        const lowest = battle.enemies.filter((e) => e.hp > 0).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0] || enemy;
        lowest.hp = Math.min(lowest.maxHp, lowest.hp + enemy.intent.amt);
        SFX.heal();
        setBattleLog(`💚 ${enemy.name} heals ${lowest.name} for +${enemy.intent.amt} HP!`);
        renderBattle();
        spawnFloatText(lowest.uid, `+${enemy.intent.amt}`, '#4ade80');
        setTimeout(stepEnemy, 650);
        return;
      }

      const target = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
      let dmg = enemy.intent ? enemy.intent.dmg : enemy.atk;
      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, dmg);
        target.shield -= absorbed;
        dmg -= absorbed;
      }
      target.hp = Math.max(0, target.hp - dmg);

      SFX.hit();
      setBattleLog(`${enemy.name} lunges at ${target.name} for ${dmg} damage!`);
      renderBattle();

      const eEl = $(enemy.uid);
      if (eEl) eEl.classList.add('dq-lunge-forward');
      const tEl = $(target.uid);
      if (tEl) tEl.classList.add('hit-flash');
      const arenaEl = $('battle-arena');
      arenaEl.classList.add('dq-damage-flash', 'shake');
      setTimeout(() => arenaEl.classList.remove('dq-damage-flash', 'shake'), 320);

      spawnPixelVfx(target.uid, '#f43f5e');
      spawnFloatText(target.uid, `-${dmg}`, '#f43f5e');
      if (dmg >= 25) spawnEmote(target.uid, '💢');

      setTimeout(stepEnemy, 700);
    }

    stepEnemy();
  }

  function endBattle(won, fled) {
    const finished = battle;
    battle = null;

    if (fled) {
      SFX.playMusic('map');
      switchTab('map');
      return;
    }

    if (won) {
      SFX.victory();
      const isRepeat = finished.towerFloor === 0 && (save.clearedStages[finished.stage.id] || 0) > 0;
      const rewardObj = isRepeat && finished.stage.repeatRewards
        ? finished.stage.repeatRewards
        : finished.stage.rewards;
      const { gold, gems, xpCandy } = rewardObj;
      save.gold += gold;
      save.gems += gems;
      save.xpCandy += xpCandy;
      save.daily.wins = (save.daily.wins || 0) + 1;

      if (finished.towerFloor > 0) {
        if (finished.towerFloor > (save.towerBestFloor || 0)) {
          save.towerBestFloor = finished.towerFloor;
        }
        Save.writeSave(save);
        renderHud();

        $('result-title').textContent = `FLOOR ${finished.towerFloor} CLEARED!`;
        $('result-subtitle').textContent = `Your squad heals +20 HP and climbs to Floor ${finished.towerFloor + 1}!`;
        $('result-rewards').innerHTML = `<span>+${gold} ● Gold</span><span>+${gems} ◆ Gems</span><span>+${xpCandy} ★ Candy</span>`;
        $('btn-result-ok').textContent = `Next Floor (${finished.towerFloor + 1})!`;
        $('btn-result-ok').onclick = () => {
          SFX.click();
          $('result-modal').classList.add('hidden');
          $('btn-result-ok').textContent = 'Back to Map';
          $('btn-result-ok').onclick = () => { SFX.click(); $('result-modal').classList.add('hidden'); SFX.playMusic('map'); switchTab('map'); };
          startTowerBattle(finished.towerFloor + 1, finished.allies);
        };
      } else {
        const stars = finished.misses === 0 ? 3 : finished.misses <= 2 ? 2 : 1;
        const prevStars = save.clearedStages[finished.stage.id] || 0;
        save.clearedStages[finished.stage.id] = Math.max(prevStars, stars);
        // Auto-select newly unlocked next stage!
        const reg = finished.region;
        const curIdx = reg.stages.findIndex((s) => s.id === finished.stage.id);
        if (curIdx >= 0 && curIdx + 1 < reg.stages.length) {
          selectedMapStage = { regionId: reg.id, stageId: reg.stages[curIdx + 1].id };
        }
        Save.writeSave(save);
        renderHud();

        $('result-title').textContent = 'VICTORY!';
        $('result-subtitle').textContent = `Stage cleared with ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}!`;
        $('result-rewards').innerHTML = `
          <span>+${gold} ● Gold</span>
          <span>+${gems} ◆ Gems</span>
          <span>+${xpCandy} ★ XP Candy</span>
        `;
        $('btn-result-ok').textContent = 'Back to Map';
        $('btn-result-ok').onclick = () => {
          SFX.click();
          $('result-modal').classList.add('hidden');
          SFX.playMusic('map');
          switchTab('map');
        };
      }
    } else {
      SFX.defeat();
      $('result-title').textContent = 'DEFEAT...';
      $('result-subtitle').textContent = finished.towerFloor > 0
        ? `Reached Floor ${finished.towerFloor} in the Endless Math Tower!`
        : 'Tip: Level up critters with XP Candies or grab HP Potions in the Shop!';
      $('result-rewards').innerHTML = '';
      $('btn-result-ok').textContent = 'Back to Map';
      $('btn-result-ok').onclick = () => {
        SFX.click();
        $('result-modal').classList.add('hidden');
        SFX.playMusic('map');
        switchTab('map');
      };
    }

    $('result-modal').classList.remove('hidden');
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
