/**
 * Procedural Primary School Math Question Engine (Grades 1–6)
 * Includes pixel visual aids (dots, arrays, fractions, geometry, clocks, coins) + adaptive difficulty.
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

  const TOPICS = {
    add_basic: (tier) => {
      const max = tier === 1 ? 10 : tier === 2 ? 20 : 50;
      const a = randInt(1, max);
      const b = randInt(1, max);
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

    sub_basic: (tier) => {
      const max = tier === 1 ? 12 : tier === 2 ? 25 : 60;
      const b = randInt(1, Math.floor(max * 0.7));
      const ans = randInt(1, max - b);
      const a = b + ans;
      return {
        topicKey: 'sub_basic',
        topicLabel: 'Subtraction',
        prompt: `${a} - ${b} = ?`,
        answer: String(ans),
        type: 'number',
        hint: `Think: what + ${b} equals ${a}?`,
        visual: a <= 14 ? { kind: 'dots_sub', total: a, cross: b } : null,
      };
    },

    mul_tables: (tier) => {
      const minF = tier === 2 ? 4 : 2;
      const maxF = tier === 1 ? 5 : tier === 2 ? 9 : 12;
      const a = randInt(minF, maxF);
      const b = randInt(2, maxF);
      return {
        topicKey: 'mul_tables',
        topicLabel: 'Multiplication',
        prompt: `${a} × ${b} = ?`,
        answer: String(a * b),
        type: 'number',
        hint: `${a} rows of ${b} (skip-count by ${b} ${a} times).`,
        visual: a <= 6 && b <= 6 ? { kind: 'array_mul', rows: a, cols: b } : null,
      };
    },

    div_basic: (tier) => {
      const maxFactor = tier === 1 ? 5 : tier === 2 ? 9 : 12;
      const b = randInt(2, maxFactor);
      const ans = randInt(2, maxFactor);
      const a = b * ans;
      return {
        topicKey: 'div_basic',
        topicLabel: 'Division',
        prompt: `${a} ÷ ${b} = ?`,
        answer: String(ans),
        type: 'number',
        hint: `Think: ${b} × ? = ${a}`,
        visual: null,
      };
    },

    missing_num: (tier) => {
      const max = tier === 1 ? 15 : 40;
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

    tell_time: (tier) => {
      const hour = randInt(1, 12);
      const minsPool = tier === 1 ? [0, 30] : [0, 15, 30, 45];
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

    money_count: (tier) => {
      const tens = randInt(0, tier === 1 ? 2 : 5);
      const fives = randInt(1, 3);
      const ones = randInt(1, 4);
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

    fraction_compare: () => {
      const pairs = [
        [[1, 2], [1, 4], '1/2'],
        [[3, 4], [1, 2], '3/4'],
        [[2, 3], [1, 3], '2/3'],
        [[1, 3], [1, 6], '1/3'],
        [[3, 5], [2, 5], '3/5'],
        [[5, 8], [3, 8], '5/8'],
        [[2, 4], [3, 4], '3/4'],
      ];
      const [f1, f2, bigger] = pairs[randInt(0, pairs.length - 1)];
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

    fraction_of_num: (tier) => {
      const den = tier === 1 ? 2 : randInt(2, 5);
      const mult = randInt(2, 8);
      const total = den * mult;
      const num = den === 2 ? 1 : randInt(1, den - 1);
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

    perimeter_rect: (tier) => {
      const w = randInt(2, tier === 1 ? 8 : 15);
      const h = randInt(2, tier === 1 ? 8 : 15);
      return {
        topicKey: 'perimeter_rect',
        topicLabel: 'Geometry',
        prompt: 'What is the PERIMETER (cm) of this rectangle?',
        answer: String(2 * (w + h)),
        type: 'number',
        hint: `Add all 4 sides: ${w} + ${h} + ${w} + ${h}.`,
        visual: { kind: 'rect', w, h, unit: 'cm', mode: 'perimeter' },
      };
    },

    area_rect: (tier) => {
      const w = randInt(2, tier === 1 ? 8 : 12);
      const h = randInt(2, tier === 1 ? 8 : 12);
      return {
        topicKey: 'area_rect',
        topicLabel: 'Geometry',
        prompt: 'What is the AREA (m²) of this rectangle?',
        answer: String(w * h),
        type: 'number',
        hint: `Area = width × height (${w} × ${h}).`,
        visual: { kind: 'rect', w, h, unit: 'm', mode: 'area' },
      };
    },

    multi_ops: (tier) => {
      const a = randInt(20, tier === 1 ? 60 : 150);
      const b = randInt(15, tier === 1 ? 50 : 120);
      const isAdd = Math.random() < 0.5;
      if (isAdd) {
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

    word_problem: (tier) => {
      const stories = [
        () => {
          const bags = randInt(3, tier === 1 ? 5 : 9);
          const perBag = randInt(3, tier === 1 ? 6 : 8);
          return {
            prompt: `Shellby found ${bags} chests with ${perBag} shells each. How many shells in total?`,
            answer: String(bags * perBag),
            hint: `Multiply ${bags} × ${perBag}!`,
          };
        },
        () => {
          const total = randInt(24, 55);
          const shared = randInt(8, 20);
          return {
            prompt: `Ignipup baked ${total} cookies and gave ${shared} to Sproutling. How many are left?`,
            answer: String(total - shared),
            hint: `Subtract ${shared} from ${total}.`,
          };
        },
        () => {
          const teams = randInt(3, 6);
          const mult = randInt(4, 9);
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

    percent_basic: () => {
      const percents = [10, 20, 25, 50, 75];
      const p = percents[randInt(0, percents.length - 1)];
      const base = p === 25 || p === 75 ? randInt(1, 5) * 20 : randInt(1, 10) * 10;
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

    order_ops: () => {
      const a = randInt(2, 9);
      const b = randInt(2, 6);
      const c = randInt(2, 6);
      return {
        topicKey: 'order_ops',
        topicLabel: 'Order of Ops',
        prompt: `${a} + ${b} × ${c} = ?`,
        answer: String(a + b * c),
        type: 'number',
        hint: `Multiply before adding! Do ${b} × ${c} first.`,
        visual: null,
      };
    },
  };

  function getAdaptiveTier(baseTier, combo, misses) {
    let tier = baseTier || 1;
    if (combo >= 4) tier = Math.min(3, tier + 1);
    else if (misses >= 2) tier = Math.max(1, tier - 1);
    return tier;
  }

  function generateQuestion(topicList, tier = 1) {
    const list = topicList && topicList.length ? topicList : ['add_basic'];
    const key = list[randInt(0, list.length - 1)];
    const fn = TOPICS[key] || TOPICS.add_basic;
    return fn(tier);
  }

  function renderVisualAidHtml(visual) {
    if (!visual) return '';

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
