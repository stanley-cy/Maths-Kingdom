/**
 * Procedural Primary School Math Question Engine (Grades 1–6)
 * Features:
 * - Easy-pattern times table order (2x/10x -> 5x -> 3x/4x -> 9x -> 6x/7x/8x -> 11x/12x)
 * - 10 granular micro-levels + bounded adaptive scaling
 * - Training-Wheels Multiple Choice mode for early stages of new topics
 * - Step-by-step visual scaffolds (skip-counting stones, division baskets, fraction bars, gold brackets)
 */
(function (global) {
  const MathRPG = (global.MathRPG = global.MathRPG || {});

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildNumberChoices(ansNum) {
    const set = new Set([String(ansNum)]);
    const offsets = shuffle([-10, -5, -3, -2, -1, 1, 2, 3, 5, 10]);
    for (const off of offsets) {
      if (set.size >= 4) break;
      const cand = ansNum + off;
      if (cand >= 0 && cand !== ansNum) set.add(String(cand));
    }
    let fallback = ansNum + 1;
    while (set.size < 4) set.add(String(fallback++));
    return shuffle(Array.from(set));
  }

  function makeMulQuestion(a, b, topicKey, label, hint, extraScaffold) {
    const ans = a * b;
    let visual = null;
    if (extraScaffold && b <= 7) {
      // Skip-counting stepping stones!
      const steps = [];
      for (let i = 1; i < b; i++) steps.push(a * i);
      visual = { kind: 'skip_count', step: a, steps };
    } else if (a <= 6 && b <= 6) {
      visual = { kind: 'array_mul', rows: a, cols: b };
    }
    return {
      topicKey,
      topicLabel: label,
      prompt: `${a} × ${b} = ?`,
      answer: String(ans),
      type: 'number',
      hint,
      visual,
    };
  }

  const TOPICS = {
    add_basic: (lvl) => {
      let a, b;
      if (lvl <= 1) { a = randInt(1, 5); b = randInt(1, 5); }
      else if (lvl === 2) { a = randInt(2, 9); b = randInt(1, 10 - a); }
      else if (lvl === 3) { a = randInt(4, 10); b = randInt(2, 9); }
      else if (lvl <= 5) { a = randInt(6, 15); b = randInt(4, 12); }
      else if (lvl <= 7) { a = randInt(12, 35); b = randInt(3, 9); }
      else { a = randInt(15, 49); b = randInt(12, 45); }
      return {
        topicKey: 'add_basic',
        topicLabel: 'Addition',
        prompt: `${a} + ${b} = ?`,
        answer: String(a + b),
        type: 'number',
        hint: `Start at ${Math.max(a, b)} and count up ${Math.min(a, b)}!`,
        visual: a <= 10 && b <= 10 ? { kind: 'dots_add', a, b } : null,
      };
    },

    sub_basic: (lvl) => {
      let a, b;
      if (lvl <= 2) { b = randInt(1, 5); a = b + randInt(1, 5); }
      else if (lvl <= 4) { b = randInt(2, 8); a = b + randInt(2, 9); }
      else if (lvl <= 6) { b = randInt(4, 12); a = b + randInt(4, 14); }
      else if (lvl <= 8) { b = randInt(5, 18); a = b + randInt(10, 28); }
      else { b = randInt(12, 35); a = b + randInt(12, 42); }
      return {
        topicKey: 'sub_basic',
        topicLabel: 'Subtraction',
        prompt: `${a} - ${b} = ?`,
        answer: String(a - b),
        type: 'number',
        hint: `Think: what + ${b} equals ${a}?`,
        visual: a <= 14 ? { kind: 'dots_sub', total: a, cross: b } : null,
      };
    },

    // Pedagogical Easy-Pattern Times Tables
    mul_2_10: (lvl, opts) => {
      const a = Math.random() < 0.55 ? 2 : 10;
      const b = randInt(1, lvl <= 1 ? 6 : 10);
      const hint = a === 2 ? `Double ${b}: ${b} + ${b}!` : `Add a 0 to the end of ${b}!`;
      return makeMulQuestion(a, b, 'mul_2_10', `${a}× Table`, hint, opts.extraScaffold);
    },

    mul_5: (lvl, opts) => {
      const b = randInt(1, lvl <= 2 ? 6 : 10);
      return makeMulQuestion(5, b, 'mul_5', '5× Table', `Skip-count by 5s ${b} times (ends in 0 or 5)!`, opts.extraScaffold);
    },

    mul_3_4: (lvl, opts) => {
      const a = Math.random() < 0.5 ? 3 : 4;
      const b = randInt(2, lvl <= 3 ? 6 : 9);
      const hint = a === 4 ? `Double ${b} (= ${b * 2}), then double again!` : `Skip-count by 3s ${b} times!`;
      return makeMulQuestion(a, b, 'mul_3_4', `${a}× Table`, hint, opts.extraScaffold);
    },

    mul_9: (lvl, opts) => {
      const b = randInt(2, lvl <= 5 ? 6 : 10);
      return makeMulQuestion(9, b, 'mul_9', '9× Table', `9× Trick: Do 10 × ${b} (= ${10 * b}), then subtract ${b}!`, opts.extraScaffold);
    },

    mul_6_7_8: (lvl, opts) => {
      const pool = [6, 7, 8];
      const a = pool[randInt(0, pool.length - 1)];
      const b = randInt(2, lvl <= 6 ? 6 : 9);
      return makeMulQuestion(a, b, 'mul_6_7_8', `${a}× Table`, `Split it: (5 × ${b}) + (${a - 5} × ${b})!`, opts.extraScaffold);
    },

    mul_11_12: (lvl, opts) => {
      const a = Math.random() < 0.5 ? 11 : 12;
      const b = randInt(2, 9);
      const hint = a === 11 ? `11 × ${b} = ${b}${b}!` : `12× Trick: Do (10 × ${b}) + (2 × ${b})!`;
      return makeMulQuestion(a, b, 'mul_11_12', `${a}× Table`, hint, opts.extraScaffold);
    },

    mul_tables: (lvl, opts) => {
      const maxF = lvl <= 4 ? 5 : lvl <= 7 ? 9 : 12;
      const a = randInt(2, maxF);
      const b = randInt(2, maxF);
      return makeMulQuestion(a, b, 'mul_tables', 'Multiplication', `${a} groups of ${b}!`, opts.extraScaffold);
    },

    div_basic: (lvl, opts) => {
      const maxF = lvl <= 3 ? 4 : lvl <= 6 ? 6 : lvl <= 8 ? 9 : 12;
      const b = randInt(2, Math.min(5, maxF));
      const ans = randInt(2, maxF);
      const a = b * ans;
      return {
        topicKey: 'div_basic',
        topicLabel: 'Division',
        prompt: `${a} ÷ ${b} = ?`,
        answer: String(ans),
        type: 'number',
        hint: `Share ${a} equally into ${b} baskets: ${b} × ? = ${a}`,
        visual: (opts.extraScaffold || lvl <= 6) && a <= 24 ? { kind: 'div_groups', total: a, groups: b } : null,
      };
    },

    missing_num: (lvl) => {
      const max = lvl <= 3 ? 12 : lvl <= 6 ? 25 : 50;
      const x = randInt(2, max);
      const a = randInt(2, max);
      const sum = a + x;
      return {
        topicKey: 'missing_num',
        topicLabel: 'Missing Number',
        prompt: `${a} + [ ? ] = ${sum}`,
        answer: String(x),
        type: 'number',
        hint: `Subtract ${a} from ${sum} to find the missing number.`,
        visual: null,
      };
    },

    tell_time: (lvl) => {
      const hour = randInt(1, 12);
      const minsPool = lvl <= 3 ? [0, 30] : lvl <= 7 ? [0, 15, 30, 45] : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
      const min = minsPool[randInt(0, minsPool.length - 1)];
      const fmt = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
      const ans = fmt(hour, min);
      const wrong1 = fmt(hour === 12 ? 1 : hour + 1, min);
      const wrong2 = fmt(hour, (min + 30) % 60);
      const wrong3 = fmt(hour === 1 ? 12 : hour - 1, (min + 15) % 60);
      return {
        topicKey: 'tell_time',
        topicLabel: 'Telling Time',
        prompt: 'What time does the pixel clock show?',
        answer: ans,
        type: 'choice',
        choices: shuffle(Array.from(new Set([ans, wrong1, wrong2, wrong3]))),
        hint: 'Short hand = hour, long hand = minutes (each number is 5 mins)!',
        visual: { kind: 'clock', hour, min },
      };
    },

    money_count: (lvl) => {
      const tens = randInt(0, lvl <= 3 ? 2 : lvl <= 7 ? 4 : 7);
      const fives = randInt(1, lvl <= 4 ? 2 : 4);
      const ones = randInt(1, 5);
      const total = tens * 10 + fives * 5 + ones;
      return {
        topicKey: 'money_count',
        topicLabel: 'Money Math',
        prompt: 'How many Gold Coins in total?',
        answer: String(total),
        type: 'number',
        hint: `Add the 10s (${tens * 10}), then 5s (${fives * 5}), then 1s (${ones})!`,
        visual: { kind: 'coins', tens, fives, ones },
      };
    },

    // Beginner Visual Fraction Identification ("What fraction is shaded?")
    fraction_id: () => {
      const dens = [2, 3, 4, 5, 6, 8];
      const den = dens[randInt(0, dens.length - 1)];
      const num = randInt(1, den - 1);
      const ans = `${num}/${den}`;
      const cands = new Set([ans, `${den - num}/${den}`, `${num}/${den + 1}`, `1/${den}`]);
      while (cands.size < 4) cands.add(`${randInt(1, den)}/${den}`);
      return {
        topicKey: 'fraction_id',
        topicLabel: 'Read Fractions',
        prompt: 'What fraction of the bar is shaded?',
        answer: ans,
        type: 'choice',
        choices: shuffle(Array.from(cands)),
        hint: `Count shaded slices (${num}) over total slices (${den})!`,
        visual: { kind: 'fraction_bar', num, den, total: `${den} slices` },
      };
    },

    fraction_compare: (lvl) => {
      const easyPairs = [
        [[1, 2], [1, 4], '1/2'],
        [[3, 4], [1, 2], '3/4'],
        [[2, 3], [1, 3], '2/3'],
        [[3, 5], [2, 5], '3/5'],
      ];
      const hardPairs = [
        [[1, 3], [1, 6], '1/3'],
        [[5, 8], [3, 8], '5/8'],
        [[2, 4], [3, 4], '3/4'],
        [[3, 4], [5, 8], '3/4'],
        [[2, 3], [3, 6], '2/3'],
      ];
      const pool = lvl <= 4 ? easyPairs : easyPairs.concat(hardPairs);
      const [f1, f2, bigger] = pool[randInt(0, pool.length - 1)];
      const s1 = `${f1[0]}/${f1[1]}`;
      const s2 = `${f2[0]}/${f2[1]}`;
      return {
        topicKey: 'fraction_compare',
        topicLabel: 'Fractions',
        prompt: `Which fraction is BIGGER: ${s1} or ${s2}?`,
        answer: bigger,
        type: 'choice',
        choices: shuffle([s1, s2, 'They are equal']),
        hint: `Compare the shaded pixel bars—more shaded means bigger!`,
        visual: { kind: 'fraction_compare', f1, f2 },
      };
    },

    fraction_of_num: (lvl) => {
      const den = lvl <= 3 ? 2 : lvl <= 6 ? randInt(2, 4) : randInt(3, 6);
      const mult = randInt(2, lvl <= 5 ? 6 : 10);
      const total = den * mult;
      const num = den === 2 || lvl <= 4 ? 1 : randInt(1, den - 1);
      return {
        topicKey: 'fraction_of_num',
        topicLabel: 'Fractions',
        prompt: `What is ${num}/${den} of ${total}?`,
        answer: String(num * mult),
        type: 'number',
        hint: `Divide ${total} into ${den} equal parts (${mult} each), then take ${num}.`,
        visual: { kind: 'fraction_bar', num, den, total },
      };
    },

    perimeter_rect: (lvl) => {
      const max = lvl <= 3 ? 6 : lvl <= 6 ? 11 : 18;
      const w = randInt(2, max);
      const h = randInt(2, max);
      return {
        topicKey: 'perimeter_rect',
        topicLabel: 'Geometry',
        prompt: 'What is the PERIMETER (cm) of this rectangle?',
        answer: String(2 * (w + h)),
        type: 'number',
        hint: `Perimeter = fence around all 4 sides: ${w} + ${h} + ${w} + ${h}.`,
        visual: { kind: 'rect', w, h, unit: 'cm', mode: 'perimeter' },
      };
    },

    area_rect: (lvl) => {
      const max = lvl <= 3 ? 6 : lvl <= 6 ? 10 : 14;
      const w = randInt(2, max);
      const h = randInt(2, max);
      return {
        topicKey: 'area_rect',
        topicLabel: 'Geometry',
        prompt: 'What is the AREA (m²) of this rectangle?',
        answer: String(w * h),
        type: 'number',
        hint: `Area = inside tiles = width × height (${w} × ${h}).`,
        visual: { kind: 'rect', w, h, unit: 'm', mode: 'area' },
      };
    },

    multi_ops: (lvl) => {
      const max = lvl <= 4 ? 65 : lvl <= 7 ? 140 : 280;
      const a = randInt(20, max);
      const b = randInt(15, max);
      if (Math.random() < 0.5) {
        return {
          topicKey: 'multi_ops',
          topicLabel: 'Multi-Digit',
          prompt: `${a} + ${b} = ?`,
          answer: String(a + b),
          type: 'number',
          hint: `Add the ones place first, then the tens!`,
          visual: null,
        };
      }
      const big = Math.max(a, b) + 12;
      const small = Math.min(a, b);
      return {
        topicKey: 'multi_ops',
        topicLabel: 'Multi-Digit',
        prompt: `${big} - ${small} = ?`,
        answer: String(big - small),
        type: 'number',
        hint: `Subtract the ones, then the tens!`,
        visual: null,
      };
    },

    word_problem: (lvl) => {
      const scaleMax = lvl <= 4 ? 6 : lvl <= 7 ? 9 : 12;
      const stories = [
        () => {
          const bags = randInt(3, scaleMax);
          const perBag = randInt(3, scaleMax);
          return {
            prompt: `Shellby found ${bags} chests with ${perBag} shells each. How many shells in total?`,
            answer: String(bags * perBag),
            hint: `Multiply ${bags} × ${perBag}!`,
          };
        },
        () => {
          const total = randInt(24, lvl <= 5 ? 55 : 120);
          const shared = randInt(8, Math.floor(total * 0.6));
          return {
            prompt: `Ignipup baked ${total} cookies and gave ${shared} to Sproutling. How many are left?`,
            answer: String(total - shared),
            hint: `Subtract ${shared} from ${total}.`,
          };
        },
        () => {
          const teams = randInt(3, Math.min(8, scaleMax));
          const mult = randInt(4, scaleMax);
          const total = teams * mult;
          return {
            prompt: `Lumowl has ${total} star berries to share equally among ${teams} friends. How many each?`,
            answer: String(mult),
            hint: `Divide ${total} ÷ ${teams}.`,
          };
        },
      ];
      const s = stories[randInt(0, stories.length - 1)]();
      return {
        topicKey: 'word_problem',
        topicLabel: 'Word Problem',
        prompt: s.prompt,
        answer: s.answer,
        type: 'number',
        hint: s.hint,
        visual: null,
      };
    },

    percent_basic: (lvl) => {
      const percents = lvl <= 4 ? [10, 50] : lvl <= 7 ? [10, 20, 25, 50] : [10, 20, 25, 30, 50, 75];
      const p = percents[randInt(0, percents.length - 1)];
      const base = p === 25 || p === 75 ? randInt(1, 6) * 20 : randInt(2, 12) * 10;
      return {
        topicKey: 'percent_basic',
        topicLabel: 'Percentages',
        prompt: `What is ${p}% of ${base}?`,
        answer: String((p / 100) * base),
        type: 'number',
        hint: `10% of ${base} is ${base / 10}. Use the bar to build ${p}%!`,
        visual: { kind: 'percent_bar', percent: p, base },
      };
    },

    order_ops: (lvl, opts) => {
      const max = lvl <= 4 ? 5 : lvl <= 7 ? 8 : 11;
      const a = randInt(2, max + 3);
      const b = randInt(2, max);
      const c = randInt(2, max);
      const showBrackets = lvl <= 4 || opts.extraScaffold;
      return {
        topicKey: 'order_ops',
        topicLabel: 'Order of Ops',
        prompt: showBrackets ? `${a} + [ ${b} × ${c} ] = ?` : `${a} + ${b} × ${c} = ?`,
        answer: String(a + b * c),
        type: 'number',
        hint: `Always multiply BEFORE adding! First do ${b} × ${c} = ${b * c}, then + ${a}.`,
        visual: null,
      };
    },
  };

  function getAdaptiveTier(baseMicroLevel, combo, misses) {
    let lvl = baseMicroLevel || 1;
    if (combo >= 4) lvl = Math.min(10, lvl + 1);
    else if (misses >= 2) lvl = Math.max(1, lvl - 1);
    return lvl;
  }

  function generateQuestion(topicList, microLevel = 1, opts = {}) {
    const list = topicList && topicList.length ? topicList : ['add_basic'];
    const key = list[randInt(0, list.length - 1)];
    const fn = TOPICS[key] || TOPICS.add_basic;
    const q = fn(microLevel, opts);

    // Training Wheels: Convert numeric questions into friendly 4-choice buttons on early stages!
    if (opts.trainingWheels && q.type === 'number' && !isNaN(Number(q.answer))) {
      q.type = 'choice';
      q.choices = buildNumberChoices(Number(q.answer));
    }
    return q;
  }

  function renderVisualAidHtml(visual) {
    if (!visual) return '';

    if (visual.kind === 'skip_count') {
      const stones = visual.steps.map((n) => `<span class="skip-stone">${n}</span><span class="skip-arrow">→</span>`).join('');
      return `<div class="visual-aid skip-row"><small style="color:var(--accent-gold);">+${visual.step}:</small> ${stones}<span class="skip-stone skip-q">?</span></div>`;
    }

    if (visual.kind === 'div_groups') {
      const perGroup = Math.floor(visual.total / visual.groups);
      let baskets = '';
      for (let g = 0; g < visual.groups; g++) {
        baskets += `<div class="div-basket">${'<span class="v-dot dot-a"></span>'.repeat(perGroup)}</div>`;
      }
      return `<div class="visual-aid div-baskets">${baskets}</div>`;
    }

    if (visual.kind === 'dots_add') {
      const dotsA = '<span class="v-dot dot-a"></span>'.repeat(visual.a);
      const dotsB = '<span class="v-dot dot-b"></span>'.repeat(visual.b);
      return `<div class="visual-aid"><div class="dot-group">${dotsA}</div><span class="v-op">+</span><div class="dot-group">${dotsB}</div></div>`;
    }

    if (visual.kind === 'dots_sub') {
      let html = '';
      for (let i = 0; i < visual.total; i++) {
        const crossed = i >= visual.total - visual.cross;
        html += `<span class="v-dot ${crossed ? 'dot-x' : 'dot-a'}"></span>`;
      }
      return `<div class="visual-aid"><div class="dot-group">${html}</div></div>`;
    }

    if (visual.kind === 'array_mul') {
      let rowsHtml = '';
      for (let r = 0; r < visual.rows; r++) {
        rowsHtml += `<div class="dot-row">${'<span class="v-dot dot-b"></span>'.repeat(visual.cols)}</div>`;
      }
      return `<div class="visual-aid"><div class="dot-array">${rowsHtml}</div></div>`;
    }

    if (visual.kind === 'clock') {
      const minDeg = visual.min * 6;
      const hrDeg = ((visual.hour % 12) + visual.min / 60) * 30;
      return `
        <div class="visual-aid">
          <div class="px-clock">
            <span class="clk-n clk-12">12</span>
            <span class="clk-n clk-3">3</span>
            <span class="clk-n clk-6">6</span>
            <span class="clk-n clk-9">9</span>
            <div class="clk-hand clk-hr" style="transform:translate(-50%,-100%) rotate(${hrDeg}deg)"></div>
            <div class="clk-hand clk-min" style="transform:translate(-50%,-100%) rotate(${minDeg}deg)"></div>
            <div class="clk-dot"></div>
          </div>
        </div>
      `;
    }

    if (visual.kind === 'coins') {
      const c10 = '<span class="px-coin coin-10">10</span>'.repeat(visual.tens);
      const c5 = '<span class="px-coin coin-5">5</span>'.repeat(visual.fives);
      const c1 = '<span class="px-coin coin-1">1</span>'.repeat(visual.ones);
      return `<div class="visual-aid"><div class="coins-row">${c10}${c5}${c1}</div></div>`;
    }

    if (visual.kind === 'fraction_compare') {
      const makeBar = ([n, d], color) => {
        let cells = '';
        for (let i = 0; i < d; i++) {
          cells += `<div class="f-cell" style="background:${i < n ? color : '#1e1b4b'}"></div>`;
        }
        return `<div class="f-bar-wrap"><span class="f-label">${n}/${d}</span><div class="f-bar">${cells}</div></div>`;
      };
      return `<div class="visual-aid f-stack">${makeBar(visual.f1, '#38bdf8')}${makeBar(visual.f2, '#f472b6')}</div>`;
    }

    if (visual.kind === 'fraction_bar') {
      let cells = '';
      for (let i = 0; i < visual.den; i++) {
        cells += `<div class="f-cell" style="background:${i < visual.num ? '#4ade80' : '#1e1b4b'}"></div>`;
      }
      return `<div class="visual-aid f-stack"><div class="f-bar-wrap"><span class="f-label">Total: ${visual.total}</span><div class="f-bar">${cells}</div></div></div>`;
    }

    if (visual.kind === 'rect') {
      return `
        <div class="visual-aid">
          <div class="v-rect-wrap">
            <div class="v-rect-top">${visual.w}${visual.unit}</div>
            <div class="v-rect-mid">
              <div class="v-rect-box ${visual.mode === 'area' ? 'rect-fill' : ''}"></div>
              <div class="v-rect-side">${visual.h}${visual.unit}</div>
            </div>
          </div>
        </div>
      `;
    }

    if (visual.kind === 'percent_bar') {
      return `
        <div class="visual-aid f-stack">
          <div class="f-bar-wrap">
            <span class="f-label">${visual.percent}% of ${visual.base}</span>
            <div class="p-bar-track"><div class="p-bar-fill" style="width:${visual.percent}%"></div></div>
          </div>
        </div>
      `;
    }

    return '';
  }

  MathRPG.MathEngine = {
    getAdaptiveTier,
    generateQuestion,
    renderVisualAidHtml,
  };
})(window);
