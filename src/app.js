/**
 * Critter Quest: Math Kingdom — Main Game Controller
 */
(function (global) {
  const { Sprites, Audio: SFX, MathEngine, Data, Save } = global.MathRPG;

  let save = Save.loadSave();
  let battle = null;
  let activeReviewId = null;

  const $ = (id) => document.getElementById(id);

  function init() {
    bindEvents();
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
    $('btn-close-picker').addEventListener('click', () => {
      SFX.click();
      $('stage-picker-modal').classList.add('hidden');
    });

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
    if (tab === 'summon') renderSummonState();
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

    $('badge-summon').classList.toggle('hidden', save.gems < 50);
    const hasClaimableQuest = Data.DAILY_QUESTS.some(
      (q) => (save.daily[q.metric] || 0) >= q.goal && !save.daily.claimed[q.id]
    );
    $('badge-quests').classList.toggle('hidden', !hasClaimableQuest);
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
    const SECTION_H = 1150; // Spacious vertical spacing for 50 readable stage nodes per biome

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

        const yPx = SECTION_H - 46 - (idx / 49) * (SECTION_H - 110);
        const xPct = 50 + Math.sin(idx * 0.72) * 27;

        const node = document.createElement('button');
        node.className = `scroll-stage-node ${stars > 0 ? 'cleared' : ''} ${st.isBoss ? 'boss-node' : ''} ${isSelected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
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
              if (st.isBoss && st.bossBanter) showBossBanter(region, st);
              else startBattle(region, st.id);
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
          const evolved = leadOwned ? leadOwned.stars >= 3 : false;
          const heroPin = document.createElement('img');
          heroPin.className = 'pixel-sprite map-hero-pin';
          heroPin.src = Sprites.getSpriteDataUrl(leadId, 4, evolved);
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

    const bar = $('selected-stage-bar');
    bar.innerHTML = `
      <div class="selected-stage-info">
        <h3>${region.name} — ${stage.name}</h3>
        <div class="muted">${region.gradeLabel} • ${starText} • ${stage.rewards.gold}● ${stage.rewards.gems}◆ ${stage.rewards.xpCandy}★</div>
      </div>
      <button id="btn-enter-stage" class="pixel-btn btn-primary btn-large">⚔️ Battle!</button>
    `;
    $('btn-enter-stage').addEventListener('click', () => {
      SFX.click();
      if (stage.isBoss && stage.bossBanter) {
        showBossBanter(region, stage);
      } else {
        startBattle(region, stage.id);
      }
    });

    // Auto-scroll smoothly to current selected stage
    if (activeNodeEl) {
      setTimeout(() => {
        activeNodeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 30);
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
    $('roster-count-badge').textContent = `${ownedCount} / ${totalCount} Collected`;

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
        const stats = Data.getCritterStats(id, owned.level, owned.stars, relicId, synergy);
        return `
          <div class="squad-slot">
            <img class="pixel-sprite critter-sprite-sm" src="${Sprites.getSpriteDataUrl(id, 4, stats.evolved)}" alt="${stats.name}" />
            <div>
              <div class="critter-name">${stats.name}</div>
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
        const stats = Data.getCritterStats(base.id, owned.level, owned.stars, equippedId || null);
        const canStarUp = owned.shards >= 10 && owned.stars < 5;
        const relicOptions = (save.relicsOwned || [])
          .map((rId) => `<option value="${rId}" ${equippedId === rId ? 'selected' : ''}>${Data.RELICS[rId].name}</option>`)
          .join('');
        card.innerHTML = `
          <div class="critter-top">
            <img class="pixel-sprite critter-sprite-sm" src="${Sprites.getSpriteDataUrl(base.id, 4, stats.evolved)}" alt="${base.name}" />
            <div>
              <div class="critter-name">${base.name}${stats.evolved ? ' 👑' : ''}</div>
              <div class="badge-row">
                <span class="el-badge" style="background:${el.color}">${el.label}</span>
                <span class="rarity-pill" style="background:${rarityColor}">${base.rarity}</span>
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
            <button class="pixel-btn btn-small btn-gold" data-feed="${base.id}" ${save.xpCandy < 1 ? 'disabled' : ''}>
              +Lv (1★)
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
          if (save.xpCandy < 1) return;
          SFX.heal();
          save.xpCandy -= 1;
          owned.level += 1;
          Save.writeSave(save);
          renderHud();
          renderSquad();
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

  // ==================== SUMMON PORTAL (1x & 10x) ====================

  function renderSummonState() {
    $('btn-summon-one').disabled = save.gems < 50;
    $('btn-summon-ten').disabled = save.gems < 450;
  }

  function handleSummon(count) {
    const cost = count === 10 ? 450 : 50;
    if (save.gems < cost) return;
    save.gems -= cost;
    SFX.summon();

    const results = [];
    for (let i = 0; i < count; i++) {
      // 10th pull in a 10x guarantees Rare+
      const minRarity = count === 10 && i === 9 ? 'Rare' : null;
      const picked = Data.rollSummonCritter(minRarity);
      const isNew = !save.roster[picked.id];
      if (isNew) {
        save.roster[picked.id] = { level: 1, stars: 1, shards: 0 };
      } else {
        save.roster[picked.id].shards += 10;
      }
      results.push({ picked, isNew });
    }

    Save.writeSave(save);
    renderHud();
    renderSummonState();

    const showcase = $('summon-showcase');
    if (count === 1) {
      const { picked, isNew } = results[0];
      const rColor = Data.RARITY_STYLES[picked.rarity].color;
      showcase.innerHTML = `
        <img class="pixel-sprite" style="width:84px;height:84px;animation:popIn 0.3s ease;" src="${Sprites.getSpriteDataUrl(picked.id, 6, false)}" alt="${picked.name}" />
        <div class="critter-name">${picked.name} <span class="rarity-pill" style="background:${rColor}">${picked.rarity}</span></div>
        <p>${isNew ? '🎉 NEW CRITTER UNLOCKED!' : '✨ Duplicate! +10 Shards gained!'}</p>
      `;
    } else {
      // Animated 10x Portal Swirl + Sequential Card Reveal
      $('btn-summon-one').disabled = true;
      $('btn-summon-ten').disabled = true;
      showcase.innerHTML = `
        <div class="portal-orb" style="font-size:56px;">🌀</div>
        <p>Summoning 10 Critters from the Pixel Portal...</p>
      `;
      setTimeout(() => {
        showcase.innerHTML = `<div class="ten-pull-grid" id="ten-pull-grid"></div>`;
        const gridEl = $('ten-pull-grid');
        results.forEach(({ picked, isNew }, idx) => {
          setTimeout(() => {
            if (picked.rarity === 'Legendary' || picked.rarity === 'Epic') SFX.crit();
            else SFX.click();
            const tile = document.createElement('div');
            tile.className = `pull-tile rarity-${picked.rarity}`;
            tile.innerHTML = `
              <img class="pixel-sprite" style="width:48px;height:48px;" src="${Sprites.getSpriteDataUrl(picked.id, 4, false)}" alt="${picked.name}" />
              <strong>${picked.name}</strong>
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

  // ==================== DAILY QUESTS & MISTAKE JOURNAL ====================

  function renderQuestsAndJournal() {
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
          <button class="pixel-btn btn-small btn-gold">Practice (+10 ◆)</button>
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
      save.gems += 10;
      save.daily.reviewed = (save.daily.reviewed || 0) + 1;
      Save.writeSave(save);
      renderHud();
      renderQuestsAndJournal();
    } else {
      SFX.wrong();
      alert(`Almost! Hint: ${m.hint}`);
    }
  }

  // ==================== SAVE SLOTS & PROGRESS REPORT ====================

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

  function rollEnemyIntent(enemy) {
    const isHeavy = Math.random() < 0.28;
    return {
      type: isHeavy ? 'heavy' : 'attack',
      dmg: isHeavy ? Math.round(enemy.atk * 1.45) : enemy.atk,
      label: isHeavy ? `⚠️ Heavy ${Math.round(enemy.atk * 1.45)}` : `⚔️ ${enemy.atk}`,
    };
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
      const stats = Data.getCritterStats(id, owned.level, owned.stars, relicId, synergy);
      const prevAlly = towerState && towerState.allies ? towerState.allies[idx] : null;
      return {
        uid: `ally_${idx}`,
        ...stats,
        hp: prevAlly ? Math.min(stats.maxHp, Math.max(15, prevAlly.hp + 20)) : stats.maxHp,
        shield: 0,
        cd: 0,
      };
    });

    const scale = towerState ? 1 + (towerState.floor - 1) * 0.16 : (stage.enemyScale || 1);
    const enemies = stage.enemies.map((eId, idx) => {
      const base = Data.ENEMIES[eId];
      const unit = {
        uid: `enemy_${idx}`,
        ...base,
        maxHp: Math.round(base.hp * scale),
        hp: Math.round(base.hp * scale),
        atk: Math.round(base.atk * scale),
        mathShield: base.bossShield || 0,
      };
      unit.intent = rollEnemyIntent(unit);
      return unit;
    });

    battle = {
      region,
      stage,
      towerFloor: towerState ? towerState.floor : 0,
      allies,
      enemies,
      activeAllyIdx: 0,
      targetIdx: 0,
      combo: 0,
      misses: 0,
      phase: 'pick',
      pendingMove: null,
      question: null,
      questionStartMs: 0,
    };

    SFX.playMusic(stage.isBoss ? 'boss' : 'battle');
    const arena = $('battle-arena');
    arena.style.backgroundImage = `url(${Sprites.getRegionBackdrop(region.id)})`;
    $('vfx-layer').innerHTML = '';
    $('battle-stage-name').textContent = towerState
      ? `🗼 Math Tower — Floor ${towerState.floor}`
      : `${region.name} — ${stage.name}`;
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
        return `
          <div id="${u.uid}" class="dq-party-card ${active ? 'active-turn' : ''} ${u.hp <= 0 ? 'ko' : ''}">
            <img class="pixel-sprite dq-party-sprite" src="${Sprites.getSpriteDataUrl(u.id, 4, u.evolved)}" alt="${u.name}" />
            <div class="unit-info">
              <div class="unit-name-row">
                <span>${u.name}</span>
                <span>${u.hp}/${u.maxHp}${u.shield > 0 ? ` (+${u.shield})` : ''}</span>
              </div>
              <div class="hp-bar-track"><div class="hp-bar-fill" style="width:${pct}%"></div></div>
              <div class="unit-sub">${Data.ELEMENTS[u.element].label} • ${u.cd > 0 ? `${u.cd}t wait` : 'Skill Ready!'}</div>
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
        const intentBadge = u.hp > 0 ? `<span class="intent-pill">${u.intent.label}</span>` : '';
        const shieldBadge = u.mathShield > 0 && u.hp > 0 ? `<span class="boss-shield-pill">${u.mathShield}-Hit Shield</span>` : '';
        return `
          <div id="${u.uid}" class="dq-enemy-card ${u.isBoss ? 'is-boss' : ''} ${targeted ? 'targeted' : ''} ${u.hp <= 0 ? 'ko' : ''}" data-eidx="${idx}">
            <img class="pixel-sprite dq-enemy-sprite" src="${Sprites.getSpriteDataUrl(u.id, 6, false)}" alt="${u.name}" />
            <div class="dq-enemy-hud">
              <div class="unit-name-row">
                <span>${u.name}</span>
                <span>${u.hp}/${u.maxHp}</span>
              </div>
              <div class="hp-bar-track"><div class="hp-bar-fill" style="width:${pct}%"></div></div>
              <div class="unit-sub" style="justify-content:center;">
                ${intentBadge} ${shieldBadge}
              </div>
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
    const adaptiveTier = MathEngine.getAdaptiveTier(battle.stage.tier, battle.combo, battle.misses);
    battle.question = MathEngine.generateQuestion(battle.stage.topics, adaptiveTier);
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

      const isCrit = elapsedSec <= 4.5 || battle.combo >= 3;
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

    const qualityMult = !isCorrect ? 0.45 : isCrit ? 1.4 : 1.0;
    const prefix = !isCorrect ? 'Glancing! ' : isCrit ? 'CRIT! ' : '';
    const elColor = Data.ELEMENTS[active.element].color;

    const hitTargets = [];
    const healTargets = [];

    if (moveType === 'skill') {
      active.cd = active.cooldown;
      if (active.skillType === 'heal_all') {
        SFX.heal();
        const healAmt = Math.round((active.atk * active.skillPower + 14) * qualityMult);
        battle.allies.forEach((a) => {
          if (a.hp > 0) {
            a.hp = Math.min(a.maxHp, a.hp + healAmt);
            healTargets.push({ uid: a.uid, text: `+${healAmt}`, color: '#4ade80' });
          }
        });
        setBattleLog(`${prefix}${active.name} used ${active.skillName}! Squad healed +${healAmt} HP!`);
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
        hitTargets.push({ uid: target.uid, dmg: res.dmg, shieldMsg: res.shieldMsg });
        setBattleLog(`${prefix}${active.name} shielded the squad (+${shieldAmt}) & hit ${target.name}!`);
      } else if (active.skillType === 'dmg_all') {
        SFX.hit();
        battle.enemies.forEach((e) => {
          if (e.hp > 0) {
            const dmg = Math.round(active.atk * active.skillPower * qualityMult);
            const res = applyDamageToEnemy(e, active.element, dmg, isCorrect);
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
            hitTargets.push({ uid: e.uid, dmg: res.dmg, shieldMsg: res.shieldMsg });
          }
        });
        setBattleLog(`${prefix}${active.name} used ${active.skillName}! Healed squad & burned all enemies!`);
      } else {
        SFX.hit();
        const dmg = Math.round(active.atk * active.skillPower * qualityMult);
        const res = applyDamageToEnemy(target, active.element, dmg, isCorrect);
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
    });

    hitTargets.forEach((h) => {
      const el = $(h.uid);
      if (el) el.classList.add('dq-hit-recoil');
      spawnSlashVfx(h.uid, elColor);
      spawnPixelVfx(h.uid, elColor);
      spawnFloatText(h.uid, h.shieldMsg || `${prefix}-${h.dmg}`, '#facc15');
    });

    if (isCrit && isCorrect) {
      $('battle-arena').classList.add('shake');
      setTimeout(() => $('battle-arena').classList.remove('shake'), 320);
    }

    setTimeout(() => {
      if (!battle) return;
      if (battle.enemies.every((e) => e.hp <= 0)) {
        spawnConfetti();
        setTimeout(() => endBattle(true, false), 650);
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
    let dmg = Math.max(1, Math.round(rawDmg * mult));
    let shieldMsg = null;

    if (enemy.mathShield > 0) {
      if (isCorrect) {
        enemy.mathShield -= 1;
        shieldMsg = enemy.mathShield === 0 ? 'SHIELD BROKEN!' : 'SHIELD CRACK!';
      }
      dmg = Math.max(1, Math.round(dmg * 0.5));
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
        });
        battle.enemies.forEach((e) => {
          if (e.hp > 0) e.intent = rollEnemyIntent(e);
        });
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
      const aliveAllies = battle.allies.filter((a) => a.hp > 0);
      if (aliveAllies.length === 0) {
        endBattle(false, false);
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
      const { gold, gems, xpCandy } = finished.stage.rewards;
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
